// @vitest-environment jsdom
import { readFileSync } from "node:fs"
import { join } from "node:path"
import prettier from "prettier"
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CORE-96 (spec 01 กฎข้อ 152, AC-193): ขั้น payment
// (a)(b) คอลัมน์สรุปไม่ fix 1/3 — static: ไม่มี `w-1/3` ที่ไม่มี prefix breakpoint (layout จริงวัดใน e2e core-89-payment-summary-mobile)
// (c) สลับวิธีชำระระหว่างรอ refresh ของ session ที่สร้างใหม่ (renewedFrom) → ไม่ refresh ซ้ำ; (d) ไฟล์ผ่าน prettier --check
const FILE = join(__dirname, "modules/checkout/components/payment/index.tsx")
const CARD = "pp_stripe_stripe"
const MANUAL = "pp_system_default"

const router = { refresh: vi.fn(), push: vi.fn() }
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
// ปุ่ม "stale" = StripeCardFields พบว่า PI จบแล้ว (PAY-14) — แบบ pay-16-payment-step-state
vi.mock("@modules/checkout/components/payment-container", async () => {
  const { createElement: h } = await import("react")
  return {
    default: () => null,
    StripePaymentContainer: ({ onStaleSession }: { onStaleSession: () => void }) =>
      h("button", { "data-testid": "stale", onClick: onStaleSession }),
  }
})
// ปุ่ม pick-manual = onValueChange ของ RadioGroup (ลูกค้าเลือก manual)
vi.mock("@/components/ui/radio-group", async () => {
  const { createElement: h } = await import("react")
  return {
    RadioGroup: ({ children, onValueChange }: { children: unknown; onValueChange: (v: string) => void }) =>
      h("div", null, [
        h("div", { key: "c" }, children as never),
        h("button", { key: "m", "data-testid": "pick-manual", onClick: () => onValueChange(MANUAL) }),
      ]),
  }
})

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const cart = {
  id: "cart_1",
  total: 100,
  shipping_methods: [{ id: "sm_1" }],
  payment_collection: {
    id: "pay_col_1",
    payment_sessions: [{ provider_id: CARD, status: "pending", data: { client_secret: "pi_old_secret_x" } }],
  },
} as never

let container: HTMLDivElement
let root: Root

const click = async (id: string) => {
  await act(async () => {
    container.querySelector<HTMLElement>(`[data-testid="${id}"]`)!.click()
  })
}

describe("CORE-96 (AC-193): สถานะขั้น payment", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.useRealTimers()
  })

  it("(c) สร้าง session ใหม่สำเร็จแล้วสลับเป็น manual ระหว่างรอ refresh → router.refresh ไม่เกิน 1 ครั้ง", async () => {
    vi.useFakeTimers()
    initiatePaymentSession.mockResolvedValue({ ok: true })
    const { default: Payment } = await import("@modules/checkout/components/payment")
    await act(async () => {
      root.render(
        createElement(Payment, {
          cart,
          availablePaymentMethods: [{ id: CARD }, { id: MANUAL }],
          deliveryDone: true,
        })
      )
    })
    await click("stale")
    expect(router.refresh).toHaveBeenCalledTimes(1)

    await click("pick-manual")
    await act(async () => {
      vi.advanceTimersByTime(15_000)
    })

    expect(router.refresh.mock.calls.length).toBeLessThanOrEqual(1)
    // notice ของ session บัตรไม่ขึ้นหลังสลับวิธี (give-up timer ของ renewedFrom ไม่ทำงานต่อ)
    expect(container.querySelector('[data-testid="payment-session-reset-notice"]')).toBeNull()
  })
})

describe("CORE-96 (AC-193): static ของ payment/index.tsx", () => {
  const source = readFileSync(FILE, "utf8")

  it("(a)(b) ไม่มี w-1/3 ที่ไม่มี prefix breakpoint", () => {
    expect(source.match(/(?<![\w:-])w-1\/3/g) ?? []).toEqual([])
  })

  it("(a) ไม่มีคอลัมน์ fix 1/3 ที่ breakpoint ใด", () => {
    expect(source.match(/\b\w+:w-1\/3/g) ?? []).toEqual([])
  })

  it("(d) ผ่าน prettier --check", async () => {
    const options = (await prettier.resolveConfig(FILE)) ?? {}
    expect(await prettier.check(source, { ...options, filepath: FILE })).toBe(true)
  })
})
