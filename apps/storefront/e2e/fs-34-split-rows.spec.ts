import { APIRequestContext, BrowserContext, Locator, Page } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import {
  STOREFRONT_COUNTRY as CC,
  Customer,
  Headers,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  placeOrder,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { isCartIdActionBody, isServerAction } from "./support/server-action"
import { continueToReview } from "./support/stripe"
import { THAI } from "./support/thai-text"

// FS-34 (spec 03 กฎข้อ 39, AC-41 e2e): ข้อมูลจริงจาก backend แบบ AC-38 (b) — limit 2 ใช้แล้ว 1 แล้วสั่ง 3
// → แถวเดียวสองบรรทัดย่อย "ราคาแฟลชเซล ฿F × 1 / ราคาปกติ ฿P × 2" ใน /cart, preview ขั้น review, dropdown, order-completed, รายละเอียดคำสั่งซื้อ
// Σ ราคาต่อชิ้น × จำนวน = cart-subtotal (±0.01); ไม่มีคำเตือน/ด่านเกินสิทธิ์ (กฎข้อ 39d); route allocation ล้ม → แถวแบบเดิม
// สินค้า/แคมเปญเฉพาะของแต่ละ test ปิดแคมเปญเมื่อจบ; หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r52", taskId: "FS-34" } })

const MANUAL = "pp_system_default"

let admin: Headers
let pk: string

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
})

type Ctx = { customer: Customer; store: Headers; cartId: string }

/** AC-38 (b): แคมเปญ −20% `per_customer_limit=2`, ลูกค้าซื้อไปแล้ว 1 ชิ้น → cart ใหม่ qty 3 (allocation 1) พร้อมจ่าย */
async function splitCart(context: BrowserContext, request: APIRequestContext, baseURL: string, tag: string) {
  const { productId, variantId } = await createFlashProduct(request, admin, tag, 100)
  const campaignId = await createFlashCampaign(request, admin, tag, productId, { per_customer_limit: 2 })
  const customer = await createCustomer(request, pk)
  const store = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  await placeOrder(request, pk, customer, { variant: variantId, quantity: 1 })
  await signInAs(context, baseURL, customer)
  const cartId = await cartReadyForPayment(request, pk, customer, { variant: variantId, quantity: 3 })
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
  const { lines } = await ok(
    await request.get(`${BACKEND_URL}/store/customers/me/flash-sales/allocations?cart_id=${cartId}`, { headers: store }),
    "allocations"
  )
  expect(lines.map((l: { flash_units: number; quantity: number }) => [l.flash_units, l.quantity])).toEqual([[1, 3]])
  return { ctx: { customer, store, cartId } as Ctx, campaignId }
}

const dataValue = async (el: Locator) => Number(await el.getAttribute("data-value"))

/** แถวแยก: flash × 1 + ปกติ × 2 ป้ายไทย, ราคาขีดฆ่าในบรรทัด flash เท่านั้น — คืน Σ ราคาต่อชิ้น × จำนวน */
async function expectSplitRow(row: Locator) {
  const flash = row.getByTestId("product-unit-price-flash")
  const regular = row.getByTestId("product-unit-price-regular")
  await expect(flash).toBeVisible()
  await expect(regular).toBeVisible()
  await expect(flash).toHaveAttribute("data-quantity", "1")
  await expect(regular).toHaveAttribute("data-quantity", "2")
  await expect(flash).toHaveText(THAI)
  await expect(regular).toHaveText(THAI)
  await expect(flash).toContainText("× 1")
  await expect(regular).toContainText("× 2")
  await expect(row.getByTestId("product-unit-original-price")).toHaveCount(1)
  await expect(flash.getByTestId("product-unit-original-price")).toHaveCount(1)
  await expect(row.getByTestId("product-unit-price")).toHaveCount(0)
  return (await dataValue(flash)) * 1 + (await dataValue(regular)) * 2
}

async function expectSumEqualsSubtotal(sum: number, subtotal: Locator, what: string) {
  const value = await dataValue(subtotal)
  expect(Math.abs(sum - value), `${what}: Σ ${sum} = cart-subtotal ${value}`).toBeLessThanOrEqual(0.01)
}

