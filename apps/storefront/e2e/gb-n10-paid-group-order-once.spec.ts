import { APIRequestContext } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { joinWith, poolGroup } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, Customer, createCustomer, ok, placeOrder, signInAs } from "./support/medusa"
import { THAI } from "./support/thai-text"

// GB-N10: spec 04 AC-580 (กฎข้อ 63 a, d) — membership ที่จ่ายและแปลงเป็น order ปกติแล้วไม่แสดงซ้ำในส่วนซื้อกลุ่มของ /account/orders
// แต่อยู่ในรายการปกติครั้งเดียวพร้อมป้าย `order-card-group-buy` "ซื้อกลุ่ม" ข้างเลข order; order ปกติไม่มีป้าย;
// สมาชิกอีกคนที่ยังรอจ่ายเห็น `group-order-card` ตามเดิม — จ่ายด้วย mark-as-paid ของ admin (ไม่ใช้ Stripe — แบบ e2e ของ GB-22)
test.use({ evidenceTarget: { feature: "r73", taskId: "GB-N10" } })

const ordersPath = `/${CC}/account/orders`

type Membership = { id: string; status: string; order_id: string; order: { display_id: number; is_draft_order: boolean } | null }

async function membershipsOf(request: APIRequestContext, pk: string, customer: Customer): Promise<Membership[]> {
  const res = await request.get(`${BACKEND_URL}/store/customers/me/group-buy/memberships`, {
    headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk },
  })
  expect(res.status(), "GB-8 memberships").toBe(200)
  return (await res.json()).memberships
}

test("AC-580: กลุ่มที่จ่ายแล้วอยู่ในรายการปกติครั้งเดียวพร้อมป้ายซื้อกลุ่ม; สมาชิกที่รอจ่ายยังเห็นการ์ดกลุ่ม", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const ctx = await poolGroup(request)
  const paidMember = await createCustomer(request, ctx.pk)
  const waitingMember = await createCustomer(request, ctx.pk)
  const cleanup: string[] = []

  try {
    let groupOrder = { id: "", displayId: 0 }
    let normal = { id: "", displayId: 0 }
    let waitingOrderId = ""

    await step("Given สมาชิก 2 คนในกลุ่มที่สำเร็จ คนแรกจ่ายแล้ว (แปลงเป็น order) และมี order ปกติอีกใบ", async () => {
      for (const c of [paidMember, waitingMember]) await joinWith(request, ctx, c, [{ variant_id: ctx.variantId, quantity: 1 }])
      await ok(
        await request.post(`${BACKEND_URL}/admin/group-buy/groups/${ctx.groupId}/succeed`, { headers: ctx.admin }),
        "succeed"
      )
      const [paid] = await membershipsOf(request, ctx.pk, paidMember)
      ;[{ order_id: waitingOrderId }] = await membershipsOf(request, ctx.pk, waitingMember)

      const detail = await ok(
        await request.get(`${BACKEND_URL}/store/customers/me/group-buy/orders/${paid.order_id}`, {
          headers: { authorization: `Bearer ${paidMember.token}`, "x-publishable-api-key": ctx.pk },
        }),
        "GB-8 order"
      )
      await ok(
        await request.post(`${BACKEND_URL}/admin/payment-collections/${detail.order.payment_collections[0].id}/mark-as-paid`, {
          headers: ctx.admin,
          data: { order_id: paid.order_id },
        }),
        "mark-as-paid"
      )
      // subscriber ของ GB-5 แปลง draft order หลัง capture (async)
      await expect
        .poll(
          async () => {
            const [m] = await membershipsOf(request, ctx.pk, paidMember)
            return m.status === "paid" && m.order?.is_draft_order === false
          },
          { timeout: 60_000, intervals: [1_000] }
        )
        .toBe(true)
      groupOrder = { id: paid.order_id, displayId: paid.order!.display_id }
      cleanup.push(`POST /admin/orders/${groupOrder.id}/cancel`)
      normal = await placeOrder(request, ctx.pk, paidMember)
      cleanup.push(`POST /admin/orders/${normal.id}/cancel`)
    })

    const card = (o: { displayId: number }) =>
      page.getByTestId("order-card").filter({
        has: page.getByTestId("order-display-id").getByText(String(o.displayId), { exact: true }),
      })

    await signInAs(context, baseURL!, paidMember)

    for (const width of [1280, 390]) {
      await step(`${width}: order ของกลุ่มแสดงครั้งเดียวในรายการปกติพร้อมป้ายซื้อกลุ่ม`, async () => {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 800 })
        await page.goto(ordersPath)
        await expect(page.getByTestId("order-card")).toHaveCount(2)
        await expect(page.locator(`[data-testid="group-order-card"][data-order-id="${groupOrder.id}"]`)).toHaveCount(0)
        await expect(page.getByTestId("group-orders")).toHaveCount(0)

        const badge = card(groupOrder).getByTestId("order-card-group-buy")
        await expect(card(groupOrder)).toHaveCount(1)
        await expect(badge).toHaveText("ซื้อกลุ่ม")
        await expect(badge).toHaveText(THAI)
        await expect(card(groupOrder).getByTestId("order-card-status")).toBeVisible()
        await expect(card(normal).getByTestId("order-card-group-buy")).toHaveCount(0)

        // กฎข้อ 63d: ป้ายอยู่บรรทัดเดียวกับเลข order (ไม่ตกบรรทัด) และหน้าไม่ล้นจอ
        const id = (await card(groupOrder).getByTestId("order-display-id").boundingBox())!
        const b = (await badge.boundingBox())!
        expect(Math.abs(id.y + id.height / 2 - (b.y + b.height / 2)), "ป้ายอยู่แถวเดียวกับเลข order").toBeLessThanOrEqual(4)
        expect(b.x, "ป้ายอยู่ขวาของเลข order").toBeGreaterThan(id.x)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        expect(overflow, "scrollWidth ≤ innerWidth").toBeLessThanOrEqual(0)
        await evidence(`paid-group-order-once-${width}`)
      })
    }

    await step("สมาชิกที่ยังรอจ่ายเห็น group-order-card ตามเดิม", async () => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await signInAs(context, baseURL!, waitingMember)
      await page.goto(ordersPath)
      const row = page.locator(`[data-testid="group-order-card"][data-order-id="${waitingOrderId}"]`)
      await expect(row).toHaveCount(1)
      await expect(row.getByTestId("group-pay-deadline")).toBeVisible()
      await expect(page.getByTestId("order-card-group-buy")).toHaveCount(0)
      await evidence("waiting-member-group-card-1280")
    })
  } finally {
    await deleteAllThenExpectOk(request, ctx.admin, cleanup)
  }
})
