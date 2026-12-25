// @vitest-environment jsdom
import { act, createElement, StrictMode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { PROMOTION_FAILED, PROMOTION_NOT_APPLICABLE } from "@lib/forms/discount"

// CORE-N34 (spec 01 กฎข้อ 219b–e): notice โค้ดจากลิงก์อยู่ในสรุป (DiscountCode) เหนือ add-discount-button; แฟลช → pending-promo-apply
// เปิด discount-dialog ที่หน้ายืนยัน — ยกเลิก/ESC ปิดทั้งกล่องแล้ว focus กลับปุ่มนี้; render ของจริง (ไม่ mock Dialog/Button — บทเรียน PAY-16)
const applyPromotions = vi.fn()
const applyPendingPromotion = vi.fn()
const dismissPendingPromotion = vi.fn()
vi.mock("@lib/data/cart", () => ({ applyPromotions: (...a: unknown[]) => applyPromotions(...a) }))
vi.mock("@lib/data/pending-promo", () => ({
  applyPendingPromotion: () => applyPendingPromotion(),
  dismissPendingPromotion: () => dismissPendingPromotion(),
}))
vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th/cart",
  useSearchParams: () => new URLSearchParams(),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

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

const render = async (props: object, strict = false) => {
  const { default: DiscountCode } = await import("@modules/checkout/components/discount-code")
  const el = createElement(DiscountCode, props as never)
  await act(async () => {
    root.render(strict ? createElement(StrictMode, null, el) : el)
  })
}
const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
const click = async (el: HTMLElement | null) => {
  await act(async () => {
    el!.click()
  })
}
const pressEscape = async () => {
  await act(async () => {
    ;(document.activeElement ?? document.body).dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
    )
  })
}
const openConfirmFromNotice = async () => {
  await vi.waitFor(() => expect(byTestId("pending-promo-apply")).not.toBeNull())
  byTestId("pending-promo-apply")!.focus()
  await click(byTestId("pending-promo-apply"))
  await vi.waitFor(() => expect(byTestId("public-promo-confirm")).not.toBeNull())
}

