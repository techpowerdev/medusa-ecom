import type { APIRequestContext, BrowserContext, Locator, Page, Route } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  Headers,
  adminHeaders,
  createCustomer,
  publishableKey,
  signInAs,
  variantOf,
} from "./support/medusa"
import { SIGN_IN_AGAIN_MESSAGE } from "../src/lib/util/error-message"
import { chooseOption } from "./support/select"

// CORE-14g: spec 01 AC-120 (กฎข้อ 84; qa #222 D-1) — JWT หายระหว่างอยู่หน้า /th/cart แต่ cookie `_medusa_cart_id` ยังอยู่
// server action ต้องได้ cart id เดิม (middleware ไม่ล้าง cookie ใน request ของ action) แล้วคืน `unauthorized`
// → หน้าแสดง SIGN_IN_AGAIN_MESSAGE โดยแถวสินค้ายังอยู่ ไม่ใช่ render เป็นตะกร้าว่าง — หา element ด้วย data-testid เท่านั้น
// ข้อมูลตั้งต้นจาก seed (CORE-2): region Thailand, t-shirt
test.use({ evidenceTarget: { feature: "core", taskId: "CORE-14g" } })

const PRODUCT = "t-shirt"

/** โค้ดส่วนลดใช้ได้ (ไม่ผูก campaign) — คืน code + id ไว้ลบใน finally */
async function createPromotion(request: APIRequestContext, admin: Headers) {
  const code = `CORE14G${Date.now()}`
  const res = await request.post(`${BACKEND_URL}/admin/promotions`, {
    headers: admin,
    data: {
      code,
      type: "standard",
      status: "active",
      is_automatic: false,
      application_method: { type: "percentage", target_type: "order", allocation: "across", value: 10 },
    },
  })
  expect(res.ok(), `create promotion: ${await res.text()}`).toBe(true)
  return { code, promotionId: (await res.json()).promotion.id as string }
}

/** customer ที่ล็อกอินแล้ว มี cart 1 line (qty 1) + โค้ดส่วนลด 1 ตัว */
async function customerWithCart(
  request: APIRequestContext,
  context: BrowserContext,
  baseURL: string,
  pk: string,
  code: string
) {
  const customer = await createCustomer(request, pk)
  const headers = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  const { regions } = await (await request.get(`${BACKEND_URL}/store/regions`, { headers })).json()
  const region = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((c) => c.iso_2 === CC))
  const created = await request.post(`${BACKEND_URL}/store/carts`, { headers, data: { region_id: region.id } })
  expect(created.status(), "create cart").toBe(200)
  const cartId: string = (await created.json()).cart.id
  const { variantId } = await variantOf(request, pk, PRODUCT)
  const line = await request.post(`${BACKEND_URL}/store/carts/${cartId}/line-items`, {
    headers,
    data: { variant_id: variantId, quantity: 1 },
  })
  expect(line.status(), "add line item").toBe(200)
  const promo = await request.post(`${BACKEND_URL}/store/carts/${cartId}/promotions`, {
    headers,
    data: { promo_codes: [code] },
  })
  expect(promo.status(), "apply promotion").toBe(200)
  await signInAs(context, baseURL, customer)
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
  return { headers, cartId }
}

/** cart ใน backend (ใช้ token ของเจ้าของ cart — CORE-12) */
async function backendCart(request: APIRequestContext, cartId: string, headers: Headers) {
  const res = await request.get(`${BACKEND_URL}/store/carts/${cartId}?fields=*items,*promotions`, { headers })
  expect(res.status(), "retrieve cart").toBe(200)
  const { cart } = await res.json()
  return {
    quantities: (cart.items ?? []).map((i: { quantity: number }) => i.quantity) as number[],
    codes: (cart.promotions ?? []).map((p: { code?: string }) => p.code) as (string | undefined)[],
  }
}

/**
 * ทำ action หนึ่งครั้งแล้วรอ response ของ server action (POST + `next-action`) — ยืนยันว่า request ยังส่ง cookie cart
 * และ response ไม่ล้าง `_medusa_cart_id` (กฎข้อ 84) แล้วข้อความใน `message` เท่ากับ SIGN_IN_AGAIN_MESSAGE แถวสินค้ายังอยู่
 */
async function expectSignInAgain(page: Page, cartId: string, act: () => Promise<void>, message: Locator) {
  const [response] = await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && r.request().headers()["next-action"] !== undefined),
    act(),
  ])
  expect(await response.request().headerValue("cookie"), "action ส่ง cookie cart").toContain("_medusa_cart_id=")
  expect((await response.headerValue("set-cookie")) ?? "", "action ไม่ล้าง cookie cart").not.toContain("_medusa_cart_id")
  await expect(message).toHaveText(SIGN_IN_AGAIN_MESSAGE, { timeout: 10_000 })
  await expect(page.getByTestId("product-row")).toHaveCount(1)
  expect(
    (await page.context().cookies()).find((c) => c.name === "_medusa_cart_id")?.value,
    "browser ยังมี cookie cart ตัวเดิม"
  ).toBe(cartId)
}

