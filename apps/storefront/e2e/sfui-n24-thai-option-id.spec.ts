import type { Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, ok } from "./support/medusa"

// SFUI-N24 (spec 09 กฎ 137, AC-750 — qa #1169 D2): ปุ่มค่า option ที่เป็นอักษรไทยล้วนยาวเท่ากัน ("แดง"/"ฟ้า") ต้องเลือกได้ถูกตัว
// เดิม id ของ radio สร้างจากข้อความแล้วแทนอักขระที่ไม่ใช่ A-Za-z0-9_- ด้วย "-" → สองค่าได้ id เดียวกัน label ทุกปุ่มชี้ radio ตัวแรก
// กด "ฟ้า" แล้วได้ราคาและ v_id ของ "แดง" · สินค้าของ test เอง (ราคาต่างกันต่อสี) · afterAll ลบสินค้าและ option ของ test
test.use({ evidenceTarget: { feature: "r79", taskId: "SFUI-N24" } })
test.describe.configure({ mode: "serial" })

const RED = "แดง"
const BLUE = "ฟ้า"
const PRICES: Record<string, number> = { [RED]: 111, [BLUE]: 222 }

let admin: Headers
let handle = ""
let variantIds: Record<string, string> = {}
const productIds: string[] = []
const optionIds: string[] = []

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  const get = async (path: string) => ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), path)
  const { sales_channels } = await get("/admin/sales-channels?name=Default%20Sales%20Channel")
  const { shipping_profiles } = await get("/admin/shipping-profiles?type=default")
  handle = `sfuin24-thai-${Date.now()}`
  const { product } = await ok(
    await request.post(`${BACKEND_URL}/admin/products?fields=id,*options,*variants`, {
      headers: admin,
      data: {
        title: `SFUI-N24 ${handle}`,
        handle,
        status: "published",
        shipping_profile_id: shipping_profiles[0].id,
        sales_channels: [{ id: sales_channels[0].id }],
        options: [{ title: "สี", values: [RED, BLUE] }],
        variants: [RED, BLUE].map((color) => ({
          title: color,
          options: { สี: color },
          manage_inventory: false,
          prices: [{ currency_code: "thb", amount: PRICES[color] }],
        })),
      },
    }),
    "create product"
  )
  productIds.push(product.id)
  optionIds.push(...(product.options as { id: string }[]).map((o) => o.id))
  variantIds = Object.fromEntries((product.variants as { id: string; title: string }[]).map((v) => [v.title, v.id]))
  expect(Object.keys(variantIds).sort(), "variant ครบ 2 สี").toEqual([RED, BLUE].sort())
})

test.afterAll(async ({ request }) => {
  // ลบสินค้าก่อน option (option ที่ยังผูกสินค้าอยู่ลบไม่ได้)
  await deleteAllThenExpectOk(request, admin, productIds.map((id) => `/admin/products/${id}`))
  await deleteAllThenExpectOk(request, admin, optionIds.map((id) => `/admin/product-options/${id}`))
})

const option = (page: Page, value: string) =>
  page.getByTestId("product-options").getByTestId("option-button").filter({ hasText: new RegExp(`^${value}$`) })

// SFUI-N26 (spec 09 กฎ 138b, AC-753 — review #1170): ตรวจสถานะเลือกที่ radio ซึ่ง label (`option-button`) ผูกด้วย `for` แทน class ของ label
// และยืนยัน value ของ radio นั้น — ถ้า id ซ้ำ (บั๊ก SFUI-N24) label "ฟ้า" ชี้ radio ของ "แดง" → value ไม่ตรง
const expectSelected = async (page: Page, value: string) => {
  for (const color of [RED, BLUE]) {
    const id = await option(page, color).getAttribute("for")
    const radio = page.getByTestId("product-options").locator(`input[type="radio"][id="${id}"]`)
    await expect(radio).toHaveValue(color)
    if (color === value) await expect(radio).toBeChecked()
    else await expect(radio).not.toBeChecked()
  }
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`AC-750 ค่าไทยยาวเท่ากัน: กดฟ้า → ราคาและ v_id ของฟ้า แล้วกดแดงกลับได้แดง (${viewport.width})`, async ({ page, step, evidence }) => {
    await page.setViewportSize(viewport)
    await page.goto(`/${CC}/products/${handle}`)
    await expect(page.getByTestId("product-options").getByTestId("option-button")).toHaveText([RED, BLUE])

    for (const color of [BLUE, RED, BLUE]) {
      await step(`กด${color} → ราคา ฿${PRICES[color]} และ v_id ของ${color}`, async () => {
        await option(page, color).click()
        await expect(page).toHaveURL(new RegExp(`[?&]v_id=${variantIds[color]}(&|$)`))
        await expect(page.getByTestId("product-price")).toHaveAttribute("data-value", String(PRICES[color]))
        await expectSelected(page, color)
      })
    }
    await evidence(`01-thai-value-${viewport.width}`)
  })
}
