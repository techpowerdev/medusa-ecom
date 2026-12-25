import { deleteAllThenExpectOk, expectNoneLeft } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOCKED_HANDLE_PREFIX, StockedProduct, groupBuyOrder, stockedProduct } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, adminHeaders, ok, publishableKey, signInAs, variantOf } from "./support/medusa"

// GB-N11: spec 04 AC-587 (กฎข้อ 64 c–d) — แถว `group-order-card` ใน /account/orders แสดงชื่อและรูปสินค้า 64px ด้วย `OrderItemsPreview`
// (CORE-N27) ใต้ชื่อแคมเปญที่ยังเป็นหัวแถว (Q-R73-4 ก); ข้อมูลจาก `order.items` ของ GB-8 (AC-586)
// สินค้าของ test เอง (`stockedProduct`) ที่ตั้ง thumbnail = URL ของ t-shirt ใน seed (`medusa-public-images.s3.eu-west-1.amazonaws.com`
// — ตรง `remotePatterns` ของ next.config.js) แบบ CORE-N27
test.use({ evidenceTarget: { feature: "r73", taskId: "GB-N11" } })

const ordersPath = `/${CC}/account/orders`

test("AC-587: แถวซื้อกลุ่มแสดงชื่อและรูปสินค้า 64px ใต้ชื่อแคมเปญ ที่ 390 และ 1280", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  let product: StockedProduct | undefined
  try {
    let orderId = ""
    let title = ""
    let customer: Awaited<ReturnType<typeof groupBuyOrder>>["customer"] | undefined

    await step("Given สินค้าที่มีรูปและลูกค้าที่ join กลุ่มด้วยสินค้านั้น (รอกลุ่ม)", async () => {
      const pk = await publishableKey(request, admin)
      const { productId: seedId } = await variantOf(request, pk, "t-shirt")
      const { product: seed } = await ok(
        await request.get(`${BACKEND_URL}/admin/products/${seedId}?fields=thumbnail`, { headers: admin }),
        "seed thumbnail"
      )
      expect(seed.thumbnail, "สินค้า seed มีรูป").toBeTruthy()
      product = await stockedProduct(request, admin, 5, { thumbnail: seed.thumbnail })
      const { product: created } = await ok(
        await request.get(`${BACKEND_URL}/admin/products/${product.productId}?fields=title`, { headers: admin }),
        "product title"
      )
      title = created.title
      const ctx = await groupBuyOrder(request, false, product.handle)
      orderId = ctx.orderId
      customer = ctx.customer
      await signInAs(context, baseURL!, customer)
    })

    const row = page.locator(`[data-testid="group-order-card"][data-order-id="${orderId}"]`)

    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1280, height: 800 },
    ]) {
      await step(`${viewport.width}: แถวมีชื่อแคมเปญ + ชื่อสินค้า + รูป 64×64 และไม่ล้นจอ`, async () => {
        await page.setViewportSize(viewport)
        await page.goto(ordersPath)
        await expect(page.getByTestId("group-orders")).toBeVisible()
        await expect(row).toHaveCount(1)
        await expect(row.getByTestId("group-order-campaign")).toBeVisible()
        await expect(row.getByTestId("order-items-preview")).toBeVisible()
        await expect(row.getByTestId("order-item")).toHaveCount(1)
        await expect(row.getByTestId("item-title")).toHaveText(title)
        await expect(row.getByTestId("item-quantity")).toHaveText("1")

        // ชื่อแคมเปญเป็นหัวแถว — preview อยู่ใต้หัวและเหนือแถว meta (กฎ 64c)
        const campaignBox = await row.getByTestId("group-order-campaign").boundingBox()
        const previewBox = await row.getByTestId("order-items-preview").boundingBox()
        const metaBox = await row.getByTestId("group-order-display-id").boundingBox()
        expect(campaignBox!.y + campaignBox!.height, "preview อยู่ใต้ชื่อแคมเปญ").toBeLessThanOrEqual(previewBox!.y)
        expect(previewBox!.y + previewBox!.height, "แถว meta อยู่ใต้ preview").toBeLessThanOrEqual(metaBox!.y)

        const thumb = await row.getByTestId("order-item-thumbnail").boundingBox()
        expect(thumb, "order-item-thumbnail มีขนาด").not.toBeNull()
        expect(Math.abs(thumb!.width - 64), `thumbnail กว้าง ${thumb!.width}`).toBeLessThanOrEqual(0.5)
        expect(Math.abs(thumb!.height - 64), `thumbnail สูง ${thumb!.height}`).toBeLessThanOrEqual(0.5)
        const img = row.getByTestId("order-item-thumbnail").locator("img")
        await expect(img).toHaveCount(1)
        await expect
          .poll(() => img.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0), {
            message: "รูปโหลดได้",
          })
          .toBe(true)

        if (viewport.width === 390) {
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
          expect(overflow, "scrollWidth ≤ innerWidth").toBeLessThanOrEqual(0)
        }
        await evidence(`group-order-product-${viewport.width}`)
      })
    }
  } finally {
    if (product) {
      await deleteAllThenExpectOk(request, admin, [`/admin/products/${product.productId}`])
      await expectNoneLeft(request, admin, product.run, STOCKED_HANDLE_PREFIX)
    }
  }
})
