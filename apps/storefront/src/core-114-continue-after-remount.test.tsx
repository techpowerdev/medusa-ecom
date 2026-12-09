// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import Payment from "@modules/checkout/components/payment"
import PaymentWrapper from "@modules/checkout/components/payment-wrapper"
import {
  PaymentChoiceContext,
  createPaymentChoice,
  type PaymentChoice,
} from "@modules/checkout/components/payment-wrapper/payment-choice"

// CORE-114 (spec 01 กฎข้อ 175, AC-246): Continue ที่ต้องรอ session ไปขั้น review ด้วยการกดครั้งเดียวแม้ `Payment` mount ใหม่
// (PaymentWrapper สลับ StripeWrapper ↔ `<div>` เมื่อ session เปลี่ยนจากบัตร/พร้อมเพย์เป็น manual หรือกลับกัน)
// RadioGroup ของ shadcn จริง (บทเรียน PAY-16 #541) — mock แค่ server action, router และ Stripe.js
const { stripe } = vi.hoisted(() => {
  process.env.NEXT_PUBLIC_STRIPE_KEY = "pk_test_dummy"
  const stripe = {
    retrievePaymentIntent: () =>
      Promise.resolve({ paymentIntent: { status: "requires_payment_method" } }),
  }
  return { stripe }
})

const CARD = "pp_stripe_stripe"
const MANUAL = "pp_system_default"
const REVIEW = "/th/checkout?step=review"

const router = { refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }
const initiatePaymentSession = vi.fn()
const search = { value: "step=payment" }

// PAY-38b1 (spec 06 กฎข้อ 38): ตรวจสต็อกก่อนตัดเงินผ่านเสมอใน test นี้ — พฤติกรรมของการตรวจอยู่ใน pay-38-stock-check-before-charge.test.tsx
vi.mock("@lib/data/cart-inventory", () => ({ checkCartInventory: async () => ({ kind: "available" }) }))
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/th/checkout",
  useSearchParams: () => new URLSearchParams(search.value),
  useParams: () => ({ countryCode: "th" }),
}))
vi.mock("@lib/data/cart", () => ({
  initiatePaymentSession: (...a: unknown[]) => initiatePaymentSession(...a),
  placeOrder: vi.fn(),
}))
vi.mock("@stripe/stripe-js", () => ({
  loadStripe: () => Promise.resolve(stripe),
}))
vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: ReactNode }) =>
    createElement("div", null, children),
  useStripe: () => stripe,
  PaymentElement: () => null,
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const session = (provider_id: string) => ({
  id: `ps_${provider_id}`,
  provider_id,
  status: "pending",
  data: provider_id === CARD ? { client_secret: "pi_card_secret" } : {},
})
const cartWith = (providers: string[]) => ({
  id: "cart_1",
  total: 100,
  shipping_methods: [{ id: "sm_1" }],
  payment_collection: {
    id: "pay_col_1",
    payment_sessions: providers.map(session),
  },
})

let container: HTMLDivElement
let root: Root
let choice: PaymentChoice

const payment = (cart: unknown, key: string) =>
  createElement(Payment, {
    key,
    cart: cart as never,
    availablePaymentMethods: [{ id: CARD }, { id: MANUAL }],
    deliveryDone: true,
  })

/** holder ของ CORE-112 ตัวเดียวตลอด test; `key` ใหม่ = `Payment` mount ใหม่ (แบบที่ wrapper สลับ) */
const render = async (providers: string[], key: string) => {
  await act(async () => {
    root.render(
      createElement(
        PaymentChoiceContext.Provider,
        { value: choice },
        payment(cartWith(providers), key)
      )
    )
  })
}
/** ผ่าน PaymentWrapper จริง — remount เกิดเองเมื่อ session เปลี่ยนจากบัตรเป็น manual */
const renderWrapped = async (providers: string[]) => {
  const cart = cartWith(providers)
  await act(async () => {
    root.render(
      createElement(
        PaymentWrapper,
        { paymentSessions: cart.payment_collection.payment_sessions } as never,
        payment(cart, "same")
      )
    )
  })
}

