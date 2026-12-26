import { APIRequestContext, Locator, Page, Request } from "@playwright/test"

import { deleteAllThenExpectOk, expectNoneLeft } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, endFlashCampaign } from "./support/flash-sale"
import {
  STOREFRONT_COUNTRY as CC,
  Customer,
  Headers,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  publishableKey,
  variantOf,
} from "./support/medusa"
import { isServerAction } from "./support/server-action"
import { THAI } from "./support/thai-text"

// FS-N6 (spec 03 กฎข้อ 58 e–g, AC-663/664): "เหลือ N ชิ้น" ของการ์ดแคมเปญแฟลชหน้าแรก (ISR + Data Cache ≤ ~90 วินาที — ADR-017)
// และหน้า "ดูทั้งหมด" อ่านจาก response สดเดิม (`flash_sales`) — ขายครบภายในช่วง cache แล้วต้องไม่มี "เหลือ 1 ชิ้น" คู่ "สิทธิ์หมดแล้ว"
// แคมเปญ F `total_cap: 1`, `show_remaining: true` ครอบ collection ใหม่ 2 สินค้า; หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r76", taskId: "FS-N6" } })
test.describe.configure({ mode: "serial" })

const PRICE = 1000
const COUNT = 2
const FRESH_WITHIN_MS = 90_000
const REMAINING_ONE = "เหลือ 1 ชิ้น"
/** "เหลือ N ชิ้น" (ไม่ใช่ "เหลือเวลา" ของนับถอยหลัง) */
const REMAINING_ANY = /เหลือ \d+ ชิ้น/
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]

let admin: Headers
let pk: string
let run: string
let collectionId = ""
let campaignF = ""
let createdAt = 0
let customer: Customer
let cartId = ""
const productIds: string[] = []
const variants: string[] = []
const orders: string[] = []

const storeHeaders = (): Headers => ({ authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk })

async function createProduct(request: APIRequestContext, i: number, thumbnail: string) {
  const get = (path: string) => request.get(`${BACKEND_URL}${path}`, { headers: admin })
  const { sales_channels } = await ok(await get("/admin/sales-channels?limit=1"), "sales channel")
  const { shipping_profiles } = await ok(await get("/admin/shipping-profiles?type=default"), "shipping profile")
  const { product } = await ok(
    await request.post(`${BACKEND_URL}/admin/products?fields=id,handle,*variants`, {
      headers: admin,
      data: {
        title: `E2E FSN6 ${i} ${run}`,
        handle: `e2e-fsn6-${i}-${run}`,
        status: "published",
        thumbnail,
        collection_id: collectionId,
        shipping_profile_id: shipping_profiles[0].id,
        sales_channels: [{ id: sales_channels[0].id }],
        options: [{ title: "Size", values: ["M"] }],
        variants: [
          { title: "M", sku: `FSN6-${i}-${run}`, options: { Size: "M" }, manage_inventory: false, prices: [{ currency_code: "thb", amount: PRICE }] },
        ],
      },
    }),
    "create product"
  )
  productIds.push(product.id)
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
    await request.post(`${BACKEND_URL}/admin/collections`, { headers: admin, data: { title: `FS-N6 ${run}`, handle: `e2e-fsn6-${run}` } }),
    "collection"
  )
  collectionId = collection.id
  for (let i = 0; i < COUNT; i++) await createProduct(request, i, seed.thumbnail)
  campaignF = await createFlashCampaign(request, admin, "FSN6F", "", { total_cap: 1, show_countdown: true, show_remaining: true }, [
    { attribute: "items.product.collection_id", operator: "in", values: [collectionId] },
  ])
  createdAt = Date.now()

  // (0) เตรียมนอกช่วงจับเวลา: ลูกค้า login + cart มีสินค้า F 1 ชิ้น + ที่อยู่/วิธีส่ง/payment session พร้อม — ขั้น 2 เหลือแค่ complete cart
  customer = await createCustomer(request, pk)
  cartId = await cartReadyForPayment(request, pk, customer, { variant: variants[0], quantity: 1 })
  const { payment_collection } = await ok(
    await request.post(`${BACKEND_URL}/store/payment-collections`, { headers: storeHeaders(), data: { cart_id: cartId } }),
    "payment collection"
  )
  await ok(
    await request.post(`${BACKEND_URL}/store/payment-collections/${payment_collection.id}/payment-sessions`, {
      headers: storeHeaders(),
      data: { provider_id: "pp_system_default" },
    }),
    "payment session"
  )
})

