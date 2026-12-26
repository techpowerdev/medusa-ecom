// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { promoConflict, PROMO_CONFLICT_GROUP_BUY, type PublicPromotionCode } from "@lib/util/public-promotion"

// CORE-N33 (spec 01 กฎข้อ 215): เตือนก่อนใช้โค้ดที่ทำให้ส่วนลดอื่นหลุด — helper pure (AC-648) +
// `DiscountCode` จริง (ไม่ mock Dialog/Button — บทเรียน PAY-16; mock แค่ server action) (AC-650 + พฤติกรรม 215c)
// CORE-N36 (กฎข้อ 218): หน้ายืนยันแฟลชอยู่ใน `discount-dialog` เดิม (ไม่มี AlertDialog) — ยกเลิก/ESC กลับหน้ารายการ dialog ยังเปิด
const applyPromotions = vi.fn()
// CORE-N34: DiscountCode import server action ของโค้ดที่รอใช้ (ไฟล์ server ใช้ `server-only`) — test นี้ไม่ส่ง `pendingPromo`
vi.mock("@lib/data/pending-promo", () => ({ applyPendingPromotion: vi.fn(), dismissPendingPromotion: vi.fn() }))
vi.mock("@lib/data/cart", () => ({
  applyPromotions: (...a: unknown[]) => applyPromotions(...a),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("promoConflict (AC-648, กฎข้อ 215a)", () => {
  it("มีโค้ด GB-* → group_buy แม้มีแฟลช", () => {
    expect(promoConflict({ promotions: [{ code: "GB-ABC" }], flashUnits: { l1: 1 } })).toBe("group_buy")
  })

  it("GB- ไม่สนตัวพิมพ์", () => {
    expect(promoConflict({ promotions: [{ code: "gb-abc" }], flashUnits: {} })).toBe("group_buy")
  })

  it("flashUnits { l1: 1 } → flash", () => {
    expect(promoConflict({ promotions: [{ code: "SAVE5" }], flashUnits: { l1: 1 } })).toBe("flash")
  })

  it("flashUnits { l1: 0 } / ว่าง / ไม่ส่ง → null", () => {
    expect(promoConflict({ promotions: [], flashUnits: { l1: 0 } })).toBeNull()
    expect(promoConflict({ promotions: [], flashUnits: {} })).toBeNull()
    expect(promoConflict({ promotions: undefined, flashUnits: undefined })).toBeNull()
  })

  it("code ที่มีคำว่า GB แต่ไม่ขึ้นต้น GB- → ไม่นับ", () => {
    expect(promoConflict({ promotions: [{ code: "XGB-1" }, { code: null }], flashUnits: {} })).toBeNull()
  })
})

describe("DiscountCode เตือนก่อนใช้โค้ดสาธารณะ (กฎข้อ 215b–d)", () => {
  let container: HTMLDivElement
  let root: Root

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
  const cart = (promotions: { code: string; is_automatic: boolean }[] = []) =>
    ({
      id: "cart_1",
      currency_code: "thb",
      promotions: promotions.map((p, i) => ({
        id: `promo_${i}`,
        ...p,
        application_method: { type: "percentage", value: 10, currency_code: "thb" },
      })),
    }) as never

  const render = async (props: object) => {
    const { default: DiscountCode } = await import("@modules/checkout/components/discount-code")
    await act(async () => {
      root.render(createElement(DiscountCode, props as never))
    })
  }
  const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
  // CORE-N35 (spec 01 กฎข้อ 217): การ์ดอยู่ใน Dialog `discount-dialog` (portal) — เปิดก่อนกดการ์ด
  const openDialog = async () => {
    await act(async () => {
      byTestId("add-discount-button")!.click()
    })
    expect(byTestId("discount-dialog")).not.toBeNull()
  }
  const applyOf = (code: string) =>
    document.querySelector<HTMLButtonElement>(`[data-testid="public-promo-card"][data-code="${code}"] [data-testid="public-promo-apply"]`)!
  const click = async (el: HTMLElement | null) => {
    await act(async () => {
      el!.click()
    })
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

  it("AC-650: cart มี GB-X → ปุ่ม public-promo-apply ทุกใบ disabled + public-promo-conflict", async () => {
    await render({
      cart: cart([{ code: "GB-X", is_automatic: false }]),
      publicCodes: [pub("PUB10"), pub("OTHER")],
      flashUnits: { l1: 2 },
    })
    await openDialog()
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-testid="public-promo-apply"]'))
    expect(buttons).toHaveLength(2)
    expect(buttons.every((b) => b.disabled)).toBe(true)
    expect(byTestId("public-promo-conflict")!.textContent).toContain(PROMO_CONFLICT_GROUP_BUY)
    expect(PROMO_CONFLICT_GROUP_BUY).toBe("โค้ดส่วนลดใช้ร่วมกับราคาซื้อแบบกลุ่มไม่ได้")
    await click(buttons[0])
    expect(applyPromotions).not.toHaveBeenCalled()
    expect(byTestId("public-promo-confirm")).toBeNull()
  })

  it("ไม่มีความขัดแย้ง → ไม่มี conflict/dialog ใช้โค้ดทันที", async () => {
    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["PUB10"] })
    await render({ cart: cart(), publicCodes: [pub("PUB10")], flashUnits: {} })
    await openDialog()
    expect(byTestId("public-promo-conflict")).toBeNull()
    await click(applyOf("PUB10"))
    expect(byTestId("public-promo-confirm")).toBeNull()
    expect(applyPromotions).toHaveBeenCalledWith(["PUB10"])
  })

  it("แฟลช: กดใช้โค้ด → หน้ายืนยัน; ยกเลิก → กลับรายการ ไม่มี request; ยืนยัน → ส่งชุดเดิม + code", async () => {
    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["PUB10"] })
    await render({ cart: cart(), publicCodes: [pub("PUB10")], flashUnits: { l1: 1 } })
    await openDialog()
    expect(byTestId("public-promo-conflict")).toBeNull()

    await click(applyOf("PUB10"))
    const dialog = byTestId("public-promo-confirm")!
    expect(dialog).not.toBeNull()
    expect(dialog.textContent).toContain("ใช้โค้ดแทนราคาแฟลช?")
    expect(dialog.textContent).toContain("สินค้าราคาแฟลชในตะกร้าจะกลับเป็นราคาปกติ เพราะใช้ร่วมกับโค้ดส่วนลดไม่ได้")
    expect(byTestId("public-promo-confirm-apply")!.textContent).toBe("ใช้โค้ด")
    expect(byTestId("public-promo-confirm-cancel")!.textContent).toBe("ยกเลิก")

    await click(byTestId("public-promo-confirm-cancel"))
    await vi.waitFor(() => expect(byTestId("public-promo-confirm")).toBeNull())
    expect(byTestId("discount-dialog")).not.toBeNull()
    expect(applyPromotions).not.toHaveBeenCalled()

    await click(applyOf("PUB10"))
    await click(byTestId("public-promo-confirm-apply"))
    await vi.waitFor(() => expect(byTestId("public-promo-confirm")).toBeNull())
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    expect(applyPromotions).toHaveBeenCalledWith(["PUB10"])
  })

  it("แฟลช: focus — หน้ายืนยัน focus ปุ่มยกเลิก; ยกเลิก/ESC ไม่ส่ง request และ focus คืนปุ่มการ์ด (review #1106, กฎข้อ 218b)", async () => {
    await render({ cart: cart(), publicCodes: [pub("PUB10")], flashUnits: { l1: 1 } })
    await openDialog()

    const open = async () => {
      applyOf("PUB10").focus()
      await click(applyOf("PUB10"))
      const dialog = byTestId("public-promo-confirm")!
      await vi.waitFor(() => expect(document.activeElement).toBe(byTestId("public-promo-confirm-cancel")))
      expect(dialog.contains(document.activeElement)).toBe(true)
    }

    await open()
    await click(byTestId("public-promo-confirm-cancel"))
    await vi.waitFor(() => expect(byTestId("public-promo-confirm")).toBeNull())
    await vi.waitFor(() => expect(document.activeElement).toBe(applyOf("PUB10")))

    await open()
    await act(async () => {
      // cancelable เหมือน keydown จริง — ESC ที่หน้ายืนยัน preventDefault แล้วกลับหน้ารายการ (กฎข้อ 218b)
      document.activeElement!.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
      )
    })
    await vi.waitFor(() => expect(byTestId("public-promo-confirm")).toBeNull())
    expect(byTestId("discount-dialog")).not.toBeNull()
    await vi.waitFor(() => expect(document.activeElement).toBe(applyOf("PUB10")))
    expect(applyPromotions).not.toHaveBeenCalled()
  })

  it("แฟลช: ฟอร์มพิมพ์โค้ดเองไม่มีหน้ายืนยัน (กฎข้อ 215d)", async () => {
    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["TYPED"] })
    await render({ cart: cart(), publicCodes: [pub("PUB10")], flashUnits: { l1: 1 } })
    await click(byTestId("add-discount-button"))
    const input = byTestId("discount-input") as HTMLInputElement
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
      setter.call(input, "TYPED")
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
    await click(byTestId("discount-apply-button"))
    await vi.waitFor(() => expect(applyPromotions).toHaveBeenCalledWith(["TYPED"]))
    expect(byTestId("public-promo-confirm")).toBeNull()
  })
})
