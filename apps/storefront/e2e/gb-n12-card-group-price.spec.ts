import { APIRequestContext, Locator, Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, endFlashCampaign } from "./support/flash-sale"
import { groupCampaignFor, joinAsNewCustomer } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, placeOrder, publishableKey, statusDetail, variantOf } from "./support/medusa"
import { THAI } from "./support/thai-text"

// GB-N12 (spec 04 กฎข้อ 65 d–h, AC-594): ป้าย "ซื้อแบบกลุ่ม" + ราคากลุ่มบนการ์ดสินค้าของหน้า category, collection และ /search
// สินค้าของ test เอง ฿590: P1 (team, -10%, 5 คน), P2 (both, -฿50, 3 ชิ้น), P3 (pool ไม่มีกลุ่มเปิด), P4 (กลุ่ม + แฟลชที่ยังซื้อได้),
// P5 (แฟลช F2 `total_cap: 1` ขายครบ + กลุ่ม -10%), P6 (แฟลช F2 ขายครบ ไม่มีกลุ่ม) — ขายครบด้วย manual payment (ไม่ใช้ Stripe),
// P7 (GB-N22 กฎ 75, AC-617: team -10% `max_total_orders: 1` ที่ลูกค้า 1 คน join แล้ว → `sold_out` → ไม่มีป้ายกลุ่ม)
// รายการแคมเปญกลุ่ม cache ≤ ~90 วินาที (ADR-017) → reload จนเห็นป้าย; หน้า "ดูทั้งหมด" ของ F2 ไม่มีป้ายกลุ่ม (กฎ 65f ข้อยกเว้น)
// หา element ด้วย data-testid (ADR-014); afterAll ปิดแคมเปญ ยกเลิก order และลบข้อมูลของ test
test.use({ evidenceTarget: { feature: "r74", taskId: "GB-N12" } })
test.describe.configure({ mode: "serial" })

const PRICE = 590
const FRESH_WITHIN_MS = 90_000
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]
const KEYS = ["p1", "p2", "p3", "p4", "p5", "p6", "p7"] as const
type Key = (typeof KEYS)[number]

let admin: Headers
let pk: string
let run = ""
let name = ""
let createdAt = 0
let category: { id: string; handle: string } | undefined
let collection: { id: string; handle: string } | undefined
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
        // ชื่อร่วม `name` ใช้ค้นหาทุกการ์ดบน /search
        title: `${name} ${key.toUpperCase()}`,
        handle: `e2e-gbn12-${key}-${run}`,
        status: "published",
        thumbnail,
        collection_id: collection!.id,
        categories: [{ id: category!.id }],
        shipping_profile_id: shipping_profiles[0].id,
        sales_channels: [{ id: sales_channels[0].id }],
        options: [{ title: "Size", values: ["M"] }],
        variants: [
          { title: "M", sku: `GBN12-${key}-${run}`, options: { Size: "M" }, manage_inventory: false, prices: [{ currency_code: "thb", amount: PRICE }] },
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
  name = `E2E GBN12 ${run}`
  const post = async (path: string, data: object) => ok(await request.post(`${BACKEND_URL}${path}`, { headers: admin, data }), path)
  const { productId: seedId } = await variantOf(request, pk, "t-shirt")
  const { product: seed } = await ok(
    await request.get(`${BACKEND_URL}/admin/products/${seedId}?fields=thumbnail`, { headers: admin }),
    "seed thumbnail"
  )
  category = (await post("/admin/product-categories", { name: `GB-N12 ${run}`, handle: `e2e-gbn12-${run}`, is_active: true })).product_category
  collection = (await post("/admin/collections", { title: `GB-N12 ${run}`, handle: `e2e-gbn12-${run}` })).collection
  for (const key of KEYS) await createProduct(request, key, seed.thumbnail)

  const pct10 = { type: "percentage", value: 10 } as const
  // P7 ก่อนแคมเปญอื่น: เห็นป้าย P1 (openUntilBadge) = รายการแคมเปญถูกอ่านหลัง P7 เต็มแล้ว — ไม่มีป้ายเพราะ sold_out ไม่ใช่ cache เก่า
  const p7Campaign = await groupCampaignFor(request, products.p7.id, {
    mode: "team",
    discount: pct10,
    target_type: "units",
    target_value: 3,
    max_total_orders: 1,
  })
  groupIds.push(p7Campaign)
  const store = { "x-publishable-api-key": pk }
  const creator = await createCustomer(request, pk)
  const teamRes = await request.post(`${BACKEND_URL}/store/group-buy/groups`, {
    headers: { ...store, authorization: `Bearer ${creator.token}` },
    data: { campaign_id: p7Campaign },
  })
  expect(teamRes.status(), await statusDetail(teamRes, "create team P7", 201)).toBe(201)
  const { group } = await teamRes.json()
  const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers: store }), "regions")
  const region = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((c) => c.iso_2 === CC))
  await joinAsNewCustomer(request, { admin, pk, variantId: products.p7.variantId, regionId: region.id, groupId: group.id, token: group.join_token })
  const { campaigns } = await ok(await request.get(`${BACKEND_URL}/store/group-buy/campaigns/active`, { headers: store }), "active campaigns")
  expect(campaigns.find((c: { id: string }) => c.id === p7Campaign)?.sold_out, "แคมเปญ P7 อยู่ในรายการและ sold_out").toBe(true)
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
  flash.f = await createFlashCampaign(request, admin, "GBN12F", products.p4.id, { show_countdown: true, show_remaining: false })
  flash.f2 = await createFlashCampaign(request, admin, "GBN12F2", "", { total_cap: 1, show_countdown: true, show_remaining: false }, [
    { attribute: "items.product.id", operator: "in", values: [products.p5.id, products.p6.id] },
  ])
  // ขายครบ F2 (total_cap 1) → P5, P6 สิทธิ์แฟลชหมด
  orderId = (await placeOrder(request, pk, await createCustomer(request, pk), { variant: products.p5.variantId, quantity: 1 })).id
  createdAt = Date.now()
})