test.afterAll(async ({ request }) => {
  if (campaignF) await endFlashCampaign(request, admin, campaignF)
  await deleteAllThenExpectOk(request, admin, [
    ...orders.map((id) => `POST /admin/orders/${id}/cancel`),
    ...productIds.map((id) => `/admin/products/${id}`),
    collectionId && `/admin/collections/${collectionId}`,
  ])
  await expectNoneLeft(request, admin, run, "e2e-fsn6-")
})

const cardOf = (page: Page) => page.locator(`[data-testid="flash-campaign-card"][data-campaign-id="${campaignF}"]`)

/** reload จน `ready` ผ่าน (ISR / Data Cache ≤ 90 วินาทีนับจาก `since`) */
async function openUntil(page: Page, path: string, ready: () => Promise<void>, since: number) {
  await expect(async () => {
    await page.goto(path)
    await ready()
  }).toPass({ intervals: [2_000, 5_000], timeout: Math.max(since + FRESH_WITHIN_MS - Date.now(), 15_000) })
}

/** HTML ของการ์ด F จาก response ของหน้าแรก (ไม่รัน JS) — ใช้พิสูจน์ว่า cache ยังเป็นค่าก่อนขายครบ */
const cardHtml = (html: string) => {
  const start = html.indexOf(`data-campaign-id="${campaignF}"`)
  return start < 0 ? "" : html.slice(start, html.indexOf("</li>", start))
}

/** รูป (lazy) ของทุกชิ้นโหลดเสร็จก่อนถ่าย evidence */
async function imagesLoaded(images: Locator) {
  for (let i = 0; i < (await images.count()); i++) {
    await images.nth(i).scrollIntoViewIfNeeded()
    await expect(images.nth(i)).toHaveJSProperty("complete", true)
  }
}

async function expectHomeLive(page: Page) {
  const card = cardOf(page)
  const items = card.getByTestId("flash-campaign-product")
  await expect(items).toHaveCount(COUNT)
  await expect
    .poll(() => card.locator('[data-testid="flash-campaign-product"][data-quota-full="true"]').count(), { timeout: 15_000 })
    .toBe(COUNT)
  // กฎ 58e: ข้อมูลสดชุดเดียวกัน → ไม่มี "เหลือ N ชิ้น" คู่กับ "สิทธิ์หมดแล้ว"
  await expect(card.getByTestId("flash-campaign-remaining")).toHaveCount(0)
  await expect(card.getByTestId("flash-campaign-item-quota-full")).toHaveCount(COUNT)
}

