// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { RETURN_REASON_REQUIRED_MESSAGE, returnRequestSchema } from "@lib/forms/return-request"

// CORE-N24 (spec 01 กฎข้อ 204, AC-575): ร้านมี return reason → ทุกแถวที่จำนวน > 0 ต้องเลือกเหตุผลที่อยู่ในรายการ
// schema factory ตัวเดียวทั้ง client และ `requestReturn`; ไม่มี reason (`[]`) → พฤติกรรมเดิม (ไม่บังคับ)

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

const issues = (reasonIds: string[], values: Record<string, unknown>) =>
  returnRequestSchema({ reasonIds })
    .safeParse(values)
    .error?.issues.map((i) => [i.path.join("."), i.message])

describe("returnRequestSchema({ reasonIds }) (กฎ 204a)", () => {
  it("ข้อความไทย", () => {
    expect(RETURN_REASON_REQUIRED_MESSAGE).toBe("กรุณาเลือกเหตุผลการคืน")
  })

  it("reasonIds=[r1]: จำนวน 1 ไม่มีเหตุผล → issue ที่ reason:<id>", () => {
    expect(issues(["r1"], { "quantity:L1": "1", "reason:L1": "" })).toEqual([["reason:L1", RETURN_REASON_REQUIRED_MESSAGE]])
    expect(issues(["r1"], { "quantity:L1": "1" })).toEqual([["reason:L1", RETURN_REASON_REQUIRED_MESSAGE]])
  })

  it("reasonIds=[r1]: เหตุผลที่ไม่อยู่ในรายการ (rx) → issue เดียวกัน", () => {
    expect(issues(["r1"], { "quantity:L1": "1", "reason:L1": "rx" })).toEqual([["reason:L1", RETURN_REASON_REQUIRED_MESSAGE]])
  })

  it("reasonIds=[r1]: เลือก r1 → ผ่าน; แถวจำนวน 0 ไม่บังคับ", () => {
    expect(returnRequestSchema({ reasonIds: ["r1"] }).safeParse({ "quantity:L1": "1", "reason:L1": "r1", "quantity:L2": "0", "reason:L2": "" }).success).toBe(true)
  })

  it("reasonIds=[] → ผ่านโดยไม่มีเหตุผล (พฤติกรรมเดิม — กฎ 204c)", () => {
    expect(returnRequestSchema({ reasonIds: [] }).safeParse({ "quantity:L1": "1" }).success).toBe(true)
  })

  it("ไม่เลือกสักชิ้น → error ระดับฟอร์มเดิมอย่างเดียว (กฎ 204d)", () => {
    expect(issues(["r1"], { "quantity:L1": "0", "reason:L1": "" })?.map(([path]) => path)).toEqual(["items"])
  })
})

describe("ฟอร์มขอคืน: ไม่เลือกเหตุผล (กฎ 204a)", () => {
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

  const LINES = [
    { id: "li_1", title: "เสื้อยืด", variantTitle: "M", maxQuantity: 2 },
    { id: "li_2", title: "กางเกง", variantTitle: null, maxQuantity: 1 },
  ]

  async function render(reasons: { id: string; label: string }[]) {
    const { default: ReturnRequestForm } = await import("@modules/returns/components/return-request-form")
    await act(async () => {
      root.render(createElement(ReturnRequestForm, { orderId: "order_1", displayId: 7, lines: LINES, reasons }))
    })
  }

  const byTestId = (id: string) => container.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`)

  async function choose(name: string, value: string) {
    const select = container.querySelector<HTMLSelectElement>(`select[name="${name}"]`)
    expect(select, `select ${name}`).toBeTruthy()
    await act(async () => {
      select!.value = value
      select!.dispatchEvent(new Event("change", { bubbles: true }))
    })
  }

  const submit = () =>
    act(async () => {
      container.querySelector("form")!.requestSubmit()
    })

  it("เลือกจำนวนไม่เลือกเหตุผล → return-item-reason-error ใต้แถวนั้น + aria-invalid, ไม่เรียก action, focus ช่องเหตุผล", async () => {
    await render([{ id: "rr_1", label: "สินค้าชำรุด" }])
    await choose("quantity:li_1", "1")
    await submit()
    expect(requestReturn).not.toHaveBeenCalled()
    const rows = byTestId("return-item")
    const errors = rows[0].querySelectorAll('[data-testid="return-item-reason-error"]')
    expect(errors).toHaveLength(1)
    expect(errors[0].textContent).toBe(RETURN_REASON_REQUIRED_MESSAGE)
    const trigger = rows[0].querySelector<HTMLElement>('[data-testid="return-item-reason"]')!
    expect(trigger.getAttribute("aria-invalid")).toBe("true")
    expect(trigger.getAttribute("aria-describedby")).toBe(errors[0].id)
    expect(document.activeElement).toBe(trigger)
    // แถวจำนวน 0 ไม่บังคับ
    expect(rows[1].querySelectorAll('[data-testid="return-item-reason-error"]')).toHaveLength(0)
    expect(byTestId("return-error")).toHaveLength(0)

    await choose("reason:li_1", "rr_1")
    expect(byTestId("return-item-reason-error")).toHaveLength(0)
    requestReturn.mockResolvedValue({ success: true, error: null })
    await submit()
    expect(requestReturn).toHaveBeenCalledTimes(1)
  })

  it("fieldErrors จาก server (reason id ไม่อยู่ในรายการ) → แสดงใต้ช่องเดียวกัน", async () => {
    requestReturn.mockResolvedValue({
      success: false,
      error: null,
      values: { "quantity:li_1": "1", "reason:li_1": "rr_1" },
      fieldErrors: { "reason:li_1": RETURN_REASON_REQUIRED_MESSAGE },
    })
    await render([{ id: "rr_1", label: "สินค้าชำรุด" }])
    await choose("quantity:li_1", "1")
    await choose("reason:li_1", "rr_1")
    await submit()
    expect(requestReturn).toHaveBeenCalledTimes(1)
    expect(byTestId("return-item-reason-error")[0]?.textContent).toBe(RETURN_REASON_REQUIRED_MESSAGE)
    expect(byTestId("return-error")).toHaveLength(0)
  })

  it("ไม่มี reason → ไม่มีช่องเหตุผล ส่งได้ด้วยจำนวนอย่างเดียว (กฎ 204c)", async () => {
    requestReturn.mockResolvedValue({ success: true, error: null })
    await render([])
    expect(byTestId("return-item-reason")).toHaveLength(0)
    await choose("quantity:li_1", "1")
    await submit()
    expect(requestReturn).toHaveBeenCalledTimes(1)
  })
})
