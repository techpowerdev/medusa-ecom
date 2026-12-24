import { deleteAllThenExpectOk } from "./support/cleanup"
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
} from "./support/medusa"
import { THAI } from "./support/thai-text"

// CORE-N20: spec 01 AC-570 (กฎข้อ 200 c) — การ์ดใน /account/orders มี Badge `order-card-status`:
// order ที่ยกเลิก = "ยกเลิกแล้ว", order ปกติ = label ของ fulfillment_status ("ยังไม่จัดเตรียม");
// หน้า detail ของ order ที่ยกเลิก `order-status` = "ยกเลิกแล้ว"; 390px การ์ดไม่ล้น
test.use({ evidenceTarget: { feature: "r73", taskId: "CORE-N20" } })

const ordersPath = `/${CC}/account/orders`

test("AC-570: การ์ด order แสดงสถานะ — ยกเลิก = ยกเลิกแล้ว, ปกติ = ยังไม่จัดเตรียม; detail ของตัวที่ยกเลิก = ยกเลิกแล้ว", async ({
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

  const orders: { id: string; displayId: number }[] = []
  try {
    await step("Given ลูกค้ามี order 2 ใบ ยกเลิก 1 ใบด้วย admin", async () => {
      for (let i = 0; i < 2; i++) orders.push(await placeOrder(request, pk, customer))
      await ok(
        await request.post(`${BACKEND_URL}/admin/orders/${orders[0].id}/cancel`, { headers: admin }),
        "cancel order"
      )
    })
    const [canceled, open] = orders
    const card = (o: { displayId: number }) =>
      page.getByTestId("order-card").filter({
        has: page.getByTestId("order-display-id").getByText(String(o.displayId), { exact: true }),
      })

    await step("1280: order-card-status ของแต่ละการ์ดตามสถานะ", async () => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto(ordersPath)
      await expect(page.getByTestId("order-card")).toHaveCount(2)
      await expect(card(canceled).getByTestId("order-card-status")).toHaveText("ยกเลิกแล้ว")
      await expect(card(open).getByTestId("order-card-status")).toHaveText("ยังไม่จัดเตรียม")
      for (const o of orders) {
        await expect(card(o).getByTestId("order-card-status")).toHaveText(THAI)
      }
      await evidence("orders-status-1280")
    })

    await step("390: การ์ดไม่ล้นจอ", async () => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(ordersPath)
      await expect(card(canceled).getByTestId("order-card-status")).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, "scrollWidth ≤ innerWidth").toBeLessThanOrEqual(0)
      await evidence("orders-status-390")
    })

    await step("detail ของ order ที่ยกเลิก → order-status = ยกเลิกแล้ว", async () => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto(`/${CC}/account/orders/details/${canceled.id}`)
      await expect(page.getByTestId("order-status")).toHaveText("ยกเลิกแล้ว")
      await evidence("order-detail-canceled-1280")
    })
  } finally {
    await deleteAllThenExpectOk(
      request,
      admin,
      orders.slice(1).map((o) => `POST /admin/orders/${o.id}/cancel`)
    )
  }
})
