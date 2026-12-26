// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { PROMOTION_FAILED, PROMOTION_NOT_APPLICABLE } from "@lib/forms/discount"
import { SIGN_IN_AGAIN_MESSAGE } from "@lib/util/error-message"
import type { PublicPromotionCode } from "@lib/util/public-promotion"

// CORE-N35 (spec 01 กฎข้อ 217, AC-655–656): ช่องกรอกโค้ด + การ์ดโค้ดสาธารณะอยู่ใน Dialog `discount-dialog`
// render `DiscountCode` ของจริง (ไม่ mock Dialog/Button — บทเรียน PAY-16) mock แค่ server action
const applyPromotions = vi.fn()
// CORE-N34: DiscountCode import server action ของโค้ดที่รอใช้ (ไฟล์ server ใช้ `server-only`) — test นี้ไม่ส่ง `pendingPromo`
vi.mock("@lib/data/pending-promo", () => ({ applyPendingPromotion: vi.fn(), dismissPendingPromotion: vi.fn() }))
vi.mock("@lib/data/cart", () => ({
  applyPromotions: (...a: unknown[]) => applyPromotions(...a),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const THAI = /[฀-๿]/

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

const deferred = <T,>() => {
  let resolve!: (v: T) => void
  const promise = new Promise<T>((r) => {
    resolve = r
  })
  return { promise, resolve }
}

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
const all = (sel: string) => Array.from(document.querySelectorAll<HTMLElement>(sel))
const trigger = () => byTestId("add-discount-button") as HTMLButtonElement
const dialog = () => byTestId("discount-dialog")
const applyOf = (code: string) =>
  document.querySelector<HTMLButtonElement>(
    `[data-testid="public-promo-card"][data-code="${code}"] [data-testid="public-promo-apply"]`
  )!
const click = async (el: HTMLElement | null) => {
  await act(async () => {
    el!.click()
  })
}
const openDialog = async () => {
  await click(trigger())
  await vi.waitFor(() => expect(dialog()).not.toBeNull())
}
const pressEscape = async () => {
  await act(async () => {
    ;(document.activeElement ?? document.body).dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
    )
  })
}
/**
 * คลิก overlay (pointerdown → click แบบ browser): `deferPointerDownOutside` ของ DialogContent — dismissable-layer 1.2.1 (ที่ติดตั้ง)
 * รอ click ก่อน dismiss เมื่อ `button === 0` ไม่ดู `pointerType` (`MouseEvent` ของ jsdom ไม่มี); listener ผูกหลัง setTimeout(0)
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
const type = async (value: string) => {
  await act(async () => {
    const el = byTestId("discount-input") as HTMLInputElement
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, value)
    el.dispatchEvent(new Event("input", { bubbles: true }))
  })
}
/** ทุก promotion-error นอก dialog (ในสรุปคำสั่งซื้อ) */
const summaryErrors = () => Array.from(container.querySelectorAll<HTMLElement>('[data-testid="promotion-error"]'))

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

describe("CORE-N35: dialog โค้ดส่วนลด — โครงและการเปิด/ปิด (AC-655)", () => {
  it("(1) dialog ปิด → ไม่มีช่อง/การ์ดใน DOM; มีปุ่ม aria-expanded=false + discount-row; นับโค้ด + aria-describedby", async () => {
    await render({ cart: cart(), publicCodes: [pub("PUB10"), pub("OTHER")] })
    for (const id of ["discount-dialog", "discount-input", "public-promo-list", "public-promo-card"]) {
      expect(byTestId(id), id).toBeNull()
    }
    expect(trigger().getAttribute("aria-expanded")).toBe("false")
    expect(all('[data-testid="discount-row"]')).toHaveLength(1)
    const count = byTestId("public-promo-count")!
    expect(count.textContent).toBe("มี 2 โค้ดให้เลือก")
    expect(count.id).toBeTruthy()
    expect(trigger().getAttribute("aria-describedby")?.split(/\s+/)).toContain(count.id)
  })

  it("(1) publicCodes=[] → ไม่มี public-promo-count และปุ่มไม่มี aria-describedby", async () => {
    await render({ cart: cart(), publicCodes: [] })
    expect(byTestId("public-promo-count")).toBeNull()
    expect(trigger().hasAttribute("aria-describedby")).toBe(false)
  })

  it("(2) คลิกปุ่ม → role=dialog ชื่อ โค้ดส่วนลด มีฟอร์ม + รายการ เลือกโค้ดของร้าน; ไม่ autofocus ช่อง; ข้อความไทยทั้งหมด ไม่มี Close", async () => {
    await render({ cart: cart(), publicCodes: [pub("PUB10"), pub("OTHER")] })
    await openDialog()
    const d = dialog()!
    expect(d.getAttribute("role")).toBe("dialog")
    expect(trigger().getAttribute("aria-expanded")).toBe("true")
    const title = document.getElementById(d.getAttribute("aria-labelledby")!)!
    expect(title.textContent).toBe("โค้ดส่วนลด")
    for (const id of ["discount-input", "discount-apply-button", "public-promo-list", "discount-dialog-close"]) {
      expect(d.querySelector(`[data-testid="${id}"]`), id).not.toBeNull()
    }
    expect(d.querySelector('[data-testid="public-promo-list"]')!.textContent).toContain("เลือกโค้ดของร้าน")
    expect(d.querySelectorAll('[data-testid="public-promo-card"]')).toHaveLength(2)
    await vi.waitFor(() => expect(d.contains(document.activeElement)).toBe(true))
    expect(document.activeElement).not.toBe(byTestId("discount-input"))
    expect(byTestId("discount-dialog-close")!.getAttribute("aria-label")).toBe("ปิด")

    const texts = [d, ...Array.from(d.querySelectorAll<HTMLElement>("*"))].flatMap((el) => {
      const own = Array.from(el.childNodes)
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent!.trim())
        .filter(Boolean)
      const label = el.getAttribute("aria-label")
      return label ? [...own, label] : own
    })
    expect(texts.length).toBeGreaterThan(0)
    expect(d.textContent).not.toMatch(/Close/)
    for (const text of texts) {
      // รหัสโค้ด (PUB10) เป็นข้อมูล ไม่ใช่ข้อความ UI — ข้ามเฉพาะข้อความที่เป็น code ตรงตัว
      if (/^[A-Z0-9-]+$/.test(text)) continue
      expect(text, `ข้อความ "${text}" ต้องมีอักษรไทย`).toMatch(THAI)
    }
  })

  it("(2) publicCodes=[] → dialog มีแค่ฟอร์ม ไม่มีหัวข้อ เลือกโค้ดของร้าน", async () => {
    await render({ cart: cart(), publicCodes: [] })
    await openDialog()
    expect(dialog()!.querySelector('[data-testid="discount-input"]')).not.toBeNull()
    expect(byTestId("public-promo-list")).toBeNull()
    // คำอธิบาย sr-only มีวลีเดียวกัน — ตรวจเฉพาะหัวข้อ
    expect(Array.from(dialog()!.querySelectorAll("h2, h3")).map((h) => h.textContent)).toEqual(["โค้ดส่วนลด"])
  })

  it("(3) ESC → dialog ปิด focus กลับ add-discount-button; ปุ่มปิด ก็ปิดได้", async () => {
    await render({ cart: cart(), publicCodes: [pub("PUB10")] })
    trigger().focus()
    await openDialog()
    await vi.waitFor(() => expect(dialog()!.contains(document.activeElement)).toBe(true))
    await pressEscape()
    await vi.waitFor(() => expect(dialog()).toBeNull())
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger()))

    await openDialog()
    await click(byTestId("discount-dialog-close"))
    await vi.waitFor(() => expect(dialog()).toBeNull())
  })

  it("(4) ไม่มี form ครอบ trigger/dialog; form ที่มี discount-input มีตัวเดียวใน dialog; ส่งครั้งเดียว → applyPromotions 1 ครั้ง", async () => {
    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["SAVE5", "NEW"] })
    await render({ cart: cart(), publicCodes: [pub("PUB10")] })
    const section = byTestId("discount-code-section")!
    expect(section.tagName).toBe("DIV")
    expect(trigger().closest("form")).toBeNull()
    expect(section.contains(trigger())).toBe(true)
    await openDialog()
    const forms = (all("form") as HTMLFormElement[]).filter((f) => f.querySelector('[data-testid="discount-input"]'))
    expect(forms).toHaveLength(1)
    expect(dialog()!.contains(forms[0])).toBe(true)
    expect(dialog()!.parentElement!.closest("form")).toBeNull()
    expect(all("form")).toHaveLength(1)

    await type("NEW")
    await act(async () => {
      forms[0].requestSubmit()
    })
    await vi.waitFor(() => expect(applyPromotions).toHaveBeenCalledTimes(1))
    expect(applyPromotions).toHaveBeenCalledWith(["SAVE5", "NEW"])
  })
})

