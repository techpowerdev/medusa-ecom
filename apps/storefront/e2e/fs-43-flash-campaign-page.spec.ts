import { APIRequestContext, Locator, Page } from "@playwright/test"

import { FLASH_ITEM_QUOTA_FULL_TEXT } from "../src/lib/util/flash-sale"
import { deleteAllThenExpectOk, expectNoneLeft } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, placeOrder, publishableKey } from "./support/medusa"
import { THAI } from "./support/thai-text"

// FS-43 (spec 03 กฎข้อ 50–52, AC-218, AC-219): หน้า "ดูทั้งหมด" /<cc>/flash-sales/<campaign_id>
// แคมเปญ F ครอบ collection C (14 สินค้า) ผ่าน rule `items.product.collection_id in [C]`; สินค้า Y อยู่นอก C
// ข้อมูลแคมเปญมาจาก `listActiveFlashCampaigns` (Data Cache 60 วินาที — ADR-017) → แคมเปญใหม่/sold_out เห็นภายใน 90 วินาที (reload)
// สร้างข้อมูลผ่าน admin API และปิดแคมเปญ/ลบสินค้า/collection ใน afterAll (กฎข้อ 23b); หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r56", taskId: "FS-43" } })
test.describe.configure({ mode: "serial" })

const PRICE = 1000
const IN_C = 14
const FRESH_WITHIN_MS = 90_000

let admin: Headers
let pk: string
let run: string
let collectionId: string
let campaignF: string
let campaignNe: string
let productY: string
const productsInC: string[] = []
const campaigns: string[] = []
const extraProducts: string[] = []
// order ของแคมเปญ sold out — ยกเลิกก่อนลบสินค้า (คืน reservation)
const orders: string[] = []

async function createProduct(request: APIRequestContext, tag: string, collection_id?: string) {
  const get = (path: string) => request.get(`${BACKEND_URL}${path}`, { headers: admin })
  const { sales_channels } = await ok(await get("/admin/sales-channels?limit=1"), "sales channel")
  const { shipping_profiles } = await ok(await get("/admin/shipping-profiles?type=default"), "shipping profile")
  const { product } = await ok(
    await request.post(`${BACKEND_URL}/admin/products`, {
      headers: admin,
      data: {
        title: `E2E FS43 ${tag} ${run}`,
        handle: `e2e-fs43-${tag.toLowerCase()}-${run}`,
        status: "published",
        collection_id,
        shipping_profile_id: shipping_profiles[0].id,
        sales_channels: [{ id: sales_channels[0].id }],
        options: [{ title: "Size", values: ["M"] }],
        variants: [
          { title: "M", sku: `FS43-${tag}-${run}`, options: { Size: "M" }, manage_inventory: false, prices: [{ currency_code: "thb", amount: PRICE }] },
        ],
      },
    }),
    "create product"
  )
  return product.id as string
}

test.beforeAll(async ({ request }) => {
  test.setTimeout(180_000)
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
  run = `${Date.now()}`
  const { collection } = await ok(
    await request.post(`${BACKEND_URL}/admin/collections`, {
      headers: admin,
      data: { title: `FS-43 ${run}`, handle: `e2e-fs43-${run}` },
    }),
    "collection"
  )
  collectionId = collection.id
  for (let i = 0; i < IN_C; i++) {
    productsInC.push(await createProduct(request, `C${i}`, collectionId))
  }
  productY = await createProduct(request, "Y")
  campaignF = await createFlashCampaign(request, admin, "FS43F", "", { show_countdown: true }, [
    { attribute: "items.product.collection_id", operator: "in", values: [collectionId] },
  ])
  campaigns.push(campaignF)
  // rule `ne` → แปลงไม่ได้ (กฎข้อ 48c) ได้ 0 ชิ้น; คู่กับ `in [Y]` ให้ Medusa ลดราคาแค่ Y ไม่กระทบสินค้าของ suite อื่น
  campaignNe = await createFlashCampaign(request, admin, "FS43NE", "", { show_countdown: true }, [
    { attribute: "items.product.id", operator: "in", values: [productY] },
    { attribute: "items.product.collection_id", operator: "ne", values: [collectionId] },
  ])
  campaigns.push(campaignNe)
})

test.afterAll(async ({ request }) => {
  for (const id of campaigns) {
    await endFlashCampaign(request, admin, id)
  }
  await deleteAllThenExpectOk(request, admin, [
    ...orders.map((id) => `POST /admin/orders/${id}/cancel`),
    ...[...productsInC, productY, ...extraProducts].filter(Boolean).map((id) => `/admin/products/${id}`),
    collectionId && `/admin/collections/${collectionId}`,
  ])
  await expectNoneLeft(request, admin, run, "e2e-fs43-")
})

/** เปิดหน้าแล้ว reload จนกว่า `testId` จะแสดง (cache ของรายการแคมเปญ ≤ 90 วินาที — กฎข้อ 51) */
async function openUntilVisible(page: Page, path: string, testId: string) {
  await expect(async () => {
    await page.goto(path)
    await expect(page.getByTestId(testId)).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: FRESH_WITHIN_MS + 30_000, intervals: [5_000] })
}

const amount = async (el: Locator) => Number((await el.innerText()).replace(/[^\d.]/g, ""))

