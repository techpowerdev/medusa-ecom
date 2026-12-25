// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { unauthorizedLoginPath, withSessionExpiredNotice } from "@lib/util/login-notice"
import { PROMPTPAY_POLL_MS, PROMPTPAY_STOCK_RECHECK_EVERY } from "@lib/util/payment-session"
import { PROMPTPAY_CONFIRM_FAILED } from "@modules/checkout/components/promptpay-payment/open-qr"

// PAY-N2 (spec 06 กฎข้อ 40, AC-486): poll/นับถอยหลังของ PromptPayPaymentButton หลัง session หลุดระหว่าง await
// และค่า tick ของการตรวจซ้ำ (PAY-38c) ต้องเป็นค่าที่จับไว้ก่อน await ของรอบนั้น — render component ของจริง (mock เฉพาะ server action/Stripe/router)
const router = { push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }
const placeOrder = vi.fn()
const getPromptPayState = vi.fn()
const renewPromptPaySession = vi.fn()
const checkCartInventory = vi.fn()
const retrievePaymentIntent = vi.fn()
const confirmPromptPayPayment = vi.fn()
const onRecalculate = vi.fn()

vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  useRouter: () => router,
}))
vi.mock("@lib/data/cart", () => ({
  placeOrder: (...a: unknown[]) => placeOrder(...a),
  getPromptPayState: (...a: unknown[]) => getPromptPayState(...a),
  renewPromptPaySession: (...a: unknown[]) => renewPromptPaySession(...a),
  syncCartAffiliate: vi.fn(async () => undefined),
}))
vi.mock("@lib/data/cart-inventory", () => ({
  checkCartInventory: (...a: unknown[]) => checkCartInventory(...a),
}))
// instance เดียวตลอด (แบบ Stripe.js จริง) — object ใหม่ทุก render ทำให้ interval ของ poll เริ่มนับใหม่ทุก re-render
const stripe = {
  retrievePaymentIntent: (...a: unknown[]) => retrievePaymentIntent(...a),
  confirmPromptPayPayment: (...a: unknown[]) => confirmPromptPayPayment(...a),
}
vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: unknown }) => children,
  useStripe: () => stripe,
  useElements: () => ({}),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const PROMPTPAY = "pp_stripe-promptpay_stripe"
const cart = {
  id: "cart_1",
  email: "a@example.com",
  total: 590,
  currency_code: "thb",
  payment_collection: {
    id: "paycol_1",
    payment_sessions: [{ id: "ps_1", provider_id: PROMPTPAY, status: "pending", data: { client_secret: "pi_1_secret_x" } }],
  },
}
const QR_LIFETIME_MS = 10 * 60 * 1000

