import type { APIRequestContext, BrowserContext, Page } from "@playwright/test"

import { PROMOTION_FAILED, PROMOTION_NOT_APPLICABLE } from "../src/lib/forms/discount"
import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import {
  STOREFRONT_COUNTRY as CC,
  type Customer,
  type Headers,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { isServerAction, waitForServerAction } from "./support/server-action"
import { expectThai } from "./support/thai-text"

// CORE-N34 (spec 01 กฎข้อ 216, 219): ลิงก์ใส่โค้ดอัตโนมัติ `/<cc>/promo/<code>?to=` → cookie `_pending_promo` (httpOnly 24 ชม.)
// → notice ใน /cart (ไม่ login/ตะกร้าว่าง: บนสุดของ cart-container; login + มีสินค้า: ในสรุปเหนือ add-discount-button)
// → ใส่ให้อัตโนมัติ / ตะกร้ามีแฟลช: pending-promo-apply เปิด discount-dialog ที่หน้ายืนยัน
test.use({ evidenceTarget: { feature: "r76", taskId: "CORE-N34" } })

// ส่วนสุ่มกันชื่อชนเมื่อหลาย worker เริ่มใน ms เดียวกัน
const RUN = `${Date.now()}${Math.floor(Math.random() * 1e4)}`
const COOKIE = "_pending_promo"

async function createCode(request: APIRequestContext, admin: Headers, code: string, campaignId?: string) {
  const body = await ok(
    await request.post(`${BACKEND_URL}/admin/promotions`, {
      headers: admin,
      data: {
        code,
        type: "standard",
        status: "active",
        is_automatic: false,
        ...(campaignId ? { campaign_id: campaignId } : {}),
        metadata: { storefront_public: true },
        application_method: { type: "percentage", target_type: "items", allocation: "across", value: 10 },
      },
    }),
    `create promotion ${code}`
  )
  return body.promotion.id as string
}

async function createEndedCampaign(request: APIRequestContext, admin: Headers) {
  const day = 24 * 60 * 60 * 1000
  const body = await ok(
    await request.post(`${BACKEND_URL}/admin/campaigns`, {
      headers: admin,
      data: {
        name: `CORE-N34 ended ${RUN}`,
        campaign_identifier: `coren34-ended-${RUN}`,
        starts_at: new Date(Date.now() - 10 * day).toISOString(),
        ends_at: new Date(Date.now() - day).toISOString(),
      },
    }),
    "create ended campaign"
  )
  return body.campaign.id as string
}

const pendingCookie = async (context: BrowserContext) => (await context.cookies()).find((c) => c.name === COOKIE)

/** login (cookie JWT แบบ helper เดิม) + cart ที่มีสินค้า (ค่าเริ่ม t-shirt ของ seed — ไม่ใช่แฟลช) */
async function signedInWithCart(
  context: BrowserContext,
  request: APIRequestContext,
  baseURL: string,
  pk: string,
  variant?: string
): Promise<{ customer: Customer; cartId: string }> {
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL, customer)
  const cartId = await cartReadyForPayment(request, pk, customer, { variant })
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
  return { customer, cartId }
}

/** request ใดๆ จาก browser ที่ POST ไป /store/carts (ทางเดียวที่ backend ใส่โค้ดถ้าไม่ผ่าน server action) */
const watchStoreCartPosts = (page: Page) => {
  const posts: string[] = []
  page.on("request", (r) => {
    if (r.method() === "POST" && /\/store\/carts/.test(r.url())) posts.push(r.url())
  })
  return posts
}

