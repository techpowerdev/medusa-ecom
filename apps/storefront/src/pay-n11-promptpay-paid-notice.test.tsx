// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  PROMPTPAY_POLL_MS,
  PROMPTPAY_STOCK_RECHECK_EVERY,
  PromptPayRecheckGate,
  promptPayIntentReadDue,
  promptPayRecheckDue,
} from "@lib/util/payment-session"

// PAY-N11 (spec 06 กฎข้อ 50, AC-577): ระหว่างแสดง QR พร้อมเพย์ poll อ่านสถานะ PI ทุก tick (tick ตรวจซ้ำ 38i อ่านครั้งเดียว)
// → succeeded/processing ซ่อน QR แล้วเข้า awaitOrder() ทันที; poll เห็น paid → แสดงสถานะรอ order ก่อน placeOrder จบ
// render component ของจริง (mock เฉพาะ server action/Stripe/router) แบบ pay-38c-promptpay-recheck.test.tsx
const calls: string[] = []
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
  checkCartInventory: (...a: unknown[]) => {
    calls.push("checkCartInventory")
    return checkCartInventory(...a)
  },
}))
// instance เดียวตลอด (แบบ Stripe.js จริง)
const stripe = {
  retrievePaymentIntent: (...a: unknown[]) => {
    calls.push("retrievePaymentIntent")
    return retrievePaymentIntent(...a)
  },
  confirmPromptPayPayment: (...a: unknown[]) => confirmPromptPayPayment(...a),
}
vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: unknown }) => children,
  useStripe: () => stripe,
  useElements: () => ({}),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const PAID_NOTICE = "ได้รับการชำระเงินแล้ว กำลังสร้างคำสั่งซื้อ…"
