import { GENERIC_ERROR_MESSAGE, SIGN_IN_AGAIN_MESSAGE } from "../src/lib/util/error-message"
import { SESSION_EXPIRED_NOTICE } from "../src/lib/util/login-notice"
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
import { expectThai } from "./support/thai-text"

// PAY-29 (spec 06 กฎข้อ 31a/b/e, AC-230): ลูกค้าอยู่ขั้น review (manual payment — ไม่ต้องใช้ Stripe) แล้ว session หมด
// (`_medusa_jwt` เซ็นด้วย secret อื่น → backend ตอบ 401) กดยืนยันคำสั่งซื้อ → ล้าง JWT + หน้า login พร้อม notice=session_expired
// และ return_to ขั้น review; login ใหม่ → กลับขั้น review — หา element ด้วย data-testid เท่านั้น
test.use({ evidenceTarget: { feature: "payments", taskId: "PAY-29" } })

const MANUAL = "pp_system_default"
const NOTICE = "login-session-expired-notice"

test("AC-230: manual + JWT ใช้ไม่ได้ กด submit-order-button → login + session_expired + return_to ขั้น review, cookie ถูกล้าง, login → review", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)

  await step("ขั้น review ด้วย manual payment", async () => {
    const cartId = await cartReadyForPayment(request, pk, customer)
    // แบบที่ storefront ทำจริง (CORE-29 setCartCookie → customer.metadata.active_cart_id) — login ใหม่กู้ cookie cart คืน
    await ok(
      await request.post(`${BACKEND_URL}/store/customers/me`, {
        headers: { "x-publishable-api-key": pk, authorization: `Bearer ${customer.token}` },
        data: { metadata: { active_cart_id: cartId } },
      }),
      "active_cart_id"
    )
    await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])
    await page.goto(`/${CC}/checkout?step=payment`)
    await page.getByTestId(`payment-option-${MANUAL}`).click()
    const submit = page.getByTestId("submit-payment-button")
    await expect(submit).toBeEnabled()
    await submit.click()
    await expect(page.getByTestId("submit-order-button")).toBeEnabled({ timeout: 15_000 })
  })

  await step("session หมด (JWT เซ็นผิด) แล้วกดยืนยันคำสั่งซื้อ → หน้า login พร้อม notice", async () => {
    await staleSession(context, baseURL!, customer)
    await page.getByTestId("submit-order-button").click()
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === `/${CC}/account` &&
        url.searchParams.get("return_to") === `/${CC}/checkout?step=review` &&
        url.searchParams.get("notice") === "session_expired",
      { timeout: 30_000 }
    )
    await expect(page.getByTestId("login-page")).toBeVisible({ timeout: 15_000 })
    const notice = page.getByTestId(NOTICE)
    await expect(notice).toHaveText(SESSION_EXPIRED_NOTICE)
    expect(await notice.textContent()).not.toBe(SIGN_IN_AGAIN_MESSAGE)
    expect(await notice.textContent()).not.toBe(GENERIC_ERROR_MESSAGE)
    await expectThai(page, [NOTICE])
    expect(await jwtCookie(context), "cookie _medusa_jwt ถูกล้าง").toBeUndefined()
    await evidence("01-place-order-session-expired")
  })

  await step("login ใหม่ → กลับขั้น review", async () => {
    await page.getByTestId("email-input").fill(customer.email)
    await page.getByTestId("password-input").fill(customer.password)
    await page.getByTestId("sign-in-button").click()
    await expect(page).toHaveURL((url) => url.pathname === `/${CC}/checkout` && url.searchParams.get("step") === "review", {
      timeout: 30_000,
    })
    await expect(page.getByTestId("submit-order-button")).toBeVisible({ timeout: 15_000 })
    expect(await jwtCookie(context), "ได้ token ใหม่").toBeTruthy()
  })
})
