// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// SFUI-25b (spec 09 กฎ 93, AC-83): ฟอร์มขอคืนสินค้า — error ของ action หายเมื่อลูกค้าเปลี่ยนจำนวน, คำแนะนำไม่พูดถึง "เหตุผล" เมื่อไม่มีช่อง
// และหน้ารายละเอียดคำสั่งซื้อบอกคำขอคืนที่รออยู่ (`items.detail.return_requested_quantity`) — render component ของจริง

const ERROR = "กรุณาเลือกจำนวนสินค้าที่ต้องการคืนอย่างน้อย 1 ชิ้น"
const requestReturn = vi.fn()
vi.mock("@lib/data/returns", () => ({ requestReturn: (...a: unknown[]) => requestReturn(...a) }))
vi.mock("@modules/common/components/localized-client-link", () => ({
  default: ({ children, href: _href, ...rest }: Record<string, unknown>) => createElement("a", rest, children as never),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const LINE = { id: "li_1", title: "เสื้อยืด", variantTitle: "M", maxQuantity: 2 }

let container: HTMLDivElement
let root: Root

// import ครั้งแรกของ component (Radix/shadcn) ช้ากว่า timeout ของ test เดียว
beforeAll(async () => {
  await import("@modules/returns/components/return-request-form")
}, 30_000)

beforeEach(() => {
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
  requestReturn.mockReset()
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

async function renderForm(reasons: { id: string; label: string }[] = []) {
  const { default: ReturnRequestForm } = await import("@modules/returns/components/return-request-form")
  await act(async () => {
    root.render(createElement(ReturnRequestForm, { orderId: "order_1", displayId: 7, lines: [LINE], reasons }))
  })
}

const count = (testId: string) => container.querySelectorAll(`[data-testid="${testId}"]`).length

async function submit() {
  await act(async () => {
    container.querySelector("form")!.requestSubmit()
  })
}

/** เลือกค่าผ่าน select ของ form ที่ Radix render ไว้ (change ของ native select → onValueChange) */
async function choose(name: string, value: string) {
  const select = container.querySelector<HTMLSelectElement>(`select[name="${name}"]`)
  expect(select, `select ${name}`).toBeTruthy()
  await act(async () => {
    select!.value = value
    select!.dispatchEvent(new Event("change", { bubbles: true }))
  })
}

describe("ฟอร์มขอคืนสินค้า (กฎ 93a–b, AC-83)", () => {
  it("ส่งแล้วได้ error → เลือกจำนวนใหม่ → return-error หาย; ส่งใหม่ได้ error ใหม่ → แสดงอีก", async () => {
    // แบบ action จริง: object ใหม่ทุกครั้ง (ผ่าน RSC) และคืนค่าที่เลือกใน FormData (`selectedValues`)
    requestReturn.mockImplementation(async (_state: unknown, form: FormData) => ({
      success: false,
      error: ERROR,
      values: Object.fromEntries(Array.from(form.entries()).filter(([key]) => /^(quantity|reason):/.test(key))),
    }))
    await renderForm()
    await submit()
    expect(count("return-error")).toBe(1)
    expect(container.textContent).toContain(ERROR)

    await choose("quantity:li_1", "1")
    expect(count("return-error")).toBe(0)

    await submit()
    expect(count("return-error")).toBe(1)
    // ส่งซ้ำด้วยค่าเดิม (form reset ตั้งค่าเท่าเดิม — ไม่ใช่การแก้ของลูกค้า) → ยังแสดง error
    await submit()
    expect(count("return-error")).toBe(1)
  })

  it("error แบบติดต่อร้าน (return-contact-store) หายเมื่อเปลี่ยนจำนวนเช่นกัน", async () => {
    requestReturn.mockResolvedValue({ success: false, error: "สินค้าไม่พร้อมรับคืน", contactStore: true, values: { "quantity:li_1": "1" } })
    await renderForm()
    // SFUI-26h (กฎ 102e): จำนวน 0 ทุกแถวถูก schema ฝั่ง client กันไว้ก่อนถึง action — เลือก 1 ชิ้นก่อนส่ง
    await choose("quantity:li_1", "1")
    await submit()
    expect(count("return-contact-store")).toBe(1)
    await choose("quantity:li_1", "2")
    expect(count("return-contact-store")).toBe(0)
  })

  it("reasons = [] → return-request-hint ไม่มีคำว่า เหตุผล; มี reason → ข้อความเดิม", async () => {
    await renderForm([])
    const hint = () => container.querySelector('[data-testid="return-request-hint"]')!.textContent ?? ""
    expect(hint()).toMatch(/[฀-๿]/)
    expect(hint()).not.toContain("เหตุผล")
    await renderForm([{ id: "rr_1", label: "สินค้าชำรุด" }])
    expect(hint()).toBe("เลือกจำนวนสินค้าที่ต้องการคืนและเหตุผล")
  })
})

describe("รายละเอียดคำสั่งซื้อ: คำขอคืนที่รออยู่ (กฎ 93c)", () => {
  const order = (requested: number[]) =>
    ({
      id: "order_1",
      email: "a@example.com",
      created_at: "2026-11-29T00:00:00.000Z",
      display_id: 7,
      fulfillment_status: "delivered",
      payment_status: "captured",
      items: requested.map((n, i) => ({ id: `li_${i}`, detail: { return_requested_quantity: n } })),
    }) as never

  const render = async (requested: number[]) => {
    const { default: OrderDetails } = await import("@modules/order/components/order-details")
    return renderToStaticMarkup(createElement(OrderDetails, { order: order(requested), showStatus: true }))
  }

  it("Σ return_requested_quantity = 3 → order-return-requested มีเลข 3 และอักษรไทย", async () => {
    const html = await render([1, 2, 0])
    const text = html.match(/data-testid="order-return-requested"[^>]*>([^<]*)</)?.[1] ?? ""
    expect(text).toBe("มีคำขอคืนสินค้า 3 ชิ้น รอร้านตรวจสอบ")
  })

  it("ไม่มีคำขอ (0) → ไม่แสดง", async () => {
    expect(await render([0, 0])).not.toContain("order-return-requested")
  })
})