test.afterAll(async ({ request }) => {
  // แคมเปญกลุ่มลบไม่ได้หลัง active → ปิด (ended); แฟลชปิดด้วย ends_at; ยกเลิก order ก่อนลบสินค้า
  // GB-N37 (spec 04 กฎ 92): ปิดแคมเปญตัวไหนล้มก็ยังปิดตัวที่เหลือและลบสินค้า/category/collection ต่อ แล้วค่อยรายงานความล้มเหลวทั้งหมด
  const failures: string[] = []
  const attempt = async (label: string, run: () => Promise<unknown>) => {
    try {
      await run()
    } catch (e) {
      failures.push(`${label}: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  for (const id of groupIds) {
    await attempt(`end ${id}`, async () =>
      ok(
        await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${id}/status`, { headers: admin, data: { status: "ended" } }),
        `end ${id}`
      )
    )
  }
  for (const id of Object.values(flash).filter(Boolean)) await attempt(`end flash ${id}`, () => endFlashCampaign(request, admin, id))
  await attempt("cleanup", () =>
    deleteAllThenExpectOk(request, admin, [
      orderId && `POST /admin/orders/${orderId}/cancel`,
      ...KEYS.filter((k) => products[k]).map((k) => `/admin/products/${products[k].id}`),
      collection && `/admin/collections/${collection.id}`,
      category && `/admin/product-categories/${category.id}`,
    ])
  )
  expect(failures, "afterAll ปิดแคมเปญ/ลบข้อมูลครบ").toEqual([])
})

const cardIn = (page: Page, key: Key): Locator =>
  page.locator(`a[href="/${CC}/products/${products[key].handle}"]`).getByTestId("product-wrapper")

/** reload จนเห็นการ์ดครบ 6 ใบ และป้ายของ P1 (รายการแคมเปญกลุ่ม cache ≤ ~90 วินาที — ADR-017; search index อาจตามมาช้า) */
async function openUntilBadge(page: Page, path: string) {
  await expect(async () => {
    await page.goto(path)
    for (const key of KEYS) await expect(cardIn(page, key)).toHaveCount(1, { timeout: 2_000 })
    await expect(cardIn(page, "p1").getByTestId("group-price-badge")).toBeVisible({ timeout: 1_000 })
  }).toPass({ intervals: [2_000, 5_000], timeout: Math.max(createdAt + FRESH_WITHIN_MS - Date.now(), 20_000) })
}

