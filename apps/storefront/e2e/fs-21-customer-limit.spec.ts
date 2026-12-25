import { APIResponse, Page } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import { FLASH_LIMIT_USED_TEXT, flashQtySplitText } from "../src/lib/util/flash-sale"
import { PDP_QUANTITY_OPTIONS } from "../src/lib/util/pending-add-to-cart"
import { chooseOption, selectOptions } from "./support/select"
import {
  STOREFRONT_COUNTRY as CC,
  Headers,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  placeOrder,
  publishableKey,
  signInAs,
} from "./support/medusa"

// FS-21 (spec 03 กฎข้อ 26, AC-28): จำกัดจำนวนตามสิทธิ์ flash ต่อคนที่เหลือ + เตือนก่อนจ่าย (ลูกค้า login เจ้าของ cart)
// (a) limit 1 ยังไม่เคยซื้อ → flash-customer-limit; (FS-33) ตัวเลือกจำนวนไม่ถูกจำกัด เลือก 2 → flash-qty-split
// (b) (FS-33 — AC-40 a แทน) ซื้อครบแล้ว → add-product-button กดได้ + flash-customer-limit-reached (ราคาปกติ)
// (c) (FS-34 — AC-41 c แทน) cart มี line flash qty 2 → แถวแยก flash × 1 / ปกติ × 1 ไม่มีคำเตือน และขั้น review ปุ่มกดได้
// สร้างสินค้า/แคมเปญเฉพาะของ test นี้และปิดแคมเปญเมื่อจบ; หา element ด้วย data-testid เท่านั้น (ADR-014)
test.use({ evidenceTarget: { feature: "flash-sale", taskId: "FS-21" } })
test.describe.configure({ mode: "serial" })

const THAI = /[฀-๿]/
const MANUAL = "pp_system_default"

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- payload ของ admin API ใน e2e
const ok = async (res: APIResponse, what: string): Promise<any> => {
  expect(res.status(), `${what}: ${await res.text()}`).toBe(200)
  return res.json()
}

let admin: Headers
let pk: string
let handle: string
let variantId: string
let campaignId: string

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
  const get = async (path: string) => ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), path)
  const post = async (path: string, data: object) =>
    ok(await request.post(`${BACKEND_URL}${path}`, { headers: admin, data }), path)
  const run = `${Date.now()}`

  const { sales_channels } = await get("/admin/sales-channels?limit=1")
  const { shipping_profiles } = await get("/admin/shipping-profiles?type=default")
  const { stock_locations } = await get("/admin/stock-locations?limit=1")

  handle = `e2e-fs21-${run}`
  const { product } = await post("/admin/products?fields=id,*variants,*variants.inventory_items", {
    title: `E2E FS21 ${run}`,
    handle,
    status: "published",
    shipping_profile_id: shipping_profiles[0].id,
    sales_channels: [{ id: sales_channels[0].id }],
    options: [{ title: "Size", values: ["M"] }],
    variants: [
      {
        title: "M",
        sku: `FS21-${run}`,
        options: { Size: "M" },
        manage_inventory: true,
        prices: [{ currency_code: "thb", amount: 1000 }],
      },
    ],
  })
  variantId = product.variants[0].id
  await post(
    `/admin/inventory-items/${product.variants[0].inventory_items[0].inventory_item_id}/location-levels`,
    { location_id: stock_locations[0].id, stocked_quantity: 100 }
  )

  const { campaign } = await post("/admin/campaigns", {
    name: `FS-21 ${run}`,
    campaign_identifier: `fs21-${run}`,
    starts_at: new Date(Date.now() - 60 * 60_000).toISOString(),
    ends_at: new Date(Date.now() + 60 * 60_000).toISOString(),
  })
  campaignId = campaign.id
  await post("/admin/promotions", {
    code: `FS21-FLASH-${run}`,
    type: "standard",
    status: "active",
    is_automatic: true,
    campaign_id: campaignId,
    application_method: {
      type: "percentage",
      target_type: "items",
      allocation: "across",
      value: 20,
      target_rules: [{ attribute: "items.product.id", operator: "in", values: [product.id] }],
    },
  })
  await post(`/admin/flash-sales/${campaignId}/config`, { per_customer_limit: 1, show_remaining: false })
})

test.afterAll(async ({ request }) => {
  if (campaignId) {
    await ok(
      await request.post(`${BACKEND_URL}/admin/campaigns/${campaignId}`, {
        headers: admin,
        data: { ends_at: new Date(Date.now() - 60_000).toISOString() },
      }),
      "end campaign"
    )
  }
})

/** ขั้น payment → เลือก manual → ขั้น review (ปุ่ม submit-order-button แสดง) */
async function toReview(page: Page) {
  await page.goto(`/${CC}/checkout?step=payment`)
  await page.getByTestId(`payment-option-${MANUAL}`).click()
  const submit = page.getByTestId("submit-payment-button")
  await expect(submit).toBeEnabled()
  await submit.click()
  await expect(page).toHaveURL(/step=review/)
  await expect(page.getByTestId("submit-order-button")).toBeVisible()
}

