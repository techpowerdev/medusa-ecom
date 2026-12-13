import crypto from "node:crypto"

import type { BrowserContext, Page, Request } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  type LineCustomer,
  type LiffStubConfig,
  callsNamed,
  cartCustomerId,
  createLineCustomer,
  expiredIdToken,
  installLiffStub,
  liffCalls,
  liffLoadedPages,
  lineIdentityMetadata,
  mockIdToken,
  probeLiffLoaded,
  releaseLiffRedirect,
} from "./support/line"
import { STOREFRONT_COUNTRY as CC, adminHeaders, cartReadyForPayment, publishableKey } from "./support/medusa"
import { isServerAction } from "./support/server-action"
import { jwtCookie } from "./support/session"
import { expectThai } from "./support/thai-text"

// LINE-6c: spec 11 AC-342 (กฎ 12a–12d), AC-343 ส่วน runtime (กฎ 12a, 12h), AC-349 (กฎ 13a), AC-355 (กฎ 15)
// รันกับ build ที่ตั้ง NEXT_PUBLIC_LINE_LOGIN_ENABLED=true + NEXT_PUBLIC_LIFF_STUB=true และ backend ที่ชี้ LINE_API_BASE_URL ไป verify จำลอง (ci.yml)
// stub LIFF (`src/lib/line/liff-stub.ts`): `init` จำลอง secondary redirect ของ SDK เมื่อ URL มี `liff.state`
// หา element ด้วย data-testid; ข้อความ expect/title ของ step ไม่มี id_token/อีเมล (กฎ 30d4 spec 07)
test.use({ evidenceTarget: { feature: "line-login", taskId: "LINE-6c" } })

const PRODUCT_HANDLE = "t-shirt"
const LIFF_ID = process.env.NEXT_PUBLIC_LINE_LIFF_ID ?? ""
const CART_COOKIE = "_medusa_cart_id"

const pk = async (request: Parameters<typeof adminHeaders>[0]) => publishableKey(request, await adminHeaders(request))

const cartCookie = async (context: BrowserContext) => (await context.cookies()).find((c) => c.name === CART_COOKIE)?.value

/** token ใน cookie เป็นของ customer อีเมลนี้ (ถาม backend ด้วย token นั้นตรงๆ) */
async function expectSessionOf(context: BrowserContext, key: string, email: string) {
  const token = await jwtCookie(context)
  expect(token, "มี cookie _medusa_jwt").toBeTruthy()
  const res = await context.request.get(`${BACKEND_URL}/store/customers/me`, {
    headers: { authorization: `Bearer ${token}`, "x-publishable-api-key": key },
  })
  expect(res.status(), "token ใน cookie ใช้ได้").toBe(200)
  expect((await res.json()).customer.email === email, "token เป็นของ customer ที่คาด").toBe(true)
}

/** เปิด `/th?liff.state=<state>` ใน LINE app (stub) แล้วรอปลายทาง */
const openLiffState = (page: Page, state: string) => page.goto(`/${CC}?liff.state=${encodeURIComponent(state)}`)

/**
 * รอ React hydrate หน้าแล้ว (DOM มี fiber) — effect ของ component รับ liff.state รันตอนนี้ — แล้วรอให้ `import()` ที่ effect อาจเริ่ม
 * โหลดจนเสร็จ: วนรอ idle ของ browser จนจำนวน script ใน Performance API ไม่เพิ่ม 2 รอบติด (review #812 nit 2) จึงตรวจว่า "ไม่โหลด" ได้มีความหมาย
 * (ไม่ใช้ networkidle — PDP มี request ต่อเนื่องจน networkidle ไม่เกิด)
 */
async function liffLoadedAfterHydration(page: Page) {
  await page.waitForLoadState("load")
  await page.waitForFunction(() => {
    const el = document.querySelector("[data-testid]")
    return !!el && Object.keys(el).some((key) => key.startsWith("__reactFiber"))
  })
  await page.evaluate(async () => {
    const scripts = () =>
      performance.getEntriesByType("resource").filter((e) => (e as PerformanceResourceTiming).initiatorType === "script").length
    const idle = () => new Promise((resolve) => requestIdleCallback(() => resolve(null), { timeout: 1000 }))
    let stable = 0
    let last = scripts()
    for (let round = 0; round < 40 && stable < 2; round++) {
      await idle()
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
      const now = scripts()
      stable = now === last ? stable + 1 : 0
      last = now
    }
  })
  return page.evaluate(() => (window as unknown as { __LIFF_LOADED__?: unknown }).__LIFF_LOADED__)
}