test("AC-651: route ตั้ง cookie แล้ว 302 ไปหน้าในร้าน — Location ไม่มี code, กัน open redirect, code ผิดรูปไม่ตั้ง cookie", async ({
  request,
  baseURL,
}) => {
  const host = new URL(baseURL!).host
  const get = (path: string) => request.get(path, { maxRedirects: 0 })
  const target = (location: string | undefined) => {
    const url = new URL(location!)
    return { path: url.pathname + url.search, host: url.host, search: url.search }
  }
  const setCookies = (res: Awaited<ReturnType<typeof get>>) =>
    res
      .headersArray()
      .filter((h) => h.name.toLowerCase() === "set-cookie")
      .map((h) => h.value)

  const res = await get(`/${CC}/promo/PUBTEN?to=/products/t-shirt`)
  expect(res.status()).toBe(302)
  const location = res.headers()["location"]
  expect(target(location).path).toBe(`/${CC}/products/t-shirt`)
  expect(target(location).search).toBe("")
  expect(location).not.toContain("PUBTEN")
  const cookie = setCookies(res).find((c) => c.startsWith(`${COOKIE}=`))
  expect(cookie, "Set-Cookie ของ _pending_promo").toBeDefined()
  expect(cookie!.split(";")[0]).toBe(`${COOKIE}=PUBTEN`)
  expect(cookie).toMatch(/;\s*HttpOnly/i)
  expect(cookie).toMatch(/;\s*SameSite=Lax/i)
  expect(cookie).toMatch(/;\s*Max-Age=86400/i)
  expect(cookie).toMatch(/;\s*Path=\//i)
  expect(res.headers()["cache-control"]).toContain("no-store")
  expect(res.headers()["referrer-policy"]).toBe("no-referrer")

  const home = await get(`/${CC}/promo/PUBTEN`)
  expect(home.status()).toBe(302)
  expect(target(home.headers()["location"]).path).toBe(`/${CC}`)

  for (const to of ["https://evil.example", "//evil.example", "/\\evil"]) {
    const evil = await get(`/${CC}/promo/PUBTEN?to=${encodeURIComponent(to)}`)
    expect(evil.status(), `to=${to}`).toBe(302)
    const t = target(evil.headers()["location"])
    expect(t.path, `to=${to}`).toBe(`/${CC}`)
    expect(t.host, `to=${to}`).toBe(host)
  }

  const bad = await get(`/${CC}/promo/SAVE%2010`)
  expect(bad.status()).toBe(302)
  expect(setCookies(bad).some((c) => c.startsWith(`${COOKIE}=`))).toBe(false)
  expect(bad.headers()["cache-control"]).toContain("no-store")
  expect(bad.headers()["referrer-policy"]).toBe("no-referrer")
})

test("AC-652 (1) + AC-661 (1): ไม่ login → notice บน cart-container; login + สินค้า → notice ในสรุปเหนือปุ่ม แล้วใส่โค้ดให้เอง", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const CODE = `PUBTEN${RUN}`
  const ids = [await createCode(request, admin, CODE)]
  try {
    await step("390: ไม่ login เปิดลิงก์ → /th/cart มี notice ใน cart-container พร้อมลิงก์เข้าสู่ระบบ", async () => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(`/${CC}/promo/${CODE}`)
      await expect(page).toHaveURL(new RegExp(`/${CC}$`))
      expect((await pendingCookie(context))?.value).toBe(CODE)
      await page.goto(`/${CC}/cart`)
      const notice = page.getByTestId("cart-container").getByTestId("pending-promo-notice")
      await expect(notice).toBeVisible()
      await expect(notice).toContainText(CODE)
      await expect(notice.getByTestId("pending-promo-sign-in")).toBeVisible()
      await expect(page.getByTestId("cart-summary-column").getByTestId("pending-promo-notice")).toHaveCount(0)
      await expectThai(page, ["pending-promo-sign-in", "pending-promo-dismiss"])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await evidence("01-cart-notice-signed-out-390")
    })

    await step("1280: login + สินค้าที่ไม่ใช่แฟลช → notice 1 ตัวในสรุปก่อน add-discount-button → ใช้โค้ดแล้ว", async () => {
      await page.setViewportSize({ width: 1280, height: 900 })
      await signedInWithCart(context, request, baseURL!, pk)
      // คงไว้ตอน login (กฎข้อ 216e)
      expect((await pendingCookie(context))?.value).toBe(CODE)
      await page.goto(`/${CC}/cart`)
      const summary = page.getByTestId("cart-summary-column")
      await expect(page.getByTestId("pending-promo-notice")).toHaveCount(1)
      await expect(summary.getByTestId("pending-promo-notice")).toHaveCount(1)
      const before = await summary.evaluate((el) => {
        const notice = el.querySelector('[data-testid="pending-promo-notice"]')!
        const button = el.querySelector('[data-testid="add-discount-button"]')!
        return !!(notice.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING)
      })
      expect(before, "notice อยู่ก่อน add-discount-button ตามลำดับ DOM").toBe(true)
      await expect(page.getByTestId("pending-promo-result")).toHaveText(`ใช้โค้ด ${CODE} แล้ว`)
      await expect(page.getByTestId("discount-row").filter({ hasText: CODE })).toHaveCount(1)
      await evidence("02-cart-notice-applied-1280")
    })

    await step("reload → ไม่มี notice และ cookie ถูกลบ", async () => {
      await page.reload()
      await expect(page.getByTestId("discount-row").filter({ hasText: CODE })).toHaveCount(1)
      await expect(page.getByTestId("pending-promo-notice")).toHaveCount(0)
      expect(await pendingCookie(context)).toBeUndefined()
    })
  } finally {
    await deleteAllThenExpectOk(request, admin, ids.map((id) => `/admin/promotions/${id}`))
  }
})

