import { APIRequestContext, Route } from "@playwright/test"

import { CART_EDIT_PAID_MESSAGE } from "../src/lib/util/checkout-error"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, publishableKey, signInAs } from "./support/medusa"
import { isPlaceOrderBody, isServerAction } from "./support/server-action"
import {
  CARD_PROVIDER,
  HAS_STRIPE_UI,
  PROMPTPAY_PROVIDER,
  cartIdOf,
  cartPaymentState,
  checkoutToPayment,
  continueToReview,
  fillCard,
  retrievePaymentIntent,
  sessionIntentId,
} from "./support/stripe"
import { THAI } from "./support/thai-text"

// PAY-28 (spec 06 กฎข้อ 30, AC-40 e2e — ADR-036): จ่ายบัตร 4242 แล้ว placeOrder ของ storefront ถูก block (route abort)
// → ลูกค้าใส่โค้ดส่วนลดระหว่างรอ webhook → `POST /store/carts/:id` ได้ 409 PAYMENT_ALREADY_COMPLETED (session เดิมไม่ถูกลบ)
// → `promotion-error` แสดงข้อความไทยของกฎข้อ 30d และ webhook complete cart เป็น order ยอดเดิม (ไม่มี orphan)
// log ของ backend (ไม่มี PAYMENT_WEBHOOK_SESSION_NOT_FOUND) ตรวจนอก test — e2e ยืนยันผลเดียวกันจาก order + payment captured
test.use({ evidenceTarget: { feature: "r51", taskId: "PAY-28" } })

let admin: Headers
let pk: string

async function createPromotion(request: APIRequestContext) {
  const code = `PAY28${Date.now()}`
  const { promotion } = await ok(
    await request.post(`${BACKEND_URL}/admin/promotions`, {
      headers: admin,
      data: {
        code,
        type: "standard",
        status: "active",
        is_automatic: false,
        application_method: { type: "percentage", target_type: "order", allocation: "across", value: 10 },
      },
    }),
    "create promotion"
  )
  return { code, promotionId: promotion.id as string }
}

test.beforeAll(async ({ request }) => {
  test.skip(!HAS_STRIPE_UI, "ต้องตั้ง STRIPE_API_KEY (sk_test_) + NEXT_PUBLIC_STRIPE_KEY (pk_test_) ของบัญชี Stripe เดียวกัน")
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
})

test("AC-40: จ่ายบัตรแล้วรอ webhook → ใส่โค้ดได้ข้อความไทย 30d, ได้ order ยอดเดิม 1 รายการ payment captured 1 รายการ", async ({
  page,
  context,
  request,
  baseURL,
  step,
}, testInfo) => {
  test.setTimeout(240_000)
  const promo = await createPromotion(request)
  try {
    const customer = await createCustomer(request, pk)
    const store = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
    await signInAs(context, baseURL!, customer)

    let cartId = ""
    let intentId = ""
    let total = 0
    await step("ขั้น review ด้วยบัตร 4242 และเปิดช่องใส่โค้ดไว้", async () => {
      await checkoutToPayment(page, context, request, pk, customer, CC, "t-shirt")
      cartId = await cartIdOf(context)
      await page.getByTestId(`payment-option-${CARD_PROVIDER}`).click()
      intentId = await sessionIntentId(request, pk, customer, cartId, CARD_PROVIDER)
      await fillCard(page, "4242424242424242")
      await continueToReview(page)
      total = (await ok(await request.get(`${BACKEND_URL}/store/carts/${cartId}?fields=id,total`, { headers: store }), "cart")).cart.total
      await page.getByTestId("add-discount-button").click()
      await page.getByTestId("discount-input").fill(promo.code)
    })

    // placeOrder(cartId, undefined, cc) หลัง PI succeeded — abort ที่ browser ให้ webhook เป็นทางเดียวที่ complete cart
    // PAY-38b1: ไม่จับ checkCartInventory(cartId) ก่อนตัดเงิน (body `[cartId]`)
    let placeOrderBlocked!: () => void
    const blocked = new Promise<void>((resolve) => (placeOrderBlocked = resolve))
    await page.route("**/*", (route: Route) => {
      if (isServerAction(route.request(), (body) => isPlaceOrderBody(body, cartId))) {
        placeOrderBlocked()
        return route.abort()
      }
      return route.fallback()
    })

    await step("ยืนยันคำสั่งซื้อ → Stripe ตัดเงิน (PI succeeded) แต่ placeOrder ถูก block", async () => {
      await page.getByTestId("submit-order-button").click()
      await blocked
      expect((await retrievePaymentIntent(request, intentId)).status).toBe("succeeded")
    })

    await step("ใส่โค้ดระหว่างรอ webhook → promotion-error ข้อความไทยของกฎข้อ 30d", async () => {
      const applied = page.waitForResponse((r) => isServerAction(r.request(), (body) => body.includes(promo.code)))
      await page.getByTestId("discount-apply-button").click()
      await applied
      const error = page.getByTestId("promotion-error")
      await expect(error).toHaveText(CART_EDIT_PAID_MESSAGE)
      await expect(error).toHaveText(THAI)
      await testInfo.attach("promotion-error-paid", { body: await page.screenshot(), contentType: "image/png" })
    })

    await step("ภายใน 30 วินาที webhook complete cart: order 1 รายการยอดเดิม ไม่มีโค้ด และ payment captured 1 รายการ", async () => {
      await expect
        .poll(async () => (await cartPaymentState(request, pk, customer, cartId)).completed_at, { timeout: 30_000 })
        .not.toBeNull()
      const { orders } = await ok(
        await request.get(`${BACKEND_URL}/store/orders?fields=id,total,discount_total,payment_status`, { headers: store }),
        "store orders"
      )
      expect(orders).toHaveLength(1)
      expect(orders[0].total).toBe(total)
      expect(orders[0].payment_status).toBe("captured")
      expect(orders[0].discount_total).toBe(0)
      const session = (await cartPaymentState(request, pk, customer, cartId)).sessions.find((s) => s.data?.id === intentId)
      expect(session, "session เดิมของ PI ยังอยู่ (ไม่ถูกลบ = ไม่ orphan)").toBeTruthy()
      const { payments } = await ok(
        await request.get(`${BACKEND_URL}/admin/payments?payment_session_id=${session!.id}&fields=id,*captures`, { headers: admin }),
        "admin payments"
      )
      expect(payments).toHaveLength(1)
      expect(payments[0].captures).toHaveLength(1)
    })
  } finally {
    const res = await request.delete(`${BACKEND_URL}/admin/promotions/${promo.promotionId}`, { headers: admin })
    expect(res.ok(), `ลบ promotion ของ test: ${res.status()}`).toBe(true)
  }
})

