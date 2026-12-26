import { APIRequestContext, Locator, Page } from "@playwright/test"

import { FLASH_ITEM_QUOTA_FULL_TEXT } from "../src/lib/util/flash-sale"
import { deleteAllThenExpectOk, expectNoneLeft } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, endFlashCampaign } from "./support/flash-sale"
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

// FS-N5 (spec 03 กฎข้อ 57 b–f, h–i, AC-605): การ์ดแคมเปญแฟลชหน้าแรก + หน้า "ดูทั้งหมด" แบบ Shopee หลังสิทธิ์หมด —
// แคมเปญยังแสดง (นับถอยหลังเดิน) ไม่มีป้ายระดับแคมเปญ; ทุกชิ้นราคาแฟลช + "สิทธิ์หมดแล้ว" และจางทั้งใบ (opacity ที่รูป, ข้อความสี muted
// contrast ≥ 4.5:1) แต่ยังคลิกเข้า PDP ได้ (PDP มี flash-sold-out); หน้า collection ของสินค้าเดียวกันเป็นราคาปกติ (กฎข้อ 56)
// แคมเปญ F `total_cap: 1` ครอบ collection ใหม่ 5 สินค้า; หน้าแรก static (ISR — ADR-017) → reload ภายใน 90 วินาที; หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r74", taskId: "FS-N5" } })
test.describe.configure({ mode: "serial" })

const PRICE = 1000
const COUNT = 5
const FRESH_WITHIN_MS = 90_000
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]

let admin: Headers
let pk: string
let run: string
let collectionId = ""
let collectionHandle = ""
let campaignF = ""
let createdAt = 0
const productIds: string[] = []
const handles: Record<string, string> = {}
const variants: string[] = []
const orders: string[] = []

async function createProduct(request: APIRequestContext, i: number, thumbnail: string) {
  const get = (path: string) => request.get(`${BACKEND_URL}${path}`, { headers: admin })
  const { sales_channels } = await ok(await get("/admin/sales-channels?limit=1"), "sales channel")
  const { shipping_profiles } = await ok(await get("/admin/shipping-profiles?type=default"), "shipping profile")
  const { product } = await ok(
    await request.post(`${BACKEND_URL}/admin/products?fields=id,handle,*variants`, {
      headers: admin,
      data: {
        title: `E2E FSN5 ${i} ${run}`,
        handle: `e2e-fsn5-${i}-${run}`,
        status: "published",
        thumbnail,
        collection_id: collectionId,
        shipping_profile_id: shipping_profiles[0].id,
        sales_channels: [{ id: sales_channels[0].id }],
        options: [{ title: "Size", values: ["M"] }],
        variants: [
          { title: "M", sku: `FSN5-${i}-${run}`, options: { Size: "M" }, manage_inventory: false, prices: [{ currency_code: "thb", amount: PRICE }] },
        ],
      },
    }),
    "create product"
  )
  productIds.push(product.id)
  handles[product.id] = product.handle
  variants.push(product.variants[0].id)
}

test.beforeAll(async ({ request }) => {
  test.setTimeout(180_000)
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
  run = `${Date.now()}`
  const { productId: seedId } = await variantOf(request, pk, "t-shirt")
  const { product: seed } = await ok(
    await request.get(`${BACKEND_URL}/admin/products/${seedId}?fields=thumbnail`, { headers: admin }),
    "seed thumbnail"
  )
  const { collection } = await ok(
    await request.post(`${BACKEND_URL}/admin/collections`, { headers: admin, data: { title: `FS-N5 ${run}`, handle: `e2e-fsn5-${run}` } }),
    "collection"
  )
  collectionId = collection.id
  collectionHandle = collection.handle
  for (let i = 0; i < COUNT; i++) await createProduct(request, i, seed.thumbnail)
  campaignF = await createFlashCampaign(request, admin, "FSN5F", "", { total_cap: 1, show_countdown: true, show_remaining: false }, [
    { attribute: "items.product.collection_id", operator: "in", values: [collectionId] },
  ])
  createdAt = Date.now()
})

