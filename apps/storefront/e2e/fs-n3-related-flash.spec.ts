import { Locator, Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, placeOrder, publishableKey } from "./support/medusa"

// FS-N3 (spec 03 กฎข้อ 55e, AC-591): การ์ดใน "สินค้าที่เกี่ยวข้อง" ของ PDP (หน้า static) แสดงราคา flash ฝั่ง client ผ่าน
// `CardFlashPricesProvider` + `liveFlash` — สินค้า A, B อยู่ collection + product tag ใหม่ของ test ตัวเดียวกัน (`RelatedProducts` กรอง
// `collection_id` + `tag_id`) แคมเปญ flash ครอบ B (`total_cap: 1`); ขายครบ (manual payment ไม่ใช้ Stripe) → การ์ด B ราคาปกติ ไม่มีราคา flash
// (ไม่ตรวจป้ายสิทธิ์หมดของการ์ด — FS-N4 เอาออก; ไฟล์นี้ไม่อ้าง testid ของป้ายนั้นตาม AC-591)
// หา element ด้วย data-testid (ADR-014); afterAll ยกเลิก order, ปิดแคมเปญ และลบสินค้า/collection/tag ของ test
test.use({ evidenceTarget: { feature: "r74", taskId: "FS-N3" } })

let admin: Headers
let pk: string
let run: string
let campaignId: string | undefined
let collectionId: string | undefined
let tagId: string | undefined
let orderId: string | undefined
const productIds: string[] = []
const handles: Record<"a" | "b", string> = { a: "", b: "" }
let variantB = ""

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
  run = `${Date.now()}`
  const post = async (path: string, data: object) =>
    ok(await request.post(`${BACKEND_URL}${path}`, { headers: admin, data }), path)

  const { collection } = await post("/admin/collections", { title: `FS-N3 ${run}`, handle: `e2e-fsn3-${run}` })
  collectionId = collection.id
  const { product_tag } = await post("/admin/product-tags", { value: `e2e-fsn3-${run}` })
  tagId = product_tag.id

  for (const key of ["a", "b"] as const) {
    const { productId, variantId } = await createFlashProduct(request, admin, `FSN3${key.toUpperCase()}`, 100)
    productIds.push(productId)
    const { product } = await post(`/admin/products/${productId}?fields=id,handle`, {
      collection_id: collectionId,
      tags: [{ id: tagId }],
    })
    handles[key] = product.handle
    if (key === "b") variantB = variantId
  }
  campaignId = await createFlashCampaign(request, admin, "FSN3", productIds[1], { total_cap: 1 })
})

test.afterAll(async ({ request }) => {
  if (campaignId) await endFlashCampaign(request, admin, campaignId)
  await deleteAllThenExpectOk(request, admin, [
    orderId && `POST /admin/orders/${orderId}/cancel`,
    ...productIds.map((id) => `/admin/products/${id}`),
    collectionId && `/admin/collections/${collectionId}`,
    tagId && `/admin/product-tags/${tagId}`,
  ])
})

// PDP stream สินค้าที่เกี่ยวข้องผ่าน Suspense — ช่วงสั้นๆ มีสำเนาใน <div hidden> ของ React ซ้อนอยู่ → นับเฉพาะรายการที่แสดงจริง
const related = (page: Page): Locator => page.getByTestId("related-products").filter({ visible: true })
const cardB = (page: Page): Locator =>
  related(page).locator(`a[href="/${CC}/products/${handles.b}"]`).getByTestId("product-wrapper")
const baht = async (el: Locator) => Number((await el.textContent())?.replace(/[^\d.]/g, "") || NaN)

test("AC-591: สินค้าที่เกี่ยวข้องบน PDP แสดงราคา flash ของการ์ด B และราคาปกติเมื่อขายครบ", async ({ page, request, step, evidence }) => {
  test.setTimeout(150_000)
  await page.setViewportSize({ width: 1280, height: 900 })

  await step("เปิด PDP ของ A: related-products มีการ์ด B", async () => {
    await page.goto(`/${CC}/products/${handles.a}`)
    await expect(cardB(page)).toHaveCount(1, { timeout: 15_000 })
    await cardB(page).scrollIntoViewIfNeeded()
  })

  await step("การ์ด B: flash-price ต่ำกว่า flash-original-price", async () => {
    const b = cardB(page)
    await expect(b.getByTestId("flash-price")).toBeVisible({ timeout: 15_000 })
    await expect
      .poll(async () => (await baht(b.getByTestId("flash-price"))) < (await baht(b.getByTestId("flash-original-price"))), {
        message: "ราคา flash < ราคาเดิม",
      })
      .toBe(true)
    await b.scrollIntoViewIfNeeded()
    await evidence("01-related-flash-price-1280")
  })

  await step("ขาย B ครบ total_cap (manual payment) แล้วเปิด PDP ของ A ใหม่", async () => {
    orderId = (await placeOrder(request, pk, await createCustomer(request, pk), { variant: variantB, quantity: 1 })).id
    // รอ server action ข้อมูล flash ของสินค้าที่เกี่ยวข้อง (body มี variant ของ B) ตอบหลังโหลดใหม่ — ไม่ assert บนราคา fallback ก่อนข้อมูลมา
    const flashAnswered = page.waitForResponse(
      (res) => res.request().method() === "POST" && !!res.request().headers()["next-action"] && (res.request().postData() ?? "").includes(variantB)
    )
    await page.reload()
    await flashAnswered
    await expect(cardB(page)).toHaveCount(1, { timeout: 15_000 })
    await cardB(page).scrollIntoViewIfNeeded()
  })

  await step("การ์ด B: ราคาปกติ (price) และไม่มีราคา flash", async () => {
    const b = cardB(page)
    await expect(b.getByTestId("price")).toBeVisible()
    await expect.poll(() => b.getByTestId("flash-price").count(), { message: "ไม่มี flash-price บนการ์ด B" }).toBe(0)
    await b.scrollIntoViewIfNeeded()
    await evidence("02-related-regular-price-1280")
  })
})
