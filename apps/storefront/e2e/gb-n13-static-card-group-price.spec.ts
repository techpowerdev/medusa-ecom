import { APIRequestContext, Locator, Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, endFlashCampaign } from "./support/flash-sale"
import { groupCampaignFor } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, placeOrder, publishableKey, variantOf } from "./support/medusa"
import { THAI } from "./support/thai-text"

// GB-N13 (spec 04 กฎข้อ 66 a–b, AC-597): ป้าย/ราคาซื้อแบบกลุ่มบนการ์ดหน้า static — rail หน้าแรก + "สินค้าที่เกี่ยวข้อง" ใน PDP
// ตัดสินฝั่ง client หลังข้อมูลแฟลชพร้อม; ข้อมูลแบบ AC-594 (P1–P6 ฿590) ใน collection + product tag ใหม่ของ test เดียวกัน
// (`RelatedProducts` กรองด้วย collection_id + tag_id) — หน้าแรก/รายการแคมเปญ ISR ≤ ~90 วินาที (ADR-017) → reload จนเห็น
// หา element ด้วย data-testid (ADR-014); afterAll ปิดแคมเปญ ยกเลิก order และลบข้อมูลของ test (แต่ละรายการแยกกัน ไม่หยุดที่ตัวแรกที่ล้ม)
test.use({ evidenceTarget: { feature: "r74", taskId: "GB-N13" } })
test.describe.configure({ mode: "serial" })

const PRICE = 590
const FRESH_WITHIN_MS = 120_000
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]
const KEYS = ["p1", "p2", "p3", "p4", "p5", "p6"] as const
type Key = (typeof KEYS)[number]

let admin: Headers
let run = ""
let createdAt = 0
let collection: { id: string; handle: string } | undefined
let tag: { id: string } | undefined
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
        title: `E2E GBN13 ${run} ${key.toUpperCase()}`,
        handle: `e2e-gbn13-${key}-${run}`,
        status: "published",
        thumbnail,
        collection_id: collection!.id,
        tags: [{ id: tag!.id }],
        shipping_profile_id: shipping_profiles[0].id,
        sales_channels: [{ id: sales_channels[0].id }],
        options: [{ title: "Size", values: ["M"] }],
        variants: [
          { title: "M", sku: `GBN13-${key}-${run}`, options: { Size: "M" }, manage_inventory: false, prices: [{ currency_code: "thb", amount: PRICE }] },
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
  const pk = await publishableKey(request, admin)
  run = `${Date.now()}`
  const post = async (path: string, data: object) => ok(await request.post(`${BACKEND_URL}${path}`, { headers: admin, data }), path)
  const { productId: seedId } = await variantOf(request, pk, "t-shirt")
  const { product: seed } = await ok(
    await request.get(`${BACKEND_URL}/admin/products/${seedId}?fields=thumbnail`, { headers: admin }),
    "seed thumbnail"
  )
  collection = (await post("/admin/collections", { title: `GB-N13 ${run}`, handle: `e2e-gbn13-${run}` })).collection
  tag = (await post("/admin/product-tags", { value: `e2e-gbn13-${run}` })).product_tag
  for (const key of KEYS) await createProduct(request, key, seed.thumbnail)

  const pct10 = { type: "percentage", value: 10 } as const
  const team = { mode: "team", discount: pct10, target_type: "people", target_value: 5 } as const
  groupIds.push(await groupCampaignFor(request, products.p1.id, team))
  groupIds.push(
    await groupCampaignFor(request, products.p2.id, {
      mode: "both",
      discount: { type: "fixed", value: 50, currency_code: "thb" },
      target_type: "units",
      target_value: 3,
    })
  )
  groupIds.push(await groupCampaignFor(request, products.p3.id, { mode: "pool", discount: pct10, target_type: "orders", target_value: 5 }))
  groupIds.push(await groupCampaignFor(request, products.p4.id, team))
  groupIds.push(await groupCampaignFor(request, products.p5.id, team))
  flash.f = await createFlashCampaign(request, admin, "GBN13F", products.p4.id, { show_countdown: true, show_remaining: false })
  flash.f2 = await createFlashCampaign(request, admin, "GBN13F2", "", { total_cap: 1, show_countdown: true, show_remaining: false }, [
    { attribute: "items.product.id", operator: "in", values: [products.p5.id, products.p6.id] },
  ])
  // ขายครบ F2 (total_cap 1) → P5, P6 สิทธิ์แฟลชหมด (manual payment — ไม่ใช้ Stripe)
  orderId = (await placeOrder(request, pk, await createCustomer(request, pk), { variant: products.p5.variantId, quantity: 1 })).id
  createdAt = Date.now()
})

