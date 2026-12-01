import { STRIPE_CARD_DECLINED, STRIPE_PAYMENT_FAILED } from "../src/lib/util/stripe-error"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { groupBuyOrder } from "./support/group-buy"
import { signInAs, STOREFRONT_COUNTRY as CC } from "./support/medusa"
import { CARD_PROVIDER, HAS_STRIPE_UI, fillCard, waitUntilHittable } from "./support/stripe"
import { expectThai } from "./support/thai-text"

// PAY-31 (spec 06 กฎข้อ 33a, AC-233): หน้าจ่ายเงินของ order กลุ่ม — หลังบัตรถูกปฏิเสธ ปุ่ม order-pay-card-button กดได้ทันที
// โดยไม่ต้องแตะช่องบัตร (เหมือน checkout) แล้วแก้เป็นบัตร 4242 ชำระสำเร็จ (สถานะ paid ตาม AC เดิมของ PAY-3b)
test.use({ evidenceTarget: { feature: "payments", taskId: "PAY-31" } })

const DECLINED_CARD = "4000000000000002"

test.describe("หน้าชำระเงินของ order กลุ่ม — ลองใหม่หลังบัตรถูกปฏิเสธ (AC-233)", () => {
  test.skip(!HAS_STRIPE_UI, "ต้องตั้ง STRIPE_API_KEY (sk_test_) + NEXT_PUBLIC_STRIPE_KEY (pk_test_) ของบัญชี Stripe เดียวกัน")

  test("บัตร 4000…0002 → order-pay-card-error ไทย → ปุ่มกดได้ภายใน 2 วินาทีโดยไม่แตะช่องบัตร → แก้เป็น 4242 → order-pay-paid", async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    test.setTimeout(150_000)
    const ctx = await groupBuyOrder(request, true)
    await signInAs(context, baseURL!, ctx.customer)
    await page.goto(`/${CC}/account/orders/${ctx.orderId}/pay`)
    const button = page.getByTestId("order-pay-card-button")

    await step("บัตรถูกปฏิเสธ → ข้อความไทยของ decline", async () => {
      await page.getByTestId(`payment-option-${CARD_PROVIDER}`).click()
      await fillCard(page, DECLINED_CARD)
      await expect(button).toBeEnabled({ timeout: 30_000 })
      await waitUntilHittable(button)
      await button.click()
      const error = page.getByTestId("order-pay-card-error")
      await expect(error).toHaveText(STRIPE_CARD_DECLINED, { timeout: 30_000 })
      await expect(error).not.toHaveText(STRIPE_PAYMENT_FAILED)
      await expectThai(page, ["order-pay-card-error"])
    })

    await step("ปุ่มกดได้ภายใน 2 วินาทีโดยไม่แตะช่องบัตร", async () => {
      await expect(button).toBeEnabled({ timeout: 2_000 })
      // Stripe ส่ง change complete:false หลัง decline ได้ช้ากว่าผล confirm — ปุ่มต้องยังกดได้หลังจากนั้น
      await page.waitForTimeout(2_000)
      await expect(button).toBeEnabled()
      await evidence("01-declined-button-enabled")
    })

    await step("แก้เป็นบัตร 4242 → order-pay-paid และ captured", async () => {
      await fillCard(page, "4242424242424242")
      await waitUntilHittable(button)
      await button.click()
      await expect(page.getByTestId("order-pay-paid")).toBeVisible({ timeout: 60_000 })
      const res = await request.get(`${BACKEND_URL}/store/customers/me/group-buy/orders/${ctx.orderId}`, {
        headers: { authorization: `Bearer ${ctx.customer.token}`, "x-publishable-api-key": ctx.pk },
      })
      expect(res.status()).toBe(200)
      expect((await res.json()).order.payment_status).toBe("captured")
      await evidence("02-paid-after-retry")
    })
  })
})
