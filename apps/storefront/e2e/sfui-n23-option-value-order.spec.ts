import type { APIRequestContext, Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, ok } from "./support/medusa"

// SFUI-N23 (spec 09 กฎ 136, AC-746–747 — owner 2026-12-27 "ตามที่แอดมินตั้ง แล้วตามตัวเลข"): ปุ่มค่า option บน PDP
// เรียงตาม `rank` ของ product option value แล้วค่าที่ไม่มี rank เรียงแบบ natural — เดิมตามลำดับที่ API คืน (qa #1166 เห็น 1000, 2000, 500)
// สินค้าของ test เอง 2 ตัว (ค่า 500/1000/2000): (ก) ไม่มี rank · (ข) ตั้ง ranks ผ่าน `POST /admin/product-options/:id` ก่อนเปิดหน้าครั้งแรก
// (PDP cache ข้อมูลแคตตาล็อก 60 วิ — ADR-017 — จึงไม่เปิดหน้าก่อนตั้ง rank) · afterAll ลบสินค้าและ option ของ test
test.use({ evidenceTarget: { feature: "r79", taskId: "SFUI-N23" } })
test.describe.configure({ mode: "serial" })

const VALUES = ["1000", "2000", "500"]
// ตั้ง rank ให้ 2 ค่า — ค่าที่ไม่มี rank (500) ต้องอยู่หลัง แม้ตัวเลขน้อยกว่า
const RANKS = { "2000": 0, "1000": 1 }

let admin: Headers
const handles = { plain: "", ranked: "" }
const productIds: string[] = []
const optionIds: string[] = []

const createProduct = async (request: APIRequestContext, kind: keyof typeof handles) => {
  const get = async (path: string) => ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), path)
  const { sales_channels } = await get("/admin/sales-channels?name=Default%20Sales%20Channel")
  const { shipping_profiles } = await get("/admin/shipping-profiles?type=default")
  const handle = `sfuin23-${kind}-${Date.now()}`
  const { product } = await ok(
    await request.post(`${BACKEND_URL}/admin/products?fields=id,*options`, {
      headers: admin,
      data: {
        title: `SFUI-N23 ${handle}`,
        handle,
        status: "published",
        shipping_profile_id: shipping_profiles[0].id,
        sales_channels: [{ id: sales_channels[0].id }],
        options: [{ title: "ขนาด", values: VALUES }],
        variants: VALUES.map((size) => ({
          title: size,
          options: { ขนาด: size },
          manage_inventory: false,
          prices: [{ currency_code: "thb", amount: 500 }],
        })),
      },
    }),
    `create product ${kind}`
  )
  productIds.push(product.id)
  const optionId = (product.options as { id: string }[])[0].id
  optionIds.push(optionId)
  handles[kind] = handle
  return optionId
}

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  await createProduct(request, "plain")
  const rankedOption = await createProduct(request, "ranked")
  // validator `AdminUpdateProductOption.ranks` = record<value, number> (Medusa 2.23.1) — ตั้งเฉพาะค่าที่ระบุ
  const { product_option } = await ok(
    await request.post(`${BACKEND_URL}/admin/product-options/${rankedOption}?fields=id,*values`, {
      headers: admin,
      data: { ranks: RANKS },
    }),
    "set ranks"
  )
  const saved = Object.fromEntries((product_option.values as { value: string; rank: number | null }[]).map((v) => [v.value, v.rank]))
  expect(saved, "rank ถูกบันทึกตามที่ตั้ง").toEqual({ "2000": 0, "1000": 1, "500": null })
})

test.afterAll(async ({ request }) => {
  // ลบสินค้าก่อน option (option ที่ยังผูกสินค้าอยู่ลบไม่ได้)
  await deleteAllThenExpectOk(request, admin, productIds.map((id) => `/admin/products/${id}`))
  await deleteAllThenExpectOk(request, admin, optionIds.map((id) => `/admin/product-options/${id}`))
})

const optionLabels = (page: Page) => page.getByTestId("product-options").getByTestId("option-button")

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`AC-746 ค่า option ไม่มี rank → ปุ่มเรียง 500, 1000, 2000 (${viewport.width})`, async ({ page, step, evidence }) => {
    await page.setViewportSize(viewport)
    await page.goto(`/${CC}/products/${handles.plain}`)
    await step("ปุ่มค่า option เรียงแบบตัวเลข", async () => {
      await expect(optionLabels(page)).toHaveText(["500", "1000", "2000"])
      await evidence(`01-natural-${viewport.width}`)
    })
  })

  test(`AC-747 ตั้ง ranks ผ่าน admin → ปุ่มเรียงตาม rank แล้วค่าที่ไม่มี rank ต่อท้าย (${viewport.width})`, async ({ page, step, evidence }) => {
    await page.setViewportSize(viewport)
    await page.goto(`/${CC}/products/${handles.ranked}`)
    await step("ปุ่มเรียง 2000, 1000 (ตาม rank) แล้ว 500 (ไม่มี rank)", async () => {
      await expect(optionLabels(page)).toHaveText(["2000", "1000", "500"])
      await evidence(`02-ranked-${viewport.width}`)
    })
  })
}
