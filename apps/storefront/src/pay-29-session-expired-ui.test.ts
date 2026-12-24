// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { PROMPTPAY_POLL_MS } from "@lib/util/payment-session"

// PAY-29 (spec 06 กฎข้อ 31b–d, AC-230/231): render ของจริง — ปุ่มยืนยันคำสั่งซื้อ (`usePlaceOrder`) และ `PromptPayCheckout`
// พาไปหน้า login พร้อม notice ตามผล: จ่ายแล้ว → `payment_received` ตัวเดียว (spec 01 กฎข้อ 164g); ยังไม่จ่าย + session หมด → `session_expired`
// + `return_to` ขั้น review; 403 → path เดิม (ไม่มี notice)
const placeOrder = vi.fn()
const getPromptPayState = vi.fn()
const confirmPayment = vi.fn()
const retrievePaymentIntent = vi.fn()
const openQr = vi.fn()
const push = vi.fn()

// PAY-38b1 (spec 06 กฎข้อ 38): ตรวจสต็อกก่อนตัดเงินผ่านเสมอใน test นี้ — พฤติกรรมของการตรวจอยู่ใน pay-38-stock-check-before-charge.test.tsx
vi.mock("@lib/data/cart-inventory", () => ({ checkCartInventory: async () => ({ kind: "available" }) }))
vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  useRouter: () => ({ push, refresh: vi.fn(), replace: vi.fn() }),
}))
vi.mock("@lib/data/cart", () => ({
  placeOrder: (...a: unknown[]) => placeOrder(...a),
  getPromptPayState: (...a: unknown[]) => getPromptPayState(...a),
  renewPromptPaySession: vi.fn(),
  applyPromotions: vi.fn(),
}))
vi.mock("@lib/util/checkout-affiliate", () => ({
  syncAffiliateBefore: (_cart: unknown, step: () => Promise<unknown>) => step(),
}))
vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: unknown }) => children,
  useStripe: () => ({
    confirmPayment: (...a: unknown[]) => confirmPayment(...a),
    retrievePaymentIntent: (...a: unknown[]) => retrievePaymentIntent(...a),
  }),
  useElements: () => ({}),
}))
vi.mock("@modules/checkout/components/promptpay-payment/open-qr", () => ({
  openQr: (...a: unknown[]) => openQr(...a),
}))
vi.mock("@modules/common/components/localized-client-link", () => ({
  default: ({ children, ...props }: { children: unknown }) => createElement("a", props, children as never),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const CARD = "pp_stripe_stripe"
const MANUAL = "pp_system_default"
const PROMPTPAY = "pp_stripe-promptpay_stripe"
const PAID_LOGIN = "/th/account?notice=payment_received"
const REVIEW_LOGIN = "/th/account?return_to=%2Fth%2Fcheckout%3Fstep%3Dreview"
const EXPIRED_LOGIN = `${REVIEW_LOGIN}&notice=session_expired`

let container: HTMLDivElement
let root: Root
const byTestId = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
const click = () => act(async () => byTestId("submit-order-button")!.click())
const tick = () =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(PROMPTPAY_POLL_MS)
  })

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ shouldAdvanceTime: false })
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
  confirmPayment.mockResolvedValue({ paymentIntent: { status: "succeeded" } })
  getPromptPayState.mockResolvedValue("pending")
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.useRealTimers()
})

describe("usePlaceOrder: unauthorized (กฎข้อ 31b)", () => {
  const renderButton = async (provider: string) => {
    const { default: PaymentButton } = await import("@modules/checkout/components/payment-button")
    const cart = {
      id: "cart_1",
      email: "a@example.com",
      metadata: null,
      shipping_address: { first_name: "ก" },
      billing_address: { first_name: "ก", last_name: "ข" },
      payment_collection: { payment_sessions: [{ provider_id: provider }] },
    }
    await act(async () => {
      root.render(createElement(PaymentButton, { cart: cart as never, deliveryDone: true, "data-testid": "submit-order-button" }))
    })
  }

  it.each([
    ["ไม่จ่าย (manual) + expired → return_to ขั้น review + notice=session_expired", MANUAL, { kind: "unauthorized", expired: true }, EXPIRED_LOGIN],
    ["จ่ายแล้ว (บัตร) + expired → payment_received ตัวเดียว", CARD, { kind: "unauthorized", expired: true }, PAID_LOGIN],
    ["ไม่จ่าย + 403 → path เดิม ไม่มี notice", MANUAL, { kind: "unauthorized" }, REVIEW_LOGIN],
    ["จ่ายแล้ว + 403 → payment_received เดิม", CARD, { kind: "unauthorized" }, PAID_LOGIN],
  ])("%s", async (_label, provider, outcome, path) => {
    placeOrder.mockResolvedValueOnce(outcome)
    await renderButton(provider)
    await click()
    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith(path)
    if (path !== EXPIRED_LOGIN) expect(push.mock.calls[0][0]).not.toContain("session_expired")
  })
})

