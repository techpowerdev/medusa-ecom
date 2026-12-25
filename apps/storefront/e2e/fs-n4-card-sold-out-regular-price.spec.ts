import { Locator, Page } from "@playwright/test"

import { FLASH_CARD_SOLD_OUT_TEXT, flashNoRightsText } from "../src/lib/util/flash-sale"
import { convertToLocale } from "../src/lib/util/money"
import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, placeOrder, publishableKey } from "./support/medusa"

// FS-N4 (spec 03 กฎข้อ 56 a–b, d, AC-603): การ์ดสินค้าของแคมเปญแฟลชที่สิทธิ์หมดแสดงเหมือนสินค้าไม่มีแฟลช — ราคาปกติ ไม่มีป้าย
// ทั้ง collection, /search และ "สินค้าที่เกี่ยวข้อง" บน PDP; PDP ของสินค้านั้นยังแจ้งสิทธิ์หมด (`flash-sold-out`, กฎข้อ 38b)
// สินค้า X (แฟลช `total_cap: 1`) และ A อยู่ collection + product tag ใหม่ของ test ตัวเดียวกัน (`RelatedProducts` กรอง collection_id + tag_id)
// ขายครบด้วย manual payment (ไม่ใช้ Stripe); หา element ด้วย data-testid (ADR-014); afterAll ยกเลิก order, ปิดแคมเปญ และลบข้อมูลของ test
test.use({ evidenceTarget: { feature: "r74", taskId: "FS-N4" } })
test.describe.configure({ mode: "serial" })

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]

let admin: Headers
let pk: string
let name: string
let campaignId: string | undefined
let collection: { id: string; handle: string } | undefined
let tagId: string | undefined
let orderId: string | undefined
let regular = ""
const productIds: string[] = []
const handles: Record<"x" | "a", string> = { x: "", a: "" }
let variantX = ""

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
  const run = `${Date.now()}`
  name = `E2E FSN4 ${run}`
  const post = async (path: string, data: object) =>
    ok(await request.post(`${BACKEND_URL}${path}`, { headers: admin, data }), path)

  collection = (await post("/admin/collections", { title: `FS-N4 ${run}`, handle: `e2e-fsn4-${run}` })).collection
  tagId = (await post("/admin/product-tags", { value: `e2e-fsn4-${run}` })).product_tag.id

  for (const key of ["x", "a"] as const) {
    const { productId, variantId } = await createFlashProduct(request, admin, `FSN4${key.toUpperCase()}`, 100)
    productIds.push(productId)
    // ชื่อร่วม `name` ใช้ค้นหาทั้งสองการ์ดบน /search
    const { product } = await post(`/admin/products/${productId}?fields=id,handle`, {
      title: `${name} ${key.toUpperCase()}`,
      collection_id: collection!.id,
      tags: [{ id: tagId }],
    })
    handles[key] = product.handle
    if (key === "x") variantX = variantId
  }
  campaignId = await createFlashCampaign(request, admin, "FSN4", productIds[0], { total_cap: 1 })

  // ราคาปกติของ X จาก API (calculated_price ของ region thb) — ค่าที่คาดบนการ์ดหลังสิทธิ์หมด
  const store = { "x-publishable-api-key": pk }
  const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers: store }), "regions")
  const region = regions.find((r: { currency_code: string }) => r.currency_code === "thb")
  const { products } = await ok(
    await request.get(`${BACKEND_URL}/store/products?id=${productIds[0]}&region_id=${region.id}&fields=*variants.calculated_price`, {
      headers: store,
    }),
    "store product"
  )
  const amount = products[0].variants[0].calculated_price.calculated_amount
  regular = convertToLocale({ amount, currency_code: "thb" })
})

test.afterAll(async ({ request }) => {
  if (campaignId) await endFlashCampaign(request, admin, campaignId)
  await deleteAllThenExpectOk(request, admin, [
    orderId && `POST /admin/orders/${orderId}/cancel`,
    ...productIds.map((id) => `/admin/products/${id}`),
    collection && `/admin/collections/${collection.id}`,
    tagId && `/admin/product-tags/${tagId}`,
  ])
})

const cardIn = (scope: Page | Locator, handle: string): Locator =>
  scope.locator(`a[href="/${CC}/products/${handle}"]`).getByTestId("product-wrapper")