test("AC-652 (2): โค้ดไม่มีใน DB → PROMOTION_FAILED; campaign หมดเวลา → PROMOTION_NOT_APPLICABLE; cookie ถูกลบทั้งคู่", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const campaignId = await createEndedCampaign(request, admin)
  const ENDED = `ENDED${RUN}`
  const ids: string[] = []
  try {
    ids.push(await createCode(request, admin, ENDED, campaignId))
    await signedInWithCart(context, request, baseURL!, pk)

    await step("390: ลิงก์ NOSUCHCODE → ข้อความ PROMOTION_FAILED แล้ว cookie หาย", async () => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(`/${CC}/promo/NOSUCHCODE${RUN}`)
      await page.goto(`/${CC}/cart`)
      const result = page.getByTestId("cart-summary-column").getByTestId("pending-promo-result")
      await expect(result).toHaveText(PROMOTION_FAILED)
      await expect.poll(async () => (await pendingCookie(context))?.value).toBeUndefined()
      await expect(page.getByTestId("discount-row")).toHaveCount(0)
      await evidence("03-cart-notice-failed-390")
    })

    await step("ลิงก์ ENDED → ข้อความ PROMOTION_NOT_APPLICABLE แล้ว cookie หาย", async () => {
      await page.goto(`/${CC}/promo/${ENDED}`)
      await page.goto(`/${CC}/cart`)
      await expect(page.getByTestId("pending-promo-result")).toHaveText(PROMOTION_NOT_APPLICABLE)
      await expect.poll(async () => (await pendingCookie(context))?.value).toBeUndefined()
    })
  } finally {
    await deleteAllThenExpectOk(request, admin, [
      ...ids.map((id) => `/admin/promotions/${id}`),
      `/admin/campaigns/${campaignId}`,
    ])
  }
})

test("AC-652 (2b)(3)(4): cookie ผิดรูปไม่แสดงและถูกลบ; ไม่ใช้โค้ดนี้ลบ cookie; logout ลบ cookie — ไม่มี POST /store/carts", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const posts = watchStoreCartPosts(page)

  await step("(3) ไม่ login มี cookie → กด ไม่ใช้โค้ดนี้ → notice หาย cookie หาย", async () => {
    await page.goto(`/${CC}/promo/DISMISS${RUN}`)
    await page.goto(`/${CC}/cart`)
    await expect(page.getByTestId("pending-promo-notice")).toBeVisible()
    await page.getByTestId("pending-promo-dismiss").click()
    await expect(page.getByTestId("pending-promo-notice")).toHaveCount(0)
    await expect.poll(async () => (await pendingCookie(context))?.value).toBeUndefined()
  })

  const { customer, cartId } = await signedInWithCart(context, request, baseURL!, pk)

  await step("(2b) cookie `bad%20code` ตั้งเอง → ไม่มี notice และ cookie หายหลังโหลด; cart ไม่มีโค้ด", async () => {
    await context.addCookies([{ name: COOKIE, value: "bad%20code", url: baseURL! }])
    await page.goto(`/${CC}/cart`)
    await expect(page.getByTestId("cart-summary-column")).toBeVisible()
    await expect(page.getByTestId("pending-promo-notice")).toHaveCount(0)
    await expect.poll(async () => (await pendingCookie(context))?.value).toBeUndefined()
    const { cart } = await ok(
      await request.get(`${BACKEND_URL}/store/carts/${cartId}?fields=promotions.code`, {
        headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk },
      }),
      "read cart"
    )
    expect(cart.promotions ?? []).toEqual([])
  })

  await step("(4) มี cookie แล้ว logout → cookie หาย", async () => {
    await page.goto(`/${CC}/promo/LOGOUT${RUN}`)
    expect((await pendingCookie(context))?.value).toBe(`LOGOUT${RUN}`)
    await page.goto(`/${CC}/account`)
    await page.getByTestId("logout-button").filter({ visible: true }).click()
    await expect(page.getByTestId("login-page")).toBeVisible()
    await expect.poll(async () => (await pendingCookie(context))?.value).toBeUndefined()
  })

  expect(posts, "ไม่มี POST /store/carts จาก browser").toEqual([])
})