test("AC-663/664 ขายครบภายในช่วง cache → หัวการ์ดหน้าแรก + หน้า ดูทั้งหมด ไม่มี เหลือ 1 ชิ้น คู่ สิทธิ์หมดแล้ว", async ({
  page,
  request,
  evidence,
}) => {
  test.setTimeout(FRESH_WITHIN_MS * 2 + 180_000)
  await page.setViewportSize(VIEWPORTS[0])
  const campaignPath = `/${CC}/flash-sales/${campaignF}`
  const pageRemaining = page.getByTestId("flash-campaign-page-remaining")

  // positive control หน้า "ดูทั้งหมด" (AC-664 (2)): ก่อนขายครบมี "เหลือ 1 ชิ้น" เหนือ grid
  await openUntil(page, campaignPath, () => expect(pageRemaining).toHaveText(REMAINING_ONE, { timeout: 2_000 }), createdAt)
  await expect(pageRemaining).toHaveText(THAI)
  await expect(page.getByTestId("flash-campaign-page-header")).not.toContainText(REMAINING_ANY)
  await imagesLoaded(page.getByTestId("products-list").locator("img"))
  await page.evaluate(() => window.scrollTo(0, 0))
  await evidence("before-sold-out-campaign-page-390")

  // (1) positive control หน้าแรก: การ์ด F มี "เหลือ 1 ชิ้น"
  const card = cardOf(page)
  await openUntil(
    page,
    `/${CC}`,
    () => expect(card.getByTestId("flash-campaign-remaining")).toHaveText(REMAINING_ONE, { timeout: 2_000 }),
    createdAt
  )
  const homeSeenAt = Date.now()

  // (2) ขายครบ: complete cart ที่เตรียมไว้ (ขั้น 0)
  const completed = await ok(
    await request.post(`${BACKEND_URL}/store/carts/${cartId}/complete`, { headers: storeHeaders() }),
    "complete cart"
  )
  expect(completed.type, completed.type === "order" ? "complete cart คืน order" : `complete cart: ${completed.type}`).toBe("order")
  orders.push(completed.order.id)

  // (3) พิสูจน์ว่า cache ของหน้าแรกยังค้าง: HTML (ไม่รัน JS) ของการ์ด F ยังเป็น "เหลือ 1 ชิ้น"
  const cached = cardHtml(await (await page.request.get(`/${CC}`)).text())
  expect(
    cached.includes(REMAINING_ONE),
    `cache ของหน้าแรกหมดก่อนพิสูจน์ (ผ่านไป ${Math.round((Date.now() - homeSeenAt) / 1000)} วินาทีหลังเห็นการ์ด) — test ไม่ได้พิสูจน์ข้อมูลสด`
  ).toBe(true)

  // (4) reload: HTML ยังเป็นค่าเดิมจาก cache แต่ข้อมูลสดแทนที่ → ทุกชิ้นสิทธิ์หมด และไม่มี "เหลือ N ชิ้น"
  for (const [i, viewport] of VIEWPORTS.entries()) {
    await page.setViewportSize(viewport)
    const res = await page.goto(`/${CC}`)
    if (i === 0) expect(cardHtml(await res!.text()).includes(REMAINING_ONE), "HTML ที่ reload ยังมาจาก cache").toBe(true)
    await expectHomeLive(page)
    await imagesLoaded(card.locator("img"))
    await card.scrollIntoViewIfNeeded()
    await evidence(`after-home-campaign-${viewport.width}`)
  }

  // AC-664 (2): หน้า "ดูทั้งหมด" (dynamic) หลังขายครบ — ไม่มี "เหลือ" ทั้งเหนือ grid และในหัวหน้า; การ์ดทุกใบสิทธิ์หมด
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport)
    await page.goto(campaignPath)
    const list = page.getByTestId("products-list")
    await expect(list.getByTestId("product-wrapper")).toHaveCount(COUNT)
    await expect(list.locator('[data-testid="product-wrapper"][data-quota-full="true"]')).toHaveCount(COUNT)
    await expect(pageRemaining).toHaveCount(0)
    await expect(page.getByTestId("flash-campaign-page-header")).not.toContainText(REMAINING_ANY)
    await imagesLoaded(list.locator("img"))
    await page.evaluate(() => window.scrollTo(0, 0))
    await evidence(`after-campaign-page-${viewport.width}`)
  }
})

