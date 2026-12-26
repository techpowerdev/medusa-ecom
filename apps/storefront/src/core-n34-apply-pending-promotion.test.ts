import { beforeEach, describe, expect, it, vi } from "vitest"

import { PROMOTION_FAILED } from "@lib/forms/discount"

// CORE-N34 (spec 01 กฎข้อ 216c, AC-654): server action `applyPendingPromotion` ใส่โค้ดจาก cookie `_pending_promo` (ลิงก์ `/<cc>/promo/<code>`)
// mock cookie + `applyPromotions`/`retrieveCart`/allocation — ตรวจว่าเรียก backend เมื่อไหร่ และ cookie ถูกลบ/คงตามผล
const applyPromotions = vi.fn()
const retrieveCart = vi.fn()
const getCartFlashAllocations = vi.fn()
const getAuthHeaders = vi.fn()
const getPendingPromoCookie = vi.fn()
const removePendingPromoCookie = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/data/cart", () => ({
  applyPromotions: (...a: unknown[]) => applyPromotions(...a),
  retrieveCart: (...a: unknown[]) => retrieveCart(...a),
}))
vi.mock("@lib/data/flash-sales", () => ({
  getCartFlashAllocations: (...a: unknown[]) => getCartFlashAllocations(...a),
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: () => getAuthHeaders(),
  getPendingPromoCookie: () => getPendingPromoCookie(),
  removePendingPromoCookie: () => removePendingPromoCookie(),
}))

const action = async () => (await import("@lib/data/pending-promo")).applyPendingPromotion()

type Promo = { id: string; code: string; is_automatic: boolean }
const cart = (promotions: Promo[] = [], items = [{ id: "line_1", variant_id: "v1", quantity: 1 }]) => ({
  id: "cart_1",
  items,
  promotions,
})

