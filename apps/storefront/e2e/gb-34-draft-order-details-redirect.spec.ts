import { BACKEND_URL, expect, test } from "./support/fixtures"
import { groupBuyOrder } from "./support/group-buy"
import { createCustomer, signInAs, STOREFRONT_COUNTRY as CC } from "./support/medusa"

// GB-34 (spec 04 กฎข้อ 60, AC-234): draft order ของกลุ่มไม่อยู่ใน `GET /store/orders/:id` ของ Medusa
// → หน้า /<cc>/account/orders/details/<id> พาเจ้าของไปหน้าจ่ายเงินของ order (PAY-3b) แทน 404;
// ลูกค้าคนอื่นเปิด URL เดียวกัน → 404 ตามเดิม (ไม่ redirect/ไม่เปิดเผยว่ามี order)
test.use({ evidenceTarget: { feature: "group-buying", taskId: "GB-34" } })

test.describe("หน้ารายละเอียดของ draft order กลุ่ม (AC-234)", () => {
  test("เจ้าของ → redirect หน้าจ่ายเงินของ order", async ({ page, context, request, baseURL, evidence }) => {
    const ctx = await groupBuyOrder(request, true)
    await signInAs(context, baseURL!, ctx.customer)

    const res = await page.goto(`/${CC}/account/orders/details/${ctx.orderId}`)
    expect(res!.status(), "ไม่ใช่ 404").toBeLessThan(400)
    await expect(page).toHaveURL(new RegExp(`/${CC}/account/orders/${ctx.orderId}/pay$`))
    await expect(page.getByTestId("order-pay-page")).toBeVisible()
    await expect(page.getByTestId("order-pay-form")).toBeVisible()
    await evidence("01-draft-order-details-redirect-pay")
  })

  test("ลูกค้าอื่น → 404 ไม่ redirect", async ({ page, context, request, baseURL, evidence }) => {
    const ctx = await groupBuyOrder(request, true)
    // ยืนยันฝั่ง backend ว่า draft order ไม่ใช่ของลูกค้าคนนี้ (GB-8 → 404)
    const other = await createCustomer(request, ctx.pk)
    const gb8 = await request.get(`${BACKEND_URL}/store/customers/me/group-buy/orders/${ctx.orderId}`, {
      headers: { authorization: `Bearer ${other.token}`, "x-publishable-api-key": ctx.pk },
    })
    expect(gb8.status()).toBe(404)
    await signInAs(context, baseURL!, other)

    const path = `/${CC}/account/orders/details/${ctx.orderId}`
    const res = await page.goto(path)
    expect(res!.status()).toBe(404)
    expect(new URL(page.url()).pathname).toBe(path)
    await expect(page.getByTestId("order-pay-page")).toHaveCount(0)
    await evidence("02-other-customer-404")
  })
})