beforeEach(() => {
  vi.clearAllMocks()
  applyPromotions.mockReset()
  applyPendingPromotion.mockReset()
  dismissPendingPromotion.mockReset().mockResolvedValue(undefined)
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

describe("CORE-N34: notice ในสรุป (กฎข้อ 219b)", () => {
  it("ไม่มี pendingPromo → ไม่มี notice และไม่เรียก action", async () => {
    await render({ cart: cart() })
    expect(byTestId("pending-promo-notice")).toBeNull()
    expect(applyPendingPromotion).not.toHaveBeenCalled()
  })

  it("applied → notice 1 ตัวก่อน add-discount-button ตามลำดับ DOM + ผล 'ใช้โค้ด X แล้ว'; action ครั้งเดียวแม้ StrictMode", async () => {
    applyPendingPromotion.mockResolvedValue({ state: "applied", code: "PUBTEN" })
    await render({ cart: cart(), pendingPromo: "PUBTEN" }, true)
    await vi.waitFor(() => expect(byTestId("pending-promo-result")?.textContent).toBe("ใช้โค้ด PUBTEN แล้ว"))
    expect(document.querySelectorAll('[data-testid="pending-promo-notice"]')).toHaveLength(1)
    const notice = byTestId("pending-promo-notice")!
    expect(notice.compareDocumentPosition(byTestId("add-discount-button")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(applyPendingPromotion).toHaveBeenCalledTimes(1)
    expect(byTestId("discount-dialog")).toBeNull()
  })

  it("ผลยังอยู่หลัง refresh ที่ prop pendingPromo หาย (cookie ถูกลบ)", async () => {
    applyPendingPromotion.mockResolvedValue({ state: "not_applicable", code: "ENDED" })
    await render({ cart: cart(), pendingPromo: "ENDED" })
    await vi.waitFor(() => expect(byTestId("pending-promo-result")?.textContent).toBe(PROMOTION_NOT_APPLICABLE))
    await render({ cart: cart() })
    expect(byTestId("pending-promo-result")?.textContent).toBe(PROMOTION_NOT_APPLICABLE)
    expect(applyPendingPromotion).toHaveBeenCalledTimes(1)
  })

  it("failed → ข้อความจาก action ตรงตัว; action reject เอง → PROMOTION_FAILED", async () => {
    applyPendingPromotion.mockRejectedValue(new Error("network"))
    await render({ cart: cart(), pendingPromo: "NOSUCH" })
    await vi.waitFor(() => expect(byTestId("pending-promo-result")?.textContent).toBe(PROMOTION_FAILED))
  })

  it("state none → ไม่ render notice", async () => {
    applyPendingPromotion.mockResolvedValue({ state: "none" })
    await render({ cart: cart(), pendingPromo: "PUBTEN" })
    await vi.waitFor(() => expect(byTestId("pending-promo-notice")).toBeNull())
  })

  it("(219d) group_buy → ข้อความกฎ 215b + ปุ่มไม่ใช้โค้ดนี้ ไม่มีปุ่มใช้โค้ด; กดไม่ใช้ → dismiss แล้ว notice หาย", async () => {
    applyPendingPromotion.mockResolvedValue({ state: "conflict", reason: "group_buy", code: "PUBTEN" })
    await render({ cart: cart(["GB-X"]), pendingPromo: "PUBTEN" })
    await vi.waitFor(() => expect(byTestId("pending-promo-dismiss")).not.toBeNull())
    expect(byTestId("pending-promo-notice")!.textContent).toContain("โค้ดส่วนลดใช้ร่วมกับราคาซื้อแบบกลุ่มไม่ได้")
    expect(byTestId("pending-promo-apply")).toBeNull()
    await click(byTestId("pending-promo-dismiss"))
    await vi.waitFor(() => expect(byTestId("pending-promo-notice")).toBeNull())
    expect(dismissPendingPromotion).toHaveBeenCalledTimes(1)
    expect(applyPromotions).not.toHaveBeenCalled()
  })

  it("unauthorized → ข้อความให้เข้าสู่ระบบ + ลิงก์เข้าสู่ระบบ", async () => {
    applyPendingPromotion.mockResolvedValue({ state: "unauthorized", code: "PUBTEN" })
    await render({ cart: cart(), pendingPromo: "PUBTEN" })
    await vi.waitFor(() => expect(byTestId("pending-promo-sign-in")).not.toBeNull())
    expect(byTestId("pending-promo-notice")!.textContent).toContain("โค้ด PUBTEN จะถูกใช้เมื่อเข้าสู่ระบบและมีสินค้าในตะกร้า")
  })
})

describe("CORE-N34: แฟลช → หน้ายืนยันใน discount-dialog (กฎข้อ 219c)", () => {
  beforeEach(() => {
    applyPendingPromotion.mockResolvedValue({ state: "conflict", reason: "flash", code: "LINKCODE" })
  })

  it("ปุ่มใช้โค้ด → dialog เปิดที่หน้ายืนยัน (code ไม่ต้องมีการ์ด); ยกเลิก → ปิดทั้งกล่อง focus กลับปุ่ม; ESC ผลเดียวกัน; ไม่มี request", async () => {
    await render({ cart: cart(), publicCodes: [], flashUnits: { l1: 1 }, pendingPromo: "LINKCODE" })
    await openConfirmFromNotice()
    expect(byTestId("discount-dialog")!.contains(byTestId("public-promo-confirm"))).toBe(true)
    expect(byTestId("public-promo-confirm")!.textContent).toContain("LINKCODE")
    expect(document.querySelector('[role="alertdialog"]')).toBeNull()
    await vi.waitFor(() => expect(document.activeElement).toBe(byTestId("public-promo-confirm-cancel")))

    await click(byTestId("public-promo-confirm-cancel"))
    await vi.waitFor(() => expect(byTestId("discount-dialog")).toBeNull())
    expect(byTestId("pending-promo-notice")).not.toBeNull()
    await vi.waitFor(() => expect(document.activeElement).toBe(byTestId("pending-promo-apply")))

    await openConfirmFromNotice()
    await pressEscape()
    await vi.waitFor(() => expect(byTestId("discount-dialog")).toBeNull())
    await vi.waitFor(() => expect(document.activeElement).toBe(byTestId("pending-promo-apply")))
    expect(applyPromotions).not.toHaveBeenCalled()
    expect(dismissPendingPromotion).not.toHaveBeenCalled()
  })

  it("ยืนยันสำเร็จ → applyPromotions ชุดเดิม + code, ลบ cookie, dialog ปิด, notice ถูกถอด, focus add-discount-button", async () => {
    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["SAVE5", "LINKCODE"] })
    await render({ cart: cart(), flashUnits: { l1: 1 }, pendingPromo: "LINKCODE" })
    await openConfirmFromNotice()
    await click(byTestId("public-promo-confirm-apply"))
    await vi.waitFor(() => expect(byTestId("discount-dialog")).toBeNull())
    expect(applyPromotions).toHaveBeenCalledWith(["SAVE5", "LINKCODE"])
    await vi.waitFor(() => expect(dismissPendingPromotion).toHaveBeenCalledTimes(1))
    await vi.waitFor(() => expect(byTestId("pending-promo-notice")).toBeNull())
    await vi.waitFor(() => expect(document.activeElement).toBe(byTestId("add-discount-button")))
  })

  it("ยืนยันแล้วใช้ไม่ได้ → ลบ cookie, dialog ปิด, error ในสรุป (promotion-error)", async () => {
    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["SAVE5"] })
    await render({ cart: cart(), flashUnits: { l1: 1 }, pendingPromo: "LINKCODE" })
    await openConfirmFromNotice()
    await click(byTestId("public-promo-confirm-apply"))
    await vi.waitFor(() => expect(byTestId("discount-dialog")).toBeNull())
    await vi.waitFor(() => expect(dismissPendingPromotion).toHaveBeenCalledTimes(1))
    expect(byTestId("promotion-error")!.textContent).toContain(PROMOTION_NOT_APPLICABLE)
  })

  it("ยืนยันแล้ว unauthorized → ไม่ลบ cookie และ notice ยังอยู่", async () => {
    applyPromotions.mockResolvedValueOnce({ error: "unauthorized" })
    await render({ cart: cart(), flashUnits: { l1: 1 }, pendingPromo: "LINKCODE" })
    await openConfirmFromNotice()
    await click(byTestId("public-promo-confirm-apply"))
    await vi.waitFor(() => expect(byTestId("discount-dialog")).toBeNull())
    expect(dismissPendingPromotion).not.toHaveBeenCalled()
    expect(byTestId("pending-promo-notice")).not.toBeNull()
  })
})
