// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// PAY-27b review #657 (spec 06 กฎข้อ 29b/e/f/g): render `PromptPayPaymentButton` ของจริง —
// nit 1: ยังไม่พร้อม (เช่น blocked ของ FS-21) → ไม่ renew/ไม่เปิด QR อัตโนมัติ; nit 2: renew ของ expire() ล้มแล้ว session หาย
// → notice คู่กับ ErrorMessage; nit 4: unmount ระหว่าง showQr (รอ syncAffiliateBefore) → ไม่ confirm PI ต่อใน openQr
const retrievePaymentIntent = vi.fn()
const renewPromptPaySession = vi.fn()
const openQr = vi.fn()
const syncAffiliateBefore = vi.fn()

const router = { push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }
// PAY-38b1 (spec 06 กฎข้อ 38): ตรวจสต็อกก่อนตัดเงินผ่านเสมอใน test นี้ — พฤติกรรมของการตรวจอยู่ใน pay-38-stock-check-before-charge.test.tsx
vi.mock("@lib/data/cart-inventory", () => ({ checkCartInventory: async () => ({ kind: "available" }) }))
vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  useRouter: () => router,
}))
vi.mock("@lib/data/cart", () => ({
  getPromptPayState: vi.fn(async () => "pending"),
  placeOrder: vi.fn(),
  renewPromptPaySession: (...a: unknown[]) => renewPromptPaySession(...a),
}))
vi.mock("@lib/util/checkout-affiliate", () => ({
  syncAffiliateBefore: (...a: unknown[]) => syncAffiliateBefore(...a),
}))
vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: unknown }) => children,
  useStripe: () => ({ retrievePaymentIntent: (...a: unknown[]) => retrievePaymentIntent(...a) }),
  useElements: () => ({}),
}))
vi.mock("@modules/checkout/components/promptpay-payment/open-qr", () => ({
  openQr: (...a: unknown[]) => openQr(...a),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const PROMPTPAY = "pp_stripe-promptpay_stripe"
const session = (secret: string) => ({ id: `ps_${secret}`, provider_id: PROMPTPAY, status: "pending", data: { client_secret: secret } })
const cartWith = (sessions: unknown[]) => ({
  id: "cart_1",
  email: "a@example.com",
  total: 590,
  currency_code: "thb",
  payment_collection: { payment_sessions: sessions },
})
const qrStep = () => ({ kind: "qr", image: "data:image/png;base64,AA==", deadline: Date.now() + 600_000 })

let container: HTMLDivElement
let root: Root
const byTestId = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)

const setup = async () => {
  const { default: PromptPayPaymentButton } = await import("@modules/checkout/components/promptpay-payment")
  const { StripeContext } = await import("@modules/checkout/components/payment-wrapper/stripe-wrapper")
  return async (cart: Record<string, unknown>, notReady = false) => {
    await act(async () => {
      root.render(
        createElement(
          StripeContext.Provider,
          { value: true },
          createElement(PromptPayPaymentButton, { cart: cart as never, notReady, onRecalculate: async () => {}, "data-testid": "submit-order-button" })
        )
      )
    })
  }
}
const clickPay = () => act(async () => byTestId("submit-order-button")!.click())

beforeEach(() => {
  vi.clearAllMocks()
  retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status: "requires_payment_method" } })
  syncAffiliateBefore.mockImplementation((_cart: unknown, step: () => Promise<unknown>) => step())
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe("PAY-27b review #657: PromptPayPaymentButton", () => {
  it("QR แสดงอยู่แล้ว session หายขณะยังไม่พร้อม (notReady) → ซ่อน QR เดิม ไม่ตรวจ PI/ไม่สร้าง session ใหม่", async () => {
    const render = await setup()
    openQr.mockResolvedValue(qrStep())
    await render(cartWith([session("pi_1_secret_a")]))
    await clickPay()
    expect(byTestId("promptpay-panel")).not.toBeNull()
    retrievePaymentIntent.mockClear()

    await render(cartWith([]), true)

    expect(byTestId("promptpay-panel")).toBeNull()
    expect(retrievePaymentIntent).not.toHaveBeenCalled()
    expect(renewPromptPaySession).not.toHaveBeenCalled()
  })

  it("renew แล้ว session ใหม่มาถึงขณะยังไม่พร้อม (notReady) → ไม่เปิด QR อัตโนมัติ", async () => {
    const render = await setup()
    openQr.mockResolvedValue(qrStep())
    renewPromptPaySession.mockResolvedValue({ ok: true })
    await render(cartWith([session("pi_1_secret_a")]))
    await clickPay()
    retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status: "canceled" } })
    await render(cartWith([]))
    expect(renewPromptPaySession).toHaveBeenCalledTimes(1)

    await render(cartWith([session("pi_2_secret_b")]), true)

    expect(openQr).toHaveBeenCalledTimes(1)
    expect(byTestId("promptpay-panel")).toBeNull()
  })

  it("renew ของ expire() ล้มแล้ว session หาย → notice เลือกวิธีใหม่ คู่กับข้อความ error (ไม่หาย)", async () => {
    const render = await setup()
    openQr.mockResolvedValue({ kind: "expired" })
    renewPromptPaySession.mockResolvedValue({ error: "failed" })
    await render(cartWith([session("pi_1_secret_a")]))
    await clickPay()
    expect(byTestId("promptpay-payment-error-message")).not.toBeNull()

    await render(cartWith([]))

    expect(byTestId("review-payment-reset-notice")).not.toBeNull()
    expect(byTestId("promptpay-payment-error-message")?.textContent).toMatch(/[฀-๿]/)
  })

  it("unmount ระหว่าง showQr ที่รอ syncAffiliateBefore → ไม่เรียก openQr (ไม่ confirm PI) — กฎข้อ 29g", async () => {
    const render = await setup()
    let release: () => void = () => {}
    syncAffiliateBefore.mockImplementation(
      (_cart: unknown, step: () => Promise<unknown>) => new Promise((resolve) => (release = () => resolve(step())))
    )
    await render(cartWith([session("pi_1_secret_a")]))
    await clickPay()

    act(() => root.unmount())
    await act(async () => release())
    root = createRoot(container)

    expect(openQr).not.toHaveBeenCalled()
  })
})
