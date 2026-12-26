// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { PublicPromotionCode } from "@lib/util/public-promotion"

// CORE-N36 (spec 01 กฎข้อ 218, AC-659): ตะกร้ามีแฟลช → ยืนยันเป็น "หน้ายืนยัน" ในกล่อง `discount-dialog` เดิม (ไม่ซ้อน AlertDialog)
// render `DiscountCode` ของจริง (ไม่ mock Dialog/Button — บทเรียน PAY-16) mock แค่ server action
const applyPromotions = vi.fn()
// CORE-N34: DiscountCode import server action ของโค้ดที่รอใช้ (ไฟล์ server ใช้ `server-only`) — test นี้ไม่ส่ง `pendingPromo`
vi.mock("@lib/data/pending-promo", () => ({ applyPendingPromotion: vi.fn(), dismissPendingPromotion: vi.fn() }))
vi.mock("@lib/data/cart", () => ({
  applyPromotions: (...a: unknown[]) => applyPromotions(...a),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const CONFIRM_TITLE = "ใช้โค้ดแทนราคาแฟลช?"
const CONFIRM_BODY = "สินค้าราคาแฟลชในตะกร้าจะกลับเป็นราคาปกติ เพราะใช้ร่วมกับโค้ดส่วนลดไม่ได้"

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
const dialogName = () => document.getElementById(dialog()!.getAttribute("aria-labelledby")!)?.textContent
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
const pressEscape = async () => {
  await act(async () => {
    ;(document.activeElement ?? document.body).dispatchEvent(
      // cancelable เหมือน keydown จริงของ browser — preventDefault ใน onEscapeKeyDown ต้องมีผล
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
    )
  })
}
/**
 * คลิก overlay ของ dialog แบบลำดับ event ของ browser (pointerdown → click): DialogContent ส่ง `deferPointerDownOutside`
 * ให้ DismissableLayer — @radix-ui/react-dismissable-layer 1.2.1 (ที่ติดตั้ง) รอ click ก่อน dismiss เมื่อ `button === 0`
 * ไม่ดู `pointerType` (`MouseEvent` ของ jsdom ไม่มี) และผูก pointerdown ของ document หลัง setTimeout(0) ตอน mount — จึงรอ 1 tick ก่อนยิง
 */
const clickOverlay = async () => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0))
    const overlay = document.querySelector<HTMLElement>('[data-slot="dialog-overlay"]')!
    overlay.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, button: 0 }))
    overlay.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0 }))
    await new Promise((r) => setTimeout(r, 0))
  })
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

