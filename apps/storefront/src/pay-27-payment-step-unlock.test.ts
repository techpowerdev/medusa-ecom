// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// + qa #652 U-2: session พร้อมเพย์ `requires_more` (PAY-28 กฎข้อ 30f) = session ที่ใช้ได้ของขั้น payment ด้วย (เลือกไว้/ปุ่มแก้ไข)
// PAY-27a (spec 06 กฎข้อ 29e/g, AC-39 (f)): เลือก manual → ไปขั้น review → Medusa ลบ session เพราะยอดเปลี่ยน → ลิงก์ review-payment-reselect
// กลับขั้น payment — `awaitingSessionFor` ของรอบก่อน (CORE-19b) ต้องไม่ค้าง ไม่งั้นปุ่มไปขั้นตรวจสอบล็อก 10 วินาทีแล้วขึ้น error (CORE-19e)
const MANUAL = "pp_system_default"
const router = { refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }
const search = { value: "step=payment" }
const initiatePaymentSession = vi.fn()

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
// review #656 nit 2 (บทเรียน PAY-16 #541): RadioGroup + PaymentContainer ของจริง — ตรวจ `aria-checked` ของ Radix ไม่ mock ทั้งก้อน

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const cartWith = (sessions: unknown[]) =>
  ({
    id: "cart_1",
    total: 590,
    shipping_methods: [{ id: "sm_1" }],
    payment_collection: { id: "pay_col_1", payment_sessions: sessions },
  }) as never
const manualSession = { id: "ps_1", provider_id: MANUAL, status: "pending", data: {} }

let container: HTMLDivElement
let root: Root
const byTestId = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
const checked = (providerId: string) => byTestId(`payment-option-${providerId}`)?.getAttribute("aria-checked")

beforeEach(() => {
  vi.clearAllMocks()
  search.value = "step=payment"
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe("PAY-27a: ขั้น payment หลัง session หายระหว่าง review", () => {
  it("manual → review → session ถูกลบ → กลับ step=payment: ปุ่มไปขั้นตรวจสอบไม่ล็อกรอ session ของรอบก่อน", async () => {
    const { default: Payment } = await import("@modules/checkout/components/payment")
    const render = async (sessions: unknown[]) => {
      await act(async () => {
        root.render(createElement(Payment, { cart: cartWith(sessions), availablePaymentMethods: [{ id: MANUAL }], deliveryDone: true }))
      })
    }
    initiatePaymentSession.mockResolvedValue({ ok: true })
    await render([])
    await act(async () => byTestId(`payment-option-${MANUAL}`)!.click())
    expect(checked(MANUAL)).toBe("true")
    await act(async () => byTestId("submit-payment-button")!.click())
    // cart ใน props ได้ session manual → ไปขั้น review (CORE-19f)
    await render([manualSession])
    expect(router.push).toHaveBeenCalledWith(expect.stringContaining("step=review"), expect.anything())

    search.value = "step=review"
    await render([manualSession])
    await render([])
    search.value = "step=payment"
    await render([])

    expect(byTestId("submit-payment-button")!.textContent).not.toContain("กำลังดำเนินการ")
  })

  it("U-2: session พร้อมเพย์ requires_more → ขั้น review มีปุ่มแก้ไข และกลับขั้น payment แล้วพร้อมเพย์ถูกเลือกไว้", async () => {
    const PROMPTPAY = "pp_stripe-promptpay_stripe"
    const { default: Payment } = await import("@modules/checkout/components/payment")
    const session = { id: "ps_pp", provider_id: PROMPTPAY, status: "requires_more", data: { client_secret: "pi_1_secret_x" } }
    const render = async () => {
      await act(async () => {
        root.render(
          createElement(Payment, {
            cart: cartWith([session]),
            availablePaymentMethods: [{ id: MANUAL }, { id: PROMPTPAY }],
            deliveryDone: true,
          })
        )
      })
    }
    search.value = "step=review"
    await render()
    expect(byTestId("edit-payment-button")).not.toBeNull()
    search.value = "step=payment"
    await render()
    expect(checked(PROMPTPAY)).toBe("true")
    expect(checked(MANUAL)).toBe("false")
  })

  // review #656 nit 1: `requires_more` ใช้ได้เฉพาะพร้อมเพย์ (กฎข้อ 30f) — session บัตรสถานะนี้ (PI ค้าง 3DS) ไม่มี Elements
  // ถ้าเลือกบัตรไว้ให้ ช่องบัตรเป็น skeleton ค้างและกด Continue ไม่ได้ → ไม่เลือกไว้ ลูกค้าเลือกบัตรใหม่ได้ทันที (แบบ develop)
  it("session บัตร requires_more → ขั้น payment ไม่เลือกบัตรไว้ ไม่มี skeleton ค้าง", async () => {
    const CARD = "pp_stripe_stripe"
    const { default: Payment } = await import("@modules/checkout/components/payment")
    const session = { id: "ps_c", provider_id: CARD, status: "requires_more", data: { client_secret: "pi_2_secret_y" } }
    await act(async () => {
      root.render(
        createElement(Payment, {
          cart: cartWith([session]),
          availablePaymentMethods: [{ id: MANUAL }, { id: CARD }],
          deliveryDone: true,
        })
      )
    })

    expect(checked(CARD)).toBe("false")
    expect(byTestId("skeleton-card-details")).toBeNull()
  })
})