test.afterAll(async ({ request }) => {
  if (campaignF) await endFlashCampaign(request, admin, campaignF)
  await deleteAllThenExpectOk(request, admin, [
    ...orders.map((id) => `POST /admin/orders/${id}/cancel`),
    ...productIds.map((id) => `/admin/products/${id}`),
    collectionId && `/admin/collections/${collectionId}`,
  ])
  await expectNoneLeft(request, admin, run, "e2e-fsn5-")
})

const cardOf = (page: Page) => page.locator(`[data-testid="flash-campaign-card"][data-campaign-id="${campaignF}"]`)

/** reload จน `ready` ผ่าน (ISR / Data Cache ≤ 90 วินาทีนับจาก `since`) */
async function openUntil(page: Page, path: string, ready: () => Promise<void>, since: number) {
  await expect(async () => {
    await page.goto(path)
    await ready()
  }).toPass({ intervals: [2_000, 5_000], timeout: Math.max(since + FRESH_WITHIN_MS - Date.now(), 15_000) })
}

const amount = async (el: Locator) => Number((await el.innerText()).replace(/[^\d.]/g, ""))

/**
 * ค่าที่วัดจาก browser ของชิ้นที่สิทธิ์หมด: สี (แปลงผ่าน canvas เป็น sRGB เพราะ computed color ของ theme เป็น oklch), contrast กับพื้นที่ทึบ
 * ใกล้สุด (สูตร relative luminance ของ WCAG), opacity สะสมภายในชิ้น, จำนวนบรรทัดของข้อความ "สิทธิ์หมดแล้ว"
 */
async function measure(item: Locator) {
  return item.evaluate((root) => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
    const rgba = (color: string) => {
      ctx.clearRect(0, 0, 1, 1)
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 1, 1)
      return [...ctx.getImageData(0, 0, 1, 1).data]
    }
    const lum = ([r, g, b]: number[]) => {
      const c = (v: number) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b)
    }
    const background = (el: Element | null): number[] => {
      for (let n = el; n; n = n.parentElement) {
        const c = rgba(getComputedStyle(n).backgroundColor)
        if (c[3] === 255) return c
      }
      return [255, 255, 255, 255]
    }
    const contrast = (el: Element) => {
      const [a, b] = [lum(rgba(getComputedStyle(el).color)), lum(background(el))]
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    }
    const opacity = (el: Element) => {
      let o = 1
      for (let n: Element | null = el; n; n = n.parentElement) {
        o *= Number(getComputedStyle(n).opacity)
        if (n === root) break
      }
      return o
    }
    const probe = (cls: string) => {
      const span = document.createElement("span")
      span.className = cls
      document.body.appendChild(span)
      const color = getComputedStyle(span).color
      span.remove()
      return color
    }
    const q = (id: string) => root.querySelector(`[data-testid="${id}"]`)!
    const title = q("product-title")
    const flash = q("flash-price")
    const note = q("flash-campaign-item-quota-full")
    const image = root.querySelector("img")!.closest('[class*="opacity-"]')
    const link = root.closest("a") ?? root.querySelector("a")!
    const noteRect = note.getBoundingClientRect()
    const itemRect = root.getBoundingClientRect()
    return {
      muted: probe("text-muted-foreground"),
      primary: probe("text-primary"),
      color: { title: getComputedStyle(title).color, flash: getComputedStyle(flash).color },
      contrast: { title: contrast(title), flash: contrast(flash), note: contrast(note) },
      opacity: { image: image ? opacity(image) : 1, title: opacity(title), flash: opacity(flash), note: opacity(note) },
      noteLines: note.getClientRects().length,
      noteHeight: noteRect.height,
      noteLineHeight: parseFloat(getComputedStyle(note).lineHeight),
      noteInside:
        noteRect.left >= itemRect.left - 0.5 &&
        noteRect.right <= itemRect.right + 0.5 &&
        noteRect.top >= itemRect.top - 0.5 &&
        noteRect.bottom <= itemRect.bottom + 0.5,
      pointerEvents: getComputedStyle(link).pointerEvents,
      ariaDisabled: link.getAttribute("aria-disabled"),
    }
  })
}

