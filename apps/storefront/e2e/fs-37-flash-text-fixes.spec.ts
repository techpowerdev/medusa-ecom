import { APIRequestContext, BrowserContext, Locator, Page } from "@playwright/test"

import { FLASH_LIMIT_USED_TEXT, FLASH_SOLD_OUT_TEXT, flashNoRightsText } from "../src/lib/util/flash-sale"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import {
  STOREFRONT_COUNTRY as CC,
  Headers,
  adminHeaders,
  cartReadyForPayment,
  completeCart,
  createCustomer,
  ok,
  placeOrder,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { THAI } from "./support/thai-text"

// FS-37 (spec 03 กฎข้อ 42, AC-44 e2e): (a) สต็อก inventory หมด + cap ครบ/ใช้สิทธิ์ครบ → ไม่มี "…ราคาปกติ" (คู่กับสินค้าหมดเดิม)
// (c) ป้าย "ราคาแฟลชเซล"/"ราคาปกติ" ของแถวแยกไม่ตัดบรรทัด (dropdown 1280, รายละเอียดคำสั่งซื้อ 390/375) และหน้าไม่ล้นแนวนอน
// (d) flash-sold-out / flash-customer-limit-reached ไม่ใช่สี destructive (เทียบ computed color กับ element ทดสอบของ theme)
// สินค้า/แคมเปญเฉพาะของแต่ละ test ปิดแคมเปญเมื่อจบ; หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r52", taskId: "FS-37" } })

let admin: Headers
let pk: string

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
})

async function flashProduct(request: APIRequestContext, tag: string, stock: number, config: Record<string, unknown>) {
  const { productId, variantId } = await createFlashProduct(request, admin, tag, stock)
  const campaignId = await createFlashCampaign(request, admin, tag, productId, config)
  const { product } = await ok(await request.get(`${BACKEND_URL}/admin/products/${productId}?fields=handle`, { headers: admin }), "product")
  return { productId, variantId, campaignId, handle: product.handle as string }
}

async function loginCustomer(context: BrowserContext, request: APIRequestContext, baseURL: string) {
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL, customer)
  return customer
}

/** computed color ของ element เทียบกับ element ทดสอบที่มี class ของ theme (`text-destructive`, `text-muted-foreground`) */
async function colors(el: Locator) {
  return el.evaluate((node) => {
    const probe = (cls: string) => {
      const span = document.createElement("span")
      span.className = cls
      document.body.appendChild(span)
      const color = getComputedStyle(span).color
      span.remove()
      return color
    }
    return { color: getComputedStyle(node).color, destructive: probe("text-destructive"), muted: probe("text-muted-foreground") }
  })
}

async function expectNotDestructive(el: Locator, what: string) {
  const c = await colors(el)
  expect(c.destructive, "element ทดสอบได้สีจริง").not.toBe(c.muted)
  expect(c.color, `${what} ไม่ใช่สี destructive`).not.toBe(c.destructive)
  expect(c.color, `${what} สี muted ของ theme`).toBe(c.muted)
}

async function expectOutOfStock(page: Page) {
  await expect(page.getByTestId("product-availability")).toHaveText("สินค้าหมด")
  await expect(page.getByTestId("add-product-button")).toBeDisabled()
}

test("(a) สต็อกหมด + cap ครบ → flash-sold-out ไม่มี 'สั่งซื้อได้ในราคาปกติ' คู่กับสินค้าหมด", async ({ page, context, request, baseURL, evidence }) => {
  test.setTimeout(150_000)
  const p = await flashProduct(request, "FS37A", 1, { total_cap: 1 })
  try {
    await placeOrder(request, pk, await createCustomer(request, pk), { variant: p.variantId, quantity: 1 })
    await loginCustomer(context, request, baseURL!)
    await page.goto(`/${CC}/products/${p.handle}`)
    const soldOut = page.getByTestId("flash-sold-out")
    await expect(soldOut).toHaveText(flashNoRightsText("sold_out", false))
    await expect(soldOut).toHaveText(THAI)
    await expect(soldOut).not.toContainText("ราคาปกติ")
    expect(flashNoRightsText("sold_out", false)).not.toBe(FLASH_SOLD_OUT_TEXT)
    await expectOutOfStock(page)
    await evidence("01-pdp-cap-and-stock-out")
  } finally {
    await endFlashCampaign(request, admin, p.campaignId)
  }
})

test("(a) สต็อกหมด + ใช้สิทธิ์ครบ → flash-customer-limit-reached ไม่มีคำว่าราคาปกติ", async ({ page, context, request, baseURL }) => {
  test.setTimeout(150_000)
  const p = await flashProduct(request, "FS37U", 1, { per_customer_limit: 1 })
  try {
    const customer = await loginCustomer(context, request, baseURL!)
    await placeOrder(request, pk, customer, { variant: p.variantId, quantity: 1 })
    await page.goto(`/${CC}/products/${p.handle}`)
    const reached = page.getByTestId("flash-customer-limit-reached")
    await expect(reached).toHaveText(flashNoRightsText("used", false))
    await expect(reached).not.toContainText("ราคาปกติ")
    expect(flashNoRightsText("used", false)).not.toBe(FLASH_LIMIT_USED_TEXT)
    await expectOutOfStock(page)
  } finally {
    await endFlashCampaign(request, admin, p.campaignId)
  }
})

