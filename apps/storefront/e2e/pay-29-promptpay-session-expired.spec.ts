import { PAYMENT_RECEIVED_NOTICE } from "../src/lib/util/login-notice"
import { convertToLocale } from "../src/lib/util/money"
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
import { jwtCookie, staleSession } from "./support/session"
import { HAS_STRIPE_UI, PROMPTPAY_PROVIDER, authorizePromptPay, continueToReview, sessionIntentId } from "./support/stripe"
import { expectThai } from "./support/thai-text"

// PAY-29 (spec 06 กฎข้อ 31d/e, AC-231): QR พร้อมเพย์แสดงอยู่แล้ว session หมด (`_medusa_jwt` เซ็นด้วย secret อื่น) → ลูกค้าจ่าย
// → poll ได้ 401 (ล้าง JWT) แล้วตรวจ PI เดิม (succeeded) → หน้า login พร้อม notice=payment_received; login → หน้า orders มี order
// ที่ webhook สร้าง — Stripe test mode (CI `storefront-e2e`); หา element ด้วย data-testid เท่านั้น
test.use({ evidenceTarget: { feature: "payments", taskId: "PAY-29" } })

const NEED_UI = "ต้องตั้ง STRIPE_API_KEY (sk_test_) + NEXT_PUBLIC_STRIPE_KEY (pk_test_) ของบัญชี Stripe เดียวกัน"
const NOTICE = "login-payment-received-notice"

test("AC-231: QR แสดงอยู่ + JWT ใช้ไม่ได้ + จ่ายแล้ว → /th/account?notice=payment_received, login → orders มี order ยอดของ cart", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.skip(!HAS_STRIPE_UI, NEED_UI)
  test.setTimeout(180_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  const store = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  await signInAs(context, baseURL!, customer)

  let cartId = ""
  let total = 0
  await step("ขั้น review พร้อมเพย์ → แสดง QR", async () => {
    await page.clock.install()
    cartId = await cartReadyForPayment(request, pk, customer)
    await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])
    total = (await ok(await request.get(`${BACKEND_URL}/store/carts/${cartId}?fields=id,total`, { headers: store }), "cart")).cart.total
    await page.goto(`/${CC}/checkout?step=payment`)
    await page.getByTestId(`payment-option-${PROMPTPAY_PROVIDER}`).click()
    await continueToReview(page)
    await page.getByTestId("submit-order-button").click()
    await expect(page.getByTestId("promptpay-qr")).toBeVisible({ timeout: 30_000 })
  })

  await step("หยุดเวลาของหน้า (poll ค้าง) → session หมด → ลูกค้าจ่าย QR (Stripe test)", async () => {
    // poll ทุก PROMPTPAY_POLL_MS จะเห็น 401 ทันทีที่ JWT เสีย — หยุดเวลาไว้ให้ลำดับเป็น "JWT เสีย → จ่าย → poll รอบถัดไป" แน่นอน
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1_000)
    await staleSession(context, baseURL!, customer)
    const intentId = await sessionIntentId(request, pk, customer, cartId, PROMPTPAY_PROVIDER)
    await authorizePromptPay(context, request, intentId)
    await page.clock.resume()
  })

  await step("poll ได้ 401 → ภายใน 30 วินาที หน้า login พร้อม notice=payment_received, cookie ถูกล้าง", async () => {
    await expect(page).toHaveURL(new RegExp(`/${CC}/account\\?notice=payment_received$`), { timeout: 30_000 })
    await expect(page.getByTestId(NOTICE)).toHaveText(PAYMENT_RECEIVED_NOTICE, { timeout: 15_000 })
    await expectThai(page, [NOTICE])
    expect(await jwtCookie(context), "cookie _medusa_jwt ถูกล้าง").toBeUndefined()
    await evidence("02-promptpay-payment-received")
  })

  await step("login → /th/account/orders มี order ยอดของ cart 1 รายการ", async () => {
    await page.getByTestId("email-input").fill(customer.email)
    await page.getByTestId("password-input").fill(customer.password)
    await page.getByTestId("sign-in-button").click()
    await expect(page).toHaveURL(new RegExp(`/${CC}/account/orders$`), { timeout: 30_000 })
    // order มาจาก webhook (ADR-015) — อาจตามหลังการ login เล็กน้อย
    await expect
      .poll(
        async () => {
          await page.reload()
          return page.getByTestId("order-card").count()
        },
        { message: "order จาก webhook", timeout: 60_000, intervals: [2_000] }
      )
      .toBe(1)
    await expect(page.getByTestId("order-amount")).toHaveText(convertToLocale({ amount: total, currency_code: "thb" }))
  })
})