/** ป้าย 1 บรรทัด ไม่ล้น และอยู่ในกรอบรูป (กฎ 65h) */
async function expectBadgeFits(card: Locator) {
  const m = await card.getByTestId("group-price-badge").evaluate((el) => {
    const image = el.parentElement!.getBoundingClientRect()
    const box = el.getBoundingClientRect()
    // บรรทัดของข้อความ = จำนวนแถว (top ห่างกันเกินครึ่งบรรทัด) ของกล่องข้อความใน text node ของป้าย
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
  await expect(cardIn(page, "p7").getByTestId("price")).toBeVisible()
  await expect(cardIn(page, "p7").getByTestId("group-price-badge")).toHaveCount(0)
  await expectStyles(page, cardIn(page, "p1"))
  await expectLayout(page)
}

/** ภาพ evidence: รอรูปทุกการ์ดโหลด แล้วเลื่อนให้ขอบล่างของรายการชิดจอ (แถวสุดท้ายเต็มใบ + ราคาของแถวก่อนหน้า) — กรอบเดียวกับภาพก่อนแก้ */
async function frameCards(page: Page) {
  for (const key of KEYS) {
    await cardIn(page, key).scrollIntoViewIfNeeded()
    await expect(cardIn(page, key).locator("img")).toHaveJSProperty("complete", true)
  }
  await page.getByTestId("products-list").evaluate((el) => el.scrollIntoView({ block: "end" }))
}

const PAGES = [
  { label: "category", path: () => `/${CC}/categories/${category!.handle}` },
  { label: "collection", path: () => `/${CC}/collections/${collection!.handle}` },
  { label: "search", path: () => `/${CC}/search?q=${encodeURIComponent(name)}` },
]

for (const viewport of VIEWPORTS) {
  test(`AC-594 ${viewport.width}px: ป้าย/ราคากลุ่มบนการ์ด category, collection, /search; แฟลชที่ยังซื้อได้ชนะ; สิทธิ์แฟลชหมด → ป้ายกลุ่มได้`, async ({
    page,
    step,
    evidence,
  }) => {
    test.setTimeout(FRESH_WITHIN_MS + 120_000)
    await page.setViewportSize(viewport)
    const w = viewport.width
    for (const p of PAGES) {
      await step(`${w}px ${p.label}: P1–P7 ตามกฎ 65 + 75`, async () => {
        await openUntilBadge(page, p.path())
        await expectAllCards(page)
        if (p.label === "category") {
          await frameCards(page)
          await evidence(`after-category-${w}`)
        }
      })
    }
    await step(`${w}px หน้า ดูทั้งหมด ของ F2: P5 ราคาแฟลช + สิทธิ์หมดแล้ว ไม่มีป้ายกลุ่ม`, async () => {
      await expect(async () => {
        await page.goto(`/${CC}/flash-sales/${flash.f2}`)
        await expect(cardIn(page, "p5").getByTestId("flash-campaign-item-quota-full")).toBeVisible({ timeout: 2_000 })
      }).toPass({ intervals: [2_000, 5_000], timeout: Math.max(createdAt + FRESH_WITHIN_MS - Date.now(), 20_000) })
      await expect(cardIn(page, "p5").getByTestId("flash-price")).toBeVisible()
      await expect(page.getByTestId("group-price-badge")).toHaveCount(0)
    })
  })
}

test("AC-594 320px: ป้ายของ P1, P2 บรรทัดเดียวและอยู่ในกรอบรูป (หน้า category)", async ({ page, step, evidence }) => {
  test.setTimeout(FRESH_WITHIN_MS + 60_000)
  await page.setViewportSize({ width: 320, height: 640 })
  await step("320px category: ป้าย P1, P2 พอดีการ์ด", async () => {
    await openUntilBadge(page, `/${CC}/categories/${category!.handle}`)
    await expectBadgeFits(cardIn(page, "p1"))
    await expectBadgeFits(cardIn(page, "p2"))
    await expectLayout(page)
    await frameCards(page)
    await evidence("after-category-badge-320")
  })
})