const byTestId = (id: string) =>
  container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
const click = async (id: string) => {
  await act(async () => {
    byTestId(id)!.click()
  })
}
const advance = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms)
  })
}
const reviewPushes = () =>
  router.push.mock.calls.filter(([url]) => url === REVIEW).length

describe("CORE-114 (AC-246): Continue ขั้น payment ครั้งเดียวไป review แม้ Payment mount ใหม่", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    search.value = "step=payment"
    initiatePaymentSession.mockResolvedValue({ ok: true })
    choice = createPaymentChoice()
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.useRealTimers()
  })

  /** session บัตรอยู่ใน cart → เลือก manual → คลิก Continue ครั้งเดียว (action ok, cart ใน props ยังเป็นบัตร) */
  const continueWithManual = async () => {
    await render([CARD], "stripe")
    await click(`payment-option-${MANUAL}`)
    await click("submit-payment-button")
    expect(initiatePaymentSession).toHaveBeenCalledTimes(1)
    expect(initiatePaymentSession).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "cart_1" }),
      { provider_id: MANUAL }
    )
    expect(router.push).not.toHaveBeenCalled()
  }

  it("(1) remount แล้ว cart มี session manual → push ไป review 1 ครั้ง", async () => {
    await continueWithManual()

    await render([MANUAL], "div")
    expect(reviewPushes()).toBe(1)
    expect(router.push).toHaveBeenCalledWith(REVIEW, { scroll: false })

    // render ซ้ำ/remount อีกรอบไม่ push ซ้ำ
    await render([MANUAL], "div")
    await render([MANUAL], "div-2")
    expect(reviewPushes()).toBe(1)
    expect(byTestId("payment-session-pending-error")).toBeNull()
  })

  it("(1) ผ่าน PaymentWrapper จริง (StripeWrapper → <div>) → push ไป review 1 ครั้ง", async () => {
    await renderWrapped([CARD])
    await click(`payment-option-${MANUAL}`)
    await click("submit-payment-button")
    expect(router.push).not.toHaveBeenCalled()

    await renderWrapped([MANUAL])
    expect(reviewPushes()).toBe(1)
  })

  it("(2) remount ที่ 6 วินาทีแล้ว cart ยังไม่มี session → ที่ 10 วินาที (นับจาก action ok) ขึ้น error และไม่ push", async () => {
    await continueWithManual()
    await advance(6_000)

    await render([], "div")
    expect(
      (byTestId("submit-payment-button") as HTMLButtonElement).disabled
    ).toBe(true)
    await advance(3_900)
    expect(byTestId("payment-session-pending-error")).toBeNull()

    await advance(100)
    expect(byTestId("payment-session-pending-error")).not.toBeNull()
    expect(
      (byTestId("submit-payment-button") as HTMLButtonElement).disabled
    ).toBe(false)
    expect(router.push).not.toHaveBeenCalled()

    // หมดเวลาแล้ว session มาทีหลัง/remount อีก → ไม่ดึงไป review
    await render([MANUAL], "div-2")
    expect(router.push).not.toHaveBeenCalled()
  })

  it("(3) ระหว่างรอ → remount → เลือกวิธีอื่น → cart มี session manual → ไม่ push", async () => {
    await continueWithManual()
    await render([], "div")
    await click(`payment-option-${CARD}`)

    await render([MANUAL], "div")
    await render([MANUAL], "div-2")
    expect(router.push).not.toHaveBeenCalled()
  })

  it("(3) ระหว่างรอ → remount → ออกจากขั้น payment → cart มี session manual → ไม่ push (รวมกลับมาขั้น payment)", async () => {
    await continueWithManual()
    await render([], "div")
    search.value = "step=delivery"
    await render([], "div")

    await render([MANUAL], "div-2")
    search.value = "step=payment"
    await render([MANUAL], "div-3")
    expect(router.push).not.toHaveBeenCalled()
  })
})
