// @vitest-environment jsdom
import { act, createElement, useEffect, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { REVIEW_REFUNDED_NOTICE } from "@lib/util/checkout-error"

// PAY-27a/27b (spec 06 กฎข้อ 29a/e/i/j, AC-39 ส่วน 27a + ค่าที่คาดของพร้อมเพย์ใน 27b): render `Review` + `PaymentButton` (+ `PaymentWrapper`) ของจริง —
// session หายระหว่างขั้น review (Medusa ลบเพราะยอดเปลี่ยน) → notice + ลิงก์เลือกวิธีใหม่ ไม่ redirect; ไม่เคยเห็น session → client ไป step=payment
const router = { replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }
const search = { value: "step=review" }
// PAY-38b1 (spec 06 กฎข้อ 38): ตรวจสต็อกก่อนตัดเงินผ่านเสมอใน test นี้ — พฤติกรรมของการตรวจอยู่ใน pay-38-stock-check-before-charge.test.tsx
vi.mock("@lib/data/cart-inventory", () => ({ checkCartInventory: async () => ({ kind: "available" }) }))
vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th/checkout",
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(search.value),
}))
vi.mock("@lib/data/cart", () => ({ placeOrder: vi.fn() }))
vi.mock("@stripe/stripe-js", () => ({ loadStripe: () => Promise.resolve(null) }))

