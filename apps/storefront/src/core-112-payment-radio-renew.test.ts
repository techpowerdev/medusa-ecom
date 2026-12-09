// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import Payment from "@modules/checkout/components/payment"
import PaymentWrapper from "@modules/checkout/components/payment-wrapper"

// PaymentWrapper อ่านคีย์และเรียก loadStripe ตอนโหลด module — ตั้งก่อน import (import แบบ static ไม่ให้เวลา transform นับใน timeout ของ test)
// PI ของ secret เดิมจบแล้ว (canceled) → StripeCardFields เรียก onStaleSession → renewSession; secret ใหม่ใช้ได้
const { OLD, stripe } = vi.hoisted(() => {
  process.env.NEXT_PUBLIC_STRIPE_KEY = "pk_test_dummy"
  const OLD = "pi_old_secret_x"
  const stripe = {
    retrievePaymentIntent: (secret: string) =>
      Promise.resolve({
        paymentIntent: {
          status: secret === OLD ? "canceled" : "requires_payment_method",
        },
      }),
  }
  return { OLD, stripe }
})

// CORE-112 (spec 01 กฎข้อ 173, AC-244): RadioGroup ขั้น payment ระหว่างสร้าง session ใหม่ (PAY-14/16 renewSession)
// (a) disabled ตั้งแต่ renew เริ่มจนได้ผล และระหว่างรอ RSC refresh ของ session ใหม่ (เพดาน 10 วินาทีของกฎข้อ 18c)
// (b) เลิกรอแล้วลูกค้าเลือกวิธีอื่น → refresh ที่มาช้ามี session บัตรใหม่ → ตัวเลือกไม่เด้งกลับไปบัตร
// render ผ่าน PaymentWrapper จริง (Elements key = client secret — CORE-19f กฎข้อ 75c) เพราะการเด้งเกิดจาก remount ตอน secret เปลี่ยน
// RadioGroup/RadioGroupItem ของ shadcn จริง (บทเรียน PAY-16 #541) — mock แค่ Stripe.js และ server action
const CARD = "pp_stripe_stripe"
const MANUAL = "pp_system_default"
const NEW = "pi_new_secret_y"

const router = { refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }
const initiatePaymentSession = vi.fn()

// PAY-38b1 (spec 06 กฎข้อ 38): ตรวจสต็อกก่อนตัดเงินผ่านเสมอใน test นี้ — พฤติกรรมของการตรวจอยู่ใน pay-38-stock-check-before-charge.test.tsx
vi.mock("@lib/data/cart-inventory", () => ({ checkCartInventory: async () => ({ kind: "available" }) }))
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/th/checkout",
  useSearchParams: () => new URLSearchParams("step=payment"),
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

const cartWithSecret = (secret: string) =>
  ({
    id: "cart_1",
    total: 100,
    shipping_methods: [{ id: "sm_1" }],
    payment_collection: {
      id: "pay_col_1",
      payment_sessions: [
        {
          id: `ps_${secret}`,
          provider_id: CARD,
          status: "pending",
          data: { client_secret: secret },
        },
      ],
    },
  } as { payment_collection: { payment_sessions: unknown[] } })

let container: HTMLDivElement
let root: Root

const render = async (secret: string) => {
  const cart = cartWithSecret(secret)
  await act(async () => {
    root.render(
      createElement(
        PaymentWrapper,
        { paymentSessions: cart.payment_collection.payment_sessions } as never,
        createElement(Payment, {
          cart: cart as never,
          availablePaymentMethods: [{ id: CARD }, { id: MANUAL }],
          deliveryDone: true,
        })
      )
    )
  })
}
const radios = () =>
  Array.from(container.querySelectorAll<HTMLElement>('[role="radio"]'))
const allDisabled = () =>
  radios().every(
    (r) => (r as HTMLButtonElement).disabled && r.hasAttribute("data-disabled")
  )
const noneDisabled = () =>
  radios().every(
    (r) =>
      !(r as HTMLButtonElement).disabled && !r.hasAttribute("data-disabled")
  )
const checked = (id: string) =>
  container
    .querySelector(`[data-testid="payment-option-${id}"]`)
    ?.getAttribute("aria-checked")
const advance = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms)
  })
}

/** session บัตรเดิมชี้ PI ที่จบแล้ว → renew อัตโนมัติ; คืน resolve ของ initiatePaymentSession */
const startRenew = async () => {
  let settle!: (v: unknown) => void
  initiatePaymentSession.mockReturnValueOnce(new Promise((r) => (settle = r)))
  await render(OLD)
  expect(initiatePaymentSession).toHaveBeenCalledTimes(1)
  expect(radios()).toHaveLength(2)
  return settle
}

describe("CORE-112 (AC-244): radio ขั้น payment ระหว่าง renew session", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.useRealTimers()
  })

  it("(a) ระหว่าง renewSession รอผล → radio ทุกตัว disabled", async () => {
    await startRenew()

    expect(allDisabled()).toBe(true)
  })

  it("(a) ผล ok แต่ cart ยังไม่ refresh → ยัง disabled; cart ได้ session ใหม่ → ใช้ได้", async () => {
    const settle = await startRenew()
    await act(async () => settle({ ok: true }))
    expect(allDisabled()).toBe(true)

    await render(NEW)
    expect(noneDisabled()).toBe(true)
  })

  it("(a/b) refresh ไม่มาครบ 10 วินาที → radio ใช้ได้ (notice ของกฎข้อ 18c)", async () => {
    const settle = await startRenew()
    await act(async () => settle({ ok: true }))
    await advance(9_000)
    expect(allDisabled()).toBe(true)

    await advance(1_000)
    expect(noneDisabled()).toBe(true)
    expect(
      container.querySelector('[data-testid="payment-session-reset-notice"]')
    ).not.toBeNull()
  })

  it("(b) เลิกรอแล้วเลือก manual → refresh ที่มาช้ามี session บัตรใหม่ → ยังเลือก manual ไม่ขึ้น notice ของบัตร", async () => {
    const settle = await startRenew()
    await act(async () => settle({ ok: true }))
    await advance(10_000)
    await act(async () => {
      container
        .querySelector<HTMLElement>(`[data-testid="payment-option-${MANUAL}"]`)!
        .click()
    })
    expect(checked(MANUAL)).toBe("true")

    await render(NEW)

    expect(checked(MANUAL)).toBe("true")
    expect(checked(CARD)).toBe("false")
    expect(
      container.querySelector('[data-testid="payment-session-reset-notice"]')
    ).toBeNull()
    expect(initiatePaymentSession).toHaveBeenCalledTimes(1)
  })
})
