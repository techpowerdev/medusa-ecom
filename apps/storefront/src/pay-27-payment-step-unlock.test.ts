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
vi.mock("@modules/checkout/components/payment-container", () => ({ default: () => null, StripePaymentContainer: () => null }))
vi.mock("@/components/ui/radio-group", async () => {
  const { createElement: h } = await import("react")
  return {
    RadioGroup: ({ children, value, onValueChange }: { children: unknown; value: string; onValueChange: (v: string) => void }) =>
      h("div", { "data-testid": "radio-group", "data-value": value }, [
        h("div", { key: "c" }, children as never),
        h("button", { key: "m", "data-testid": "pick-manual", onClick: () => onValueChange(MANUAL) }),
      ]),
  }
})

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
    await act(async () => byTestId("pick-manual")!.click())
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
    expect(byTestId("radio-group")?.getAttribute("data-value")).toBe(PROMPTPAY)
  })
})