test("AC-120: ลบ _medusa_jwt บน /th/cart แล้วเปลี่ยนจำนวน/ลบโค้ด/ใส่โค้ด/ลบสินค้า → SIGN_IN_AGAIN_MESSAGE แถวสินค้ายังอยู่", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const promo = await createPromotion(request, admin)
  try {
    await run()
  } finally {
    const res = await request.delete(`${BACKEND_URL}/admin/promotions/${promo.promotionId}`, { headers: admin })
    expect(res.ok(), `ลบ promotion ของ test: ${res.status()}`).toBe(true)
  }

  async function run() {
    const { headers, cartId } = await customerWithCart(request, context, baseURL!, pk, promo.code)
    await page.goto(`/${CC}/cart`)
    const row = page.getByTestId("product-row")
    await expect(row).toHaveCount(1)
    await expect(page.getByTestId("discount-row")).toHaveCount(1)
    // เปิดช่องใส่โค้ดก่อนลบ JWT เพราะขั้น (3) ต้องใช้ `discount-input` (promotion-error แสดงได้โดยไม่ต้องเปิดช่องแล้ว — กฎข้อ 85)
    await page.getByTestId("add-discount-button").click()
    await expect(page.getByTestId("discount-input")).toBeVisible()

    // รอ link prefetch (GET `?_rsc=` + `next-router-prefetch`) จบก่อน — ถ้าลบ JWT ระหว่าง prefetch ยังวิ่ง
    // middleware จะล้าง `_medusa_cart_id` ใน GET นั้นตาม AC-43 (ถูกตาม spec) ทำให้ test flaky (qa D-1)
    await page.waitForLoadState("networkidle")
    // CORE-101 (spec 01 กฎข้อ 163b, H1): `networkidle` คืนทันทีถ้าเคยถึงแล้ว — เครื่องช้า (CI) prefetch ของลิงก์เริ่มหลังจุดนั้น
    // แล้ววิ่งหลังลบ JWT → middleware ล้าง cookie cart ตาม AC-43 กลางขั้น (1)–(4) จึงตัด GET ที่เป็นการคาดเดา (header
    // `next-router-prefetch`) ระหว่างขั้น (1)–(4) เท่านั้น — request อื่น (action, RSC GET ที่ app ยิงเอง) ยังถึง middleware ตามเดิม
    const abortPrefetch = (route: Route) =>
      route.request().headers()["next-router-prefetch"] !== undefined ? route.abort() : route.fallback()
    await page.route("**/*", abortPrefetch)
    // ลบ JWT โดยไม่ reload (คง `_medusa_cart_id`)
    await context.clearCookies({ name: "_medusa_jwt" })

    await step("(1) เปลี่ยนจำนวน → product-error-message", async () => {
      await expectSignInAgain(
        page,
        cartId,
        async () => {
          await chooseOption(row.getByTestId("product-select-button"), "2", { waitValue: false })
        },
        row.getByTestId("product-error-message")
      )
      await evidence("01-quantity-sign-in-again")
    })

    await step("(2) ลบโค้ดส่วนลด → promotion-error", async () => {
      await expectSignInAgain(
        page,
        cartId,
        () => page.getByTestId("remove-discount-button").click(),
        page.getByTestId("promotion-error")
      )
      await expect(page.getByTestId("discount-row")).toHaveCount(1)
    })

    await step("(3) ใส่โค้ด → promotion-error", async () => {
      await page.getByTestId("discount-input").fill(promo.code)
      await expectSignInAgain(
        page,
        cartId,
        () => page.getByTestId("discount-apply-button").click(),
        page.getByTestId("promotion-error")
      )
      await evidence("02-promotion-sign-in-again")
    })

    await step("(4) ลบสินค้า → cart-item-remove-error", async () => {
      await expectSignInAgain(
        page,
        cartId,
        () => row.getByTestId("product-delete-button").click(),
        row.getByTestId("cart-item-remove-error")
      )
      await evidence("03-remove-sign-in-again")
    })

    await step("cart ใน backend ไม่เปลี่ยน", async () => {
      expect(await backendCart(request, cartId, headers)).toEqual({ quantities: [1], codes: [promo.code] })
    })

    // AC-120 ขั้นสุดท้าย: เปิดหน้าใหม่ (GET) ยังล้าง cookie cart ตาม AC-43 — ข้ามเฉพาะ request ของ server action
    await step("reload /th/cart → cookie cart ถูกล้าง หน้าเป็นตาม AC-43", async () => {
      await page.unroute("**/*", abortPrefetch)
      const res = await page.reload()
      expect(res!.status()).toBeLessThan(500)
      await expect(page.getByTestId("empty-cart-message")).toBeVisible()
      await expect(page.getByTestId("product-row")).toHaveCount(0)
      const cookies = await context.cookies()
      expect(cookies.find((c) => c.name === "_medusa_cart_id"), "cookie cart ถูกล้าง").toBeUndefined()
    })
  }
})