/** กฎ 57c, i: ชิ้นที่สิทธิ์หมด (ค่าที่คาดสร้างจาก constant/element ทดสอบของ theme) */
async function expectQuotaFull(item: Locator) {
  await expect(item).toHaveAttribute("data-quota-full", "true")
  const flash = item.getByTestId("flash-price")
  const original = item.getByTestId("flash-original-price")
  await expect(flash).toBeVisible()
  await expect(original).toHaveCSS("text-decoration-line", /line-through/)
  expect(await amount(flash), "ราคาแฟลช < ราคาเดิม").toBeLessThan(await amount(original))
  const note = item.getByTestId("flash-campaign-item-quota-full")
  await expect(note).toHaveText(FLASH_ITEM_QUOTA_FULL_TEXT)
  await expect(note).toHaveText(THAI)
  const m = await measure(item)
  expect(m.muted, "element ทดสอบได้สีจริง").not.toBe(m.primary)
  expect(m.color.flash, "flash-price สี muted").toBe(m.muted)
  expect(m.color.title, "product-title สี muted").toBe(m.muted)
  expect(m.opacity.image, "รูปจาง").toBeLessThan(1)
  expect(m.opacity, "ไม่มี opacity บนข้อความ").toMatchObject({ title: 1, flash: 1, note: 1 })
  expect(m.noteLines, "สิทธิ์หมดแล้ว บรรทัดเดียว").toBe(1)
  expect(m.noteHeight).toBeLessThan(2 * m.noteLineHeight)
  expect(m.noteInside, "ข้อความอยู่ในกล่องของชิ้น").toBe(true)
  for (const [k, v] of Object.entries(m.contrast)) expect(v, `contrast ${k} ≥ 4.5:1`).toBeGreaterThanOrEqual(4.5)
  expect(m.pointerEvents, "ลิงก์ยังคลิกได้").not.toBe("none")
  expect(m.ariaDisabled).toBeNull()
}

/** รูป (lazy) ของทุกชิ้นโหลดเสร็จก่อนถ่าย evidence */
async function imagesLoaded(items: Locator) {
  for (let i = 0; i < (await items.count()); i++) {
    await items.nth(i).scrollIntoViewIfNeeded()
    await expect(items.nth(i).locator("img")).toHaveJSProperty("complete", true)
  }
}

async function expectNoHorizontalScroll(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    "หน้าไม่เลื่อนแนวนอน"
  ).toBe(true)
}

test("AC-605 positive control: ก่อนขายครบ การ์ด F หน้าแรกมีราคาแฟลช ไม่มีสิทธิ์หมดแล้ว", async ({ page }) => {
  test.setTimeout(FRESH_WITHIN_MS + 60_000)
  const card = cardOf(page)
  await openUntil(page, `/${CC}`, () => expect(card.getByTestId("flash-campaign-product")).toHaveCount(4, { timeout: 1_000 }), createdAt)
  const items = card.getByTestId("flash-campaign-product")
  await expect(items.first().getByTestId("flash-price")).toBeVisible({ timeout: 15_000 })
  await expect(card.getByTestId("flash-campaign-item-quota-full")).toHaveCount(0)
  await expect(card.locator("[data-quota-full]")).toHaveCount(0)
})