// FS-33 (spec 03 กฎข้อ 38a, c): ตัวเลือกจำนวนไม่ถูกจำกัดด้วยสิทธิ์ flash แล้ว — เลือกเกินสิทธิ์ → flash-qty-split แทน
test("AC-28 (a) + AC-40 (c): limit 1 ยังไม่เคยซื้อ → เห็น flash-customer-limit, ตัวเลือกจำนวนครบ, เลือก 2 → flash-qty-split และปุ่มกดได้", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  await signInAs(context, baseURL!, await createCustomer(request, pk))

  await step("PDP: ข้อความจำกัดต่อคนภาษาไทย + ตัวเลือกจำนวนเท่าเดิมของ PDP + ปุ่มกดได้", async () => {
    await page.goto(`/${CC}/products/${handle}`)
    const limit = page.getByTestId("flash-customer-limit")
    await expect(limit).toBeVisible()
    await expect(limit).toHaveText(THAI)
    await expect(limit).toContainText("1")
    expect((await selectOptions(page.getByTestId("product-quantity-select"))).options).toHaveLength(PDP_QUANTITY_OPTIONS.length)
    await expect(page.getByTestId("flash-customer-limit-reached")).toHaveCount(0)
    await expect(page.getByTestId("add-product-button")).toBeEnabled()
    await evidence("01-pdp-customer-limit")
  })

  await step("เลือก 2 → flash-qty-split (ราคาแฟลชเซล 1 ชิ้น อีก 1 ชิ้นราคาปกติ) และปุ่มกดได้", async () => {
    await chooseOption(page.getByTestId("product-quantity-select"), "2")
    await expect(page.getByTestId("flash-qty-split")).toHaveText(flashQtySplitText({ flash: 1, regular: 1 }))
    await expect(page.getByTestId("add-product-button")).toBeEnabled()
  })
})

// FS-33 (spec 03 กฎข้อ 38a, b — AC-40 a แทน AC-28 b): ใช้สิทธิ์ครบ → ซื้อได้ราคาปกติ
test("AC-40 (a) แทน AC-28 (b): ซื้อครบสิทธิ์แล้ว → add-product-button กดได้ + flash-customer-limit-reached ราคาปกติ", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const customer = await createCustomer(request, pk)
  await placeOrder(request, pk, customer, { variant: variantId, quantity: 1 })
  await signInAs(context, baseURL!, customer)

  await step("PDP: ข้อความใช้สิทธิ์ครบภาษาไทย ไม่มีราคา flash และปุ่มเพิ่มลงตะกร้ากดได้", async () => {
    await page.goto(`/${CC}/products/${handle}`)
    const reached = page.getByTestId("flash-customer-limit-reached")
    await expect(reached).toBeVisible()
    await expect(reached).toHaveText(THAI)
    await expect(reached).toHaveText(FLASH_LIMIT_USED_TEXT)
    await expect(page.getByTestId("flash-customer-limit")).toContainText("0")
    await expect(page.getByTestId("product-container").getByTestId("flash-price")).toHaveCount(0)
    await expect(page.getByTestId("add-product-button")).toBeEnabled()
    await evidence("02-pdp-customer-limit-reached")
  })
})

// FS-34 (spec 03 กฎข้อ 39, AC-41 c แทน AC-28 c): เกินสิทธิ์ไม่เตือน/ไม่ปิดปุ่มแล้ว — ส่วนเกินคิดราคาปกติ แถวแยกสองบรรทัด
test("AC-41 (c) แทน AC-28 (c): cart มี line flash qty 2 ขณะ limit 1 → แถวแยก flash × 1 / ปกติ × 1 ไม่มีคำเตือน และ review สั่งซื้อได้", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)
  const cartId = await cartReadyForPayment(request, pk, customer, { variant: variantId, quantity: 2 })
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])

  await step("/th/cart: ไม่มี cart-flash-exceeds-customer-limit; แถวมีบรรทัดราคาแฟลชเซล × 1 และราคาปกติ × 1", async () => {
    await page.goto(`/${CC}/cart`)
    const row = page.getByTestId("product-row")
    await expect(row.getByTestId("product-unit-price-flash")).toHaveAttribute("data-quantity", "1")
    await expect(row.getByTestId("product-unit-price-regular")).toHaveAttribute("data-quantity", "1")
    await expect(row.getByTestId("product-unit-price-flash")).toHaveText(THAI)
    await expect(page.getByTestId("cart-flash-exceeds-customer-limit")).toHaveCount(0)
    await evidence("03-cart-split-row")
  })

  await step("ขั้น review: ไม่มี review-flash-exceeds-customer-limit และ submit-order-button กดได้", async () => {
    await toReview(page)
    await expect(page.getByTestId("review-flash-exceeds-customer-limit")).toHaveCount(0)
    await expect(page.getByTestId("submit-order-button")).toBeEnabled()
  })
})
