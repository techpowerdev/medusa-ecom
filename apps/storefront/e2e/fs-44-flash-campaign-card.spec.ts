import { APIRequestContext, Locator, Page } from "@playwright/test"

import { FLASH_ITEM_QUOTA_FULL_TEXT } from "../src/lib/util/flash-sale"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { type FlashTargetRule, createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import {
  STOREFRONT_COUNTRY as CC,
  Headers,
  adminHeaders,
  createCustomer,
  ok,
  placeOrder,
  publishableKey,
  variantOf,
} from "./support/medusa"
import { THAI } from "./support/thai-text"

// FS-44 (spec 03 กฎข้อ 49, 52, AC-220, AC-221): การ์ดแคมเปญ flash บนหน้าแรก — แถวสินค้า ≤ 4 ชิ้น (ลำดับของ route FS-42), ราคา flash ของแคมเปญ,
// "ดูทั้งหมด" เมื่อ > 4 ชิ้น, layout (เต็มแถว / 2×2 บนมือถือ); sold out → FS-N5 (กฎข้อ 57) ไม่มีป้ายระดับแคมเปญ ชิ้นแสดงราคาแฟลช + "สิทธิ์หมดแล้ว"
// หน้าแรก static (ISR 60 วินาที, ADR-017) → reload จนเห็นข้อมูลภายใน 90 วินาทีหลังสร้าง; แคมเปญปิดเมื่อจบ; หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r56", taskId: "FS-44" } })
test.describe.configure({ mode: "serial" })

const FRESH_WITHIN_MS = 90_000

let admin: Headers
let pk: string
let createdAt = 0
const campaigns: string[] = []
const ids = { f1: "", f2: "", f3: "" }
const handles: Record<string, string> = {}

/** แคมเปญ flash (helper ของ FS-43 — ลด 20% ตาม `targetRules`) แสดงนับถอยหลัง; ปิดใน afterAll */
async function flashCampaign(request: APIRequestContext, tag: string, productId: string, targetRules: FlashTargetRule[]) {
  const id = await createFlashCampaign(request, admin, tag, productId, { show_countdown: true, show_remaining: false }, targetRules)
  campaigns.push(id)
  return id
}

/** สินค้า flash ใหม่ที่มีรูป (ใช้ thumbnail ของสินค้า seed) — คืน product id */
async function productWithImage(request: APIRequestContext, tag: string, thumbnail: string) {
  const { productId } = await createFlashProduct(request, admin, tag, 100)
  const { product } = await ok(
    await request.post(`${BACKEND_URL}/admin/products/${productId}?fields=id,handle`, { headers: admin, data: { thumbnail } }),
    "thumbnail"
  )
  handles[productId] = product.handle
  return productId as string
}

const cardOf = (page: Page, id: string): Locator => page.locator(`[data-testid="flash-campaign-card"][data-campaign-id="${id}"]`)

/** id สินค้าของแคมเปญจาก route ของ FS-42 (ลำดับที่การ์ดต้องใช้) */
async function routeProductIds(request: APIRequestContext, id: string): Promise<{ product_ids: string[]; count: number }> {
  return ok(
    await request.get(`${BACKEND_URL}/store/flash-sales/${id}/products?limit=4`, { headers: { "x-publishable-api-key": pk } }),
    "flash products"
  )
}

/** reload หน้าแรกจน `ready` ผ่าน (ภายใน 90 วินาทีนับจากสร้างข้อมูล — ISR) */
async function openHomeUntil(page: Page, ready: () => Promise<void>, since = createdAt) {
  await expect(async () => {
    await page.goto(`/${CC}`)
    await ready()
  }).toPass({ intervals: [2_000, 5_000], timeout: Math.max(since + FRESH_WITHIN_MS - Date.now(), 10_000) })
}

const box = async (el: Locator) => (await el.boundingBox())!

test.beforeAll(async ({ request }) => {
  test.setTimeout(180_000)
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
  const { productId: seedId } = await variantOf(request, pk, "t-shirt")
  const { product: seed } = await ok(
    await request.get(`${BACKEND_URL}/admin/products/${seedId}?fields=thumbnail`, { headers: admin }),
    "seed thumbnail"
  )
  expect(seed.thumbnail, "สินค้า seed มีรูป").toBeTruthy()
  expect((await request.get(`/${CC}`)).ok(), "warm หน้าแรก").toBe(true)

  const f1Products: string[] = []
  for (let i = 1; i <= 5; i++) f1Products.push(await productWithImage(request, `FS44A${i}`, seed.thumbnail))
  const f2Product = await productWithImage(request, "FS44B", seed.thumbnail)
  const { productId: f3Product } = await createFlashProduct(request, admin, "FS44C", 100)
  ids.f1 = await flashCampaign(request, "FS44-F1", f1Products[0], [{ attribute: "items.product.id", operator: "in", values: f1Products }])
  ids.f2 = await flashCampaign(request, "FS44-F2", f2Product, [{ attribute: "items.product.id", operator: "in", values: [f2Product] }])
  // F3: rule `ne` แปลงไม่ได้ → route คืน 0 ชิ้น (กฎข้อ 48c) — คู่กับ rule `in` สินค้าของ test เอง ไม่ให้ Medusa ลดราคาทุกสินค้าใน DB ที่ suite อื่นใช้ร่วม
  ids.f3 = await flashCampaign(request, "FS44-F3", f3Product, [
    { attribute: "items.product.id", operator: "in", values: [f3Product] },
    { attribute: "items.product.collection_id", operator: "ne", values: [`pcol_fs44_none_${Date.now()}`] },
  ])
  createdAt = Date.now()
})

test.afterAll(async ({ request }) => {
  for (const id of campaigns) await endFlashCampaign(request, admin, id)
})

test("AC-220 (a–c): F1 4 ชิ้นตามลำดับ route + ราคา flash + ดูทั้งหมด; F2 1 ชิ้นไม่มีลิงก์; F3 (ne) การ์ดเดิม", async ({ page, request, evidence }) => {
  test.setTimeout(FRESH_WITHIN_MS + 90_000)
  await page.setViewportSize({ width: 1280, height: 900 })
  const f1 = cardOf(page, ids.f1)
  const f2 = cardOf(page, ids.f2)
  const f3 = cardOf(page, ids.f3)
  await openHomeUntil(page, async () => {
    await expect(f1.getByTestId("flash-campaign-product")).toHaveCount(4, { timeout: 1_000 })
    await expect(f2.getByTestId("flash-campaign-product")).toHaveCount(1, { timeout: 1_000 })
    await expect(f3).toBeVisible({ timeout: 1_000 })
  })

  // (a) ลำดับ = product_ids ของ route; รูป/ชื่อ/ลิงก์/ราคา flash
  const route = await routeProductIds(request, ids.f1)
  expect(route.count, "F1 ครอบ 5 สินค้า").toBe(5)
  const items = f1.getByTestId("flash-campaign-product")
  expect(await items.evaluateAll((els) => els.map((el) => el.getAttribute("data-product-id")))).toEqual(route.product_ids)
  for (let i = 0; i < 4; i++) {
    const item = items.nth(i)
    const productId = route.product_ids[i]
    await expect(item.getByTestId("flash-campaign-product-thumbnail").locator("img")).toBeVisible()
    await expect(item.getByTestId("product-title")).not.toBeEmpty()
    await expect(item.locator("a")).toHaveAttribute("href", new RegExp(`/${CC}/products/${handles[productId]}$`))
    // ราคา flash อ่านฝั่ง client (no-store) — รอให้ขึ้น
    const flash = item.getByTestId("flash-price")
    const original = item.getByTestId("flash-original-price")
    await expect(flash).toBeVisible({ timeout: 15_000 })
    await expect(original).toHaveCSS("text-decoration-line", /line-through/)
    const amount = async (el: Locator) => Number((await el.innerText()).replace(/[^\d.]/g, ""))
    expect(await amount(flash), "ราคา flash < ราคาปกติ").toBeLessThan(await amount(original))
    // ลด 20% ของแคมเปญนี้เท่านั้น (ไม่มีแคมเปญอื่นของ test ซ้อน — F3 จำกัดสินค้าของตัวเอง)
    expect(await amount(flash)).toBe((await amount(original)) * 0.8)
  }
  const viewAll = f1.getByTestId("flash-campaign-view-all")
  await expect(viewAll).toHaveAttribute("href", new RegExp(`/${CC}/flash-sales/${ids.f1}$`))
  await expect(viewAll).toHaveText(THAI)

  // (b) F2 1 ชิ้น ไม่มีดูทั้งหมด; (c) F3 0 ชิ้น การ์ดเดิม
  await expect(f2.getByTestId("flash-campaign-view-all")).toHaveCount(0)
  await expect(f3.getByTestId("flash-campaign-products")).toHaveCount(0)
  await expect(f3.getByTestId("flash-campaign-view-all")).toHaveCount(0)
  await expect(f3.locator("h3")).not.toBeEmpty()
  await expect(f3.getByTestId("flash-campaign-countdown")).toContainText(/\d+:\d{2}:\d{2}/)

  // (d) 1280px: แถวเดียว 4 ชิ้น การ์ดกว้างเต็มรายการของ home-campaigns (GB-N25: รายการ = `home-campaigns-list` ของ carousel)
  const tops = await Promise.all([0, 1, 2, 3].map(async (i) => Math.round((await box(items.nth(i))).y)))
  expect(new Set(tops).size, "4 ชิ้นอยู่แถวเดียว").toBe(1)
  const list = page.getByTestId("home-campaigns-list")
  expect(Math.round((await box(f1)).width)).toBe(Math.round((await box(list)).width))
  await f1.scrollIntoViewIfNeeded()
  await evidence("01-home-flash-card-1280")

  // (a) คลิกดูทั้งหมด → หน้าแคมเปญของ FS-43
  await viewAll.click()
  await expect(page).toHaveURL(new RegExp(`/${CC}/flash-sales/${ids.f1}$`))
  await expect(page.getByTestId("flash-campaign-page-title")).toBeVisible()
})

test("AC-220 (d): 375px แถวสินค้า 2×2 อยู่ในการ์ด ไม่เลื่อนแนวนอน", async ({ page, evidence }) => {
  test.setTimeout(FRESH_WITHIN_MS + 60_000)
  await page.setViewportSize({ width: 375, height: 812 })
  const f1 = cardOf(page, ids.f1)
  await openHomeUntil(page, () => expect(f1.getByTestId("flash-campaign-product")).toHaveCount(4, { timeout: 1_000 }))
  const items = f1.getByTestId("flash-campaign-product")
  const boxes = await Promise.all([0, 1, 2, 3].map((i) => box(items.nth(i))))
  expect(Math.round(boxes[0].y)).toBe(Math.round(boxes[1].y))
  expect(boxes[2].y, "ชิ้นที่ 3 ขึ้นแถวใหม่").toBeGreaterThan(boxes[0].y)
  expect(await page.evaluate(() => document.documentElement.scrollWidth), "หน้าไม่เลื่อนแนวนอน").toBeLessThanOrEqual(375)
  const card = await box(f1)
  await expect(items.first().getByTestId("flash-price")).toBeVisible({ timeout: 15_000 })
  for (const b of boxes) {
    expect(b.x).toBeGreaterThanOrEqual(card.x - 0.5)
    expect(b.x + b.width).toBeLessThanOrEqual(card.x + card.width + 0.5)
    expect(b.y + b.height).toBeLessThanOrEqual(card.y + card.height + 0.5)
  }
  await f1.scrollIntoViewIfNeeded()
  for (let i = 0; i < 4; i++) {
    await items.nth(i).scrollIntoViewIfNeeded()
    await expect(items.nth(i).locator("img")).toHaveJSProperty("complete", true)
  }
  await f1.scrollIntoViewIfNeeded()
  await evidence("02-home-flash-card-375")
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

// FS-N5 (กฎข้อ 57c, d): ผลเต็มทั้งสองขนาดจอ (contrast/opacity/คลิกเข้า PDP) อยู่ใน e2e/fs-n5-campaign-quota-full.spec.ts
test("AC-221 (กฎข้อ 57): แคมเปญ sold out → ไม่มีป้ายระดับแคมเปญ, ชิ้นสินค้าราคาแฟลชสี muted + สิทธิ์หมดแล้ว", async ({ page, request, evidence }) => {
  test.setTimeout(FRESH_WITHIN_MS + 120_000)
  const { productId, variantId } = await createFlashProduct(request, admin, "FS44S", 100)
  const campaignId = await createFlashCampaign(request, admin, "FS44S", productId, { total_cap: 1, show_countdown: true })
  campaigns.push(campaignId)
  await placeOrder(request, pk, await createCustomer(request, pk), { variant: variantId, quantity: 1 })
  const soldAt = Date.now()

  const card = cardOf(page, campaignId)
  const item = card.getByTestId("flash-campaign-product")
  await openHomeUntil(page, () => expect(item).toHaveCount(1, { timeout: 1_000 }), soldAt)
  await expect(card.getByTestId("flash-campaign-countdown")).toBeVisible()
  await expect(card.getByTestId("flash-campaign-sold-out")).toHaveCount(0)
  // ราคาแฟลชอ่านฝั่ง client (no-store) — รอให้ขึ้น
  await expect(item).toHaveAttribute("data-quota-full", "true", { timeout: 15_000 })
  await expect(item.getByTestId("flash-campaign-item-quota-full")).toHaveText(FLASH_ITEM_QUOTA_FULL_TEXT)
  await expect(item.getByTestId("flash-original-price")).toBeVisible()
  const c = await colors(item.getByTestId("flash-price"))
  expect(c.primary, "element ทดสอบได้สีจริง").not.toBe(c.muted)
  expect(c.color, "ราคาแฟลชสี muted").toBe(c.muted)
  await expect(item.getByTestId("price")).toHaveCount(0)
  await card.scrollIntoViewIfNeeded()
  await evidence("03-home-flash-campaign-quota-full")
})
