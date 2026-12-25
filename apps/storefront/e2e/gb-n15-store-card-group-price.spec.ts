import { APIRequestContext, Locator, Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, endFlashCampaign } from "./support/flash-sale"
import { groupCampaignFor } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, placeOrder, publishableKey, variantOf } from "./support/medusa"
import { thaiRunWord } from "./support/search-word"
import { THAI } from "./support/thai-text"

// GB-N15 (spec 04 กฎข้อ 68 + spec 03 กฎข้อ 55f, AC-601): ป้าย "ซื้อแบบกลุ่ม" + ราคากลุ่มบนการ์ดของ `/store` (search hit — ตัดสินฝั่ง client)
// สินค้าของ test เอง ฿590 แบบ AC-594: P1 (team, -10%, 5 คน), P2 (both, -฿50, 3 ชิ้น), P3 (pool ไม่มีกลุ่มเปิด), P4 (กลุ่ม + แฟลชที่ยังซื้อได้),
// P5 (แฟลช F2 `total_cap: 1` ขายครบ + กลุ่ม -10%), P6 (แฟลช F2 ขายครบ ไม่มีกลุ่ม) — ขายครบด้วย manual payment (ไม่ใช้ Stripe)
// index อัปเดตตาม event สร้างสินค้า + รายการแคมเปญกลุ่ม cache ≤ ~90 วินาที (ADR-017) → ค้นซ้ำจนเห็นครบ (แบบ `flash-sale-fs14.spec.ts`)
// ชื่อร่วม `name` ค้นได้ทุกการ์ด; คำไทยเฉพาะ run (`thaiRunWord` — CORE-86) อยู่ในชื่อ P1 ตัวเดียว → ค้นคำนั้นได้ชุดใหม่ที่ยังมี P1
// หา element ด้วย data-testid (ADR-014); afterAll ปิดแคมเปญ ยกเลิก order และลบสินค้าของ test
test.use({ evidenceTarget: { feature: "r74", taskId: "GB-N15" } })
test.describe.configure({ mode: "serial" })

const PRICE = 590
const FRESH_WITHIN_MS = 90_000
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]
const KEYS = ["p1", "p2", "p3", "p4", "p5", "p6"] as const
type Key = (typeof KEYS)[number]

let admin: Headers
let pk: string
let run = ""
let name = ""
let onlyP1 = ""
let createdAt = 0
const products = {} as Record<Key, { id: string; handle: string; variantId: string }>
const groupIds: string[] = []
const flash: { f: string; f2: string } = { f: "", f2: "" }
let orderId = ""

async function createProduct(request: APIRequestContext, key: Key, thumbnail: string) {
  const get = (path: string) => request.get(`${BACKEND_URL}${path}`, { headers: admin })
  const { sales_channels } = await ok(await get("/admin/sales-channels?limit=1"), "sales channel")
  const { shipping_profiles } = await ok(await get("/admin/shipping-profiles?type=default"), "shipping profile")
  const { product } = await ok(
    await request.post(`${BACKEND_URL}/admin/products?fields=id,handle,*variants`, {
      headers: admin,
      data: {
        title: key === "p1" ? `${name} ${key.toUpperCase()} ${onlyP1}` : `${name} ${key.toUpperCase()}`,
        handle: `e2e-gbn15-${key}-${run}`,
        status: "published",
        thumbnail,
        shipping_profile_id: shipping_profiles[0].id,
        sales_channels: [{ id: sales_channels[0].id }],
        options: [{ title: "Size", values: ["M"] }],
        variants: [
          { title: "M", sku: `GBN15-${key}-${run}`, options: { Size: "M" }, manage_inventory: false, prices: [{ currency_code: "thb", amount: PRICE }] },
        ],
      },
    }),
    `create ${key}`
  )
  products[key] = { id: product.id, handle: product.handle, variantId: product.variants[0].id }
}

