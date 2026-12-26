// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { PublicPromotionCode } from "@lib/util/public-promotion"

// CORE-N46 (spec 01 กฎข้อ 225, AC-689): ยืนยันโค้ดแทนราคาแฟลชในหน้ายืนยันของ `discount-dialog` สำเร็จ → กล่องปิด
// แล้ว focus อยู่ที่ `add-discount-button` (ปุ่มที่เปิดกล่อง — แบบใส่โค้ดจากฟอร์ม/การ์ดที่ไม่มีแฟลช และยืนยันจาก notice ของ CORE-N34) ไม่ตกที่ body
// render `DiscountCode` ของจริง (ไม่ mock Dialog/Button — บทเรียน PAY-16) mock แค่ server action
const applyPromotions = vi.fn()
// CORE-N34: DiscountCode import server action ของโค้ดที่รอใช้ (ไฟล์ server ใช้ `server-only`) — test นี้ไม่ส่ง `pendingPromo`
vi.mock("@lib/data/pending-promo", () => ({ applyPendingPromotion: vi.fn(), dismissPendingPromotion: vi.fn() }))
vi.mock("@lib/data/cart", () => ({
  applyPromotions: (...a: unknown[]) => applyPromotions(...a),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const pub = (code: string): PublicPromotionCode => ({
  code,
  type: "percentage",
  value: 10,
  currency_code: null,
  target: "items",
  allocation: "across",
  max_quantity: null,
  limited_items: false,
  ends_at: null,
})

const cart = (codes: string[] = ["SAVE5"]) =>
  ({
    id: "cart_1",
    currency_code: "thb",
    promotions: codes.map((code, i) => ({
      id: `promo_${i}`,
      code,
      is_automatic: false,
      application_method: { type: "percentage", value: 10, currency_code: "thb" },
    })),
  }) as never

let container: HTMLDivElement
let root: Root

const render = async (props: object) => {
  const { default: DiscountCode } = await import("@modules/checkout/components/discount-code")
  await act(async () => {
    root.render(createElement(DiscountCode, props as never))
  })
}
// Dialog render ผ่าน portal ที่ document.body — หาใน document ทั้งหมด
const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
const dialog = () => byTestId("discount-dialog")
const applyOf = (code: string) =>
  document.querySelector<HTMLButtonElement>(
    `[data-testid="public-promo-card"][data-code="${code}"] [data-testid="public-promo-apply"]`
  )
const click = async (el: HTMLElement | null) => {
  await act(async () => {
    el!.click()
  })
}
const openDialog = async () => {
  await click(byTestId("add-discount-button"))
  await vi.waitFor(() => expect(dialog()).not.toBeNull())
}
/** เข้าหน้ายืนยันจากการ์ด code — focus ปุ่มการ์ดก่อนกด (แบบผู้ใช้คีย์บอร์ด) */
const enterConfirm = async (code: string) => {
  applyOf(code)!.focus()
  await click(applyOf(code))
  await vi.waitFor(() => expect(byTestId("public-promo-confirm")).not.toBeNull())
}

beforeEach(() => {
  vi.clearAllMocks()
  applyPromotions.mockReset()
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

// FocusScope ของ Radix คืน focus (onCloseAutoFocus) หลัง Presence ถอด content
const settle = () =>
  act(async () => {
    for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0))
  })

describe("CORE-N46: focus หลังยืนยันโค้ดแทนราคาแฟลชสำเร็จ (AC-689, กฎข้อ 225)", () => {
  it("ยืนยันสำเร็จ (action ค้างก่อนแล้วจบ) → dialog ปิด focus = add-discount-button ไม่ใช่ body", async () => {
    let resolve!: (v: unknown) => void
    applyPromotions.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    await render({ cart: cart(), publicCodes: [pub("PUB10"), pub("OTHER")], flashUnits: { l1: 1 } })
    await openDialog()
    await enterConfirm("OTHER")
    await click(byTestId("public-promo-confirm-apply"))
    await vi.waitFor(() => expect(applyOf("OTHER")!.disabled).toBe(true))
    await act(async () => resolve({ ok: true, codes: ["SAVE5", "OTHER"] }))
    await vi.waitFor(() => expect(dialog()).toBeNull())
    await settle()
    expect(document.activeElement).toBe(byTestId("add-discount-button"))
  })

  it("ตัวควบคุม: การ์ดที่ไม่มีแฟลช (ไม่ผ่านหน้ายืนยัน) ใส่สำเร็จ → focus = add-discount-button เช่นกัน", async () => {
    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["SAVE5", "PUB10"] })
    await render({ cart: cart(), publicCodes: [pub("PUB10")] })
    await openDialog()
    applyOf("PUB10")!.focus()
    await click(applyOf("PUB10"))
    await vi.waitFor(() => expect(dialog()).toBeNull())
    await settle()
    expect(document.activeElement).toBe(byTestId("add-discount-button"))
  })
})
