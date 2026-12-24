// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  STOCK_CHECK_FAILED_MESSAGE,
  STOCK_CHECK_INSUFFICIENT_MESSAGE,
  STOCK_CHECK_QR_CANCELED_MESSAGE,
  STOCK_CHECK_QR_FAILED_MESSAGE,
} from "@lib/util/insufficient-inventory"
import { unauthorizedLoginPath, withSessionExpiredNotice } from "@lib/util/login-notice"
import {
  PROMPTPAY_POLL_MS,
  PROMPTPAY_STOCK_CHECK_MAX_FAILURES,
  PROMPTPAY_STOCK_RECHECK_EVERY,
  PromptPayRecheckGate,
  promptPayRecheckCancelOutcome,
  promptPayRecheckCheckAction,
  promptPayRecheckDue,
  promptPayRecheckIntentAction,
} from "@lib/util/payment-session"

// PAY-38c (spec 06 กฎข้อ 38i, AC-319; ADR-047 ภาคผนวก): ตรวจสต็อก/flash ซ้ำทุก 5 tick ของ poll ระหว่างแสดง QR พร้อมเพย์
// ไม่พอ → ซ่อน QR + ยกเลิก PI ผ่าน renewPromptPayQr เดิม (guard PAY-6) + ข้อความไทยตามเหตุ; จ่ายแล้ว → รอ order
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
  renewPromptPaySession: (...a: unknown[]) => {
    calls.push("renewPromptPaySession")
    return renewPromptPaySession(...a)
  },
  syncCartAffiliate: vi.fn(async () => undefined),
}))
vi.mock("@lib/data/cart-inventory", () => ({
  checkCartInventory: (...a: unknown[]) => {
    calls.push("checkCartInventory")
    return checkCartInventory(...a)
  },
}))
// instance เดียวตลอด (แบบ Stripe.js จริง) — object ใหม่ทุก render ทำให้ interval ของ poll เริ่มนับใหม่ทุก re-render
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

const THAI = /[฀-๿]/
const STOCK_MESSAGES = [
  STOCK_CHECK_INSUFFICIENT_MESSAGE,
  STOCK_CHECK_FAILED_MESSAGE,
  STOCK_CHECK_QR_CANCELED_MESSAGE,
  STOCK_CHECK_QR_FAILED_MESSAGE,
]
const blocked = (code: string) => ({ kind: "blocked", code })
const FLASH_CODES = ["FLASH_SOLD_OUT", "FLASH_LIMIT_EXCEEDED", "PROMOTION_ENDED"] as const