test.beforeAll(async ({ request }) => {
  test.setTimeout(180_000)
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
  run = `${Date.now()}`
  name = `E2E GBN15 ${run}`
  onlyP1 = thaiRunWord("gbn15", run)
  const { productId: seedId } = await variantOf(request, pk, "t-shirt")
  const { product: seed } = await ok(
    await request.get(`${BACKEND_URL}/admin/products/${seedId}?fields=thumbnail`, { headers: admin }),
    "seed thumbnail"
  )
  for (const key of KEYS) await createProduct(request, key, seed.thumbnail)

  const pct10 = { type: "percentage", value: 10 } as const
  groupIds.push(await groupCampaignFor(request, products.p1.id, { mode: "team", discount: pct10, target_type: "people", target_value: 5 }))
  groupIds.push(
    await groupCampaignFor(request, products.p2.id, {
      mode: "both",
      discount: { type: "fixed", value: 50, currency_code: "thb" },
      target_type: "units",
      target_value: 3,
    })
  )
  groupIds.push(await groupCampaignFor(request, products.p3.id, { mode: "pool", discount: pct10, target_type: "orders", target_value: 5 }))
  groupIds.push(await groupCampaignFor(request, products.p4.id, { mode: "team", discount: pct10, target_type: "people", target_value: 5 }))
  groupIds.push(await groupCampaignFor(request, products.p5.id, { mode: "team", discount: pct10, target_type: "people", target_value: 5 }))
  flash.f = await createFlashCampaign(request, admin, "GBN15F", products.p4.id, { show_countdown: true, show_remaining: false })
  flash.f2 = await createFlashCampaign(request, admin, "GBN15F2", "", { total_cap: 1, show_countdown: true, show_remaining: false }, [
    { attribute: "items.product.id", operator: "in", values: [products.p5.id, products.p6.id] },
  ])
  // ขายครบ F2 (total_cap 1) → P5, P6 สิทธิ์แฟลชหมด
  orderId = (await placeOrder(request, pk, await createCustomer(request, pk), { variant: products.p5.variantId, quantity: 1 })).id
  createdAt = Date.now()
})

