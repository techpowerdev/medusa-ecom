// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { STRIPE_CARD_DECLINED, STRIPE_PAYMENT_FAILED } from "@lib/util/stripe-error"

// PAY-25 (spec 06 กฎข้อ 28, AC-38): ปุ่มชำระของหน้า order — error ของ Stripe ข้อความอังกฤษ → ข้อความที่มองเห็นเป็นไทย
// (ไม่แสดง `error.message` ของ Stripe ตรง) ทั้งบัตร (`confirmPayment`) และพร้อมเพย์ (`confirmPromptPayPayment` ผ่าน `openQr`)
const THAI = /[฀-๿]/
const DECLINED_EN = "Your card was declined."
const PROMPTPAY_EN = "The PaymentIntent could not be confirmed with PromptPay."

const confirmPayment = vi.fn()
const confirmPromptPayPayment = vi.fn()
const retrievePaymentIntent = vi.fn()

vi.mock("@stripe/react-stripe-js", () => ({
  useStripe: () => ({
    confirmPayment: (...a: unknown[]) => confirmPayment(...a),
    confirmPromptPayPayment: (...a: unknown[]) => confirmPromptPayPayment(...a),
    retrievePaymentIntent: (...a: unknown[]) => retrievePaymentIntent(...a),
  }),
  useElements: () => ({}),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("PayButtons ของหน้า order: error ของ Stripe เป็นข้อความไทย (AC-38)", () => {
  let container: HTMLDivElement
  let root: Root
  const byTestId = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)

  const render = async (el: ReturnType<typeof createElement>, button: string) => {
    await act(async () => {
      root.render(el)
    })
    await act(async () => {
      byTestId(button)!.click()
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  it("บัตร: confirmPayment ได้ card_error/card_declined ข้อความอังกฤษ → order-pay-card-error เป็นไทย ไม่มีข้อความของ Stripe", async () => {
    const { OrderCardButton } = await import("@modules/order/components/order-pay/pay-buttons")
    const onPaid = vi.fn()
    confirmPayment.mockResolvedValueOnce({
      error: { type: "card_error", code: "card_declined", decline_code: "generic_decline", message: DECLINED_EN },
    })
    await render(createElement(OrderCardButton, { ready: true, onPaid }), "order-pay-card-button")
    const shown = byTestId("order-pay-card-error")
    expect(shown?.textContent).toContain(STRIPE_CARD_DECLINED)
    expect(shown?.textContent).toMatch(THAI)
    expect(container.textContent).not.toContain(DECLINED_EN)
    expect(onPaid).not.toHaveBeenCalled()
    expect((byTestId("order-pay-card-button") as HTMLButtonElement).disabled).toBe(false)
  })

  it("บัตร: error ไม่ใช่ card_error → ข้อความไทยทั่วไป", async () => {
    const { OrderCardButton } = await import("@modules/order/components/order-pay/pay-buttons")
    confirmPayment.mockResolvedValueOnce({ error: { type: "api_error", message: "Something went wrong." } })
    await render(createElement(OrderCardButton, { ready: true, onPaid: vi.fn() }), "order-pay-card-button")
    expect(byTestId("order-pay-card-error")?.textContent).toContain(STRIPE_PAYMENT_FAILED)
    expect(container.textContent).not.toContain("Something went wrong.")
  })

  it("พร้อมเพย์: confirmPromptPayPayment ได้ error ข้อความอังกฤษ → promptpay-payment-error-message เป็นไทย ไม่มีข้อความของ Stripe", async () => {
    const { OrderPromptPayButton } = await import("@modules/order/components/order-pay/pay-buttons")
    retrievePaymentIntent.mockResolvedValueOnce({ paymentIntent: { status: "requires_payment_method", created: Math.floor(Date.now() / 1000) } })
    confirmPromptPayPayment.mockResolvedValueOnce({ error: { type: "invalid_request_error", message: PROMPTPAY_EN } })
    const session = { id: "ps_1", provider_id: "pp_stripe-promptpay_stripe", status: "pending", amount: 100, data: { client_secret: "cs" } }
    await render(
      createElement(OrderPromptPayButton, { session, email: "a@example.com", renew: vi.fn(), onPaid: vi.fn(), poll: vi.fn() }),
      "order-pay-promptpay-button"
    )
    const shown = byTestId("promptpay-payment-error-message")
    expect(shown?.textContent).toMatch(THAI)
    expect(container.textContent).not.toContain(PROMPTPAY_EN)
  })
})