describe("CORE-N35: กันกดซ้ำ ปิดเมื่อสำเร็จ และ error ขณะปิด (AC-656)", () => {
  it("(1) การ์ดค้าง → ปุ่มทุกตัว (รวมลบนอก dialog) disabled, คลิกซ้ำไม่ส่ง; สำเร็จ → ปิด focus ปุ่มเปิด", async () => {
    const pending = deferred<unknown>()
    applyPromotions.mockReturnValueOnce(pending.promise)
    await render({ cart: cart(), publicCodes: [pub("PUB10"), pub("OTHER")] })
    trigger().focus()
    await openDialog()
    await click(applyOf("PUB10"))
    await click(applyOf("PUB10"))
    await click(applyOf("OTHER"))
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    expect(applyOf("PUB10").disabled).toBe(true)
    expect(applyOf("PUB10").getAttribute("aria-busy")).toBe("true")
    expect(applyOf("OTHER").disabled).toBe(true)
    expect((byTestId("discount-apply-button") as HTMLButtonElement).disabled).toBe(true)
    expect((byTestId("remove-discount-button") as HTMLButtonElement).disabled).toBe(true)

    await act(async () => pending.resolve({ ok: true, codes: ["SAVE5", "PUB10"] }))
    await vi.waitFor(() => expect(dialog()).toBeNull())
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger()))
  })

  it("(1) การ์ดได้ผลแบบไม่ใส่ code → dialog ยังเปิด + public-promo-error ใต้การ์ด = PROMOTION_NOT_APPLICABLE", async () => {
    const pending = deferred<unknown>()
    applyPromotions.mockReturnValueOnce(pending.promise)
    await render({ cart: cart(), publicCodes: [pub("PUB10")] })
    await openDialog()
    await click(applyOf("PUB10"))
    await act(async () => pending.resolve({ ok: true, codes: ["SAVE5"] }))
    expect(dialog()).not.toBeNull()
    const card = document.querySelector('[data-testid="public-promo-card"][data-code="PUB10"]')!
    expect(card.querySelector('[data-testid="public-promo-error"]')!.textContent).toBe(PROMOTION_NOT_APPLICABLE)
    expect(summaryErrors()).toHaveLength(0)
  })

  it("(2) ฟอร์มสำเร็จ → ปิด; ล้ม → FieldError ใน dialog → ปิด → error ในสรุป → เปิด → กลับเป็น FieldError", async () => {
    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["SAVE5", "GOOD"] })
    await render({ cart: cart(), publicCodes: [pub("PUB10")] })
    await openDialog()
    await type("GOOD")
    await click(byTestId("discount-apply-button"))
    await vi.waitFor(() => expect(dialog()).toBeNull())

    applyPromotions.mockResolvedValueOnce({ error: "failed" })
    await openDialog()
    await type("BAD")
    await click(byTestId("discount-apply-button"))
    await vi.waitFor(() => expect(byTestId("promotion-error")).not.toBeNull())
    const fieldError = byTestId("promotion-error")!
    expect(fieldError.textContent).toBe(PROMOTION_FAILED)
    expect(fieldError.closest('[data-slot="field"]')).toBe(byTestId("discount-input")!.closest('[data-slot="field"]'))
    expect(dialog()).not.toBeNull()
    expect(summaryErrors()).toHaveLength(0)

    await click(byTestId("discount-dialog-close"))
    await vi.waitFor(() => expect(dialog()).toBeNull())
    expect(all('[data-testid="promotion-error"]')).toHaveLength(1)
    expect(summaryErrors()[0].textContent).toBe(PROMOTION_FAILED)

    await openDialog()
    expect(summaryErrors()).toHaveLength(0)
    expect(all('[data-testid="promotion-error"]')).toHaveLength(1)
    expect(byTestId("promotion-error")!.getAttribute("data-slot")).toBe("field-error")
  })

  it("(3) ปิด dialog ขณะการ์ดค้าง แล้วผลไม่ใส่ code → dialog ยังปิด + promotion-error ในสรุป = PROMOTION_NOT_APPLICABLE", async () => {
    const pending = deferred<unknown>()
    applyPromotions.mockReturnValueOnce(pending.promise)
    await render({ cart: cart(), publicCodes: [pub("PUB10")] })
    await openDialog()
    await click(applyOf("PUB10"))
    await click(byTestId("discount-dialog-close"))
    await vi.waitFor(() => expect(dialog()).toBeNull())
    await act(async () => pending.resolve({ ok: true, codes: ["SAVE5"] }))
    expect(dialog()).toBeNull()
    expect(summaryErrors()).toHaveLength(1)
    expect(summaryErrors()[0].textContent).toBe(PROMOTION_NOT_APPLICABLE)
  })

  it("(4) ลบโค้ดได้ unauthorized → promotion-error ในสรุป = SIGN_IN_AGAIN_MESSAGE โดยไม่เปิด dialog", async () => {
    applyPromotions.mockResolvedValueOnce({ error: "unauthorized" })
    await render({ cart: cart(), publicCodes: [pub("PUB10")] })
    await click(byTestId("remove-discount-button"))
    await vi.waitFor(() => expect(summaryErrors()).toHaveLength(1))
    expect(summaryErrors()[0].textContent).toBe(SIGN_IN_AGAIN_MESSAGE)
    expect(dialog()).toBeNull()
  })

  it("(5) cart มี GB-X → ใน dialog มี public-promo-conflict และทุก public-promo-apply disabled", async () => {
    await render({ cart: cart(["GB-X"]), publicCodes: [pub("PUB10"), pub("OTHER")] })
    expect(byTestId("public-promo-conflict")).toBeNull()
    await openDialog()
    expect(dialog()!.querySelector('[data-testid="public-promo-conflict"]')).not.toBeNull()
    const buttons = Array.from(dialog()!.querySelectorAll<HTMLButtonElement>('[data-testid="public-promo-apply"]'))
    expect(buttons).toHaveLength(2)
    expect(buttons.every((b) => b.disabled)).toBe(true)
    // กฎข้อ 217c: ลำดับในกล่อง ฟอร์ม → conflict → รายการ (conflict ไม่อยู่ใต้หัวข้อของรายการ)
    const form = dialog()!.querySelector("form")!
    const conflict = byTestId("public-promo-conflict")!
    const list = byTestId("public-promo-list")!
    expect(list.contains(conflict)).toBe(false)
    expect(form.compareDocumentPosition(conflict) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(conflict.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

describe("CORE-N35: ปิด dialog ไม่ล้างค่าที่พิมพ์ (กฎข้อ 217h)", () => {
  it("ESC / คลิก overlay / ปุ่มปิด → dialog ปิด, เปิดอีกครั้งค่าที่พิมพ์ยังอยู่ และไม่ส่ง request", async () => {
    await render({ cart: cart(), publicCodes: [pub("PUB10")] })
    await openDialog()
    await type("TYPED1")

    const closers: [string, () => Promise<void>][] = [
      ["ESC", pressEscape],
      ["overlay", clickOverlay],
      ["ปุ่มปิด", () => click(byTestId("discount-dialog-close"))],
    ]
    for (const [name, close] of closers) {
      await close()
      await vi.waitFor(() => expect(dialog(), name).toBeNull())
      await openDialog()
      expect((byTestId("discount-input") as HTMLInputElement).value, name).toBe("TYPED1")
    }
    expect(applyPromotions).not.toHaveBeenCalled()
  })
})