describe("AC-319 (1): ฟังก์ชัน pure ของกฎข้อ 38i(7)", () => {
  const gate = (over: Partial<PromptPayRecheckGate> = {}): PromptPayRecheckGate => ({
    tick: PROMPTPAY_STOCK_RECHECK_EVERY,
    qrShown: true,
    poll: "wait",
    completeFallback: false,
    finishing: false,
    awaitingOrder: false,
    sessionLost: false,
    submitting: false,
    renewing: false,
    inFlight: false,
    ...over,
  })

  it("ค่าคงที่: ทุก 5 tick (15 วินาที), ล้มติดกัน 3 ครั้ง", () => {
    expect(PROMPTPAY_STOCK_RECHECK_EVERY).toBe(5)
    expect(PROMPTPAY_STOCK_RECHECK_EVERY * PROMPTPAY_POLL_MS).toBe(15_000)
    expect(PROMPTPAY_STOCK_CHECK_MAX_FAILURES).toBe(3)
  })

  it("ถึงรอบตรวจที่ tick 5, 10, 15 เท่านั้น", () => {
    const due = Array.from({ length: 16 }, (_, tick) => tick).filter((tick) => promptPayRecheckDue(gate({ tick })))
    expect(due).toEqual([5, 10, 15])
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
    ["มีการตรวจค้างอยู่", { inFlight: true }],
  ] as const)("ไม่ถึงรอบเมื่อ %s", (_name, over) => {
    expect(promptPayRecheckDue(gate(over as Partial<PromptPayRecheckGate>))).toBe(false)
  })

  it.each([
    ["succeeded", "await-order"],
    ["processing", "await-order"],
    ["requires_action", "check"],
    ["requires_payment_method", "check"],
    [undefined, "check"],
  ] as const)("PI %s → %s", (status, expected) => {
    expect(promptPayRecheckIntentAction(status)).toBe(expected)
  })

  it.each([
    [{ kind: "available" }, 2, { kind: "none", failures: 0 }],
    [{ kind: "unauthorized" }, 1, { kind: "login", failures: 1 }],
    [blocked("INSUFFICIENT_INVENTORY"), 2, { kind: "cancel", reason: "INSUFFICIENT_INVENTORY", failures: 0 }],
    [blocked("FLASH_SOLD_OUT"), 0, { kind: "cancel", reason: "FLASH_SOLD_OUT", failures: 0 }],
    [{ kind: "failed" }, 0, { kind: "keep", failures: 1 }],
    [{ kind: "failed" }, 1, { kind: "keep", failures: 2 }],
    [{ kind: "failed" }, 2, { kind: "cancel", reason: "failed", failures: 0 }],
  ] as const)("ผลตรวจ %j (ล้มก่อนหน้า %i ครั้ง) → %j", (check, failures, expected) => {
    expect(promptPayRecheckCheckAction(check as never, failures)).toEqual(expected)
  })

  type CancelRow = [string, "renewed" | "already-paid" | "error", string | undefined, object]
  it.each<CancelRow>([
    // reason × ผลยกเลิก × PI หลัง renew error
    ["INSUFFICIENT_INVENTORY", "renewed", undefined, { kind: "message", text: STOCK_CHECK_QR_CANCELED_MESSAGE }],
    ["INSUFFICIENT_INVENTORY", "already-paid", undefined, { kind: "await-order" }],
    ["INSUFFICIENT_INVENTORY", "error", "succeeded", { kind: "await-order" }],
    ["INSUFFICIENT_INVENTORY", "error", "processing", { kind: "await-order" }],
    ["INSUFFICIENT_INVENTORY", "error", "requires_action", { kind: "message", text: STOCK_CHECK_INSUFFICIENT_MESSAGE }],
    ["INSUFFICIENT_INVENTORY", "error", undefined, { kind: "message", text: STOCK_CHECK_INSUFFICIENT_MESSAGE }],
    ["failed", "renewed", undefined, { kind: "message", text: STOCK_CHECK_QR_FAILED_MESSAGE }],
    ["failed", "already-paid", undefined, { kind: "await-order" }],
    ["failed", "error", "succeeded", { kind: "await-order" }],
    ["failed", "error", "requires_action", { kind: "message", text: STOCK_CHECK_FAILED_MESSAGE }],
    ["failed", "error", undefined, { kind: "message", text: STOCK_CHECK_FAILED_MESSAGE }],
    ...FLASH_CODES.flatMap((code): CancelRow[] => [
      [code, "renewed", undefined, { kind: "recalculate", code }],
      [code, "already-paid", undefined, { kind: "await-order" }],
      [code, "error", "succeeded", { kind: "await-order" }],
      [code, "error", "requires_action", { kind: "recalculate", code }],
      [code, "error", undefined, { kind: "recalculate", code }],
    ]),
  ])("เหตุ %s + ยกเลิก %s + PI หลังล้ม %s → %j", (reason, renew, after, expected) => {
    expect(promptPayRecheckCancelOutcome(reason as never, renew, after)).toEqual(expected)
  })

  it("ข้อความใหม่เป็นไทยและต่างจากข้อความก่อนเปิด QR", () => {
    expect(STOCK_CHECK_QR_CANCELED_MESSAGE).toMatch(THAI)
    expect(STOCK_CHECK_QR_FAILED_MESSAGE).toMatch(THAI)
    expect(STOCK_CHECK_QR_CANCELED_MESSAGE).not.toBe(STOCK_CHECK_INSUFFICIENT_MESSAGE)
    expect(STOCK_CHECK_QR_FAILED_MESSAGE).not.toBe(STOCK_CHECK_FAILED_MESSAGE)
  })
})