beforeEach(() => {
  vi.clearAllMocks()
  getAuthHeaders.mockResolvedValue({ authorization: "Bearer t" })
  getPendingPromoCookie.mockResolvedValue("PUBTEN")
  retrieveCart.mockResolvedValue(cart())
  getCartFlashAllocations.mockResolvedValue(null)
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("applyPendingPromotion (AC-654)", () => {
  it("ไม่มี cookie → { state: none } ไม่เรียก applyPromotions/backend และไม่ลบ cookie", async () => {
    getPendingPromoCookie.mockResolvedValue(undefined)
    await expect(action()).resolves.toEqual({ state: "none" })
    expect(applyPromotions).not.toHaveBeenCalled()
    expect(retrieveCart).not.toHaveBeenCalled()
    expect(removePendingPromoCookie).not.toHaveBeenCalled()
  })

  it.each(["bad code", "x".repeat(65), "ลดราคา", "A/B"])(
    "cookie ไม่ผ่าน PROMO_LINK_CODE (%s) → ลบ cookie, { state: none } ไม่เรียก backend",
    async (value) => {
      getPendingPromoCookie.mockResolvedValue(value)
      await expect(action()).resolves.toEqual({ state: "none" })
      expect(removePendingPromoCookie).toHaveBeenCalledTimes(1)
      expect(retrieveCart).not.toHaveBeenCalled()
      expect(applyPromotions).not.toHaveBeenCalled()
    }
  )

  it("ไม่มี JWT → unauthorized, cookie คง, ไม่เรียก backend", async () => {
    getAuthHeaders.mockResolvedValue({})
    await expect(action()).resolves.toEqual({ state: "unauthorized", code: "PUBTEN" })
    expect(removePendingPromoCookie).not.toHaveBeenCalled()
    expect(applyPromotions).not.toHaveBeenCalled()
  })

  it("applyPromotions คืน unauthorized → cookie คง", async () => {
    applyPromotions.mockResolvedValue({ error: "unauthorized" })
    await expect(action()).resolves.toEqual({ state: "unauthorized", code: "PUBTEN" })
    expect(removePendingPromoCookie).not.toHaveBeenCalled()
  })

  it("ชุดที่ส่ง = โค้ดลูกค้าเดิมใน cart + code (ไม่รวม automatic ตาม isCustomerCode) → สำเร็จ → ลบ cookie, applied", async () => {
    // GB-* ใน cart = conflict group_buy (ไม่ถึงขั้นส่ง) — ดู test conflict ซื้อกลุ่มด้านล่าง
    retrieveCart.mockResolvedValue(
      cart([
        { id: "p1", code: "SAVE5", is_automatic: false },
        { id: "p2", code: "AUTO-SHIP", is_automatic: true },
      ])
    )
    applyPromotions.mockResolvedValue({ ok: true, codes: ["SAVE5", "PUBTEN"] })
    await expect(action()).resolves.toEqual({ state: "applied", code: "PUBTEN" })
    expect(applyPromotions).toHaveBeenCalledWith(["SAVE5", "PUBTEN"])
    expect(removePendingPromoCookie).toHaveBeenCalledTimes(1)
  })

  it("ผลไม่มี code (เทียบไม่สนตัวพิมพ์) → ลบ cookie + state not_applicable", async () => {
    applyPromotions.mockResolvedValue({ ok: true, codes: [] })
    await expect(action()).resolves.toEqual({ state: "not_applicable", code: "PUBTEN" })
    expect(removePendingPromoCookie).toHaveBeenCalledTimes(1)

    vi.clearAllMocks()
    getAuthHeaders.mockResolvedValue({ authorization: "Bearer t" })
    getPendingPromoCookie.mockResolvedValue("pubten")
    retrieveCart.mockResolvedValue(cart())
    applyPromotions.mockResolvedValue({ ok: true, codes: ["PUBTEN"] })
    await expect(action()).resolves.toEqual({ state: "applied", code: "pubten" })
  })

  it("failed (เช่นโค้ดไม่มีใน DB) → ลบ cookie + ข้อความ PROMOTION_FAILED ตรงตัว", async () => {
    applyPromotions.mockResolvedValue({ error: "failed" })
    await expect(action()).resolves.toEqual({ state: "failed", code: "PUBTEN", message: PROMOTION_FAILED })
    expect(removePendingPromoCookie).toHaveBeenCalledTimes(1)
  })

  it("409 PROMOTION_NOT_COMBINABLE → ลบ cookie + ข้อความของ code นั้น (ไม่ใช่ fallback)", async () => {
    applyPromotions.mockResolvedValue({ error: "PROMOTION_NOT_COMBINABLE" })
    const result = await action()
    expect(result).toMatchObject({ state: "failed", code: "PUBTEN" })
    expect((result as { message: string }).message).not.toBe(PROMOTION_FAILED)
    expect(removePendingPromoCookie).toHaveBeenCalledTimes(1)
  })

  it("conflict แฟลช (allocation มีหน่วยแฟลช) → { conflict, flash } ไม่เรียก applyPromotions, cookie คง", async () => {
    // line ได้ส่วนลดจาก promotion อัตโนมัติ (mayHaveFlashAllocation) → อ่าน allocation ด้วย data function เดิม
    retrieveCart.mockResolvedValue(
      cart(
        [{ id: "p1", code: "FLASH-AUTO", is_automatic: true }],
        [{ id: "line_1", variant_id: "v1", quantity: 1, adjustments: [{ promotion_id: "p1", code: "FLASH-AUTO" }] }] as never
      )
    )
    getCartFlashAllocations.mockResolvedValue({
      stale: false,
      lines: [{ line_item_id: "line_1", flash_units: 1, promotion_id: "p1" }],
    })
    await expect(action()).resolves.toEqual({ state: "conflict", reason: "flash", code: "PUBTEN" })
    expect(getCartFlashAllocations).toHaveBeenCalledWith("cart_1")
    expect(applyPromotions).not.toHaveBeenCalled()
    expect(removePendingPromoCookie).not.toHaveBeenCalled()
  })

  it("conflict ซื้อกลุ่ม (cart มี GB-*) → { conflict, group_buy } ไม่เรียก applyPromotions", async () => {
    retrieveCart.mockResolvedValue(cart([{ id: "p1", code: "GB-XYZ", is_automatic: false }]))
    await expect(action()).resolves.toEqual({ state: "conflict", reason: "group_buy", code: "PUBTEN" })
    expect(applyPromotions).not.toHaveBeenCalled()
    expect(removePendingPromoCookie).not.toHaveBeenCalled()
  })

  it("ไม่มี cart/ตะกร้าว่าง → { state: none } cookie คง ไม่เรียก applyPromotions", async () => {
    retrieveCart.mockResolvedValue(cart([], []))
    await expect(action()).resolves.toEqual({ state: "none" })
    retrieveCart.mockResolvedValue(null)
    await expect(action()).resolves.toEqual({ state: "none" })
    expect(applyPromotions).not.toHaveBeenCalled()
    expect(removePendingPromoCookie).not.toHaveBeenCalled()
  })

  it("dismissPendingPromotion → ลบ cookie ไม่เรียก backend", async () => {
    await (await import("@lib/data/pending-promo")).dismissPendingPromotion()
    expect(removePendingPromoCookie).toHaveBeenCalledTimes(1)
    expect(retrieveCart).not.toHaveBeenCalled()
    expect(applyPromotions).not.toHaveBeenCalled()
  })
})