test("AC-661 (2): ตะกร้ามีแฟลช → ไม่ใส่เอง; pending-promo-apply เปิดหน้ายืนยัน — ยกเลิก/ESC ปิดทั้งกล่อง focus กลับปุ่ม; ยืนยันแล้วใส่", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(240_000)
  const TAG = `CN34${RUN.slice(-6)}`
  const CODE = `PUBTEN${RUN}F`
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const { productId, variantId } = await createFlashProduct(request, admin, TAG, 100)
  const campaignId = await createFlashCampaign(request, admin, TAG, productId, { per_customer_limit: 5 })
  const ids: string[] = []
  try {
    ids.push(await createCode(request, admin, CODE))
    await signedInWithCart(context, request, baseURL!, pk, variantId)

    // request ที่ใส่โค้ด: server action ที่ body มี code (applyPromotions) + POST ตรงจาก browser ไป /store/carts
    const applyRequests: string[] = []
    page.on("request", (r) => {
      if (isServerAction(r, (body) => body.includes(CODE))) applyRequests.push("action")
      if (r.method() === "POST" && /\/store\/carts\//.test(r.url())) applyRequests.push("store")
    })
    const alertDialogs = page.locator('[role="alertdialog"]')
    const dialog = page.getByTestId("discount-dialog")
    const applyButton = page.getByTestId("pending-promo-apply")

    await step("1280: เปิดลิงก์ → /th/cart ไม่มีโค้ดใน discount-row; notice มีปุ่ม ใช้โค้ด", async () => {
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.goto(`/${CC}/promo/${CODE}?to=/cart`)
      await expect(page).toHaveURL(new RegExp(`/${CC}/cart$`))
      await expect(page.getByTestId("cart-summary-column").getByTestId("pending-promo-notice")).toBeVisible()
      await expect(applyButton).toBeVisible()
      await expect(page.getByTestId("discount-row").filter({ hasText: CODE })).toHaveCount(0)
      await expectThai(page, ["pending-promo-apply", "pending-promo-dismiss"])
      await evidence("04-cart-notice-flash-1280")
    })

    await step("คลิก → discount-dialog เปิดที่ public-promo-confirm → ยกเลิก → ปิดทั้งกล่อง, focus กลับปุ่ม, ไม่มี request", async () => {
      await applyButton.click()
      await expect(dialog.getByTestId("public-promo-confirm")).toBeVisible()
      await expect(dialog.getByTestId("public-promo-confirm")).toContainText(CODE)
      await expect(alertDialogs).toHaveCount(0)
      await page.getByTestId("public-promo-confirm-cancel").click()
      await expect(dialog).toHaveCount(0)
      await expect(page.getByTestId("pending-promo-notice")).toBeVisible()
      await expect(applyButton).toBeFocused()
      await page.waitForTimeout(1_000)
      expect(applyRequests, "ยกเลิกแล้วไม่มี request ใส่โค้ด").toEqual([])
    })

    await step("คลิกอีกครั้ง → ESC → ผลเดียวกัน", async () => {
      await applyButton.click()
      await expect(dialog.getByTestId("public-promo-confirm")).toBeVisible()
      await expect(alertDialogs).toHaveCount(0)
      await page.keyboard.press("Escape")
      await expect(dialog).toHaveCount(0)
      await expect(applyButton).toBeFocused()
      await page.waitForTimeout(1_000)
      expect(applyRequests, "ESC แล้วไม่มี request ใส่โค้ด").toEqual([])
    })

    await step("390: คลิกอีกครั้ง → ยืนยัน → discount-row มีโค้ด; reload → ไม่มี notice (cookie ถูกลบ)", async () => {
      await page.setViewportSize({ width: 390, height: 844 })
      await applyButton.click()
      await expect(dialog.getByTestId("public-promo-confirm")).toBeVisible()
      const done = waitForServerAction(page, (body) => body.includes(CODE))
      await page.getByTestId("public-promo-confirm-apply").click()
      await done
      await expect(page.getByTestId("discount-row").filter({ hasText: CODE })).toHaveCount(1)
      await expect(dialog).toHaveCount(0)
      await expect(alertDialogs).toHaveCount(0)
      await expect(page.getByTestId("pending-promo-notice")).toHaveCount(0)
      await expect.poll(async () => (await pendingCookie(context))?.value).toBeUndefined()
      await page.reload()
      await expect(page.getByTestId("discount-row").filter({ hasText: CODE })).toHaveCount(1)
      await expect(page.getByTestId("pending-promo-notice")).toHaveCount(0)
      await expect(alertDialogs).toHaveCount(0)
      await evidence("05-cart-flash-code-applied-390")
    })
  } finally {
    await endFlashCampaign(request, admin, campaignId)
    await deleteAllThenExpectOk(request, admin, ids.map((id) => `/admin/promotions/${id}`))
  }
})