test("AC-605 (1)–(3): สิทธิ์หมด → หน้าแรก/ดูทั้งหมด การ์ดจาง + ราคาแฟลช + สิทธิ์หมดแล้ว คลิกเข้า PDP ได้; collection ราคาปกติ", async ({
  page,
  request,
  evidence,
}) => {
  test.setTimeout(FRESH_WITHIN_MS * 2 + 240_000)
  const order = await placeOrder(request, pk, await createCustomer(request, pk), { variant: variants[0], quantity: 1 })
  orders.push(order.id)
  const soldAt = Date.now()

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport)
    const w = viewport.width

    // (1) หน้าแรก: การ์ด F ยังอยู่ + นับถอยหลัง, ไม่มีป้ายระดับแคมเปญ, ทุกชิ้นสิทธิ์หมด
    const card = cardOf(page)
    const items = card.getByTestId("flash-campaign-product")
    await openUntil(
      page,
      `/${CC}`,
      async () => {
        await expect(items).toHaveCount(4, { timeout: 1_000 })
        await expect(card.getByTestId("flash-campaign-sold-out")).toHaveCount(0)
        await expect(card.locator('[data-testid="flash-campaign-product"][data-quota-full="true"]')).toHaveCount(4, { timeout: 15_000 })
      },
      soldAt
    )
    await expect(card.getByTestId("flash-campaign-countdown")).toContainText(/\d+:\d{2}:\d{2}/)
    for (let i = 0; i < 4; i++) await expectQuotaFull(items.nth(i))
    await expectNoHorizontalScroll(page)
    await imagesLoaded(items)
    await card.scrollIntoViewIfNeeded()
    await evidence(`after-home-campaign-${w}`)
    const firstId = await items.first().getAttribute("data-product-id")
    await items.first().locator("a").click()
    // FS-N7 (spec 03 กฎ 60): PDP เติม ?v_id= ทันทีหลัง hydrate ด้วย History API — ตรวจ path ของสินค้านั้น (query ใดก็ได้)
    await expect(page).toHaveURL(new RegExp(`/${CC}/products/${handles[firstId!]}(\\?|$)`))
    await expect(page.getByTestId("flash-sold-out")).toBeVisible({ timeout: 15_000 })

    // (2) หน้า ดูทั้งหมด: ไม่มีป้ายระดับแคมเปญ การ์ดทุกใบผลเดียวกับข้อ 1
    const list = page.getByTestId("products-list")
    const cards = list.getByTestId("product-wrapper")
    await openUntil(
      page,
      `/${CC}/flash-sales/${campaignF}`,
      async () => {
        await expect(cards).toHaveCount(COUNT, { timeout: 2_000 })
        await expect(list.locator('[data-quota-full="true"]')).toHaveCount(COUNT, { timeout: 1_000 })
      },
      soldAt
    )
    await expect(page.getByTestId("flash-campaign-page-sold-out")).toHaveCount(0)
    await expect(page.getByTestId("flash-campaign-page-countdown")).toContainText(/\d+:\d{2}:\d{2}/)
    for (let i = 0; i < COUNT; i++) await expectQuotaFull(cards.nth(i))
    await expectNoHorizontalScroll(page)
    await imagesLoaded(cards)
    await page.evaluate(() => window.scrollTo(0, 0))
    await evidence(`after-campaign-page-${w}`)
    const href = await list.locator("a").first().getAttribute("href")
    await list.locator("a").first().click()
    await expect(page).toHaveURL(new RegExp(`${href}(\\?|$)`))
    expect(href).toMatch(new RegExp(`^/${CC}/products/e2e-fsn5-\\d-${run}$`))
    await expect(page.getByTestId("flash-sold-out")).toBeVisible({ timeout: 15_000 })

    // (3) collection ของสินค้าเดียวกัน: ราคาปกติ ไม่จาง (กฎ 56)
    await page.goto(`/${CC}/collections/${collectionHandle}`)
    const plp = page.getByTestId("products-list")
    await expect(plp.getByTestId("product-wrapper")).toHaveCount(COUNT)
    await expect(plp.locator('[data-testid^="flash-"]')).toHaveCount(0)
    await expect(plp.locator("[data-quota-full]")).toHaveCount(0)
    await expectNoHorizontalScroll(page)
  }
})