test.describe("AC-342: deep link ของ LIFF เข้าที่ endpoint /th พร้อม liff.state (ใน LINE app)", () => {
  test("/th?liff.state=/line/products/<handle> → line-loading → หน้า LINE → PDP ล็อกอินแล้วโดยไม่คลิก; ไม่มี liff.login/logout", async ({
    page,
    context,
    request,
    step,
    evidence,
  }) => {
    expect(LIFF_ID, "e2e ต้องตั้ง NEXT_PUBLIC_LINE_LIFF_ID (ci.yml)").not.toBe("")
    const key = await pk(request)
    const customer = await createLineCustomer(request, key)
    await installLiffStub(context, { inClient: true, idToken: customer.idToken, holdRedirect: true })

    const visited: string[] = []
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) visited.push(new URL(frame.url()).pathname)
    })

    await step("หน้า /th แสดง line-loading ภาษาไทยระหว่าง SDK พาไปหน้า LINE", async () => {
      // stub หน่วง secondary redirect ไว้จนตรวจ line-loading ของหน้า /th เสร็จ (ไม่งั้นถูกพาไปทันที)
      await openLiffState(page, `/line/products/${PRODUCT_HANDLE}`)
      const overlay = page.getByTestId("liff-state-redirect")
      await expect(overlay.getByTestId("line-loading")).toBeVisible({ timeout: 30_000 })
      await expectThai(page, ["line-loading"])
      await evidence("01-liff-state-loading")
    })

    await step("ไปถึง PDP ล็อกอินแล้ว ผ่านหน้า LINE ของ path นั้น", async () => {
      // LINE-N2: ปล่อย redirect ใน step นี้ (ไม่ใช่ท้าย step ก่อน) — screenshot ท้าย step ของ fixture `step` ที่ถ่ายพร้อม
      // location.replace ของ stub ค้างจน test timeout (trace: body ของ step แรกจบแล้ว แต่ Screenshot ไม่จบ 30 วิ ขณะหน้าไปถึง PDP)
      await releaseLiffRedirect(page)
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/products/${PRODUCT_HANDLE}`, { timeout: 30_000 })
      await expect(page.getByTestId("product-container")).toBeVisible({ timeout: 15_000 })
      await expectSessionOf(context, key, customer.email)
      expect(visited, "ผ่านหน้า LINE /th/line/products/<handle>").toContain(`/${CC}/line/products/${PRODUCT_HANDLE}`)
    })

    await step("liff.init ได้ liffId = NEXT_PUBLIC_LINE_LIFF_ID ทุกครั้ง; ไม่มี liff.login และ liff.logout (ใน LINE app)", async () => {
      const calls = await liffCalls(page)
      const inits = callsNamed(calls, "init")
      expect(inits, "init ที่ /th และที่หน้า LINE").toHaveLength(2)
      for (const init of inits) expect((init.args[0] as { liffId?: string }).liffId).toBe(LIFF_ID)
      expect(callsNamed(calls, "login"), "ไม่มี liff.login").toHaveLength(0)
      expect(callsNamed(calls, "logout"), "ไม่มี liff.logout").toHaveLength(0)
    })
  })

  test("liff.state ที่ path เป็น //evil.example → /th/account ไม่ออกนอก origin", async ({ page, context, request, baseURL, step }) => {
    const key = await pk(request)
    const customer = await createLineCustomer(request, key)
    await installLiffStub(context, { inClient: true, idToken: customer.idToken })

    await step("SDK พาไปหน้า LINE แล้วปลายทางที่ไม่ผ่าน safeReturnTo → /th/account ล็อกอินแล้ว", async () => {
      // segment เดียวที่ decode แล้วเป็น `//evil.example` (`//` ตรงๆ ใน path ถูก SDK/Next ยุบเป็น `/` ก่อนถึงหน้า LINE)
      await openLiffState(page, `/line/${encodeURIComponent("//evil.example")}`)
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/account`, { timeout: 30_000 })
      expect(new URL(page.url()).origin, "อยู่ใน origin ของร้าน").toBe(new URL(baseURL ?? "").origin)
      await expect(page.getByTestId("overview-page-wrapper")).toBeVisible({ timeout: 15_000 })
      await expectSessionOf(context, key, customer.email)
    })
  })
})

test.describe("AC-343: LIFF SDK โหลดเฉพาะหน้า LINE (runtime — window.__LIFF_LOADED__)", () => {
  test("/th, PDP, /th/account (มี line-login-button) ไม่โหลด; /th?liff.state=… และ /th/line โหลด", async ({ page, context, step }) => {
    await probeLiffLoaded(context)
    await installLiffStub(context, { inClient: true, idToken: expiredIdToken() })

    await step("หน้าแรก /th ไม่โหลด LIFF", async () => {
      await page.goto(`/${CC}`)
      expect(await liffLoadedAfterHydration(page)).toBeUndefined()
    })

    await step("PDP ไม่โหลด LIFF", async () => {
      await page.goto(`/${CC}/products/${PRODUCT_HANDLE}`)
      await expect(page.getByTestId("product-container")).toBeVisible({ timeout: 15_000 })
      expect(await liffLoadedAfterHydration(page)).toBeUndefined()
    })

    await step("หน้า login ที่มี line-login-button ไม่โหลด LIFF", async () => {
      await page.goto(`/${CC}/account`)
      await expect(page.getByTestId("line-login-button")).toBeVisible({ timeout: 15_000 })
      expect(await liffLoadedAfterHydration(page)).toBeUndefined()
      expect(await liffLoadedPages(page), "ยังไม่มีหน้าใดโหลด LIFF").toEqual([])
    })

    await step("/th?liff.state=/line → โหลด LIFF ที่ /th แล้วที่หน้า LINE", async () => {
      await openLiffState(page, "/line")
      await expect(page.getByTestId("line-login-error")).toBeVisible({ timeout: 30_000 })
      const pages = await liffLoadedPages(page)
      expect(pages[0], "หน้าแรกที่มี liff.state โหลด").toBe(`/${CC}?liff.state=${encodeURIComponent("/line")}`)
      expect(pages[1], "หน้า LINE โหลด").toBe(`/${CC}/line`)
    })

    await step("/th/line เปิดตรง → โหลด LIFF", async () => {
      await page.goto(`/${CC}/line?intent=login`)
      await expect(page.getByTestId("line-login-error")).toBeVisible({ timeout: 30_000 })
      expect(await page.evaluate(() => (window as unknown as { __LIFF_LOADED__?: unknown }).__LIFF_LOADED__)).toBe(true)
    })
  })
})

test.describe("AC-349: เครื่องใช้ร่วม — session เดิมกับ LINE ที่เปิด (กฎ 13a)", () => {
  /** session ของ customer A + cart ของ A ใน cookie (เหมือน A ล็อกอินค้างไว้ในเครื่องนี้) */
  async function sessionWithCart(context: BrowserContext, baseURL: string, key: string, customer: LineCustomer) {
    const cartId = await cartReadyForPayment(context.request, key, { email: customer.email, password: "", token: customer.token })
    await context.addCookies([
      { name: "_medusa_jwt", value: customer.token, url: baseURL },
      { name: CART_COOKIE, value: cartId, url: baseURL },
    ])
    return cartId
  }

  const lineLogin = async (page: Page) => {
    await page.goto(`/${CC}/line?intent=login`)
  }

  test("session A + LINE ของ B (ผูก B) → session เป็น B และไม่มี cookie cart ของ A", async ({ page, context, request, baseURL, step }) => {
    const key = await pk(request)
    const [a, b] = [await createLineCustomer(request, key), await createLineCustomer(request, key)]
    const cartA = await sessionWithCart(context, baseURL ?? "", key, a)
    await installLiffStub(context, { inClient: true, idToken: b.idToken })

    await step("เปิดหน้า LINE ด้วย LINE ของ B → /th/account เป็น B", async () => {
      await lineLogin(page)
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/account`, { timeout: 30_000 })
      await expect(page.getByTestId("overview-page-wrapper")).toBeVisible({ timeout: 15_000 })
      await expectSessionOf(context, key, b.email)
      expect((await cartCookie(context)) === cartA, "ไม่มี cookie cart ของ A").toBe(false)
    })

    await step("cart ของ A ยังเป็นของ A (ไม่ถูกโอนให้ B — ล้าง session ก่อนตั้ง session ใหม่)", async () => {
      const res = await request.get(`${BACKEND_URL}/store/customers/me`, {
        headers: { authorization: `Bearer ${a.token}`, "x-publishable-api-key": key },
      })
      expect(res.status(), "อ่าน customer A").toBe(200)
      const customerA = (await res.json()).customer.id
      expect(await cartCustomerId(cartA), "customer_id ของ cart A").toBe(customerA)
    })
  })

  test("session A + LINE ของ A → คง session A และ cart ของ A", async ({ page, context, request, baseURL, step }) => {
    const key = await pk(request)
    const a = await createLineCustomer(request, key)
    const cartA = await sessionWithCart(context, baseURL ?? "", key, a)
    await installLiffStub(context, { inClient: true, idToken: a.idToken })

    await step("เปิดหน้า LINE ด้วย LINE ของ A → session ยังเป็น A และ cookie cart เดิม", async () => {
      await lineLogin(page)
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/account`, { timeout: 30_000 })
      await expectSessionOf(context, key, a.email)
      expect((await cartCookie(context)) === cartA, "cookie cart ยังเป็นของ A").toBe(true)
    })
  })

  test("session A + LINE ใหม่ (ยังไม่มีบัญชี) → ไม่มี session A และไม่มี cookie cart ของ A", async ({
    page,
    context,
    request,
    baseURL,
    step,
  }) => {
    const key = await pk(request)
    const a = await createLineCustomer(request, key)
    await sessionWithCart(context, baseURL ?? "", key, a)
    const idToken = mockIdToken({ sub: `U${crypto.randomBytes(16).toString("hex")}`, name: "LINE ใหม่" })
    await installLiffStub(context, { inClient: true, idToken })

    await step("เปิดหน้า LINE ด้วย LINE ใหม่ → ทางสมัคร (LINE-6b) และ session/cart ของ A ถูกล้าง", async () => {
      await lineLogin(page)
      await expect(page.getByTestId("line-complete-form")).toBeVisible({ timeout: 30_000 })
      expect(await jwtCookie(context), "ไม่มี _medusa_jwt ของ A").toBeUndefined()
      expect(await cartCookie(context), "ไม่มี cookie cart ของ A").toBeUndefined()
    })
  })
})

test.describe("AC-355: สถานะเพื่อน OA ส่งไปพร้อม id_token (กฎ 15)", () => {
  /** body ของ server action ที่หน้า LINE ส่ง (loginWithLine) — ตรวจว่ามี/ไม่มี friendFlag แบบ boolean */
  const loginActionBodies = (page: Page) => {
    const bodies: string[] = []
    page.on("request", (req: Request) => {
      if (isServerAction(req, (body) => body.includes("idToken"))) bodies.push(req.postData() ?? "")
    })
    return bodies
  }
  const BOOLEAN_FLAG = /"friendFlag":(true|false)/

  test("getFriendship คืน { friendFlag: true } → identity มี line_friend = true", async ({ page, context, request, step }) => {
    const key = await pk(request)
    const customer = await createLineCustomer(request, key)
    await installLiffStub(context, { inClient: true, idToken: customer.idToken, friendship: { friendFlag: true } })
    const bodies = loginActionBodies(page)

    await step("ล็อกอินด้วย LINE สำเร็จ และส่ง friendFlag = true", async () => {
      await page.goto(`/${CC}/line?intent=login`)
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/account`, { timeout: 30_000 })
      await expectSessionOf(context, key, customer.email)
      expect(callsNamed(await liffCalls(page), "getFriendship"), "เรียก getFriendship ก่อนแลก").toHaveLength(1)
      expect(bodies.some((b) => /"friendFlag":true/.test(b)), "server action มี friendFlag = true").toBe(true)
    })

    await step("provider identity มี line_friend = true และเวลาตรวจ", async () => {
      const metadata = await lineIdentityMetadata(customer.sub)
      expect(metadata?.line_friend).toBe(true)
      expect(typeof metadata?.line_friend_checked_at, "มี line_friend_checked_at").toBe("string")
    })
  })

  for (const friendship of ["throw", "hang"] as const satisfies LiffStubConfig["friendship"][]) {
    test(`getFriendship ${friendship === "throw" ? "throw" : "ค้างเกิน 3 วิ"} → ล็อกอินสำเร็จตามปกติ ไม่ส่ง friend_flag`, async ({
      page,
      context,
      request,
      step,
    }) => {
      const key = await pk(request)
      const customer = await createLineCustomer(request, key)
      await installLiffStub(context, { inClient: true, idToken: customer.idToken, friendship })
      const bodies = loginActionBodies(page)

      await step("ล็อกอินด้วย LINE สำเร็จ", async () => {
        const started = Date.now()
        await page.goto(`/${CC}/line?intent=login`)
        await expect(page).toHaveURL((url) => url.pathname === `/${CC}/account`, { timeout: 30_000 })
        await expectSessionOf(context, key, customer.email)
        // ค้าง → หน้า LINE รอครบ timeout 3 วิก่อนแลก id_token
        expect(Date.now() - started, "เวลาที่ใช้ล็อกอิน").toBeGreaterThanOrEqual(friendship === "hang" ? 3000 : 0)
      })

      await step("server action ไม่มี friendFlag แบบ boolean และ identity ไม่มี line_friend", async () => {
        expect(bodies.length, "มี server action ของการแลก id_token").toBeGreaterThan(0)
        expect(bodies.some((b) => BOOLEAN_FLAG.test(b)), "ไม่มี friendFlag แบบ boolean").toBe(false)
        const metadata = await lineIdentityMetadata(customer.sub)
        expect(metadata, "identity ยังอยู่").not.toBeNull()
        expect(metadata && "line_friend" in metadata, "ไม่มี line_friend (backend ไม่ได้รับ friend_flag)").toBe(false)
        expect(metadata && "line_friend_checked_at" in metadata, "ไม่มี line_friend_checked_at").toBe(false)
      })
    })
  }
})