/**
 * AC-663 (5) กฎ 58f: ไม่เพิ่ม request — server action ข้อมูลแฟลช (`getActiveFlashSalesForCards`) ที่ส่ง variant ของ F ต่อการโหลดหน้าแรก =
 * 1 ครั้งจากส่วนแคมเปญ (`CardFlashPricesProvider` เดียว — หัวการ์ดอ่านจาก response นี้) + 1 ครั้งต่อ rail ของ collection ใหม่ถ้า rail นั้นขึ้นในหน้านี้
 * (rail มาจาก cache `listCollections` แยก — นับจาก DOM ของการโหลดเดียวกัน) และทุกครั้งเป็น action id เดียวกัน; ไม่นับ action อื่นของหน้า
 * (จำนวนขึ้นกับ collection/rail ทั้งร้าน) — test เดียวกันผ่านบน build ของ develop f2542722 (ก่อนแก้) = จำนวนเท่าเดิม
 * FS-N8 (spec 03 กฎข้อ 59, AC-713): หลัง poll ผ่าน ตรวจซ้ำว่าตัวนับไม่เพิ่ม
 */
test("AC-663 (5) server action ข้อมูลแฟลชต่อการโหลดหน้าแรกไม่เพิ่ม (กฎ 58f)", async ({ page }) => {
  test.setTimeout(FRESH_WITHIN_MS + 60_000)
  const card = cardOf(page)
  await openUntil(page, `/${CC}`, () => expect(card.getByTestId("flash-campaign-product")).toHaveCount(COUNT, { timeout: 2_000 }), createdAt)

  // Next ส่ง server action ทีละตัวตามคิว → นับ request ที่ส่ง variant ของ F และรอจนทุก action ที่ยิงแล้วตอบครบ (ไม่ใช้ networkidle — กฎ 119 spec 09)
  const isFlash = (req: Request) => isServerAction(req, (body) => variants.some((id) => body.includes(id)))
  const flash: Request[] = []
  let started = 0
  let answered = 0
  const onRequest = (req: Request) => {
    if (!isServerAction(req)) return
    started++
    if (isFlash(req)) flash.push(req)
  }
  const onDone = (req: Request) => {
    if (isServerAction(req)) answered++
  }
  page.on("request", onRequest)
  page.on("requestfinished", onDone)
  page.on("requestfailed", onDone)
  await page.goto(`/${CC}`)
  // rail เป็น server component — อยู่ใน HTML ของการโหลดนี้ตั้งแต่แรก
  const rails = await page.locator(`[data-testid="product-rail-view-all"][href$="/collections/e2e-fsn6-${run}"]`).count()
  await expect(card.locator('[data-testid="flash-campaign-product"] [data-testid="flash-price"]')).toHaveCount(COUNT, { timeout: 15_000 })
  await expect
    .poll(() => ({ flash: flash.length >= 1 + rails, drained: started === answered }), { timeout: 15_000 })
    .toEqual({ flash: true, drained: true })
  // FS-N8 (review #1117 nit): action ที่ยังค้างในคิวของ Next ตอน poll ผ่านจะยิงต่อทันที → ตรวจซ้ำจนตัวนับนิ่ง 3 รอบติด (ห่าง 500ms)
  // และคิวว่าง แทนการรอเวลาตายตัว — ถ้ามี action เพิ่ม ตัวนับจะนิ่งที่ค่าใหม่แล้ว assert จำนวนด้านล่างล้ม
  let last = -1
  let stable = 0
  await expect(() => {
    stable = started === answered && started === last ? stable + 1 : 0
    last = started
    expect(stable, "ตัวนับ server action นิ่งและคิวว่าง").toBeGreaterThanOrEqual(3)
  }).toPass({ intervals: [500], timeout: 15_000 })
  page.off("request", onRequest)
  page.off("requestfinished", onDone)
  page.off("requestfailed", onDone)

  expect(rails, "rail ของ collection ใหม่ขึ้นได้ไม่เกิน 1").toBeLessThanOrEqual(1)
  expect(flash.length, `action ที่ส่ง variant ของ F = แคมเปญ 1 + rail ${rails}`).toBe(1 + rails)
  expect(new Set(flash.map((req) => req.headers()["next-action"])).size, "เป็น action id เดียวกัน (ข้อมูลแฟลชของการ์ด)").toBe(1)
})