describe("AC-319 (2): PromptPayPaymentButton ตรวจซ้ำระหว่างแสดง QR", () => {
  const PROMPTPAY = "pp_stripe-promptpay_stripe"
  const cartWith = (secret = "pi_2_secret_y") => ({
    id: "cart_1",
    email: "a@example.com",
    total: 590,
    currency_code: "thb",
    payment_collection: {
      id: "paycol_1",
      payment_sessions: [{ id: `ps_${secret}`, provider_id: PROMPTPAY, status: "pending", data: { client_secret: secret } }],
    },
  })

  let container: HTMLDivElement
  let root: Root
  const byTestId = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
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
  const clickPay = () => act(async () => byTestId("submit-order-button")!.click())
  const advance = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms)
      // chain ของ tick สุดท้าย (poll → อ่าน PI → ตรวจ → ยกเลิก) เป็น microtask ต่อกันหลาย hop — ให้จบก่อน assert
      for (let i = 0; i < 20; i++) await Promise.resolve()
    })
  /** กดแสดง QR (showQr ผ่าน available) แล้วล้างประวัติการเรียก — นับเฉพาะการตรวจซ้ำ */
  const showQr = async () => {
    await render()
    await clickPay()
    expect(byTestId("promptpay-qr")).not.toBeNull()
    expect(checkCartInventory).toHaveBeenCalledTimes(1)
    calls.length = 0
  }
  const recheckOnce = () => advance(PROMPTPAY_STOCK_RECHECK_EVERY * PROMPTPAY_POLL_MS)
  const noStockMessage = () => {
    for (const text of STOCK_MESSAGES) expect(container.textContent).not.toContain(text)
  }
  const errorText = () => byTestId("promptpay-payment-error-message")?.textContent ?? ""

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ shouldAdvanceTime: false })
    calls.length = 0
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
    getPromptPayState.mockResolvedValue("pending")
    placeOrder.mockResolvedValue({ kind: "processing" })
    retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status: "requires_payment_method" } })
    checkCartInventory.mockResolvedValue({ kind: "available" })
    renewPromptPaySession.mockResolvedValue({ ok: true })
    onRecalculate.mockImplementation(async () => {
      calls.push("onRecalculate")
    })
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

  it("(a) 14 วินาที → ตรวจ 1 ครั้ง (ของ showQr); 15 วินาที → 2; 45 วินาที → 4", async () => {
    await render()
    await clickPay()
    await advance(14_000)
    expect(checkCartInventory).toHaveBeenCalledTimes(1)
    await advance(1_000)
    expect(checkCartInventory).toHaveBeenCalledTimes(2)
    await advance(30_000)
    expect(checkCartInventory).toHaveBeenCalledTimes(4)
    expect(checkCartInventory).toHaveBeenLastCalledWith("cart_1")
    expect(byTestId("promptpay-qr")).not.toBeNull()
    expect(renewPromptPaySession).not.toHaveBeenCalled()
  })

  it("(b) INSUFFICIENT_INVENTORY + renew สำเร็จ → QR หาย, renew 1, ข้อความยกเลิก QR; session ใหม่ไม่เปิด QR เอง; กดใหม่ → showQr ตรวจใหม่", async () => {
    await showQr()
    checkCartInventory.mockResolvedValue(blocked("INSUFFICIENT_INVENTORY"))
    await recheckOnce()
    expect(byTestId("promptpay-qr")).toBeNull()
    expect(renewPromptPaySession).toHaveBeenCalledTimes(1)
    expect(renewPromptPaySession).toHaveBeenCalledWith(expect.objectContaining({ id: "cart_1" }), PROMPTPAY)
    expect(errorText()).toContain(STOCK_CHECK_QR_CANCELED_MESSAGE)
    expect(errorText()).not.toContain(STOCK_CHECK_INSUFFICIENT_MESSAGE)
    expect(errorText()).toMatch(THAI)

    await render(cartWith("pi_3_secret_z"))
    await advance(30_000)
    expect(confirmPromptPayPayment).toHaveBeenCalledTimes(1)
    expect(byTestId("promptpay-qr")).toBeNull()

    const before = checkCartInventory.mock.calls.length
    await clickPay()
    expect(checkCartInventory).toHaveBeenCalledTimes(before + 1)
    expect(confirmPromptPayPayment).toHaveBeenCalledTimes(1)
    expect(errorText()).toContain(STOCK_CHECK_INSUFFICIENT_MESSAGE)
  })

  it("(c) อ่าน PI ก่อนตรวจ; PI succeeded/processing → ไม่ตรวจ ไม่ยกเลิก ไปรอ order", async () => {
    await showQr()
    // PAY-N11 (กฎข้อ 50a/g): tick 1–4 อ่าน PI ของกฎ 50 → ล้าง calls แล้วดูเฉพาะ tick ที่ 5 (tick ตรวจซ้ำอ่าน PI ครั้งเดียว)
    await advance((PROMPTPAY_STOCK_RECHECK_EVERY - 1) * PROMPTPAY_POLL_MS)
    calls.length = 0
    await advance(PROMPTPAY_POLL_MS)
    expect(calls.filter((c) => c !== "renewPromptPaySession")).toEqual(["retrievePaymentIntent", "checkCartInventory"])
    for (const status of ["succeeded", "processing"]) {
      act(() => root.unmount())
      root = createRoot(container)
      vi.clearAllMocks()
      checkCartInventory.mockResolvedValue({ kind: "available" })
      await showQr()
      checkCartInventory.mockClear()
      retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status } })
      checkCartInventory.mockResolvedValue(blocked("INSUFFICIENT_INVENTORY"))
      await recheckOnce()
      expect(checkCartInventory).not.toHaveBeenCalled()
      expect(renewPromptPaySession).not.toHaveBeenCalled()
      expect(byTestId("promptpay-awaiting-order")).not.toBeNull()
      noStockMessage()
      retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status: "requires_payment_method" } })
    }
  })

  it("(d) blocked + renew 409 PAYMENT_ALREADY_COMPLETED → รอ order ไม่มีข้อความสต็อก", async () => {
    await showQr()
    checkCartInventory.mockResolvedValue(blocked("INSUFFICIENT_INVENTORY"))
    renewPromptPaySession.mockResolvedValue({ error: "PAYMENT_ALREADY_COMPLETED" })
    await recheckOnce()
    expect(byTestId("promptpay-awaiting-order")).not.toBeNull()
    noStockMessage()
  })

  it("(d) renew error + PI อ่านซ้ำ succeeded → รอ order; PI requires_action → QR หาย + STOCK_CHECK_INSUFFICIENT_MESSAGE", async () => {
    await showQr()
    checkCartInventory.mockResolvedValue(blocked("INSUFFICIENT_INVENTORY"))
    renewPromptPaySession.mockResolvedValue({ error: "failed" })
    // PAY-N11 (กฎข้อ 50g): tick 1–4 อ่าน PI ของกฎ 50 ด้วย → PI succeeded เฉพาะการอ่านซ้ำหลัง renew ล้ม (ลำดับเดิม: ① requires_action → ยกเลิกล้ม → อ่านซ้ำ succeeded)
    retrievePaymentIntent.mockImplementation(async () => ({
      paymentIntent: { status: renewPromptPaySession.mock.calls.length > 0 ? "succeeded" : "requires_action" },
    }))
    await recheckOnce()
    expect(renewPromptPaySession).toHaveBeenCalledTimes(1)
    expect(byTestId("promptpay-awaiting-order")).not.toBeNull()
    noStockMessage()

    act(() => root.unmount())
    root = createRoot(container)
    vi.clearAllMocks()
    retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status: "requires_payment_method" } })
    checkCartInventory.mockResolvedValue({ kind: "available" })
    await showQr()
    checkCartInventory.mockResolvedValue(blocked("INSUFFICIENT_INVENTORY"))
    renewPromptPaySession.mockResolvedValue({ error: "failed" })
    await recheckOnce()
    expect(byTestId("promptpay-qr")).toBeNull()
    expect(byTestId("promptpay-awaiting-order")).toBeNull()
    expect(errorText()).toContain(STOCK_CHECK_INSUFFICIENT_MESSAGE)
  })

  it.each(FLASH_CODES)("(e) %s → renew 1 ครั้งแล้ว onRecalculate(code) 1 ครั้ง, QR หาย", async (code) => {
    await showQr()
    checkCartInventory.mockResolvedValue(blocked(code))
    await recheckOnce()
    expect(renewPromptPaySession).toHaveBeenCalledTimes(1)
    expect(onRecalculate).toHaveBeenCalledTimes(1)
    expect(onRecalculate).toHaveBeenCalledWith(code)
    expect(calls.indexOf("renewPromptPaySession")).toBeLessThan(calls.indexOf("onRecalculate"))
    expect(byTestId("promptpay-qr")).toBeNull()
    noStockMessage()
  })

  it("(f) unauthorized → router.push ไป login ของกฎข้อ 31d, ไม่ยกเลิก", async () => {
    await showQr()
    checkCartInventory.mockResolvedValue({ kind: "unauthorized" })
    await recheckOnce()
    expect(router.push).toHaveBeenCalledWith(withSessionExpiredNotice(unauthorizedLoginPath("th", false)))
    expect(renewPromptPaySession).not.toHaveBeenCalled()
  })

  it("(g) ตรวจค้างจนนับถอยหลังถึง 0 → expire() renew 1 ครั้ง; ผล blocked มาทีหลังถูกทิ้ง", async () => {
    await showQr()
    let release!: (v: unknown) => void
    checkCartInventory.mockReturnValueOnce(new Promise((resolve) => (release = resolve)))
    await recheckOnce()
    expect(checkCartInventory).toHaveBeenCalledTimes(2)
    await advance(10 * 60 * 1000)
    expect(renewPromptPaySession).toHaveBeenCalledTimes(1)
    expect(byTestId("promptpay-expired")).not.toBeNull()
    await act(async () => release(blocked("INSUFFICIENT_INVENTORY")))
    await advance(30_000)
    expect(renewPromptPaySession).toHaveBeenCalledTimes(1)
    noStockMessage()
  })

  it("(g) single-flight: ตรวจค้างข้ามรอบ → ไม่ตรวจซ้อน", async () => {
    await showQr()
    checkCartInventory.mockReturnValueOnce(new Promise(() => {}))
    await recheckOnce()
    await recheckOnce()
    await recheckOnce()
    expect(checkCartInventory).toHaveBeenCalledTimes(2)
  })

  it("(h) failed 2 ครั้งติด → QR อยู่ renew 0; ครั้งที่ 3 → renew 1 + STOCK_CHECK_QR_FAILED_MESSAGE", async () => {
    await showQr()
    checkCartInventory.mockResolvedValue({ kind: "failed" })
    await recheckOnce()
    await recheckOnce()
    expect(byTestId("promptpay-qr")).not.toBeNull()
    expect(renewPromptPaySession).not.toHaveBeenCalled()
    noStockMessage()
    await recheckOnce()
    expect(renewPromptPaySession).toHaveBeenCalledTimes(1)
    expect(byTestId("promptpay-qr")).toBeNull()
    expect(errorText()).toContain(STOCK_CHECK_QR_FAILED_MESSAGE)
  })

  it("(h) failed, available, failed, failed → renew 0 (server action reject = failed)", async () => {
    await showQr()
    checkCartInventory
      .mockResolvedValueOnce({ kind: "failed" })
      .mockResolvedValueOnce({ kind: "available" })
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ kind: "failed" })
    for (let i = 0; i < 4; i++) await recheckOnce()
    expect(checkCartInventory).toHaveBeenCalledTimes(5)
    expect(renewPromptPaySession).not.toHaveBeenCalled()
    expect(byTestId("promptpay-qr")).not.toBeNull()
  })

  it("(i) tick ที่ poll ได้ paid → ไม่ตรวจซ้ำใน tick นั้น", async () => {
    await showQr()
    getPromptPayState.mockResolvedValue("paid")
    await recheckOnce()
    expect(checkCartInventory).toHaveBeenCalledTimes(1)
    expect(placeOrder).toHaveBeenCalled()
  })
})