test.afterAll(async ({ request }) => {
  // แคมเปญกลุ่มลบไม่ได้หลัง active → ปิด (ended); แฟลชปิดด้วย ends_at; ยกเลิก order ก่อนลบสินค้า
  for (const id of groupIds) {
    await ok(
      await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${id}/status`, { headers: admin, data: { status: "ended" } }),
      `end ${id}`
    )
  }
  for (const id of Object.values(flash).filter(Boolean)) await endFlashCampaign(request, admin, id)
  await deleteAllThenExpectOk(request, admin, [
    orderId && `POST /admin/orders/${orderId}/cancel`,
    ...KEYS.filter((k) => products[k]).map((k) => `/admin/products/${products[k].id}`),
  ])
})

const cardIn = (page: Page, key: Key): Locator =>
  page.locator(`a[href="/${CC}/products/${products[key].handle}"]`).getByTestId("product-wrapper")

/** เปิด `/store` แล้วค้น `name` ซ้ำจนเห็นการ์ดครบ 6 ใบ และป้ายของ P1 (index ตามมาช้าได้ + cache ของแคมเปญกลุ่ม ≤ ~90 วินาที) */
async function openStoreUntilBadge(page: Page) {
  await expect(async () => {
    await page.goto(`/${CC}/store`)
    await page.getByTestId("store-search-input").fill(name)
    for (const key of KEYS) await expect(cardIn(page, key)).toHaveCount(1, { timeout: 5_000 })
    await expect(cardIn(page, "p1").getByTestId("group-price-badge")).toBeVisible({ timeout: 5_000 })
  }).toPass({ intervals: [2_000, 5_000], timeout: Math.max(createdAt + FRESH_WITHIN_MS - Date.now(), 30_000) })
}

/** ป้าย 1 บรรทัด ไม่ล้น และอยู่ในกรอบรูป (กฎ 65h) — เกณฑ์เดียวกับ AC-594 */
async function expectBadgeFits(card: Locator) {
  const m = await card.getByTestId("group-price-badge").evaluate((el) => {
    const image = el.parentElement!.getBoundingClientRect()
    const box = el.getBoundingClientRect()
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight)
    const tops = [...el.childNodes]
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .flatMap((n) => {
        const range = document.createRange()
        range.selectNodeContents(n)
        return [...range.getClientRects()].map((r) => r.top)
      })
      .sort((a, b) => a - b)
    return {
      lines: tops.filter((t, i) => i === 0 || t - tops[i - 1] > lineHeight / 2).length,
      boxes: el.getClientRects().length,
      height: box.height,
      lineHeight,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      inside: box.left >= image.left && box.right <= image.right && box.top >= image.top && box.bottom <= image.bottom,
    }
  })
  expect(m.boxes, "ป้ายเป็นกล่องเดียว").toBe(1)
  expect(m.lines, "ข้อความป้ายบรรทัดเดียว").toBe(1)
  expect(m.height, "สูงไม่ถึง 2 บรรทัด").toBeLessThan(2 * m.lineHeight)
  expect(m.scrollWidth, "ข้อความไม่ล้นป้าย").toBeLessThanOrEqual(m.clientWidth)
  expect(m.inside, "ป้ายอยู่ในกรอบรูป").toBe(true)
}

/** สีของ class อ้างอิงจาก element ทดสอบที่ใส่ใน body (theme เดียวกับการ์ด) */
async function probeColor(page: Page, className: string) {
  return page.evaluate((cls) => {
    const el = document.createElement("p")
    el.className = cls
    document.body.appendChild(el)
    const color = getComputedStyle(el).color
    el.remove()
    return color
  }, className)
}

async function expectGroupCard(card: Locator, badge: RegExp, price: string, target: string) {
  const el = card.getByTestId("group-price-badge")
  await expect(el).toContainText(THAI)
  await expect(el).toHaveText(badge)
  await expect(card.getByTestId("group-price")).toHaveText(price)
  await expect(card.getByTestId("group-original-price")).toHaveText("฿590")
  await expect(card.getByTestId("group-original-price")).toHaveCSS("text-decoration-line", /line-through/)
  await expect(card.getByTestId("group-price-target")).toHaveText(target)
  await expect(card.getByTestId("price")).toHaveCount(0)
  await expect(card.getByTestId("flash-price")).toHaveCount(0)
  await expectBadgeFits(card)
}

async function expectStyles(page: Page, card: Locator) {
  const badge = card.getByTestId("group-price-badge")
  await expect(badge).toHaveCSS("background-color", "rgb(255, 200, 61)")
  await expect(badge).toHaveCSS("color", "rgb(34, 26, 27)")
  const price = card.getByTestId("group-price")
  expect(Number(await price.evaluate((el) => getComputedStyle(el).fontWeight)), "ราคากลุ่มตัวหนา").toBeGreaterThanOrEqual(600)
  const foreground = await probeColor(page, "text-foreground")
  const destructive = await probeColor(page, "text-destructive")
  const muted = await probeColor(page, "text-muted-foreground")
  expect(foreground, "สี probe ต่างกัน").not.toBe(destructive)
  await expect(price).toHaveCSS("color", foreground)
  await expect(card.getByTestId("group-original-price")).toHaveCSS("color", muted)
  await expect(card.getByTestId("group-price-target")).toHaveCSS("color", muted)
}

async function expectLayout(page: Page) {
  const fits = await page.locator("li:has([data-testid=product-wrapper])").evaluateAll((items) =>
    items.every((li) => {
      const outer = li.getBoundingClientRect()
      const inner = li.querySelector("[data-testid=product-wrapper]")!.getBoundingClientRect()
      return inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5
    })
  )
  expect(fits, "product-wrapper อยู่ในกล่อง li").toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "หน้าไม่เลื่อนแนวนอน").toBe(true)
}

async function expectAllCards(page: Page) {
  await expectGroupCard(cardIn(page, "p1"), /ซื้อแบบกลุ่ม -10%/, "฿531", "เมื่อครบ 5 คน")
  await expectGroupCard(cardIn(page, "p2"), /ซื้อแบบกลุ่ม -฿50/, "฿540", "เมื่อครบ 3 ชิ้น")
  await expect(cardIn(page, "p3").getByTestId("price")).toBeVisible()
  await expect(cardIn(page, "p3").getByTestId("group-price-badge")).toHaveCount(0)
  await expect(cardIn(page, "p4").getByTestId("flash-price")).toBeVisible()
  await expect(cardIn(page, "p4").getByTestId("group-price-badge")).toHaveCount(0)
  await expectGroupCard(cardIn(page, "p5"), /ซื้อแบบกลุ่ม -10%/, "฿531", "เมื่อครบ 5 คน")
  await expect(cardIn(page, "p6").getByTestId("price")).toBeVisible()
  await expect(cardIn(page, "p6").getByTestId("group-price-badge")).toHaveCount(0)
  await expect(cardIn(page, "p6").locator('[data-testid^="flash-"]')).toHaveCount(0)
  await expectStyles(page, cardIn(page, "p1"))
  await expectLayout(page)
}

/** ภาพ evidence: รอรูปทุกการ์ดโหลด แล้วเลื่อนให้ขอบล่างของรายการชิดจอ */
async function frameCards(page: Page) {
  for (const key of KEYS) {
    await cardIn(page, key).scrollIntoViewIfNeeded()
    await expect(cardIn(page, key).locator("img")).toHaveJSProperty("complete", true)
  }
  await page.getByTestId("products-list").evaluate((el) => el.scrollIntoView({ block: "end" }))
}

for (const viewport of VIEWPORTS) {
  test(`AC-601 ${viewport.width}px: ป้าย/ราคากลุ่มบนการ์ด /store; แฟลชที่ยังซื้อได้ชนะ; สิทธิ์แฟลชหมด → ป้ายกลุ่มได้; ค้นใหม่ป้าย P1 ไม่หาย`, async ({
    page,
    step,
    evidence,
  }) => {
    test.setTimeout(FRESH_WITHIN_MS + 120_000)
    await page.setViewportSize(viewport)
    const w = viewport.width
    await step(`${w}px /store ค้นชื่อร่วม: P1–P6 ตามกฎ 68 (เกณฑ์ AC-594)`, async () => {
      await openStoreUntilBadge(page)
      await expectAllCards(page)
      await frameCards(page)
      await evidence(`after-store-${w}`)
    })
    await step(`${w}px ค้นคำใหม่ที่ยังมี P1: ป้ายของ P1 ไม่หายระหว่างเปลี่ยนชุด (spec 03 กฎ 55f (2))`, async () => {
      const p1Badge = cardIn(page, "p1").getByTestId("group-price-badge")
      const samples: number[] = []
      let done = false
      const sampling = (async () => {
        while (!done) {
          samples.push(await p1Badge.count())
          await page.waitForTimeout(50)
        }
      })()
      try {
        await page.getByTestId("store-search-input").fill(onlyP1)
        // ชุดใหม่ = P1 อย่างเดียว (คำไทยเฉพาะ run อยู่ในชื่อ P1 เท่านั้น) แล้วรอข้อมูลแฟลชของชุดใหม่ตอบ
        await expect(cardIn(page, "p2")).toHaveCount(0, { timeout: 15_000 })
        await expect(cardIn(page, "p1")).toHaveCount(1)
        await page.waitForTimeout(2_000)
      } finally {
        // หยุดลูปนับเสมอ แม้ขั้นตอนข้างบนล้ม (ไม่ค้างนับต่อหลัง test จบ)
        done = true
        await sampling
      }
      expect(samples.length, "จำนวนครั้งที่นับระหว่างรอ").toBeGreaterThan(10)
      expect(Math.min(...samples), "ป้ายของ P1 อยู่ตลอดช่วงเปลี่ยนชุด").toBeGreaterThanOrEqual(1)
      await expectGroupCard(cardIn(page, "p1"), /ซื้อแบบกลุ่ม -10%/, "฿531", "เมื่อครบ 5 คน")
    })
  })
}

test("AC-601 320px: ป้ายของ P1, P2 บรรทัดเดียวและอยู่ในกรอบรูป (/store)", async ({ page, step, evidence }) => {
  test.setTimeout(FRESH_WITHIN_MS + 60_000)
  await page.setViewportSize({ width: 320, height: 640 })
  await step("320px /store: ป้าย P1, P2 พอดีการ์ด", async () => {
    await openStoreUntilBadge(page)
    await expectBadgeFits(cardIn(page, "p1"))
    await expectBadgeFits(cardIn(page, "p2"))
    await expectLayout(page)
    await frameCards(page)
    await evidence("after-store-badge-320")
  })
})