// Elements ที่นับ mount/unmount — unmount = React mount children (Review) ใหม่ สิ่งที่ Review จำไว้หาย
// useStripe/useElements นอก <Elements> throw แบบ `parseElementsContext` ของ @stripe/react-stripe-js จริง (review #656 nit 1)
const elements = { mounts: 0, unmounts: 0 }
vi.mock("@stripe/react-stripe-js", async () => {
  const { createContext, useContext } = await import("react")
  const InElements = createContext(false)
  const useInElements = () => {
    if (!useContext(InElements)) throw new Error("Could not find Elements context")
    return null
  }
  return {
    Elements: ({ children, options }: { children: ReactNode; options: { clientSecret?: string } }) => {
      useEffect(() => {
        elements.mounts++
        return () => {
          elements.unmounts++
        }
      }, [])
      return createElement(
        InElements.Provider,
        { value: true },
        createElement("div", { "data-testid": "elements", "data-secret": options.clientSecret }, children)
      )
    },
    useStripe: useInElements,
    useElements: useInElements,
  }
})
// PromptPayCheckout ที่นับ mount — 27b: session หายแล้วต้องเป็นตัวเดิม (state qr/awaitingOrder/finishing ไม่หาย)
const promptpay = { mounts: 0 }
vi.mock("@modules/checkout/components/promptpay-payment", () => ({
  default: function PromptPayCheckoutMock() {
    useEffect(() => {
      promptpay.mounts++
    }, [])
    return createElement("span", { "data-testid": "promptpay-checkout" })
  },
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const THAI = /[฀-๿]/
const MANUAL = "pp_system_default"
const CARD = "pp_stripe_stripe"
const PROMPTPAY = "pp_stripe-promptpay_stripe"
const session = (provider_id: string, status = "pending", secret = `pi_${provider_id.length}_secret_a`) => ({
  id: `ps_${secret}`,
  provider_id,
  status,
  data: { client_secret: secret },
})
const cartWith = (sessions: unknown[] | null, extra: Record<string, unknown> = {}) => ({
  id: "cart_1",
  email: "a@example.com",
  total: 590,
  currency_code: "thb",
  shipping_address: { first_name: "ก", address_1: "1" },
  billing_address: { first_name: "ก", last_name: "ข" },
  ...(sessions ? { payment_collection: { payment_sessions: sessions } } : {}),
  ...extra,
})

let container: HTMLDivElement
let root: Root
const byTestId = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv("NEXT_PUBLIC_STRIPE_KEY", "pk_test_dummy")
  router.replace.mockReset()
  search.value = "step=review"
  elements.mounts = 0
  elements.unmounts = 0
  promptpay.mounts = 0
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllEnvs()
})

type Render = (cart: Record<string, unknown>, opts?: { deliveryDone?: boolean; retainOnEmpty?: boolean }) => Promise<void>

/** render ซ้ำบน root เดิม (= props ใหม่จาก router.refresh) — import ครั้งเดียวต่อ test ให้ component เป็นตัวเดิม */
const setup = async (wrapped: boolean): Promise<Render> => {
  const { default: Review } = await import("@modules/checkout/components/review")
  const { default: PaymentWrapper } = await import("@modules/checkout/components/payment-wrapper")
  return async (cart, { deliveryDone = true, retainOnEmpty = true } = {}) => {
    const review = createElement(Review, { cart: cart as never, deliveryDone })
    const sessions = (cart.payment_collection as { payment_sessions?: unknown[] } | undefined)?.payment_sessions
    await act(async () => {
      root.render(wrapped ? createElement(PaymentWrapper, { paymentSessions: sessions, retainOnEmpty } as never, review) : review)
    })
  }
}

const expectResetNotice = () => {
  const notice = byTestId("review-payment-reset-notice")
  expect(notice?.getAttribute("role")).toBe("alert")
  expect(notice?.textContent).toMatch(THAI)
  const link = byTestId("review-payment-reselect")
  expect(link?.tagName).toBe("A")
  expect(link?.getAttribute("href")).toContain("step=payment")
  expect(byTestId("submit-order-button")).toBeNull()
}

describe("PAY-27a: Review + PaymentButton (AC-39 27a)", () => {
  it("session manual แล้ว rerender ด้วย payment_sessions: [] → reset notice + ลิงก์ step=payment, ไม่ router.replace", async () => {
    const render = await setup(false)
    await render(cartWith([session(MANUAL)]))
    expect(byTestId("submit-order-button")).not.toBeNull()

    await render(cartWith([]))

    expectResetNotice()
    expect(router.replace).not.toHaveBeenCalled()
  })

  it.each([
    ["payment_sessions: []", cartWith([])],
    ["ไม่มี collection", cartWith(null)],
    ["session canceled", cartWith([session(MANUAL, "canceled")])],
  ])("render แรกด้วย %s (ไม่เคยเห็น session ที่ใช้ได้) → router.replace ไป step=payment 1 ครั้ง ไม่มี notice", async (_l, cart) => {
    const render = await setup(false)
    await render(cart)

    expect(router.replace).toHaveBeenCalledTimes(1)
    expect(router.replace.mock.calls[0][0]).toContain("step=payment")
    expect(byTestId("review-payment-reset-notice")).toBeNull()
  })

  it.each([
    ["session requires_more", cartWith([session(PROMPTPAY, "requires_more")])],
    ["gift card ยอด 0", cartWith([], { gift_cards: [{ id: "gc_1" }], total: 0 })],
  ])("%s → ไม่ replace", async (_l, cart) => {
    const render = await setup(false)
    await render(cart)
    expect(router.replace).not.toHaveBeenCalled()
  })

  it("notReady (delivery ยังไม่เสร็จ) แล้ว session หาย → ไม่มี notice (ปุ่ม disabled เดิม)", async () => {
    const render = await setup(false)
    await render(cartWith([session(MANUAL)]), { deliveryDone: false })
    await render(cartWith([]), { deliveryDone: false })

    expect(byTestId("review-payment-reset-notice")).toBeNull()
  })

  it("คืนเงินครบไม่มี session → review-refunded-notice เดิม ไม่ replace ไม่มี reset notice", async () => {
    const render = await setup(false)
    await render(cartWith([], { payment_collection: { captured_amount: 590, refunded_amount: 590, payment_sessions: [] } }))

    expect(byTestId("review-refunded-notice")?.textContent).toBe(REVIEW_REFUNDED_NOTICE)
    expect(byTestId("review-payment-reset-notice")).toBeNull()
    expect(router.replace).not.toHaveBeenCalled()
  })

  it("ออกจาก step=review แล้วกลับมาด้วย [] → ลืม session ที่เคยเห็น → replace (กฎข้อ 29a ล้างเมื่อ step ไม่ใช่ review)", async () => {
    const render = await setup(false)
    await render(cartWith([session(MANUAL)]))
    search.value = "step=payment"
    await render(cartWith([]))
    search.value = "step=review"
    await render(cartWith([]))

    expect(router.replace).toHaveBeenCalledTimes(1)
    expect(byTestId("review-payment-reset-notice")).toBeNull()
  })
})

describe("PAY-27a: PaymentWrapper ครอบ Review + PaymentButton (AC-39 27a)", () => {
  const elementsSecret = () => byTestId("elements")?.getAttribute("data-secret")

  it("session บัตร pending แล้ว [] → reset notice, ไม่ replace, Elements ไม่ unmount", async () => {
    const render = await setup(true)
    await render(cartWith([session(CARD)]))
    expect(elements.mounts).toBe(1)

    await render(cartWith([]))

    expectResetNotice()
    expect(router.replace).not.toHaveBeenCalled()
    expect(elements.unmounts).toBe(0)
    expect(elementsSecret()).toBe(session(CARD).data.client_secret)
  })

  it("session พร้อมเพย์แล้ว [] → ไม่ replace, Elements ไม่ unmount และ (27b) render PromptPayCheckout ตัวเดิมต่อ", async () => {
    const render = await setup(true)
    await render(cartWith([session(PROMPTPAY)]))
    expect(promptpay.mounts).toBe(1)
    await render(cartWith([]))

    expect(router.replace).not.toHaveBeenCalled()
    expect(elements.unmounts).toBe(0)
    expect(byTestId("promptpay-checkout")).not.toBeNull()
    expect(promptpay.mounts).toBe(1)
    expect(byTestId("review-payment-reset-notice")).toBeNull()
  })

  it("(27b) คืนเงินครบไม่มี session หลังเคยเห็นพร้อมเพย์ → review-refunded-notice (ไม่ render PromptPayCheckout ต่อ)", async () => {
    const render = await setup(true)
    await render(cartWith([session(PROMPTPAY)]))
    await render(cartWith([], { payment_collection: { captured_amount: 590, refunded_amount: 590, payment_sessions: [] } }))

    expect(byTestId("review-refunded-notice")).not.toBeNull()
    expect(byTestId("promptpay-checkout")).toBeNull()
  })

  // review #656 nit 1: PI บัตรค้าง 3DS (`requires_action`) แล้ว guard ของ PAY-28 บันทึก `requires_more` — wrapper ไม่ให้ Elements กับ
  // session นี้ → ขั้น review ต้องไม่ render ปุ่มบัตร (useStripe นอก <Elements> throw) และพาไป step=payment ให้เลือกใหม่
  it("session บัตร requires_more → ไม่ throw, ไม่ render ปุ่มบัตร, router.replace ไป step=payment", async () => {
    const render = await setup(true)
    await render(cartWith([session(CARD, "requires_more")]))

    expect(byTestId("elements")).toBeNull()
    expect(router.replace).toHaveBeenCalledTimes(1)
    expect(router.replace.mock.calls[0][0]).toContain("step=payment")
  })

  it("step=payment + [] → wrapper เป็น <div> (ไม่คง secret ของ PI ที่ถูก cancel)", async () => {
    const render = await setup(true)
    await render(cartWith([session(CARD)]))
    search.value = "step=payment"
    await render(cartWith([]), { retainOnEmpty: false })

    expect(byTestId("elements")).toBeNull()
  })

  it("step=review + session ใหม่ → Elements ได้ session ใหม่", async () => {
    const render = await setup(true)
    await render(cartWith([session(CARD)]))
    await render(cartWith([]))
    const renewed = session(CARD, "pending", "pi_new_secret_b")
    await render(cartWith([renewed]))

    expect(elementsSecret()).toBe(renewed.data.client_secret)
  })

  it("กลับจาก step=payment มา review ด้วย [] → ไม่คง secret เก่าที่จำไว้ก่อนออกจาก review", async () => {
    const render = await setup(true)
    await render(cartWith([session(CARD)]))
    await render(cartWith([session(MANUAL)]), { retainOnEmpty: false })
    await render(cartWith([]))

    expect(byTestId("elements")).toBeNull()
  })

  it("ไม่มี step (หน้าจ่าย order — ไม่ส่ง retainOnEmpty) + [] → <div> (พฤติกรรมเดิม)", async () => {
    const { default: PaymentWrapper } = await import("@modules/checkout/components/payment-wrapper")
    const child = createElement("span", { "data-testid": "child" })
    await act(async () => {
      root.render(createElement(PaymentWrapper, { paymentSessions: [session(CARD)] } as never, child))
    })
    expect(byTestId("elements")).not.toBeNull()
    await act(async () => {
      root.render(createElement(PaymentWrapper, { paymentSessions: [] } as never, child))
    })

    expect(byTestId("elements")).toBeNull()
  })
})
