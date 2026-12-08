import fs from "node:fs"

import type { BrowserContext, Response } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, type Headers, adminHeaders, createCustomer, ok, publishableKey } from "./support/medusa"
import { chooseOption } from "./support/select"
import { isAddToCartBody, waitForServerAction } from "./support/server-action"
import { jwtCookie, staleSession } from "./support/session"
import { SESSION_EXPIRED_NOTICE } from "../src/lib/util/login-notice"

// PAY-37: spec 06 AC-314 (กฎข้อ 37a–c) — session หมด (JWT ที่ backend ตอบ 401) ตอนกดเพิ่มลงตะกร้าบน PDP ที่มี cookie cart A
// → response ของ action ลบ `_medusa_cart_id` พร้อม JWT → หน้า login ไม่มี cookie cart → login แล้ว CORE-29 กู้ cart A จาก
// `active_cart_id` และเพิ่มจำนวนที่กดค้างไว้ลง cart นั้น (เดิม cookie ถูกลบหลัง login แบบขึ้นกับจังหวะ — qa #786 E6)
// หา element ด้วย data-testid เท่านั้น; ข้อมูลตั้งต้นจาก seed (CORE-2): region Thailand, t-shirt
test.use({ evidenceTarget: { feature: "r59", taskId: "PAY-37" } })

const CART_COOKIE = "_medusa_cart_id"

const cartCookie = async (context: BrowserContext) =>
  (await context.cookies()).find((c) => c.name === CART_COOKIE)?.value

/** `set-cookie` หนึ่งบรรทัดที่ลบ cookie cart (`Max-Age` ≤ 0 หรือ `Expires` ในอดีต) */
const deletesCartCookie = (line: string) => {
  if (!line.trim().startsWith(`${CART_COOKIE}=`)) return false
  const maxAge = line.match(/max-age=(-?\d+)/i)
  if (maxAge) return Number(maxAge[1]) <= 0
  const expires = line.match(/expires=([^;]+)/i)
  return !!expires && Date.parse(expires[1]) < Date.now()
}

/** บรรทัด `set-cookie` ทั้งหมดของ response (`headerValue` รวมหลายบรรทัดด้วย "\n"; `headers()` ไม่คืน header ของ cookie) */
const setCookieLines = async (res: Response) => ((await res.headerValue("set-cookie")) ?? "").split("\n").filter(Boolean)

test("AC-314: session หมดตอนเพิ่มลงตะกร้า → action ลบ cookie cart → login แล้วได้ cart A ที่มีสินค้าที่กด", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}, testInfo) => {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  const headers: Headers = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  let cartA = ""
  let variantId = ""

  // กฎข้อ 37e: trace ว่า response ไหนตั้ง/ลบ cookie cart (แนบใน report — มีแค่ path และ cart id ไม่มี token/อีเมล)
  const trace: { at: number; method: string; path: string; action: boolean; requestHadCart: boolean; cart: string[] }[] = []
  const started = Date.now()
  page.on("response", async (res) => {
    const lines = (await setCookieLines(res).catch(() => [])).filter((l) => l.startsWith(`${CART_COOKIE}=`))
    if (!lines.length) return
    const req = res.request()
    trace.push({
      at: Date.now() - started,
      method: req.method(),
      path: new URL(res.url()).pathname,
      action: req.headers()["next-action"] !== undefined,
      requestHadCart: ((await req.headerValue("cookie")) ?? "").includes(`${CART_COOKIE}=`),
      cart: lines.map((l) => l.split(";").slice(0, 4).join(";")),
    })
  })

  try {
    await step("เตรียม cart A (ว่าง) ผ่าน Store API + active_cart_id = A + cookie cart A กับ JWT ที่ backend ตอบ 401", async () => {
      const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers }), "regions")
      const region = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((c) => c.iso_2 === CC))
      const { cart } = await ok(
        await request.post(`${BACKEND_URL}/store/carts`, { headers, data: { region_id: region.id } }),
        "create cart"
      )
      cartA = cart.id
      await ok(
        await request.post(`${BACKEND_URL}/store/customers/me`, { headers, data: { metadata: { active_cart_id: cartA } } }),
        "set active_cart_id"
      )
      await context.addCookies([{ name: CART_COOKIE, value: cartA, url: baseURL! }])
      await staleSession(context, baseURL!, customer)
    })

    await step("PDP เลือก 3 กดเพิ่มลงตะกร้า → response ของ action ลบ cookie cart → หน้า login + notice ไม่มี cookie cart/JWT", async () => {
      await page.goto(`/${CC}/products/t-shirt`)
      await expect(page).toHaveURL(/[?&]v_id=/)
      variantId = new URL(page.url()).searchParams.get("v_id")!
      await chooseOption(page.getByTestId("product-quantity-select"), "3")
      const added = waitForServerAction(page, isAddToCartBody)
      await page.getByTestId("add-product-button").click()
      const res = await added
      // soft: ให้ test เดินต่อจนจบเพื่อเก็บ trace ทั้งเส้น (กฎข้อ 37e) แม้ข้อนี้ล้ม
      expect.soft((await setCookieLines(res)).some(deletesCartCookie), "response ของ action ลบ _medusa_cart_id").toBe(true)
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/account` && url.searchParams.get("notice") === "session_expired", {
        timeout: 15_000,
      })
      await expect(page.getByTestId("login-session-expired-notice")).toHaveText(SESSION_EXPIRED_NOTICE)
      expect.soft(await cartCookie(context), "หน้า login ไม่มี cookie cart").toBeUndefined()
      expect(await jwtCookie(context), "หน้า login ไม่มี JWT").toBeUndefined()
      await evidence("01-login-session-expired")
    })

    await step("login → cart-added-notice, cookie cart = A, nav (3), cart A มี variant ที่กดจำนวน 3", async () => {
      await page.getByTestId("email-input").fill(customer.email)
      await page.getByTestId("password-input").fill(customer.password)
      await page.getByTestId("sign-in-button").click()
      await expect(page.getByTestId("cart-added-notice")).toBeVisible({ timeout: 30_000 })
      await expect.poll(() => cartCookie(context), { message: "cookie cart หลัง login" }).toBe(cartA)
      await expect(page.getByTestId("nav-cart-link")).toHaveText(/\(3\)/)
      const { cart } = await ok(await request.get(`${BACKEND_URL}/store/carts/${cartA}?fields=id,*items`, { headers }), "cart A")
      expect(cart.items.map((i: { variant_id: string; quantity: number }) => [i.variant_id, i.quantity])).toEqual([[variantId, 3]])
      await evidence("02-after-login-cart-added")
    })

    await step("เปิด /th/cart → 1 แถวสินค้า", async () => {
      await page.goto(`/${CC}/cart`)
      await expect(page.getByTestId("product-row")).toHaveCount(1)
      expect(await cartCookie(context), "cookie cart ยังเป็น A").toBe(cartA)
    })
  } finally {
    const tracePath = testInfo.outputPath("set-cookie-trace.json")
    fs.writeFileSync(tracePath, JSON.stringify(trace, null, 2))
    await testInfo.attach("set-cookie-trace", { path: tracePath, contentType: "application/json" })
  }
})
