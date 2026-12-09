import { beforeEach, describe, expect, it, vi } from "vitest"

import { CART_ADDED, CART_ADDED_NOTICE, withCartAddedNotice } from "@lib/util/login-notice"
import { loginPathForAddToCart } from "@lib/util/pending-add-to-cart"

// CORE-104 (spec 01 กฎข้อ 165d แก้ใหม่, AC-209 — owner 2026-12-01 "ให้ยึดหลักหน้าก่อนหน้า"):
// guest กดเพิ่มลงตะกร้า → login/สมัครสำเร็จ → เพิ่มลง cart แล้ว**กลับหน้าที่กด** (`return_to` ที่ผ่าน safeReturnTo) พร้อม `notice=cart_added`;
// ไม่มี `return_to` ที่ปลอดภัย → `/<cc>/cart` เหมือนเดิม; เพิ่มล้ม → `/account?add_variant…&add_error=1` เหมือนเดิม (CORE-14d)
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT ${url}`)
})
const addToCart = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirect(url),
  unstable_rethrow: (error: unknown) => {
    if (error instanceof Error && error.message.startsWith("REDIRECT ")) throw error
  },
}))
vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("@lib/config", () => ({
  sdk: {
    auth: { login: vi.fn().mockResolvedValue("tok") },
    store: { customer: { retrieve: vi.fn().mockResolvedValue({ customer: {} }) } },
  },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn().mockResolvedValue("t"),
  getCartId: vi.fn().mockResolvedValue(undefined),
  setAuthToken: vi.fn(),
}))
vi.mock("@lib/data/cart", () => ({ addToCart: (...a: unknown[]) => addToCart(...a) }))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn(async () => ({ id: "reg_th" })) }))
vi.mock("@lib/data/active-cart", () => ({ restoreActiveCart: vi.fn() }))
vi.mock("@lib/util/server-cart", () => ({ buyFromPermalink: vi.fn() }))

const formOf = (entries: Record<string, string>) => {
  const form = new FormData()
  Object.entries(entries).forEach(([k, v]) => form.set(k, v))
  return form
}

const loginWith = async (entries: Record<string, string>) => {
  const { login } = await import("@lib/data/customer")
  return login(null, formOf({ email: "a@example.com", password: "pw", ...entries }))
}

const PDP = "/th/products/t-shirt?v_id=variant_01&ref=1"

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("helper", () => {
  it("ข้อความแจ้งเป็นไทย และ withCartAddedNotice ต่อ/แทน notice โดยคง query อื่น", () => {
    expect(CART_ADDED_NOTICE).toMatch(/[฀-๿]/)
    expect(withCartAddedNotice("/th/products/t-shirt")).toBe(`/th/products/t-shirt?notice=${CART_ADDED}`)
    expect(withCartAddedNotice(PDP)).toBe(`${PDP}&notice=${CART_ADDED}`)
    expect(withCartAddedNotice("/th/store?notice=x&page=2")).toBe(`/th/store?notice=${CART_ADDED}&page=2`)
    // `?` ซ้อนใน query (review #694 nit 1) — ต้องไม่ตัดส่วนหลัง `?` ตัวที่สอง
    expect(withCartAddedNotice("/th/store?q=a?b")).toBe(`/th/store?q=a%3Fb&notice=${CART_ADDED}`)
  })

  it("loginPathForAddToCart พก return_to ที่ผ่าน safeReturnTo เท่านั้น", () => {
    expect(loginPathForAddToCart("th", "variant_01", 2, { returnTo: PDP })).toBe(
      `/th/account?${new URLSearchParams({ add_variant: "variant_01", add_quantity: "2", return_to: PDP })}`
    )
    for (const returnTo of ["//evil.example/th", "https://evil.example/th", "/th/account", "/th/verify-account?token=x", "", null]) {
      expect(loginPathForAddToCart("th", "variant_01", 1, { returnTo }), String(returnTo)).toBe(
        "/th/account?add_variant=variant_01"
      )
    }
    // เพิ่มล้มหลัง login (add_error) ไม่พก return_to — ทางเดิมของ CORE-14d
    expect(loginPathForAddToCart("th", "variant_01", 1, { failed: true })).toBe(
      "/th/account?add_variant=variant_01&add_error=1"
    )
  })
})

describe("ปลายทางหลัง login พร้อม add_variant (กฎข้อ 165d — CORE-104)", () => {
  it("มี return_to ที่ปลอดภัย → เพิ่มลง cart แล้วกลับหน้านั้น (+ query เดิม) พร้อม notice=cart_added", async () => {
    await expect(loginWith({ add_variant: "variant_01", add_quantity: "2", country_code: "th", return_to: PDP })).rejects.toThrow(
      `REDIRECT ${PDP}&notice=cart_added`
    )
    expect(addToCart).toHaveBeenCalledWith({ variantId: "variant_01", countryCode: "th", quantity: 2 })
  })

  it("(1) notice=payment_received ยังชนะ add_variant → หน้า orders", async () => {
    await expect(
      loginWith({ notice: "payment_received", add_variant: "variant_01", country_code: "th", return_to: PDP })
    ).rejects.toThrow(/^REDIRECT \/th\/account\/orders$/)
    expect(addToCart).not.toHaveBeenCalled()
  })

  it("ไม่มี return_to / ไม่ปลอดภัย / หน้า auth / /buy/ → /<cc>/cart เหมือนเดิม", async () => {
    for (const returnTo of [undefined, "//evil.example/th", "/th/account/register", "/buy/variant_01:1"]) {
      await expect(
        loginWith({ add_variant: "variant_01", country_code: "th", ...(returnTo ? { return_to: returnTo } : {}) }),
        String(returnTo)
      ).rejects.toThrow(/^REDIRECT \/th\/cart$/)
    }
  })

  it("เพิ่มล้ม → /account พร้อม add_variant + add_error (CORE-14d เดิม) ไม่กลับหน้าเดิม", async () => {
    addToCart.mockRejectedValueOnce(new Error("Variant does not exist"))
    await expect(loginWith({ add_variant: "variant_01", country_code: "th", return_to: PDP })).rejects.toThrow(
      /^REDIRECT \/th\/account\?add_variant=variant_01&add_error=1$/
    )
  })

  // PAY-36 (spec 06 กฎข้อ 36d, AC-306 (3)): addToCart คืนผลแทน throw — ผลที่มี `error` = เพิ่มไม่สำเร็จ → ทาง add_error เดิม
  it.each([["failed"], ["ADD_TO_CART_REJECTED"], ["unauthorized"]])(
    "addToCart คืน { error: %s } → /account พร้อม add_variant + add_error (PAY-36) ไม่กลับหน้าเดิม",
    async (error) => {
      addToCart.mockResolvedValueOnce({ error })
      await expect(loginWith({ add_variant: "variant_01", country_code: "th", return_to: PDP })).rejects.toThrow(
        /^REDIRECT \/th\/account\?add_variant=variant_01&add_error=1$/
      )
    }
  )

  it("ปุ่มยืนยันของลูกค้าที่ login อยู่แล้ว (confirmPendingAdd — CORE-14d) คงไป /cart", async () => {
    const { confirmPendingAdd } = await import("@lib/data/customer")
    await expect(
      confirmPendingAdd(formOf({ add_variant: "variant_01", country_code: "th", return_to: PDP }))
    ).rejects.toThrow(/^REDIRECT \/th\/cart$/)
  })
})