test("AC-218: หน้า ดูทั้งหมด ของแคมเปญ F — หัวหน้า, 12 การ์ดต่อหน้า, หน้า 2 มี 2 การ์ด, ราคา flash, ไม่มีสินค้านอก F", async ({ page, evidence }) => {
  test.setTimeout(240_000)
  const path = `/${CC}/flash-sales/${campaignF}`
  await openUntilVisible(page, path, "flash-campaign-page-title")

  await expect(page.getByTestId("flash-campaign-page-title")).toHaveText(new RegExp(`^FS43F \\d+$`))
  await expect(page.getByTestId("flash-campaign-page-title")).toHaveJSProperty("tagName", "H1")
  await expect(page.getByTestId("flash-campaign-page-header")).toHaveText(THAI)
  await expect(page.getByTestId("flash-campaign-page-countdown")).toHaveText(/\d+:\d{2}:\d{2}/)

  const list = page.getByTestId("products-list")
  await expect(list.getByTestId("product-wrapper")).toHaveCount(12)
  await expect(page.getByTestId("product-pagination")).toBeVisible()
  await expect(page.locator(`a[href$="/products/e2e-fs43-y-${run}"]`)).toHaveCount(0)

  const first = list.getByTestId("product-wrapper").first()
  await expect(first.getByTestId("flash-price")).toBeVisible({ timeout: 15_000 })
  expect(await amount(first.getByTestId("flash-price")), "ราคา flash ต่ำกว่าราคาปกติ").toBeLessThan(
    await amount(first.getByTestId("flash-original-price"))
  )
  await evidence("01-flash-campaign-page-1")

  await page.goto(`${path}?page=2`)
  await expect(page.getByTestId("products-list").getByTestId("product-wrapper")).toHaveCount(2)
  await expect(page.locator(`a[href$="/products/e2e-fs43-y-${run}"]`)).toHaveCount(0)
  await evidence("02-flash-campaign-page-2")
})

test("AC-219 a: แคมเปญที่ไม่มี/หมดเวลา → แคมเปญนี้สิ้นสุดแล้ว + ลิงก์ร้านค้า + noindex ไม่มี products-list", async ({ page, request, evidence }) => {
  test.setTimeout(120_000)
  const ended = await createFlashCampaign(request, admin, "FS43END", "", {}, [
    { attribute: "items.product.id", operator: "in", values: [productY] },
  ])
  campaigns.push(ended)
  await endFlashCampaign(request, admin, ended)

  for (const id of ["procamp_fs43_not_exists", ended]) {
    const res = await page.goto(`/${CC}/flash-sales/${id}`)
    expect(res?.status(), "HTTP 200").toBe(200)
    await expect(page.getByTestId("flash-campaign-page-ended")).toHaveText(THAI)
    await expect(page.getByTestId("flash-campaign-page-store-link")).toHaveAttribute("href", new RegExp(`/${CC}/store$`))
    await expect(page.getByTestId("products-list")).toHaveCount(0)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
  }
  await evidence("03-flash-campaign-page-ended")
})

test("AC-219 b: แคมเปญ active ที่ rule ne (0 ชิ้น) → flash-campaign-page-empty ไม่แสดงสินค้าทั้งร้าน", async ({ page }) => {
  test.setTimeout(180_000)
  await openUntilVisible(page, `/${CC}/flash-sales/${campaignNe}`, "flash-campaign-page-empty")
  await expect(page.getByTestId("flash-campaign-page-empty")).toHaveText(THAI)
  await expect(page.getByTestId("flash-campaign-page-store-link")).toHaveAttribute("href", new RegExp(`/${CC}/store$`))
  await expect(page.getByTestId("products-list")).toHaveCount(0)
  await expect(page.getByTestId("product-wrapper")).toHaveCount(0)
})

/** computed color ของ element เทียบกับ element ทดสอบที่มี class ของ theme (วิธีเดียวกับ FS-41) */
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
    return { color: getComputedStyle(node).color, primary: probe("text-primary"), muted: probe("text-muted-foreground") }
  })
}

// FS-N5 (spec 03 กฎข้อ 57c, d, f — AC-605 (2)): ผลเต็ม (contrast/opacity/คลิกเข้า PDP) อยู่ใน e2e/fs-n5-campaign-quota-full.spec.ts
test("AC-219 c (กฎข้อ 57): แคมเปญ total_cap 1 ขายครบ → ไม่มีป้ายระดับแคมเปญ, การ์ดราคาแฟลชสี muted + สิทธิ์หมดแล้ว", async ({ page, request, evidence }) => {
  test.setTimeout(240_000)
  const { productId, variantId } = await createFlashProduct(request, admin, "FS43SO", 100)
  extraProducts.push(productId)
  const campaignId = await createFlashCampaign(request, admin, "FS43SO", productId, { total_cap: 1 })
  campaigns.push(campaignId)
  const order = await placeOrder(request, pk, await createCustomer(request, pk), { variant: variantId, quantity: 1 })
  orders.push(order.id)

  // ป้ายระดับแคมเปญไม่มีแล้ว — รอจนการ์ดได้ข้อมูลสิทธิ์หมด (Data Cache ≤ 90 วินาที)
  await expect(async () => {
    await page.goto(`/${CC}/flash-sales/${campaignId}`)
    await expect(page.getByTestId("products-list").locator('[data-quota-full="true"]')).toHaveCount(1, { timeout: 2_000 })
  }).toPass({ timeout: FRESH_WITHIN_MS + 30_000, intervals: [5_000] })
  await expect(page.getByTestId("flash-campaign-page-sold-out")).toHaveCount(0)
  const card = page.getByTestId("products-list").getByTestId("product-wrapper")
  await expect(card).toHaveCount(1)
  await expect(card.getByTestId("flash-campaign-item-quota-full")).toHaveText(FLASH_ITEM_QUOTA_FULL_TEXT)
  await expect(card.getByTestId("flash-original-price")).toBeVisible()
  const c = await colors(card.getByTestId("flash-price"))
  expect(c.primary, "element ทดสอบได้สีจริง").not.toBe(c.muted)
  expect(c.color, "ราคาแฟลชสี muted").toBe(c.muted)
  await evidence("04-flash-campaign-page-sold-out")
})