describe("PromptPayCheckout: session หมดระหว่างรอ (กฎข้อ 31c/d)", () => {
  const session = (status = "pending") => ({
    id: "ps_1",
    provider_id: PROMPTPAY,
    status,
    data: { client_secret: "pi_1_secret_a" },
  })
  const renderPromptPay = async (status?: string) => {
    const { default: PromptPayPaymentButton } = await import("@modules/checkout/components/promptpay-payment")
    const { StripeContext } = await import("@modules/checkout/components/payment-wrapper/stripe-wrapper")
    const cart = {
      id: "cart_1",
      email: "a@example.com",
      total: 590,
      currency_code: "thb",
      payment_collection: { payment_sessions: [session(status)] },
    }
    await act(async () => {
      root.render(
        createElement(
          StripeContext.Provider,
          { value: true },
          createElement(PromptPayPaymentButton, { cart: cart as never, notReady: false, onRecalculate: async () => {}, "data-testid": "submit-order-button" })
        )
      )
    })
  }
  const showQr = async () => {
    openQr.mockResolvedValue({ kind: "qr", image: "data:image/png;base64,AA==", deadline: Date.now() + 600_000 })
    retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status: "requires_action" } })
    await renderPromptPay()
    await click()
    expect(byTestId("promptpay-panel")).not.toBeNull()
    retrievePaymentIntent.mockClear()
  }

  it("poll ได้ unauthorized + PI succeeded → payment_received 1 ครั้ง และหยุด poll", async () => {
    await showQr()
    getPromptPayState.mockResolvedValue("unauthorized")
    retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status: "succeeded" } })
    await tick()
    expect(retrievePaymentIntent).toHaveBeenCalledTimes(1)
    expect(retrievePaymentIntent).toHaveBeenCalledWith("pi_1_secret_a")
    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith(PAID_LOGIN)

    const polls = getPromptPayState.mock.calls.length
    await tick()
    await tick()
    expect(getPromptPayState).toHaveBeenCalledTimes(polls)
    expect(retrievePaymentIntent).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledTimes(1)
  })

  it("poll ได้ unauthorized + PI processing → payment_received", async () => {
    await showQr()
    getPromptPayState.mockResolvedValue("unauthorized")
    retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status: "processing" } })
    await tick()
    expect(push).toHaveBeenCalledWith(PAID_LOGIN)
  })

  it("poll ได้ unauthorized + PI requires_action (ยังไม่จ่าย) → session_expired + return_to ขั้น review", async () => {
    await showQr()
    getPromptPayState.mockResolvedValue("unauthorized")
    retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status: "requires_action" } })
    await tick()
    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith(EXPIRED_LOGIN)
  })

  it("poll ได้ unauthorized + อ่าน PI ไม่ได้ → session_expired", async () => {
    await showQr()
    getPromptPayState.mockResolvedValue("unauthorized")
    retrievePaymentIntent.mockRejectedValue(new Error("network"))
    await tick()
    expect(push).toHaveBeenCalledWith(EXPIRED_LOGIN)
  })

  it("poll pending ตามปกติ → ไม่ push (ไม่มี request backend เพิ่ม)", async () => {
    await showQr()
    await tick()
    await tick()
    // PAY-N11 (กฎข้อ 50a): ทุก tick ระหว่าง QR อ่าน PI ด้วย Stripe.js 1 ครั้ง (ไม่ใช่ request ไป backend) — ทาง 31d (leaveExpiredSession) ไม่ถูกเรียก
    expect(retrievePaymentIntent).toHaveBeenCalledTimes(2)
    expect(getPromptPayState).toHaveBeenCalledTimes(2)
    expect(push).not.toHaveBeenCalled()
  })

  it("finish() ได้ unauthorized (session authorized แล้ว) → payment_received", async () => {
    placeOrder.mockResolvedValueOnce({ kind: "unauthorized", expired: true })
    await renderPromptPay("authorized")
    await click()
    expect(placeOrder).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith(PAID_LOGIN)
  })
})
