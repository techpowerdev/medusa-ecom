// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { RETURN_NO_ITEM_MESSAGE } from "@lib/forms/return-request"

// SFUI-26h (spec 09 กฎ 94 แถว 26h, 100, 101, 102e; AC-268 (1)): ฟอร์มขอคืนสินค้าบน useActionForm (RHF + zod) — render component ของจริง
// ไม่ mock RHF/Radix; mock เฉพาะ server action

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

const LINES = [
  { id: "li_1", title: "เสื้อยืด", variantTitle: "M", maxQuantity: 2 },
  { id: "li_2", title: "กางเกง", variantTitle: null, maxQuantity: 1 },
]
const REASONS = [{ id: "rr_1", label: "สินค้าชำรุด" }]

let container: HTMLDivElement
let root: Root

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

async function renderForm() {
  const { default: ReturnRequestForm } = await import("@modules/returns/components/return-request-form")
  await act(async () => {
    root.render(createElement(ReturnRequestForm, { orderId: "order_1", displayId: 7, lines: LINES, reasons: REASONS }))
  })
}

const byTestId = (testId: string) => container.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`)

async function submit(times = 1) {
  await act(async () => {
    for (let i = 0; i < times; i++) container.querySelector("form")!.requestSubmit()
  })
}

async function choose(name: string, value: string) {
  const select = container.querySelector<HTMLSelectElement>(`select[name="${name}"]`)
  expect(select, `select ${name}`).toBeTruthy()
  await act(async () => {
    select!.value = value
    select!.dispatchEvent(new Event("change", { bubbles: true }))
  })
}

describe("ฟอร์มขอคืนสินค้า RHF + zod (SFUI-26h)", () => {
  it("ทุกแถวจำนวน 0 → return-error ข้อความเดิมจาก client ไม่เรียก action และไม่มีช่องใด aria-invalid (กฎ 102b, 102e)", async () => {
    await renderForm()
    await submit()
    expect(requestReturn).not.toHaveBeenCalled()
    expect(byTestId("return-error")).toHaveLength(1)
    expect(byTestId("return-error")[0].textContent).toBe(RETURN_NO_ITEM_MESSAGE)
    expect(container.querySelectorAll("[aria-invalid]")).toHaveLength(0)
  })

  it("error จาก client หายเมื่อเปลี่ยนจำนวน (กฎ 93a) แล้วส่งได้: action 1 ครั้งด้วยค่าที่เลือก + order_id", async () => {
    requestReturn.mockResolvedValue({ success: true, error: null })
    await renderForm()
    await submit()
    expect(byTestId("return-error")).toHaveLength(1)
    await choose("quantity:li_1", "1")
    expect(byTestId("return-error")).toHaveLength(0)
    await choose("reason:li_1", "rr_1")
    await submit()
    expect(requestReturn).toHaveBeenCalledTimes(1)
    const form = requestReturn.mock.calls[0][1] as FormData
    expect(form.get("order_id")).toBe("order_1")
    expect(form.get("quantity:li_1")).toBe("1")
    expect(form.get("reason:li_1")).toBe("rr_1")
    expect(form.get("quantity:li_2")).toBe("0")
    expect(byTestId("order-return-success")).toHaveLength(1)
  })

  it("submit ซ้ำระหว่างรอ action → เรียก action ครั้งเดียว (กฎ 100d)", async () => {
    let resolve: (v: unknown) => void = () => {}
    requestReturn.mockImplementation(() => new Promise((r) => (resolve = r)))
    await renderForm()
    await choose("quantity:li_1", "2")
    // CORE-N24 (spec 01 กฎ 204a): ร้านมี reason → ต้องเลือกเหตุผลก่อนส่ง
    await choose("reason:li_1", "rr_1")
    await submit(2)
    await submit()
    expect(requestReturn).toHaveBeenCalledTimes(1)
    await act(async () => resolve({ success: false, error: "ส่งคำขอคืนสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" }))
  })

  it("server ตอบ error → ค่าที่เลือกคงอยู่ (ไม่ reset/remount) และเลือกค่าเดิมซ้ำไม่ซ่อน error (guard next !== current)", async () => {
    requestReturn.mockImplementation(async () => ({ success: false, error: "ส่งคำขอคืนสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" }))
    await renderForm()
    await choose("quantity:li_1", "2")
    await choose("reason:li_1", "rr_1")
    await submit()
    expect(byTestId("return-error")[0]?.textContent).toBe("ส่งคำขอคืนสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง")
    expect(byTestId("return-item-quantity")[0].getAttribute("data-value")).toBe("2")
    expect(byTestId("return-item-reason")[0].getAttribute("data-value")).toBe("rr_1")
    expect(container.querySelector<HTMLSelectElement>('select[name="quantity:li_1"]')!.value).toBe("2")
    await choose("quantity:li_1", "2")
    expect(byTestId("return-error")).toHaveLength(1)
    await choose("quantity:li_1", "1")
    expect(byTestId("return-error")).toHaveLength(0)
  })

  it("HTML จาก server ไม่มี novalidate (ส่งได้แบบไม่มี JS — กฎ 101); หลัง mount มี noValidate", async () => {
    const { default: ReturnRequestForm } = await import("@modules/returns/components/return-request-form")
    const html = renderToString(createElement(ReturnRequestForm, { orderId: "order_1", displayId: 7, lines: LINES, reasons: REASONS }))
    expect(html).toContain("<form")
    expect(html).not.toMatch(/novalidate/i)
    await renderForm()
    expect(container.querySelector("form")!.noValidate).toBe(true)
  })
})