// guard เรียก authorizePaymentSession กับ PI ที่ QR แสดงอยู่ (requires_action) → payment module บันทึก session เป็น `requires_more`
// แล้วตอบ NOT_ALLOWED; โค้ดใช้ไม่ได้ (ยอดไม่เปลี่ยน) → session เดิมอยู่ต่อ — หน้าต้องคงขั้น review และ QR เดิม (ไม่เด้งไปขั้น payment)
test("PI ยังไม่จ่าย + โค้ดใช้ไม่ได้ระหว่างแสดง QR พร้อมเพย์ → คงขั้น review และ QR เดิม", async ({ page, context, request, baseURL }) => {
  test.setTimeout(180_000)
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)
  await checkoutToPayment(page, context, request, pk, customer, CC, "t-shirt")
  const cartId = await cartIdOf(context)
  await page.getByTestId(`payment-option-${PROMPTPAY_PROVIDER}`).click()
  await continueToReview(page)
  await page.getByTestId("submit-order-button").click()
  await expect(page.getByTestId("promptpay-qr")).toBeVisible({ timeout: 30_000 })
  const intentId = await sessionIntentId(request, pk, customer, cartId, PROMPTPAY_PROVIDER)
  const image = await page.getByTestId("promptpay-qr").getAttribute("src")

  const applied = page.waitForResponse((r) => isServerAction(r.request(), (body) => body.includes("PAY28NOPE")))
  await page.getByTestId("add-discount-button").click()
  await page.getByTestId("discount-input").fill(`PAY28NOPE${Date.now()}`)
  await page.getByTestId("discount-apply-button").click()
  await applied
  await expect(page.getByTestId("promotion-error")).toBeVisible()
  await expect(page).toHaveURL(/[?&]step=review(&|$)/)
  await expect(page.getByTestId("promptpay-qr")).toHaveAttribute("src", image!)
  const session = (await cartPaymentState(request, pk, customer, cartId)).sessions.find((s) => s.data?.id === intentId)
  expect(session?.status).toBe("requires_more")
  expect((await retrievePaymentIntent(request, intentId)).status).toBe("requires_action")
  // render ใหม่ของหน้า (reload) ตัดสินขั้นจาก session `requires_more` — ต้องคงขั้น review แล้วเปิด QR เดิมได้
  await page.reload()
  await expect(page).toHaveURL(/[?&]step=review(&|$)/)
  await page.getByTestId("submit-order-button").click()
  await expect(page.getByTestId("promptpay-qr")).toHaveAttribute("src", image!, { timeout: 30_000 })
})