const PROMPTPAY = "pp_stripe-promptpay_stripe"
const cartWith = (secret = "pi_1_secret_x") => ({
  id: "cart_1",
  email: "a@example.com",
  total: 590,
  currency_code: "thb",
  payment_collection: {
    id: "paycol_1",
    payment_sessions: [{ id: `ps_${secret}`, provider_id: PROMPTPAY, status: "pending", data: { client_secret: secret } }],
  },
})
const intent = (status: string) => ({ paymentIntent: { status } })
const deferred = <T,>() => {
  let resolve!: (v: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

describe("AC-577 (a): promptPayIntentReadDue — อ่าน PI ทุก tick ที่ไม่ใช่รอบตรวจซ้ำ", () => {
  const gate = (over: Partial<PromptPayRecheckGate & { reading: boolean }> = {}) => ({
    tick: 1,
    qrShown: true,
    poll: "wait" as const,
    completeFallback: false,
    finishing: false,
    awaitingOrder: false,
    sessionLost: false,
    submitting: false,
    renewing: false,
    inFlight: false,
    reading: false,
    ...over,
  })

  it("tick 1–10: อ่าน PI หรือตรวจซ้ำอย่างใดอย่างหนึ่งต่อ tick (ผู้เรียกเช็ก promptPayRecheckDue ก่อน)", () => {
    const plan = Array.from({ length: 10 }, (_, i) => {
      const g = gate({ tick: i + 1 })
      return promptPayRecheckDue(g) ? "recheck" : promptPayIntentReadDue(g) ? "read" : "none"
    })
    expect(plan).toEqual(["read", "read", "read", "read", "recheck", "read", "read", "read", "read", "recheck"])
  })

  it.each([
    ["QR ไม่แสดง", { qrShown: false }],
    ["poll ได้ complete", { poll: "complete" }],
    ["poll ได้ refunded", { poll: "refunded" }],
    ["poll ได้ fail", { poll: "fail" }],
    ["completeFallback", { completeFallback: true }],
    ["finishing", { finishing: true }],
    ["awaitingOrder", { awaitingOrder: true }],
    ["sessionLost", { sessionLost: true }],
    ["submitting", { submitting: true }],
    ["renew ของ PAY-27", { renewing: true }],
    ["ตรวจซ้ำ 38i ค้าง", { inFlight: true }],
    ["การอ่านของกฎนี้ค้าง", { reading: true }],
  ] as const)("ไม่อ่านเมื่อ %s", (_name, over) => {
    expect(promptPayIntentReadDue(gate(over as never))).toBe(false)
  })
})

describe("AC-577: PromptPayPaymentButton อ่าน PI ทุก tick ระหว่างแสดง QR", () => {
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
  const render = async (cart = cartWith()) => {
    const { default: PromptPayPaymentButton } = await import("@modules/checkout/components/promptpay-payment")
    const { StripeContext } = await import("@modules/checkout/components/payment-wrapper/stripe-wrapper")
    await act(async () => {
      root.render(
        createElement(
          StripeContext.Provider,
          { value: true },
          createElement(PromptPayPaymentButton, {
            cart: cart as never,
            notReady: false,
            onRecalculate,
            "data-testid": "submit-order-button",
          })
        )
      )
    })
  }
  /** แสดง QR แล้วล้างประวัติการเรียก — call ของ syncAffiliateBefore/openQr ไม่นับ (AC-577 (6)) */
  const showQr = async () => {
    await render()
    await act(async () => byTestId("submit-order-button")!.click())
    expect(byTestId("promptpay-qr")).not.toBeNull()
    calls.length = 0
    retrievePaymentIntent.mockClear()
    checkCartInventory.mockClear()
    // QR แสดงแล้ว = PI รอสแกน
    retrievePaymentIntent.mockResolvedValue(intent("requires_action"))
  }
  const expectAwaitingOrder = () => {
    expect(byTestId("promptpay-qr")).toBeNull()
    const awaiting = byTestId("promptpay-awaiting-order")
    expect(awaiting).not.toBeNull()
    expect(awaiting!.textContent).toContain(PAID_NOTICE)
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ shouldAdvanceTime: false })
    calls.length = 0
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
    getPromptPayState.mockResolvedValue("pending")
    placeOrder.mockResolvedValue({ kind: "processing" })
    // ก่อนเปิด QR: PI ยังไม่ confirm → openQr confirm ใหม่ (ได้ QR จาก confirmPromptPayPayment)
    retrievePaymentIntent.mockResolvedValue(intent("requires_payment_method"))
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

  it.each(["succeeded", "processing"])(
    "(1)/(2) tick แรก PI %s → QR หาย, แสดงข้อความรอ order (กฎ 50d), placeOrder ถูกเรียก (ทางสำรอง)",
    async (status) => {
      await showQr()
      retrievePaymentIntent.mockResolvedValue(intent(status))
      await advance(PROMPTPAY_POLL_MS)
      expect(retrievePaymentIntent).toHaveBeenCalledTimes(1)
      expect(retrievePaymentIntent).toHaveBeenCalledWith("pi_1_secret_x")
      expectAwaitingOrder()
      expect(placeOrder).toHaveBeenCalledTimes(1)
      expect(placeOrder).toHaveBeenCalledWith("cart_1", undefined, "th")
      expect(checkCartInventory).not.toHaveBeenCalled()
      expect(renewPromptPaySession).not.toHaveBeenCalled()
    }
  )

  it("(3) PI requires_action และ retrieve reject → QR อยู่ต่อ ไม่ placeOrder", async () => {
    await showQr()
    await advance(PROMPTPAY_POLL_MS)
    expect(retrievePaymentIntent).toHaveBeenCalledTimes(1)
    expect(byTestId("promptpay-qr")).not.toBeNull()
    retrievePaymentIntent.mockRejectedValue(new Error("network"))
    await advance(PROMPTPAY_POLL_MS)
    expect(retrievePaymentIntent).toHaveBeenCalledTimes(2)
    expect(byTestId("promptpay-qr")).not.toBeNull()
    expect(byTestId("promptpay-awaiting-order")).toBeNull()
    expect(placeOrder).not.toHaveBeenCalled()
  })

  it("(4) retrieve ค้าง → tick ถัดไปไม่ยิงซ้ำ; resolve succeeded หลัง secret เปลี่ยน → ไม่เปลี่ยนสถานะ", async () => {
    await showQr()
    const pending = deferred<unknown>()
    retrievePaymentIntent.mockReturnValueOnce(pending.promise)
    await advance(PROMPTPAY_POLL_MS)
    expect(retrievePaymentIntent).toHaveBeenCalledTimes(1)
    await advance(PROMPTPAY_POLL_MS * 2)
    expect(retrievePaymentIntent).toHaveBeenCalledTimes(1)

    await render(cartWith("pi_2_secret_y"))
    await act(async () => {
      pending.resolve(intent("succeeded"))
      await flush()
    })
    expect(byTestId("promptpay-awaiting-order")).toBeNull()
    expect(placeOrder).not.toHaveBeenCalled()
  })

  it("(5) poll ได้ paid ขณะ placeOrder ค้าง → แสดงสถานะรอ order ก่อน placeOrder resolve", async () => {
    await showQr()
    const order = deferred<unknown>()
    placeOrder.mockReturnValueOnce(order.promise)
    getPromptPayState.mockResolvedValueOnce("paid")
    await advance(PROMPTPAY_POLL_MS)
    expect(placeOrder).toHaveBeenCalledTimes(1)
    expectAwaitingOrder()
    await act(async () => {
      order.resolve({ kind: "processing" })
      await flush()
    })
  })

  it.each([
    ["processing (CART_COMPLETION_IN_PROGRESS — webhook กำลัง complete cart)", () => placeOrder.mockResolvedValue({ kind: "processing" })],
    ["network (placeOrder reject)", () => placeOrder.mockRejectedValue(new Error("network"))],
  ])("(D1 qa #1071) รอ order แล้ว placeOrder ทางสำรองได้ %s → ข้อความเดียวตามกฎ 50d ไม่มีกล่อง error", async (_name, arrange) => {
    await showQr()
    arrange()
    retrievePaymentIntent.mockResolvedValue(intent("succeeded"))
    await advance(PROMPTPAY_POLL_MS)
    expect(placeOrder).toHaveBeenCalledTimes(1)
    // poll ต่ออีก 2 tick (ทางสำรองลอง complete ซ้ำ) — ยังเป็นสถานะเดียว
    await advance(PROMPTPAY_POLL_MS * 2)
    expect(placeOrder.mock.calls.length).toBeGreaterThan(1)
    const awaiting = byTestId("promptpay-awaiting-order")!
    expect(awaiting).not.toBeNull()
    expect(byTestId("promptpay-payment-error-message")).toBeNull()
    expect(awaiting.querySelector('[role="alert"]')).toBeNull()
    expect(awaiting.textContent?.trim()).toBe(PAID_NOTICE)
  })

  it("(6) ครบ 5 tick ที่ PI requires_action → retrieve 5 ครั้งพอดี (4 + 1 ของ 38i), ตรวจสต็อก 1 ครั้ง", async () => {
    await showQr()
    await advance((PROMPTPAY_STOCK_RECHECK_EVERY - 1) * PROMPTPAY_POLL_MS)
    expect(calls).toEqual(Array(PROMPTPAY_STOCK_RECHECK_EVERY - 1).fill("retrievePaymentIntent"))
    calls.length = 0
    await advance(PROMPTPAY_POLL_MS)
    // tick ตรวจซ้ำอ่าน PI ครั้งเดียว (ขั้น ① ของ 38i) แล้วตรวจสต็อก
    expect(calls).toEqual(["retrievePaymentIntent", "checkCartInventory"])
    expect(retrievePaymentIntent).toHaveBeenCalledTimes(PROMPTPAY_STOCK_RECHECK_EVERY)
    expect(checkCartInventory).toHaveBeenCalledTimes(1)
    expect(byTestId("promptpay-qr")).not.toBeNull()
  })
})
