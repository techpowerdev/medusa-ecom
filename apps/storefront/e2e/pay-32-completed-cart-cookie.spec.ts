import type { BrowserContext } from "@playwright/test"

import { CART_COMPLETED_NOTICE } from "../src/lib/util/cart-error"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { THAI } from "./support/thai-text"

// PAY-32 (spec 06 กฎข้อ 34c–f, AC-292; ADR-045 ทาง A): webhook สร้าง order แต่ placeOrder ของ browser ไม่จบ → cookie `_medusa_cart_id`
// ค้างชี้ cart ที่ complete แล้ว — /cart = ตะกร้าว่าง + notice + ลิงก์คำสั่งซื้อ, /checkout → หน้า order, เพิ่มสินค้าได้ cart ใหม่
// จำลอง webhook ด้วย `POST /store/carts/:id/complete` ด้วย token ของลูกค้าเอง (manual payment ของ seed — ไม่ใช้ Stripe)
test.use({ evidenceTarget: { feature: "r58", taskId: "PAY-32" } })

const cartCookie = async (context: BrowserContext) =>
  (await context.cookies()).find((c) => c.name === "_medusa_cart_id")?.value

test("AC-292: cookie ชี้ cart ที่ complete แล้ว → /cart ว่าง + notice, checkout ไปหน้า order, เพิ่มสินค้าได้ cart ใหม่", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  const headers = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  await signInAs(context, baseURL!, customer)
  // จำนวน 2 → ป้ายของ cart เดิมคือ "(2)" แยกจากผลที่ถูก "(0)" และ "(1)" หลังเพิ่มสินค้าใหม่
  const cartId = await cartReadyForPayment(request, pk, customer, { quantity: 2 })
  let orderId = ""

  await step("ลูกค้าถึงขั้น review (manual payment)", async () => {
    const { payment_collection } = await ok(
      await request.post(`${BACKEND_URL}/store/payment-collections`, { headers, data: { cart_id: cartId } }),
      "payment collection"
    )
    await ok(
      await request.post(`${BACKEND_URL}/store/payment-collections/${payment_collection.id}/payment-sessions`, {
        headers,
        data: { provider_id: "pp_system_default" },
      }),
      "payment session"
    )
    await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])
    await page.goto(`/${CC}/checkout?step=review`)
    await expect(page.getByTestId("submit-order-button")).toBeVisible()
  })

  await step("จำลอง webhook: complete cart ผ่าน API (browser ไม่ได้เรียก placeOrder)", async () => {
    const completed = await ok(
      await request.post(`${BACKEND_URL}/store/carts/${cartId}/complete`, { headers }),
      "complete cart"
    )
    expect(completed.type, "complete cart คืน order").toBe("order")
    orderId = completed.order.id
    expect(await cartCookie(context), "cookie ยังชี้ cart เดิม (สภาพที่ต้องแก้)").toBe(cartId)
  })

  await step("(ก) /th/cart = ตะกร้าว่าง + notice + ลิงก์คำสั่งซื้อ ไม่มีปุ่มชำระเงิน", async () => {
    await page.goto(`/${CC}/cart`)
    const notice = page.getByTestId("cart-completed-notice")
    await expect(notice).toBeVisible()
    await expect(notice).toContainText(CART_COMPLETED_NOTICE)
    expect(await notice.textContent()).toMatch(THAI)
    const link = page.getByTestId("cart-completed-orders-link")
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute("href", `/${CC}/account/orders`)
    await expect(page.getByTestId("empty-cart-message")).toBeVisible()
    await expect(page.getByTestId("checkout-button")).toHaveCount(0)
    await expect(page.getByTestId("product-row")).toHaveCount(0)
    await expect(page.getByTestId("nav-cart-link")).toHaveText("ตะกร้า (0)")
    // ไม่ลบ/ตั้ง cookie ระหว่าง render (กฎข้อ 34f)
    expect(await cartCookie(context), "cookie ไม่ถูกแตะตอน render").toBe(cartId)
    await evidence("01-cart-completed-notice")
  })

  await step("(ข) /th/checkout?step=review → หน้า confirmed ของ order ที่ถูกสร้าง", async () => {
    await page.goto(`/${CC}/checkout?step=review`)
    await expect(page).toHaveURL(new RegExp(`/${CC}/order/${orderId}/confirmed$`))
    await evidence("02-checkout-to-order-confirmed")
  })

  await step("(ค) เพิ่มสินค้าจาก PDP → สำเร็จ, cookie เป็น cart ใหม่, /th/cart มี 1 แถว ไม่มี notice", async () => {
    await page.goto(`/${CC}/products/t-shirt`)
    await expect(page).toHaveURL(/[?&]v_id=/)
    await page.getByTestId("add-product-button").click()
    await expect.poll(() => cartCookie(context), { message: "cookie cart เปลี่ยนเป็น id ใหม่", timeout: 15_000 }).not.toBe(cartId)
    const newCartId = await cartCookie(context)
    expect(newCartId, "cookie cart มีค่า").toBeTruthy()
    await expect(page.getByTestId("nav-cart-link")).toHaveText("ตะกร้า (1)")

    await page.goto(`/${CC}/cart`)
    await expect(page.getByTestId("product-row")).toHaveCount(1)
    await expect(page.getByTestId("cart-completed-notice")).toHaveCount(0)
    await expect(page.getByTestId("checkout-button")).toBeVisible()
    await evidence("03-new-cart-after-add")

    const { orders } = await ok(
      await request.get(`${BACKEND_URL}/store/orders?fields=id`, { headers }),
      "orders ของลูกค้า"
    )
    expect(orders.map((o: { id: string }) => o.id), "order ของลูกค้ายังมี 1 รายการ").toEqual([orderId])
  })
})