test("(d) สต็อกมี: flash-sold-out และ flash-customer-limit-reached เป็นสี muted ไม่ใช่ destructive (ข้อความเดิม)", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  test.setTimeout(180_000)
  const cap = await flashProduct(request, "FS37C", 100, { total_cap: 1 })
  const limit = await flashProduct(request, "FS37L", 100, { per_customer_limit: 1 })
  try {
    await placeOrder(request, pk, await createCustomer(request, pk), { variant: cap.variantId, quantity: 1 })
    const customer = await loginCustomer(context, request, baseURL!)
    await placeOrder(request, pk, customer, { variant: limit.variantId, quantity: 1 })

    await page.goto(`/${CC}/products/${cap.handle}`)
    const soldOut = page.getByTestId("flash-sold-out")
    await expect(soldOut).toHaveText(FLASH_SOLD_OUT_TEXT)
    await expectNotDestructive(soldOut, "flash-sold-out")
    await expect(page.getByTestId("add-product-button")).toBeEnabled()

    await page.goto(`/${CC}/products/${limit.handle}`)
    const reached = page.getByTestId("flash-customer-limit-reached")
    await expect(reached).toHaveText(FLASH_LIMIT_USED_TEXT)
    await expectNotDestructive(reached, "flash-customer-limit-reached")
    await expect(page.getByTestId("add-product-button")).toBeEnabled()
  } finally {
    await endFlashCampaign(request, admin, cap.campaignId)
    await endFlashCampaign(request, admin, limit.campaignId)
  }
})

/** ป้ายของสองบรรทัดย่อย (span แรกของ `product-unit-price-flash`/`-regular`) อยู่บรรทัดเดียว */
async function expectLabelsOneLine(row: Locator, what: string) {
  for (const id of ["product-unit-price-flash", "product-unit-price-regular"]) {
    const label = row.getByTestId(id).locator("span").first()
    await expect(label).toHaveText(THAI)
    // span เป็น flex item (block) — getClientRects ของ element ได้กล่องเดียวเสมอ จึงนับบรรทัดจาก Range ของข้อความ + ความสูงเทียบ line-height
    const lines = await label.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)))
      return { rects: tops.size, height: el.getBoundingClientRect().height, lineHeight: parseFloat(getComputedStyle(el).lineHeight) }
    })
    expect(lines.rects, `${what}: ป้ายของ ${id} ไม่ตัดบรรทัด (Range)`).toBe(1)
    expect(lines.height, `${what}: ป้ายของ ${id} สูงหนึ่งบรรทัด`).toBeLessThanOrEqual(lines.lineHeight + 1)
  }
}

/** AC-38 (b): แคมเปญ −20% limit 2 ลูกค้าซื้อไปแล้ว 1 → cart qty 3 (allocation 1) */
async function splitCart(context: BrowserContext, request: APIRequestContext, baseURL: string, tag: string) {
  const { productId, variantId } = await createFlashProduct(request, admin, tag, 100)
  const campaignId = await createFlashCampaign(request, admin, tag, productId, { per_customer_limit: 2 })
  const customer = await createCustomer(request, pk)
  await placeOrder(request, pk, customer, { variant: variantId, quantity: 1 })
  await signInAs(context, baseURL, customer)
  const cartId = await cartReadyForPayment(request, pk, customer, { variant: variantId, quantity: 3 })
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
  return { customer, cartId, campaignId }
}

test("(c) 1280: dropdown ตะกร้า — ป้ายของแถวแยกไม่ตัดบรรทัด", async ({ page, context, request, baseURL, evidence }) => {
  test.setTimeout(150_000)
  // ชื่อสินค้ายาวพอให้คอลัมน์ราคาถูกบีบ (แบบที่ qa พบ — ชื่อ "E2E QAR52L1280 <เลข>")
  const { campaignId } = await splitCart(context, request, baseURL!, "FS37DROPDOWN1280")
  try {
    await page.goto(`/${CC}/store`)
    await page.getByTestId("nav-cart-link").hover()
    const dropdown = page.getByTestId("nav-cart-dropdown")
    await expect(dropdown.getByTestId("product-unit-price-flash")).toBeVisible()
    await expectLabelsOneLine(dropdown.getByTestId("cart-item"), "dropdown 1280")
    await evidence("02-dropdown-label-one-line")
  } finally {
    await endFlashCampaign(request, admin, campaignId)
  }
})

for (const viewport of [
  { width: 390, height: 844 },
  { width: 375, height: 812 },
]) {
  test(`(c) ${viewport.width}px: รายละเอียดคำสั่งซื้อ — ป้ายไม่ตัดบรรทัด ไม่ล้นแนวนอน`, async ({ page, context, request, baseURL, evidence }) => {
    test.setTimeout(150_000)
    await page.setViewportSize(viewport)
    const { customer, cartId, campaignId } = await splitCart(context, request, baseURL!, `FS37ORDERS${viewport.width}`)
    try {
      const order = await completeCart(request, pk, customer, cartId)
      await page.goto(`/${CC}/account/orders/details/${order.id}`)
      const row = page.getByTestId("order-details-container").getByTestId("product-row")
      await expect(row.getByTestId("product-unit-price-flash")).toBeVisible()
      await expectLabelsOneLine(row, `order details ${viewport.width}`)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
      if (viewport.width === 390) await evidence("03-order-details-label-one-line")
    } finally {
      await endFlashCampaign(request, admin, campaignId)
    }
  })
}
