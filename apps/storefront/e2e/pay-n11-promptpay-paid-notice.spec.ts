import { APIRequestContext, Route } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  Customer,
  adminHeaders,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
} from "./support/medusa"
import {
  HAS_STRIPE_UI,
  PROMPTPAY_PROVIDER,
  authorizePromptPay,
  cartIdOf,
  checkoutToPayment,
  continueToReview,
  sessionIntentId,
} from "./support/stripe"
import { THAI } from "./support/thai-text"

// PAY-N11 (spec 06 กฎข้อ 50, AC-578): จ่ายพร้อมเพย์ระหว่างแสดง QR → poll อ่านสถานะ PI (Stripe.js) ใน tick ถัดไป
// แล้วแสดง "ได้รับการชำระเงินแล้ว กำลังสร้างคำสั่งซื้อ…" ทันที ไม่ค้าง QR + "กำลังรอยืนยัน" จนเปลี่ยนหน้า
// server action ทุกตัว (poll/ทางสำรอง) ถูก abort ระหว่างจ่าย — สถานะรอ order มาจากการอ่าน PI ฝั่ง browser เท่านั้น
// (red test หลักคือ AC-577 (1) ใน unit; e2e นี้เป็น regression ของ flow จริง)
test.use({ evidenceTarget: { feature: "r73", taskId: "PAY-N11" } })

const NEED_UI = "ต้องตั้ง STRIPE_API_KEY (sk_test_) + NEXT_PUBLIC_STRIPE_KEY (pk_test_) ของบัญชี Stripe เดียวกัน"
const PRODUCT = "t-shirt"
const PAID_NOTICE = "ได้รับการชำระเงินแล้ว กำลังสร้างคำสั่งซื้อ…"

const storeOrders = async (
  request: APIRequestContext,
  pk: string,
  customer: Customer
): Promise<{ id: string }[]> =>
  (
    await ok(
      await request.get(`${BACKEND_URL}/store/orders?fields=id`, {
        headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk },
      }),
      "store orders"
    )
  ).orders

/** server action (POST + header next-action) ถูกตัดระดับ network — request ของ Stripe.js ไม่ถูกกั้น */
const abortServerActions = (route: Route) => {
  const req = route.request()
  if (req.method() === "POST" && req.headers()["next-action"]) return route.abort()
  return route.fallback()
}

test.describe("PAY-N11: จ่ายพร้อมเพย์แล้วขึ้นสถานะรอ order ทันที (AC-578)", () => {
  test.skip(!HAS_STRIPE_UI, NEED_UI)

  test("QR แสดง → ตัด server action → สแกนจ่าย → promptpay-awaiting-order ภายใน 7 วินาที → ปล่อย → หน้า confirmed, order 1 รายการ", async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    test.setTimeout(240_000)
    const admin = await adminHeaders(request)
    const pk = await publishableKey(request, admin)
    const customer = await createCustomer(request, pk)
    let intentId!: string

    await step("Given ขั้น review พร้อมเพย์แสดง QR แล้ว", async () => {
      await signInAs(context, baseURL!, customer)
      await checkoutToPayment(page, context, request, pk, customer, CC, PRODUCT)
      const cartId = await cartIdOf(context)
      await page.getByTestId(`payment-option-${PROMPTPAY_PROVIDER}`).click()
      await continueToReview(page)
      await page.getByTestId("submit-order-button").click()
      await expect(page.getByTestId("promptpay-qr")).toBeVisible({ timeout: 30_000 })
      await page.route("**/*", abortServerActions)
      intentId = await sessionIntentId(request, pk, customer, cartId, PROMPTPAY_PROVIDER)
    })

    await step("When ลูกค้าสแกนจ่าย (Stripe test mode) ขณะ server action ถูกตัด", async () => {
      await authorizePromptPay(context, request, intentId)
    })

    await step("Then ภายใน 7 วินาทีเห็นข้อความรอสร้างคำสั่งซื้อ และ QR หายไป", async () => {
      const awaiting = page.getByTestId("promptpay-awaiting-order")
      await expect(awaiting).toBeVisible({ timeout: 7_000 })
      await expect(awaiting).toContainText(PAID_NOTICE)
      await expect(awaiting).toContainText(THAI)
      // qa #1071 D1: ทางสำรองถูกตัด (complete ล้ม) ก็ยังเป็นข้อความเดียว — ไม่มีกล่อง error ซ้อน
      await expect(awaiting.getByTestId("promptpay-payment-error-message")).toHaveCount(0)
      await expect(page.getByTestId("promptpay-qr")).toHaveCount(0)
      await evidence("01-promptpay-awaiting-order")
    })

    await step("And ปล่อย server action → ไปหน้า /order/<id>/confirmed และมี order 1 รายการ", async () => {
      await page.unroute("**/*", abortServerActions)
      await expect(page).toHaveURL(new RegExp(`/${CC}/order/[^/]+/confirmed`), { timeout: 90_000 })
      expect(await storeOrders(request, pk, customer)).toHaveLength(1)
    })
  })
})
