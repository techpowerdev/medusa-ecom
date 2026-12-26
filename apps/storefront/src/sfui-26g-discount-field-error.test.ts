// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { actionErrorMessage } from "@lib/util/action-result"
import { SIGN_IN_AGAIN_MESSAGE } from "@lib/util/error-message"
import { PROMOTION_FAILED } from "@modules/checkout/components/discount-code"

// SFUI-26g (spec 09 กฎ 94 แถว 26g, 102d; AC-267 — session หลัก 2026-12-02 Q2 = ค):
// error ของ "การใส่โค้ด" = FieldError ของ discount-input ใน Field เดียวกัน (testid promotion-error เดิม)
// error ของ "การลบโค้ด" = Alert ระดับฟอร์มนอก isOpen (กฎ 85, CORE-28) และช่องไม่ aria-invalid
const applyPromotions = vi.fn()
// CORE-N34: DiscountCode import server action ของโค้ดที่รอใช้ (ไฟล์ server ใช้ `server-only`) — test นี้ไม่ส่ง `pendingPromo`
vi.mock("@lib/data/pending-promo", () => ({ applyPendingPromotion: vi.fn(), dismissPendingPromotion: vi.fn() }))
vi.mock("@lib/data/cart", () => ({
  applyPromotions: (...a: unknown[]) => applyPromotions(...a),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const cart = {
  id: "cart_1",
  currency_code: "thb",
  promotions: [
    {
      id: "promo_1",
      code: "SAVE10",
      is_automatic: false,
      application_method: { type: "percentage", value: 10, currency_code: "thb" },
    },
  ],
} as never

let container: HTMLDivElement
let root: Root

// CORE-N35 (spec 01 กฎข้อ 217): ช่องใส่โค้ดอยู่ใน Dialog ที่ render ผ่าน portal (document.body) — หาใน document
const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
const input = () => byTestId("discount-input") as HTMLInputElement

const click = async (id: string) => {
  await act(async () => {
    byTestId(id)!.click()
  })
}

/** พิมพ์แบบผู้ใช้ (event input → onChange ของ RHF) */
const type = async (value: string) => {
  await act(async () => {
    const el = input()
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, value)
    el.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

const render = async () => {
  const { default: DiscountCode } = await import("@modules/checkout/components/discount-code")
  await act(async () => {
    root.render(createElement(DiscountCode, { cart }))
  })
}

const applyBadCode = async () => {
  applyPromotions.mockResolvedValueOnce({ error: "failed" })
  await click("add-discount-button")
  await type("NOPE")
  await click("discount-apply-button")
  await vi.waitFor(() => expect(byTestId("promotion-error")).not.toBeNull())
}

describe("SFUI-26g: promotion-error ของการใส่โค้ดเป็น FieldError ของ discount-input (AC-267)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  it("ใส่โค้ดล้ม → FieldError ใน Field เดียวกับช่อง, ข้อความจาก actionErrorMessage, aria-invalid + aria-describedby", async () => {
    await render()
    await applyBadCode()
    expect(applyPromotions).toHaveBeenCalledWith(["SAVE10", "NOPE"])

    const error = byTestId("promotion-error")!
    expect(error.textContent).toBe(actionErrorMessage("failed", PROMOTION_FAILED))
    expect(error.getAttribute("data-slot")).toBe("field-error")
    expect(error.closest('[data-slot="field"]')).toBe(input().closest('[data-slot="field"]'))
    expect(input().getAttribute("aria-invalid")).toBe("true")
    expect(input().getAttribute("aria-describedby")?.split(/\s+/)).toContain(error.id)
    expect(document.querySelector('[data-slot="alert"]')).toBeNull()
    expect(byTestId("discount-input-error")).toBeNull()
    expect(input().hasAttribute("required")).toBe(false)
  })

  it("แก้ค่าช่อง → aria-invalid และ promotion-error หาย", async () => {
    await render()
    await applyBadCode()
    await type("NOPE2")
    expect(input().hasAttribute("aria-invalid")).toBe(false)
    expect(input().hasAttribute("aria-describedby")).toBe(false)
    expect(byTestId("promotion-error")).toBeNull()
  })

  it("ช่องเปิด + ลบโค้ดได้ unauthorized → Alert ระดับฟอร์ม ช่องไม่ aria-invalid (กฎ 85, Q2 = ค)", async () => {
    applyPromotions.mockResolvedValueOnce({ error: "unauthorized" })
    await render()
    await click("add-discount-button")
    await click("remove-discount-button")

    const error = byTestId("promotion-error")!
    expect(error.textContent).toBe(SIGN_IN_AGAIN_MESSAGE)
    expect(error.getAttribute("data-slot")).toBe("alert")
    expect(error.closest('[data-slot="field"]')).toBeNull()
    expect(input().hasAttribute("aria-invalid")).toBe(false)
    expect(input().hasAttribute("aria-describedby")).toBe(false)
  })

  it("error ของการใส่โค้ดแล้วปิดช่อง → ยังเห็นเป็น Alert (กฎ 85); เปิดช่องอีกครั้ง → กลับเป็น FieldError", async () => {
    await render()
    await applyBadCode()
    const message = byTestId("promotion-error")!.textContent

    // CORE-N35 (spec 01 กฎข้อ 217g): ปิด dialog ด้วยปุ่มปิด → error ย้ายไปสรุป; เปิดอีกครั้ง → กลับเป็น FieldError
    await click("discount-dialog-close")
    expect(byTestId("discount-input")).toBeNull()
    expect(byTestId("promotion-error")?.textContent).toBe(message)
    expect(byTestId("promotion-error")?.getAttribute("data-slot")).toBe("alert")

    await click("add-discount-button")
    expect(byTestId("promotion-error")?.getAttribute("data-slot")).toBe("field-error")
    expect(document.querySelectorAll('[data-testid="promotion-error"]')).toHaveLength(1)
  })

  it("ใส่โค้ดสำเร็จ → ไม่มี promotion-error และช่องว่าง", async () => {
    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["SAVE10", "OK"] })
    await render()
    await click("add-discount-button")
    await type("OK")
    await click("discount-apply-button")
    await vi.waitFor(() => expect(applyPromotions).toHaveBeenCalledWith(["SAVE10", "OK"]))
    // CORE-N35 (spec 01 กฎข้อ 217f): สำเร็จ → dialog ปิด; เปิดอีกครั้งแล้วช่องว่าง
    await vi.waitFor(() => expect(byTestId("discount-dialog")).toBeNull())
    await click("add-discount-button")
    await vi.waitFor(() => expect(input().value).toBe(""))
    expect(byTestId("promotion-error")).toBeNull()
  })
})
