import type { Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, ok } from "./support/medusa"

// SFUI-N21 (spec 09 กฎ 135h, AC-734 — review #1154 nit): เปลี่ยนตัวเลือกบน PDP แล้วรูปใน `variant-image-gallery` เปลี่ยนตาม variant
// (VariantImageGallery อ่าน `?v_id=` ด้วย useSearchParams — PDP เขียน v_id เอง; FS-N7 เปลี่ยนวิธีเขียนเป็น History API จึงต้องมี e2e คุม)
// สินค้าของ test เอง: ตัวเลือกสี 2 ค่า, รูป 3 รูป — แดง = รูปที่ 1, น้ำเงิน = รูปที่ 2–3 (variant images ของ Medusa ≥ 2.11.2) · afterAll ลบสินค้า
test.use({ evidenceTarget: { feature: "r77", taskId: "SFUI-N21" } })
test.describe.configure({ mode: "serial" })

const IMAGE_BASE = "https://medusa-public-images.s3.eu-west-1.amazonaws.com"
const URLS = ["tee-black-front.png", "tee-white-front.png", "tee-black-back.png"].map((f) => `${IMAGE_BASE}/${f}`)
const RED = "แดง"
const BLUE = "น้ำเงิน"

let admin: Headers
let productId = ""
let handle = ""
let variantIds: Record<string, string> = {}
let imageIds: string[] = []

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  const get = async (path: string) => ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), path)
  const { sales_channels } = await get("/admin/sales-channels?name=Default%20Sales%20Channel")
  const { shipping_profiles } = await get("/admin/shipping-profiles?type=default")
  handle = `sfuin21-gallery-${Date.now()}`
  const { product } = await ok(
    await request.post(`${BACKEND_URL}/admin/products`, {
      headers: admin,
      data: {
        title: `SFUI-N21 ${handle}`,
        handle,
        status: "published",
        shipping_profile_id: shipping_profiles[0].id,
        sales_channels: [{ id: sales_channels[0].id }],
        images: URLS.map((url) => ({ url })),
        options: [{ title: "สี", values: [RED, BLUE] }],
        variants: [RED, BLUE].map((color) => ({
          title: color,
          options: { สี: color },
          manage_inventory: false,
          prices: [{ currency_code: "thb", amount: 500 }],
        })),
      },
    }),
    "create product"
  )
  productId = product.id
  const byUrl = new Map((product.images as { id: string; url: string }[]).map((i) => [i.url, i.id]))
  imageIds = URLS.map((url) => byUrl.get(url)!)
  expect(imageIds.every(Boolean), "รูปครบ 3").toBe(true)
  variantIds = Object.fromEntries(
    (product.variants as { id: string; title: string }[]).map((v) => [v.title, v.id])
  )
  for (const [color, add] of [
    [RED, [imageIds[0]]],
    [BLUE, [imageIds[1], imageIds[2]]],
  ] as const) {
    await ok(
      await request.post(`${BACKEND_URL}/admin/products/${productId}/variants/${variantIds[color]}/images/batch`, {
        headers: admin,
        data: { add },
      }),
      `variant images ${color}`
    )
  }
})

test.afterAll(async ({ request }) => {
  await deleteAllThenExpectOk(request, admin, [productId && `/admin/products/${productId}`])
})

const option = (page: Page, value: string) =>
  page.getByTestId("product-options").getByTestId("option-button").filter({ hasText: new RegExp(`^${value}$`) })
const galleryIds = (page: Page) =>
  page.getByTestId("variant-image-gallery").getByTestId("variant-image").evaluateAll((els) => els.map((el) => el.getAttribute("data-image-id")))

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`AC-734 เปลี่ยนตัวเลือกบน PDP → v_id และรูปใน gallery เปลี่ยนตาม variant (${viewport.width})`, async ({ page, step, evidence }) => {
    await page.setViewportSize(viewport)
    await page.goto(`/${CC}/products/${handle}`)
    await expect(page.getByTestId("variant-image-gallery")).toBeVisible()

    await step(`เลือก${RED} → v_id ของ${RED} และ gallery มีแค่รูปที่ 1`, async () => {
      await option(page, RED).click()
      await expect(page).toHaveURL(new RegExp(`[?&]v_id=${variantIds[RED]}(&|$)`))
      await expect.poll(() => galleryIds(page)).toEqual([imageIds[0]])
      await evidence(`01-gallery-red-${viewport.width}`)
    })

    await step(`เปลี่ยนเป็น${BLUE} → v_id ของ${BLUE} และ gallery เป็นรูปที่ 2–3`, async () => {
      await option(page, BLUE).click()
      await expect(page).toHaveURL(new RegExp(`[?&]v_id=${variantIds[BLUE]}(&|$)`))
      await expect.poll(() => galleryIds(page)).toEqual([imageIds[1], imageIds[2]])
      await evidence(`02-gallery-blue-${viewport.width}`)
    })

    await step(`กลับเป็น${RED} → gallery กลับเป็นรูปที่ 1`, async () => {
      await option(page, RED).click()
      await expect(page).toHaveURL(new RegExp(`[?&]v_id=${variantIds[RED]}(&|$)`))
      await expect.poll(() => galleryIds(page)).toEqual([imageIds[0]])
    })
  })
}