// PDP stream สินค้าที่เกี่ยวข้องผ่าน Suspense — ช่วงสั้นๆ มีสำเนาใน <div hidden> ของ React → นับเฉพาะรายการที่แสดงจริง
const related = (page: Page): Locator => page.getByTestId("related-products").filter({ visible: true })

/** การ์ด X: ราคาปกติ = ค่าจาก API, ไม่มี testid ขึ้นต้น `flash-` และไม่มีข้อความป้ายสิทธิ์หมด */
async function expectRegularCard(card: Locator) {
  await expect(card).toHaveCount(1, { timeout: 15_000 })
  await expect(card.getByTestId("price")).toHaveText(regular)
  await expect(card.locator('[data-testid^="flash-"]')).toHaveCount(0)
  await expect(card).not.toContainText(FLASH_CARD_SOLD_OUT_TEXT)
}

test("positive control: ก่อนขายครบ การ์ด X ใน collection มี flash-price", async ({ page, step }) => {
  await step("collection: การ์ด X มีราคาแฟลช", async () => {
    await page.goto(`/${CC}/collections/${collection!.handle}`)
    await expect(cardIn(page, handles.x).getByTestId("flash-price")).toBeVisible({ timeout: 15_000 })
  })
})

for (const viewport of VIEWPORTS) {
  test(`AC-603 ${viewport.width}px: สิทธิ์แฟลชหมด → การ์ด X ราคาปกติไม่มีป้ายใน collection, /search, สินค้าที่เกี่ยวข้อง; PDP ยังแจ้งสิทธิ์หมด`, async ({
    page,
    request,
    step,
    evidence,
  }) => {
    test.setTimeout(180_000)
    await page.setViewportSize(viewport)
    const w = viewport.width

    if (!orderId) {
      await step("ขาย X ครบ total_cap (manual payment)", async () => {
        orderId = (await placeOrder(request, pk, await createCustomer(request, pk), { variant: variantX, quantity: 1 })).id
      })
    }

    await step(`${w}px collection: การ์ด X ราคาปกติ ไม่มี flash-*`, async () => {
      await page.goto(`/${CC}/collections/${collection!.handle}`)
      const card = cardIn(page, handles.x)
      await expect(card.getByTestId("price")).toBeVisible({ timeout: 15_000 })
      await card.scrollIntoViewIfNeeded()
      await evidence(`collection-sold-out-${w}`)
      await expectRegularCard(card)
    })

    await step(`${w}px /search: การ์ด X ราคาปกติ ไม่มี flash-*`, async () => {
      await page.goto(`/${CC}/search?q=${encodeURIComponent(name)}`)
      await expect(cardIn(page, handles.a)).toHaveCount(1, { timeout: 15_000 })
      await expectRegularCard(cardIn(page, handles.x))
    })

    await step(`${w}px PDP ของ A: related-products มีการ์ด X`, async () => {
      // collection/search ส่งข้อมูลแฟลชจาก server; related-products อ่านฝั่ง client (server action ที่ body มี variant ของ X)
      // → รอ action ตอบก่อนตรวจ ไม่ assert บนราคา fallback ก่อนข้อมูลมา (แบบ fs-n3-related-flash)
      const flashAnswered = page.waitForResponse(
        (res) => res.request().method() === "POST" && !!res.request().headers()["next-action"] && (res.request().postData() ?? "").includes(variantX)
      )
      await page.goto(`/${CC}/products/${handles.a}`)
      await flashAnswered
      await expect(cardIn(related(page), handles.x)).toHaveCount(1, { timeout: 15_000 })
    })

    await step(`${w}px related-products: การ์ด X ราคาปกติ ไม่มี flash-*`, async () => {
      const card = cardIn(related(page), handles.x)
      await expectRegularCard(card)
      if (w === 390) {
        await card.scrollIntoViewIfNeeded()
        await evidence("related-sold-out-390")
      }
    })

    await step(`${w}px PDP ของ X: flash-sold-out ยังแจ้งสิทธิ์หมด`, async () => {
      await page.goto(`/${CC}/products/${handles.x}`)
      await expect(page.getByTestId("flash-sold-out")).toHaveText(flashNoRightsText("sold_out", true), { timeout: 15_000 })
      if (w === 390) await evidence("pdp-sold-out-390")
    })
  })
}