test.afterAll(async ({ request }) => {
  // แคมเปญกลุ่มลบไม่ได้หลัง active → ปิด (ended); ล้มบางตัวไม่ข้ามการลบข้อมูลที่เหลือ (review #1105)
  const failures: string[] = []
  for (const id of groupIds) {
    const res = await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${id}/status`, { headers: admin, data: { status: "ended" } })
    if (!res.ok()) failures.push(`end ${id}: ${res.status()}`)
  }
  for (const id of Object.values(flash).filter(Boolean)) {
    await endFlashCampaign(request, admin, id).catch((e: Error) => failures.push(`end flash ${id}: ${e.message}`))
  }
  await deleteAllThenExpectOk(request, admin, [
    orderId && `POST /admin/orders/${orderId}/cancel`,
    ...KEYS.filter((k) => products[k]).map((k) => `/admin/products/${products[k].id}`),
    collection && `/admin/collections/${collection.id}`,
    tag && `/admin/product-tags/${tag.id}`,
  ])
  expect(failures, "ปิดแคมเปญครบ").toEqual([])
})

const rail = (page: Page): Locator =>
  page
    .locator("div.content-container")
    .filter({ has: page.locator(`a[data-testid="product-rail-view-all"][href="/${CC}/collections/${collection!.handle}"]`) })
const related = (page: Page): Locator => page.getByTestId("related-products")
const cardIn = (scope: Locator, key: Key): Locator =>
  scope.locator(`a[href="/${CC}/products/${products[key].handle}"]`).getByTestId("product-wrapper")
const fresh = () => ({ intervals: [2_000, 5_000], timeout: Math.max(createdAt + FRESH_WITHIN_MS - Date.now(), 30_000) })

/** reload จน rail ของ collection ของ test มีการ์ดครบ 6 ใบ และป้ายของ P1 (หน้าแรก ISR + cache รายการแคมเปญ) */
async function openHome(page: Page) {
  await expect(async () => {
    await page.goto(`/${CC}`)
    for (const key of KEYS) await expect(cardIn(rail(page), key)).toHaveCount(1, { timeout: 2_000 })
    await expect(cardIn(rail(page), "p1").getByTestId("group-price-badge")).toBeVisible({ timeout: 5_000 })
  }).toPass(fresh())
}

/** PDP ของ P3: ยืนยันข้อมูลสินค้าที่เกี่ยวข้องก่อน แล้วรอป้ายของ P1 */
async function openRelated(page: Page, waitBadge = true) {
  await expect(async () => {
    await page.goto(`/${CC}/products/${products.p3.handle}`)
    for (const key of ["p1", "p2", "p4", "p5", "p6"] as const) {
      await expect(cardIn(related(page), key), `ข้อมูลสินค้าที่เกี่ยวข้องของ P3 ไม่ตรง: ไม่มีการ์ด ${key}`).toHaveCount(1, { timeout: 5_000 })
    }
    if (waitBadge) await expect(cardIn(related(page), "p1").getByTestId("group-price-badge")).toBeVisible({ timeout: 5_000 })
  }).toPass(fresh())
}

/** ป้าย 1 บรรทัด ไม่ล้น และอยู่ในกรอบรูป (กฎ 65h — แบบ AC-594) */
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

async function expectLayout(page: Page, scope: Locator) {
  const fits = await scope.locator("li:has([data-testid=product-wrapper])").evaluateAll((items) =>
    items.every((li) => {
      const outer = li.getBoundingClientRect()
      const inner = li.querySelector("[data-testid=product-wrapper]")!.getBoundingClientRect()
      return inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5
    })
  )
  expect(fits, "product-wrapper อยู่ในกล่อง li").toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "หน้าไม่เลื่อนแนวนอน").toBe(true)
}

/** P1–P6 ตาม AC-594 (P3 มีเฉพาะใน rail — บน PDP ของ P3 การ์ดนั้นถูกตัดออก) */
async function expectCards(page: Page, scope: Locator, keys: readonly Key[]) {
  await expectGroupCard(cardIn(scope, "p1"), /ซื้อแบบกลุ่ม -10%/, "฿531", "เมื่อครบ 5 คน")
  await expectGroupCard(cardIn(scope, "p2"), /ซื้อแบบกลุ่ม -฿50/, "฿540", "เมื่อครบ 3 ชิ้น")
  if (keys.includes("p3")) {
    await expect(cardIn(scope, "p3").getByTestId("price")).toBeVisible()
    await expect(cardIn(scope, "p3").getByTestId("group-price-badge")).toHaveCount(0)
  }
  await expect(cardIn(scope, "p4").getByTestId("flash-price")).toBeVisible()
  await expect(cardIn(scope, "p4").getByTestId("group-price-badge")).toHaveCount(0)
  await expectGroupCard(cardIn(scope, "p5"), /ซื้อแบบกลุ่ม -10%/, "฿531", "เมื่อครบ 5 คน")
  await expect(cardIn(scope, "p6").getByTestId("price")).toBeVisible()
  await expect(cardIn(scope, "p6").getByTestId("group-price-badge")).toHaveCount(0)
  await expect(cardIn(scope, "p6").locator('[data-testid^="flash-"]')).toHaveCount(0)
  const badge = cardIn(scope, "p1").getByTestId("group-price-badge")
  await expect(badge).toHaveCSS("background-color", "rgb(255, 200, 61)")
  await expect(badge).toHaveCSS("color", "rgb(34, 26, 27)")
  await expect(cardIn(scope, "p1").getByTestId("group-price")).toHaveCSS("color", await probeColor(page, "text-foreground"))
  await expect(cardIn(scope, "p1").getByTestId("group-original-price")).toHaveCSS("color", await probeColor(page, "text-muted-foreground"))
  await expectLayout(page, scope)
}

/** ภาพ evidence: รอรูปของการ์ดโหลดแล้วเลื่อนให้ขอบล่างของรายการชิดจอ */
async function frame(scope: Locator, keys: readonly Key[]) {
  for (const key of keys) {
    await cardIn(scope, key).scrollIntoViewIfNeeded()
    await expect(cardIn(scope, key).locator("img")).toHaveJSProperty("complete", true)
  }
  // rail: ul ภายใน container; สินค้าที่เกี่ยวข้อง: testid อยู่ที่ ul เอง
  await scope.evaluate((el) => (el.tagName === "UL" ? el : el.querySelector("ul"))!.scrollIntoView({ block: "end" }))
}

for (const viewport of VIEWPORTS) {
  test(`AC-597 ${viewport.width}px: ป้าย/ราคากลุ่มบนการ์ด rail หน้าแรก + สินค้าที่เกี่ยวข้อง; แฟลชที่ยังซื้อได้ชนะ; สิทธิ์แฟลชหมด → ป้ายกลุ่มได้`, async ({
    page,
    step,
    evidence,
  }) => {
    test.setTimeout(FRESH_WITHIN_MS + 120_000)
    await page.setViewportSize(viewport)
    const w = viewport.width
    await step(`${w}px หน้าแรก rail: P1–P6 ตามกฎ 66`, async () => {
      await openHome(page)
      await expectCards(page, rail(page), KEYS)
      await frame(rail(page), KEYS)
      await evidence(`after-home-rail-${w}`)
    })
    await step(`${w}px PDP ของ P3: สินค้าที่เกี่ยวข้อง P1, P2, P4–P6 ตามกฎ 66`, async () => {
      await openRelated(page)
      const keys = ["p1", "p2", "p4", "p5", "p6"] as const
      await expectCards(page, related(page), keys)
      await frame(related(page), keys)
      await evidence(`after-pdp-related-${w}`)
    })
  })
}

test("AC-597 server action ของแฟลชล้ม (abort) → สินค้าที่เกี่ยวข้องไม่มีป้ายกลุ่ม ไม่มี pageerror", async ({ page, step }) => {
  test.setTimeout(FRESH_WITHIN_MS + 60_000)
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  let aborted = 0
  await page.route("**/*", (route) => {
    const req = route.request()
    if (req.method() === "POST" && req.headers()["next-action"]) {
      aborted++
      return route.abort("failed")
    }
    return route.continue()
  })
  await step("PDP ของ P3 ขณะ server action ล้ม: การ์ดราคาปกติ ไม่มีป้าย", async () => {
    await openRelated(page, false)
    await expect.poll(() => aborted, "มี server action ถูก abort").toBeGreaterThan(0)
    await expect(cardIn(related(page), "p1").getByTestId("price")).toBeVisible()
    await expect(related(page).getByTestId("group-price-badge")).toHaveCount(0)
    expect(errors, "ไม่มี pageerror").toEqual([])
  })
})

test("AC-597 320px: ป้ายของ P1, P2 บน rail หน้าแรกบรรทัดเดียวและอยู่ในกรอบรูป", async ({ page, step, evidence }) => {
  test.setTimeout(FRESH_WITHIN_MS + 60_000)
  await page.setViewportSize({ width: 320, height: 640 })
  await step("320px หน้าแรก rail: ป้าย P1, P2 พอดีการ์ด", async () => {
    await openHome(page)
    await expectBadgeFits(cardIn(rail(page), "p1"))
    await expectBadgeFits(cardIn(rail(page), "p2"))
    await expectLayout(page, rail(page))
    await frame(rail(page), ["p1", "p2"])
    await evidence("after-home-rail-badge-320")
  })
})
