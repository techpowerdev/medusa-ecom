import crypto from "node:crypto"

import { Locator, Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { groupBuyOrder } from "./support/group-buy"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
} from "./support/medusa"

// SFUI-24d: spec 01 AC-204 (กฎข้อ 161 — หัวข้อ "โค้ดส่วนลดที่ใช้:" 14px/600) + AC-205 (กฎข้อ 162 — หน้าจ่ายของ order ซื้อกลุ่มใช้แถวกฎข้อ 159
// + CartTotals ของ draft order จาก GB-8) · ค่าที่คาดมาจาก API จริง ไม่ hardcode ราคา · หาด้วย data-testid เท่านั้น
test.use({ evidenceTarget: { feature: "r51", taskId: "SFUI-24d" }, viewport: { width: 1280, height: 800 } })

const dataValue = async (el: Locator) => Number(await el.getAttribute("data-value"))

/** ทำ `body` ที่ 1280 แล้วที่ 375 (reload) — ที่ 375 ไม่มี scroll แนวนอน */
async function at1280And375(page: Page, what: string, body: (width: number) => Promise<void>) {
  await body(1280)
  await page.setViewportSize({ width: 375, height: 812 })
  try {
    await page.reload()
    await body(375)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${what}: scrollWidth ที่ 375`).toBeLessThanOrEqual(375)
  } finally {
    await page.setViewportSize({ width: 1280, height: 800 })
  }
}

test("AC-204: หัวข้อรายการโค้ดใน /th/cart เป็น 14px / 600 (1280 + 375)", async ({ page, context, request, baseURL, step, evidence }) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)
  const code = `SFUI24D${Date.now()}${crypto.randomInt(1e6)}`
  const cleanup: string[] = []
  try {
    await step("Given cart ที่ใส่โค้ด fixed ของลูกค้า (is_automatic: false)", async () => {
      const { promotion } = await ok(
        await request.post(`${BACKEND_URL}/admin/promotions`, {
          headers: admin,
          data: {
            code,
            type: "standard",
            status: "active",
            is_automatic: false,
            is_tax_inclusive: true,
            application_method: { type: "fixed", target_type: "order", allocation: "across", value: 50, currency_code: "thb" },
          },
        }),
        "create promotion"
      )
      cleanup.push(`/admin/promotions/${promotion.id}`)
      const cartId = await cartReadyForPayment(request, pk, customer, { promoCode: code })
      await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])
    })

    await step("/th/cart: discount-codes-heading 14px / 600 และแถวโค้ดยังอยู่", async () => {
      await page.goto(`/${CC}/cart`)
      await at1280And375(page, "/cart", async (width) => {
        const heading = page.getByTestId("discount-codes-heading")
        await expect(heading).toBeVisible()
        await expect(heading).toHaveText(/[฀-๿]/)
        const style = await heading.evaluate((el) => {
          const s = getComputedStyle(el)
          return { size: s.fontSize, weight: s.fontWeight, lineHeight: s.lineHeight }
        })
        expect(style, `ที่ ${width}`).toEqual({ size: "14px", weight: "600", lineHeight: "24px" })
        await expect(page.getByTestId("discount-row")).toHaveCount(1)
        await expect(page.getByTestId("discount-code")).toContainText(code)
        if (width === 1280) await evidence("01-cart-discount-heading")
      })
    })
  } finally {
    await deleteAllThenExpectOk(request, admin, cleanup)
  }
})

test("AC-205: หน้าจ่ายของ order ซื้อกลุ่มมีแถวขีดฆ่า + CartTotals ที่บวกลงตัวกับ total ของ GB-8 (1280 + 375)", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  // กลุ่มสำเร็จแล้ว (awaiting_payment) — cart มีที่อยู่ + ค่าส่ง Standard และ qty 2 (แบบหน้า /g)
  const ctx = await groupBuyOrder(request, true, "t-shirt", { shipping: true, quantity: 2 })
  await signInAs(context, baseURL!, ctx.customer)
  const store = { authorization: `Bearer ${ctx.customer.token}`, "x-publishable-api-key": ctx.pk }
  const { order } = await ok(
    await request.get(`${BACKEND_URL}/store/customers/me/group-buy/orders/${ctx.orderId}`, { headers: store }),
    "GB-8"
  )
  expect(order.shipping_methods.length, "draft order มี shipping method").toBeGreaterThan(0)

  await step("/th/account/orders/<id>/pay: แถวกฎข้อ 159 + CartTotals", async () => {
    await page.goto(`/${CC}/account/orders/${ctx.orderId}/pay`)
    await expect(page.getByTestId("order-pay-page")).toBeVisible()
    await at1280And375(page, "order pay", async (width) => {
      const totals = page.getByTestId("cart-totals")
      await expect(totals).toBeVisible()
      await expect(page.getByTestId("order-pay-total")).toHaveCount(0)
      await expect(totals.getByTestId("cart-discount"), "ส่วนลดกลุ่ม GB-* อยู่ในแถว ไม่อยู่บรรทัดส่วนลด").toHaveCount(0)

      const rows = page.getByTestId("product-row")
      await expect(rows).toHaveCount(order.items.length)
      let sum = 0
      for (let i = 0; i < order.items.length; i++) {
        const row = rows.nth(i)
        await expect(row.getByTestId("product-title")).toHaveText(order.items[i].title)
        const unit = await dataValue(row.getByTestId("product-unit-price"))
        const original = await dataValue(row.getByTestId("product-unit-original-price"))
        expect(original, `แถว ${i}: ราคาขีดฆ่า > ราคาต่อชิ้น`).toBeGreaterThan(unit)
        await expect(row.getByTestId("product-quantity")).toHaveText(String(order.items[i].quantity))
        sum += unit * order.items[i].quantity
      }

      const subtotal = await dataValue(totals.getByTestId("cart-subtotal"))
      const shipping = await dataValue(totals.getByTestId("cart-shipping"))
      const taxes = (await totals.getByTestId("cart-taxes").count()) ? await dataValue(totals.getByTestId("cart-taxes")) : 0
      const total = await dataValue(totals.getByTestId("cart-total"))
      expect(shipping, "ค่าจัดส่งของ draft order").toBeGreaterThan(0)
      expect(Math.abs(sum - subtotal), `Σ แถว ${sum} = cart-subtotal ${subtotal}`).toBeLessThanOrEqual(0.01)
      expect(Math.abs(subtotal + shipping + taxes - total), "รวมค่าสินค้า + ค่าจัดส่ง + ภาษี = ยอดรวมทั้งสิ้น").toBeLessThanOrEqual(0.01)
      expect(Math.abs(total - Number(order.total)), "cart-total = order.total ของ GB-8").toBeLessThanOrEqual(0.01)
      if (width === 1280) await evidence("02-group-order-pay")
    })
  })
})
