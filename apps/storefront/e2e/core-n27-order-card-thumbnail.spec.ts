import type { Locator } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { createFlashProduct } from "./support/flash-sale"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  Customer,
  adminHeaders,
  createCustomer,
  ok,
  placeOrder,
  publishableKey,
  signInAs,
  variantOf,
} from "./support/medusa"

// CORE-N27: spec 01 AC-585 (กฎข้อ 207 b, e, f) — การ์ดใน /account/orders แสดงรูปสินค้าเป็น thumbnail 64px (`OrderItemsPreview` + shadcn `Item`)
// แทน `Thumbnail size="full"` (aspect 9/16 — รูปสูงหลายร้อย px); คงชื่อ/จำนวน/badge สถานะ/เลข order และไม่ล้นจอที่ 390
// สินค้าของ test เอง 2 ตัว (สินค้า seed มี thumbnail อยู่แล้ว — ใช้ไม่ได้กับเคส placeholder): ตัวที่มีรูปใช้ URL thumbnail ของ t-shirt ใน seed
// (`medusa-public-images.s3.eu-west-1.amazonaws.com` — ตรง `*.s3.*.amazonaws.com` ของ `remotePatterns` ใน next.config.js) และตัวที่ไม่มีรูป
test.use({ evidenceTarget: { feature: "r73", taskId: "CORE-N27" } })

type Font = { size: string; lineHeight: string; weight: string }

const font = (locator: Locator): Promise<Font> =>
  locator.evaluate((el) => {
    const s = getComputedStyle(el)
    return { size: s.fontSize, lineHeight: s.lineHeight, weight: s.fontWeight }
  })

// กฎ 207f: ค่าที่ render จริงบน build ของ develop `535b208e` (ก่อนแก้ — วัดด้วย getComputedStyle ที่ 390 และ 1280 ได้ค่าเดียวกัน)
// item-title = `text-xs leading-5` + `font-semibold`, item-quantity = `text-xs leading-5 font-normal`; หัวการ์ด (sfui-9d-font) วัดค่าเดียวกับ develop
const ITEM_TITLE: Font = { size: "12px", lineHeight: "20px", weight: "600" }
const ITEM_QUANTITY: Font = { size: "12px", lineHeight: "20px", weight: "400" }
const DISPLAY_ID_ROW: Font = { size: "16px", lineHeight: "24px", weight: "600" }
const CREATED_AT: Font = { size: "12px", lineHeight: "20px", weight: "400" }

const ordersPath = `/${CC}/account/orders`

test("AC-585: การ์ด order แสดง thumbnail 64px (มีรูป = img, ไม่มี = placeholder) คงชื่อ/สถานะ/ตัวอักษร ที่ 390 และ 1280", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const customer: Customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)

  const products: { id: string; title: string }[] = []
  const orders: { id: string; displayId: number }[] = []
  type Line = { id: string; title: string; variantId: string; order: { id: string; displayId: number } }
  const lines: Line[] = []
  try {
    await step("Given สินค้ามีรูป 1 ตัว + ไม่มีรูป 1 ตัว และ order ของแต่ละตัว 1 ใบ", async () => {
      const { productId: seedId } = await variantOf(request, pk, "t-shirt")
      const { product: seed } = await ok(
        await request.get(`${BACKEND_URL}/admin/products/${seedId}?fields=thumbnail`, { headers: admin }),
        "seed thumbnail"
      )
      expect(seed.thumbnail, "สินค้า seed มีรูป").toBeTruthy()
      const created: { id: string; title: string; variantId: string }[] = []
      for (const [tag, thumbnail] of [
        ["N27IMG", seed.thumbnail as string],
        ["N27NOIMG", null],
      ] as const) {
        const { productId, variantId } = await createFlashProduct(request, admin, tag, 5)
        const { product } = await ok(
          await request.post(`${BACKEND_URL}/admin/products/${productId}?fields=id,title,thumbnail`, {
            headers: admin,
            data: { thumbnail },
          }),
          "thumbnail"
        )
        products.push({ id: productId, title: product.title })
        created.push({ id: productId, title: product.title, variantId })
      }
      for (const p of created) {
        const order = await placeOrder(request, pk, customer, { variant: p.variantId })
        orders.push(order)
        lines.push({ ...p, order })
      }
    })
    const [withImage, noImage] = lines

    const card = (o: { displayId: number }) =>
      page.getByTestId("order-card").filter({
        has: page.getByTestId("order-display-id").getByText(String(o.displayId), { exact: true }),
      })

    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1280, height: 800 },
    ]) {
      await step(`${viewport.width}: thumbnail 64×64, แถวสินค้าสูง ≤ 96px, ชื่อ/สถานะ/เลข order และตัวอักษรเดิม`, async () => {
        await page.setViewportSize(viewport)
        await page.goto(ordersPath)
        await expect(page.getByTestId("order-card")).toHaveCount(2)

        for (const p of [withImage, noImage]) {
          const c = card(p.order)
          await expect(c.getByTestId("order-items-preview")).toBeVisible()
          await expect(c.getByTestId("order-item")).toHaveCount(1)
          await expect(c.getByTestId("item-title")).toHaveText(p.title)
          await expect(c.getByTestId("item-quantity")).toHaveText("1")
          await expect(c.getByTestId("order-card-status")).toBeVisible()
          await expect(c.getByTestId("order-display-id")).toBeVisible()

          const thumb = await c.getByTestId("order-item-thumbnail").boundingBox()
          expect(thumb, "order-item-thumbnail มีขนาด").not.toBeNull()
          expect(Math.abs(thumb!.width - 64), `thumbnail กว้าง ${thumb!.width}`).toBeLessThanOrEqual(0.5)
          expect(Math.abs(thumb!.height - 64), `thumbnail สูง ${thumb!.height}`).toBeLessThanOrEqual(0.5)
          const item = await c.getByTestId("order-item").boundingBox()
          expect(item!.height, `order-item สูง ${item!.height}`).toBeLessThanOrEqual(96)

          expect.soft(await font(c.getByTestId("item-title"))).toEqual(ITEM_TITLE)
          expect.soft(await font(c.getByTestId("item-quantity"))).toEqual(ITEM_QUANTITY)
          expect.soft(await font(c.getByTestId("order-display-id").locator(".."))).toEqual(DISPLAY_ID_ROW)
          expect.soft(await font(c.getByTestId("order-created-at"))).toEqual(CREATED_AT)
        }

        // มีรูป → img ที่โหลดได้จริง (ไม่ใช่รูปแตก); ไม่มีรูป → placeholder (ไม่มี img)
        // (`sizes="64px"` ตรวจใน unit AC-584 — next.config.js ตั้ง `unoptimized` จึงไม่มี attribute `sizes` ใน build)
        const img = card(withImage.order).getByTestId("order-item-thumbnail").locator("img")
        await expect(img).toHaveCount(1)
        await expect
          .poll(() => img.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0), {
            message: "รูปโหลดได้",
          })
          .toBe(true)
        const placeholder = card(noImage.order).getByTestId("order-item-thumbnail")
        await expect(placeholder.locator("img")).toHaveCount(0)
        await expect(placeholder.locator("svg")).toHaveCount(1)

        if (viewport.width === 390) {
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
          expect(overflow, "scrollWidth ≤ innerWidth").toBeLessThanOrEqual(0)
        }
        await evidence(`orders-thumbnail-${viewport.width}`)
      })
    }
  } finally {
    await deleteAllThenExpectOk(request, admin, [
      ...orders.map((o) => `POST /admin/orders/${o.id}/cancel`),
      ...products.map((p) => `/admin/products/${p.id}`),
    ])
  }
})