const deferred = <T,>() => {
  let resolve!: (v: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

describe("AC-486: PromptPayPaymentButton — session หลุดระหว่าง await / tick ก่อน await", () => {
  let container: HTMLDivElement
  let root: Root
  const byTestId = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
  const flush = async () => {
    for (let i = 0; i < 20; i++) await Promise.resolve()
  }
  const advance = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms)
      await flush()
    })
  const renderAndClick = async (renderedCart: typeof cart) => {
    const { default: PromptPayPaymentButton } = await import("@modules/checkout/components/promptpay-payment")
    const { StripeContext } = await import("@modules/checkout/components/payment-wrapper/stripe-wrapper")
    await act(async () => {
      root.render(
        createElement(
          StripeContext.Provider,
          { value: true },
          createElement(PromptPayPaymentButton, {
            cart: renderedCart as never,
            notReady: false,
            onRecalculate,
            "data-testid": "submit-order-button",
          })
        )
      )
    })
    await act(async () => byTestId("submit-order-button")!.click())
  }
  const showQr = async () => {
    await renderAndClick(cart)
    expect(byTestId("promptpay-qr")).not.toBeNull()
    expect(checkCartInventory).toHaveBeenCalledTimes(1)
  }
  // PAY-N3 (กฎข้อ 41a): session authorized → กดปุ่ม → showQr เรียก awaitOrder() (completeFallback = true) → สถานะรอ order
  const showAwaitingOrder = async () => {
    const authorizedCart = {
      ...cart,
      payment_collection: {
        ...cart.payment_collection,
        payment_sessions: [{ ...cart.payment_collection.payment_sessions[0], status: "authorized" }],
      },
    }
    await renderAndClick(authorizedCart)
    expect(byTestId("promptpay-awaiting-order")).not.toBeNull()
    // finish() ของ awaitOrder เรียก placeOrder 1 ครั้ง (beforeEach ตอบ processing = ยังไม่จบ)
    expect(placeOrder).toHaveBeenCalledTimes(1)
  }
  // PAY-N4 (กฎข้อ 42): QR แสดง → PI ชำระแล้ว → เลยกำหนดเวลา QR → expire() ตั้งแค่ awaitingOrder (completeFallback = false)
  // PI สร้างก่อน 7 วินาที → deadline อยู่ระหว่าง tick ตรวจซ้ำ (ทุก 15 วินาที) — การตรวจซ้ำไม่เห็น PI ที่ชำระแล้วก่อน expire()
  const showAwaitingOrderViaExpire = async () => {
    const created = Math.floor(Date.now() / 1000) - 7
    const deadline = created * 1000 + QR_LIFETIME_MS
    // deadline ไม่ตรงกับ tick ของ poll (ทุก 3 วินาที) — call จาก expire() เท่านั้นที่เกิดตอน/หลัง deadline
    expect((deadline - Date.now()) % PROMPTPAY_POLL_MS).not.toBe(0)
    confirmPromptPayPayment.mockResolvedValueOnce({
      paymentIntent: {
        status: "requires_action",
        created,
        next_action: { promptpay_display_qr_code: { image_url_png: "https://example.test/qr.png" } },
      },
    })
    await showQr()
    await advance(QR_LIFETIME_MS - 10_000)
    expect(byTestId("promptpay-qr")).not.toBeNull()
    // PAY-N11 (กฎข้อ 50g): tick ของ poll อ่าน PI ทุก tick แล้ว → PI ชำระแล้วเฉพาะ call ของ expire() (ตอน/หลัง deadline) ให้ AC-506 ยังพิสูจน์ทาง expire()
    retrievePaymentIntent.mockImplementation(async () => ({
      paymentIntent: { status: Date.now() >= deadline ? "succeeded" : "requires_action" },
    }))
    // ทีละวินาที (act จบ = React render) — กัน tick ถัดไปของ poll อ่าน `latest` ของ render ก่อน expire() ใน act เดียวกัน
    // (เบราว์เซอร์จริง render ก่อน tick ถัดไปเสมอ)
    for (let i = 0; i < 5; i++) await advance(1_000)
    expect(byTestId("promptpay-qr")).toBeNull()
    expect(byTestId("promptpay-awaiting-order")).not.toBeNull()
    expect(placeOrder).not.toHaveBeenCalled()
    expect(renewPromptPaySession).not.toHaveBeenCalled()
    expect(router.push).not.toHaveBeenCalled()
  }
  const sessionExpiredLogin = withSessionExpiredNotice(unauthorizedLoginPath("th", false))
  const paymentReceivedLogin = unauthorizedLoginPath("th", true)

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ shouldAdvanceTime: false })
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
    getPromptPayState.mockResolvedValue("pending")
    placeOrder.mockResolvedValue({ kind: "processing" })
    retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status: "requires_payment_method" } })
    checkCartInventory.mockResolvedValue({ kind: "available" })
    renewPromptPaySession.mockResolvedValue({ ok: true })
    confirmPromptPayPayment.mockResolvedValue({
      paymentIntent: {
        status: "requires_action",
        created: Math.floor(Date.now() / 1000),
        next_action: { promptpay_display_qr_code: { image_url_png: "https://example.test/qr.png" } },
      },
    })
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.useRealTimers()
  })

  it("(1) poll รอบแรกค้าง → รอบสองได้ unauthorized (push 1) → รอบแรกกลับมาเป็น paid: ไม่ finish/placeOrder, push ยัง 1", async () => {
    await showQr()
    const first = deferred<string>()
    getPromptPayState.mockReturnValueOnce(first.promise).mockResolvedValueOnce("unauthorized")
    await advance(PROMPTPAY_POLL_MS)
    expect(getPromptPayState).toHaveBeenCalledTimes(1)
    await advance(PROMPTPAY_POLL_MS)
    expect(getPromptPayState).toHaveBeenCalledTimes(2)
    expect(router.push).toHaveBeenCalledTimes(1)
    expect(router.push).toHaveBeenCalledWith(sessionExpiredLogin)

    await act(async () => {
      first.resolve("paid")
      await flush()
    })
    await advance(PROMPTPAY_POLL_MS * 3)
    expect(placeOrder).not.toHaveBeenCalled()
    expect(router.push).toHaveBeenCalledTimes(1)
    expect(router.refresh).not.toHaveBeenCalled()
    expect(getPromptPayState).toHaveBeenCalledTimes(2)
  })

  it("(1) AC-496: สถานะรอ order (awaitOrder — completeFallback) รอบแรกค้าง → รอบสองได้ unauthorized (push 1) → รอบแรกกลับมาเป็น refunded: ไม่ stopRefunded", async () => {
    await showAwaitingOrder()
    const first = deferred<string>()
    getPromptPayState.mockReturnValueOnce(first.promise).mockResolvedValueOnce("unauthorized")
    await advance(PROMPTPAY_POLL_MS)
    expect(getPromptPayState).toHaveBeenCalledTimes(1)
    await advance(PROMPTPAY_POLL_MS)
    expect(getPromptPayState).toHaveBeenCalledTimes(2)
    expect(router.push).toHaveBeenCalledTimes(1)
    await act(async () => {
      first.resolve("refunded")
      await flush()
    })
    expect(byTestId("promptpay-refunded")).toBeNull()
    expect(byTestId("promptpay-go-to-cart")).toBeNull()
    expect(router.refresh).not.toHaveBeenCalled()
    expect(router.push).toHaveBeenCalledTimes(1)
  })

  it("(1) รอบแรกค้างกลับมาเป็น failed หลัง session หลุด → ไม่เปลี่ยนสถานะ (QR เดิม ไม่ refresh)", async () => {
    await showQr()
    const first = deferred<string>()
    getPromptPayState.mockReturnValueOnce(first.promise).mockResolvedValueOnce("unauthorized")
    await advance(PROMPTPAY_POLL_MS * 2)
    expect(router.push).toHaveBeenCalledTimes(1)
    await act(async () => {
      first.resolve("failed")
      await flush()
    })
    expect(router.refresh).not.toHaveBeenCalled()
    expect(byTestId("promptpay-payment-error-message")?.textContent ?? "").toBe("")
    expect(router.push).toHaveBeenCalledTimes(1)
  })

  // AC-506 (PAY-N4, กฎข้อ 42): สถานะรอ order ที่เข้าจาก expire() (PI ชำระแล้ว — completeFallback = false) ไม่ใช่ awaitOrder()
  const loseSessionWhileAwaitingViaExpire = async () => {
    await showAwaitingOrderViaExpire()
    const before = getPromptPayState.mock.calls.length
    const first = deferred<string>()
    getPromptPayState.mockReturnValueOnce(first.promise).mockResolvedValueOnce("unauthorized")
    await advance(PROMPTPAY_POLL_MS)
    expect(getPromptPayState).toHaveBeenCalledTimes(before + 1)
    await advance(PROMPTPAY_POLL_MS)
    expect(getPromptPayState).toHaveBeenCalledTimes(before + 2)
    // leaveExpiredSession อ่าน PI ได้ succeeded → login แบบ payment_received (ไม่มี notice=session_expired)
    expect(router.push).toHaveBeenCalledTimes(1)
    expect(router.push).toHaveBeenCalledWith(paymentReceivedLogin)
    return first
  }

  it("(1) AC-506: รอ order จาก expire() รอบแรกค้าง → รอบสองได้ unauthorized (push payment_received 1) → รอบแรกกลับมาเป็น paid: ไม่ finish/placeOrder", async () => {
    const first = await loseSessionWhileAwaitingViaExpire()
    await act(async () => {
      first.resolve("paid")
      await flush()
    })
    await advance(PROMPTPAY_POLL_MS * 3)
    expect(placeOrder).not.toHaveBeenCalled()
    expect(router.push).toHaveBeenCalledTimes(1)
  })

  it("(2) AC-506: รอ order จาก expire() รอบแรกค้าง → รอบสองได้ unauthorized → รอบแรกกลับมาเป็น failed: ยังรอ order ไม่ตั้ง error", async () => {
    const first = await loseSessionWhileAwaitingViaExpire()
    await act(async () => {
      first.resolve("failed")
      await flush()
    })
    expect(byTestId("promptpay-awaiting-order")).not.toBeNull()
    expect(container.textContent ?? "").not.toContain(PROMPTPAY_CONFIRM_FAILED)
    expect(router.refresh).not.toHaveBeenCalled()
    expect(router.push).toHaveBeenCalledTimes(1)
  })

  it("(2) QR แสดง → session หลุด → เลยกำหนดเวลา QR: ไม่ expire()/ไม่สร้าง session ใหม่", async () => {
    await showQr()
    getPromptPayState.mockResolvedValue("unauthorized")
    await advance(PROMPTPAY_POLL_MS)
    expect(router.push).toHaveBeenCalledTimes(1)
    const piReads = retrievePaymentIntent.mock.calls.length
    await advance(QR_LIFETIME_MS + 5_000)
    expect(renewPromptPaySession).not.toHaveBeenCalled()
    expect(byTestId("promptpay-expired")).toBeNull()
    expect(retrievePaymentIntent).toHaveBeenCalledTimes(piReads)
    expect(router.push).toHaveBeenCalledTimes(1)
  })

  it("(2) ควบคุม: session ไม่หลุด → เลยกำหนดเวลา QR แล้ว renew 1 ครั้ง (พฤติกรรมเดิม)", async () => {
    await showQr()
    await advance(QR_LIFETIME_MS + 5_000)
    expect(renewPromptPaySession).toHaveBeenCalledTimes(1)
  })

  it("(3) poll รอบแรกค้างข้ามรอบที่ N แล้วกลับมา → ตรวจสต็อกไม่เกิน 1 ครั้งต่อ tick ที่หาร N ลงตัว", async () => {
    await showQr()
    const first = deferred<string>()
    getPromptPayState.mockReturnValueOnce(first.promise)
    await advance(PROMPTPAY_STOCK_RECHECK_EVERY * PROMPTPAY_POLL_MS)
    // ของ showQr + tick N
    expect(checkCartInventory).toHaveBeenCalledTimes(2)
    await act(async () => {
      first.resolve("pending")
      await flush()
    })
    expect(checkCartInventory).toHaveBeenCalledTimes(2)
    // tick 2N → ตรวจอีก 1 ครั้งตามเดิม
    await advance(PROMPTPAY_STOCK_RECHECK_EVERY * PROMPTPAY_POLL_MS)
    expect(checkCartInventory).toHaveBeenCalledTimes(3)
  })
})