/** server action `getCartFlashAllocations(cartId)` ของ dropdown (body = `["<cart id>"]`) */
const countAllocationActions = (page: Page, cartId: string) => {
  const seen = { count: 0 }
  page.on("request", (r) => {
    if (isServerAction(r, (body) => isCartIdActionBody(body, cartId))) seen.count++
  })
  return seen
}

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 375, height: 812 },
]) {
  test(`(a)(b)(c) ${viewport.width}px: /cart, preview ขั้น review, order-completed และรายละเอียดคำสั่งซื้อ แสดงแถวแยก; สั่งซื้อได้เมื่อเกินสิทธิ์`, async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    test.setTimeout(180_000)
    await page.setViewportSize(viewport)
    const { campaignId } = await splitCart(context, request, baseURL!, `FS34A${viewport.width}`)
    try {
      await step("/th/cart: แถวแยก Σ = cart-subtotal; ไม่มี cart-flash-exceeds-customer-limit", async () => {
        await page.goto(`/${CC}/cart`)
        const sum = await expectSplitRow(page.getByTestId("cart-container").getByTestId("product-row"))
        await expectSumEqualsSubtotal(sum, page.getByTestId("cart-totals").getByTestId("cart-subtotal"), "/cart")
        await expect(page.getByTestId("cart-flash-exceeds-customer-limit")).toHaveCount(0)
        await expect(page.getByTestId("cart-flash-exceeds-remaining")).toHaveCount(0)
        if (viewport.width === 1280) await evidence("01-cart-split-row")
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
      })

      await step("ขั้น review: preview แถวแยก, ไม่มี review-flash-exceeds-customer-limit, submit-order-button กดได้", async () => {
        await page.goto(`/${CC}/checkout?step=payment`)
        await page.getByTestId(`payment-option-${MANUAL}`).click()
        await continueToReview(page)
        const sum = await expectSplitRow(page.getByTestId("items-table").getByTestId("product-row"))
        await expectSumEqualsSubtotal(sum, page.getByTestId("cart-totals").getByTestId("cart-subtotal"), "preview")
        await expect(page.getByTestId("review-flash-exceeds-customer-limit")).toHaveCount(0)
        await expect(page.getByTestId("submit-order-button")).toBeEnabled()
        if (viewport.width === 1280) await evidence("02-review-preview-split-row")
      })

      let orderId = ""
      await step("สั่งซื้อ → order-completed แสดงสองบรรทัดเดียวกัน", async () => {
        await page.getByTestId("submit-order-button").click()
        const container = page.getByTestId("order-complete-container")
        await expect(container).toBeVisible({ timeout: 30_000 })
        orderId = page.url().match(/\/order\/([^/]+)\/confirmed/)![1]
        const sum = await expectSplitRow(container.getByTestId("product-row"))
        await expectSumEqualsSubtotal(sum, page.getByTestId("cart-totals").getByTestId("cart-subtotal"), "order-completed")
        if (viewport.width === 1280) await evidence("03-order-completed-split-row")
      })

      await step("/th/account/orders/details/<id> แสดงสองบรรทัดเดียวกัน", async () => {
        await page.goto(`/${CC}/account/orders/details/${orderId}`)
        const sum = await expectSplitRow(page.getByTestId("order-details-container").getByTestId("product-row"))
        await expectSumEqualsSubtotal(sum, page.getByTestId("cart-totals").getByTestId("cart-subtotal"), "order details")
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
      })
    } finally {
      await endFlashCampaign(request, admin, campaignId)
    }
  })
}

// dropdown ตะกร้า (`nav-cart-dropdown`) เป็น `hidden small:block` — ต่ำกว่า small ไม่แสดง (ลิงก์ตะกร้าไป /cart) จึงตรวจที่ 1280
test("(e)(d) dropdown ตะกร้า: แถวแยก Σ = cart-subtotal ของ dropdown; route allocation ตอบ 500 → แถวแบบเดิมไม่ค้าง", async ({
  page,
  context,
  request,
  baseURL,
  evidence,
}) => {
  test.setTimeout(180_000)
  const { ctx, campaignId } = await splitCart(context, request, baseURL!, "FS34E")
  try {
    const actions = countAllocationActions(page, ctx.cartId)
    await page.goto(`/${CC}/store`)
    await page.getByTestId("nav-cart-link").hover()
    const dropdown = page.getByTestId("nav-cart-dropdown")
    await expect(dropdown).toBeVisible()
    const sum = await expectSplitRow(dropdown.getByTestId("cart-item"))
    await expectSumEqualsSubtotal(sum, dropdown.getByTestId("cart-subtotal"), "dropdown")
    await evidence("04-dropdown-split-row")
    expect(actions.count, "ขอ allocation ครั้งเดียวต่อการเปิด").toBe(1)

    // (d) server action ของ allocation ตอบ 500 (route mock) → แถวแบบกฎข้อ 159d เดิม
    await page.route("**/*", (route) =>
      isServerAction(route.request(), (body) => isCartIdActionBody(body, ctx.cartId))
        ? route.fulfill({ status: 500, body: "" })
        : route.fallback()
    )
    await page.reload()
    await page.getByTestId("nav-cart-link").hover()
    await expect(dropdown).toBeVisible()
    await expect(dropdown.getByTestId("cart-item").getByTestId("product-unit-price")).toBeVisible()
    await expect(dropdown.getByTestId("product-unit-price-flash")).toHaveCount(0)
    await expect(dropdown.getByTestId("cart-subtotal")).toBeVisible()
  } finally {
    await page.unroute("**/*")
    await endFlashCampaign(request, admin, campaignId)
  }
})

test("(e) dropdown ตะกร้าของ cart ที่ไม่มี flash → ไม่มี request ไป route allocation", async ({ page, context, request, baseURL }) => {
  test.setTimeout(120_000)
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)
  const cartId = await cartReadyForPayment(request, pk, customer, { quantity: 1 })
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])
  const actions = countAllocationActions(page, cartId)
  await page.goto(`/${CC}/store`)
  await page.getByTestId("nav-cart-link").hover()
  const dropdown = page.getByTestId("nav-cart-dropdown")
  await expect(dropdown.getByTestId("cart-item")).toHaveCount(1)
  await expect(dropdown.getByTestId("product-unit-price")).toBeVisible()
  // รอให้ effect ของการเปิดทำงานครบก่อนนับ (ถ้าจะยิง จะยิงทันทีหลังเปิด)
  await page.waitForTimeout(1_000)
  expect(actions.count).toBe(0)
})