describe("CORE-N36: หน้ายืนยันแฟลชในกล่อง discount-dialog (AC-659, กฎข้อ 218a–b)", () => {
  it("(218a) กดใช้โค้ด → หน้ายืนยันใน discount-dialog: ไม่มี alertdialog, ชื่อ dialog เปลี่ยน, ฟอร์ม/รายการ/ปุ่มปิดหาย, focus ปุ่มยกเลิก", async () => {
    await render({ cart: cart(), publicCodes: [pub("PUB10"), pub("OTHER")], flashUnits: { l1: 1 } })
    await openDialog()
    expect(dialogName()).toBe("โค้ดส่วนลด")
    await enterConfirm("PUB10")

    expect(document.querySelector('[role="alertdialog"]')).toBeNull()
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1)
    const confirm = byTestId("public-promo-confirm")!
    expect(dialog()!.contains(confirm)).toBe(true)
    expect(dialogName()).toBe(CONFIRM_TITLE)
    expect(confirm.textContent).toContain(CONFIRM_BODY)
    expect(confirm.textContent).toContain("PUB10")
    expect(byTestId("public-promo-confirm-apply")!.textContent).toBe("ใช้โค้ด")
    expect(byTestId("public-promo-confirm-cancel")!.textContent).toBe("ยกเลิก")
    for (const id of ["discount-input", "public-promo-list", "public-promo-card", "discount-dialog-close"]) {
      expect(byTestId(id), id).toBeNull()
    }
    await vi.waitFor(() => expect(document.activeElement).toBe(byTestId("public-promo-confirm-cancel")))
  })

  it("(218b) ESC → กลับหน้ารายการ (dialog ยังเปิด) ไม่ส่ง request focus ปุ่มการ์ดเดิม; ปุ่มยกเลิกก็เช่นกัน", async () => {
    await render({ cart: cart(), publicCodes: [pub("PUB10"), pub("OTHER")], flashUnits: { l1: 1 } })
    await openDialog()

    await enterConfirm("OTHER")
    await pressEscape()
    await vi.waitFor(() => expect(byTestId("public-promo-confirm")).toBeNull())
    expect(dialog()).not.toBeNull()
    expect(dialogName()).toBe("โค้ดส่วนลด")
    expect(byTestId("public-promo-list")).not.toBeNull()
    await vi.waitFor(() => expect(document.activeElement).toBe(applyOf("OTHER")))

    await enterConfirm("PUB10")
    await click(byTestId("public-promo-confirm-cancel"))
    await vi.waitFor(() => expect(byTestId("public-promo-confirm")).toBeNull())
    expect(dialog()).not.toBeNull()
    await vi.waitFor(() => expect(document.activeElement).toBe(applyOf("PUB10")))
    expect(applyPromotions).not.toHaveBeenCalled()
  })

  it("(218b) คลิก overlay (pointerdown → click) ที่หน้ายืนยัน → dialog ยังเปิดที่หน้ายืนยัน; หน้ารายการคลิกนอกยังปิดได้ (กฎ 217h)", async () => {
    await render({ cart: cart(), publicCodes: [pub("PUB10")], flashUnits: { l1: 1 } })
    await openDialog()
    await enterConfirm("PUB10")
    expect(document.querySelector('[data-slot="dialog-overlay"]')).not.toBeNull()
    await clickOverlay()
    expect(dialog()).not.toBeNull()
    expect(byTestId("public-promo-confirm")).not.toBeNull()
    expect(applyPromotions).not.toHaveBeenCalled()

    await click(byTestId("public-promo-confirm-cancel"))
    await vi.waitFor(() => expect(byTestId("public-promo-list")).not.toBeNull())
    // ตัวควบคุม: ลำดับ event เดียวกันที่หน้ารายการปิด dialog ได้ (กฎ 217h) — พิสูจน์ว่าข้างบนไม่ผ่านเพราะ event ไม่ถึง
    await clickOverlay()
    await vi.waitFor(() => expect(dialog()).toBeNull())
  })

  it("(218c) ยืนยัน → applyPromotions 1 ครั้งด้วยชุดเดิม + code; สำเร็จ → dialog ปิด", async () => {
    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["SAVE5", "PUB10"] })
    await render({ cart: cart(), publicCodes: [pub("PUB10")], flashUnits: { l1: 1 } })
    await openDialog()
    await enterConfirm("PUB10")
    await click(byTestId("public-promo-confirm-apply"))
    await vi.waitFor(() => expect(dialog()).toBeNull())
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    expect(applyPromotions).toHaveBeenCalledWith(["SAVE5", "PUB10"])
    expect(document.querySelector('[role="alertdialog"]')).toBeNull()
  })

  it("(218c) ยืนยันแล้วใช้ไม่ได้ → กลับหน้ารายการ dialog ยังเปิด + public-promo-error ใต้การ์ด", async () => {
    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["SAVE5"] })
    await render({ cart: cart(), publicCodes: [pub("PUB10")], flashUnits: { l1: 1 } })
    await openDialog()
    await enterConfirm("PUB10")
    await click(byTestId("public-promo-confirm-apply"))
    await vi.waitFor(() => expect(byTestId("public-promo-error")).not.toBeNull())
    expect(dialog()).not.toBeNull()
    expect(byTestId("public-promo-confirm")).toBeNull()
    expect(applyPromotions).toHaveBeenCalledTimes(1)
  })

  it("(218c, review #1120) ยืนยันแล้วล้ม → focus กลับปุ่มการ์ดเดิมหลัง action จบ (ไม่ตกที่ container ของกล่อง)", async () => {
    let resolve!: (v: unknown) => void
    applyPromotions.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    await render({ cart: cart(), publicCodes: [pub("PUB10"), pub("OTHER")], flashUnits: { l1: 1 } })
    await openDialog()
    await enterConfirm("OTHER")
    await click(byTestId("public-promo-confirm-apply"))
    // ระหว่างส่ง ปุ่มการ์ด disabled (busy) — ยังไม่ย้าย focus
    await vi.waitFor(() => expect(applyOf("OTHER")!.disabled).toBe(true))
    await act(async () => resolve({ ok: true, codes: ["SAVE5"] }))
    await vi.waitFor(() => expect(byTestId("public-promo-error")).not.toBeNull())
    await vi.waitFor(() => expect(document.activeElement).toBe(applyOf("OTHER")))
    expect(document.activeElement).not.toBe(dialog())
  })

  it("(218d) ไฟล์ DiscountCode ไม่ import alert-dialog", async () => {
    const { readFileSync } = await import("node:fs")
    const { resolve } = await import("node:path")
    const source = readFileSync(resolve(__dirname, "modules/checkout/components/discount-code/index.tsx"), "utf8")
    expect(source).not.toMatch(/@\/components\/ui\/alert-dialog/)
  })
})
