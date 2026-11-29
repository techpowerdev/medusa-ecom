import { beforeEach, describe, expect, it, vi } from "vitest"

// PAY-28 (spec 06 กฎข้อ 30d, AC-40 d): 409 PAYMENT_ALREADY_COMPLETED ของ `POST /store/carts/:id` (ADR-036)
// → `applyPromotions` คืน code นั้น และ `actionErrorMessage` ได้ข้อความไทยของการแก้ตะกร้า (ไม่ใช่ fallback)
const fetchMock = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  MEDUSA_PUBLISHABLE_KEY: "pk_test",
  sdk: { store: { cart: {} } },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: vi.fn().mockResolvedValue({ authorization: "Bearer t" }),
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn().mockResolvedValue("carts-t"),
  getCartId: vi.fn().mockResolvedValue("cart_1"),
  removeCartId: vi.fn(),
  setCartId: vi.fn(),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn() }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn() }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))

const THAI = /[฀-๿]/
const FALLBACK = "ใช้โค้ดส่วนลดไม่สำเร็จ กรุณาตรวจสอบโค้ดแล้วลองอีกครั้ง"

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("PAY-28: แก้ตะกร้าเมื่อชำระแล้ว (AC-40 d)", () => {
  it("applyPromotions: 409 PAYMENT_ALREADY_COMPLETED → { error: PAYMENT_ALREADY_COMPLETED }", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ type: "conflict", code: "PAYMENT_ALREADY_COMPLETED", message: "x" }), { status: 409 })
    )
    const { applyPromotions } = await import("@lib/data/cart")

    await expect(applyPromotions(["SAVE10"])).resolves.toEqual({ error: "PAYMENT_ALREADY_COMPLETED" })
  })

  it("actionErrorMessage: ข้อความไทยของกฎข้อ 30d ไม่เท่า fallback", async () => {
    const { actionErrorMessage } = await import("@lib/util/action-result")
    const { CART_EDIT_PAID_MESSAGE } = await import("@lib/util/checkout-error")

    const text = actionErrorMessage("PAYMENT_ALREADY_COMPLETED", FALLBACK)
    expect(text).toBe(CART_EDIT_PAID_MESSAGE)
    expect(text).toBe("ได้รับชำระเงินของตะกร้านี้แล้ว ระบบกำลังสร้างคำสั่งซื้อ จึงแก้ไขตะกร้าไม่ได้ในขณะนี้")
    expect(text).not.toBe(FALLBACK)
    expect(text).toMatch(THAI)
  })
})
