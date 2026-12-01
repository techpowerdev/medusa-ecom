import { FetchError } from "@medusajs/js-sdk"
import { beforeEach, describe, expect, it, vi } from "vitest"

// CORE-97 (spec 01 กฎข้อ 153c, AC-194 unit): ทางที่ nav ใช้ (`distinguishUnreadable`) แยก "ไม่มี cart" (ไม่มี cookie/404 → null)
// ออกจาก "อ่านไม่ได้" (5xx/network/อื่นๆ → undefined) — ผู้เรียกอื่นไม่ส่ง option จึงได้ null ทุก error เหมือนเดิม
const sdkFetch = vi.hoisted(() => vi.fn())
const cookie = vi.hoisted(() => ({ cartId: "cart_1" as string | undefined }))

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  MEDUSA_PUBLISHABLE_KEY: "pk_test",
  sdk: { client: { fetch: (...a: unknown[]) => sdkFetch(...a) } },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: async () => ({}),
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn(async (tag: string) => `${tag}-cache`),
  getCartId: vi.fn(async () => cookie.cartId),
  removeCartId: vi.fn(),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn() }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn() }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("@lib/data/active-cart", () => ({ setCartCookie: vi.fn() }))
vi.mock("@lib/data/payment", () => ({ createPaymentSession: vi.fn() }))
vi.mock("@lib/data/session", () => ({ redirectIfSessionExpired: vi.fn() }))

const NAV = { fresh: true, distinguishUnreadable: true } as const
const navRead = async () => (await import("@lib/data/cart")).retrieveCart(undefined, undefined, NAV)

beforeEach(() => {
  sdkFetch.mockReset()
  cookie.cartId = "cart_1"
})

describe("CORE-97: retrieveCart ทางของ nav แยก ไม่มี / อ่านไม่ได้ (กฎข้อ 153c)", () => {
  it("อ่านได้ → cart", async () => {
    sdkFetch.mockResolvedValue({ cart: { id: "cart_1" } })
    expect(await navRead()).toEqual({ id: "cart_1" })
  })

  it("ไม่มี cookie cart → null (ไม่ยิง backend)", async () => {
    cookie.cartId = undefined
    expect(await navRead()).toBeNull()
    expect(sdkFetch).not.toHaveBeenCalled()
  })

  it("404 → null (ไม่มี cart จริง)", async () => {
    sdkFetch.mockRejectedValue(new FetchError("Cart not found", "Not Found", 404))
    expect(await navRead()).toBeNull()
  })

  it("500 → undefined (อ่านไม่ได้)", async () => {
    sdkFetch.mockRejectedValue(new FetchError("boom", "Internal Server Error", 500))
    expect(await navRead()).toBeUndefined()
  })

  it("network ล้ม (ไม่มี status) → undefined", async () => {
    sdkFetch.mockRejectedValue(new TypeError("fetch failed"))
    expect(await navRead()).toBeUndefined()
  })

  it("ผู้เรียกอื่น (ไม่ส่ง option) → null ทุก error เหมือนเดิม", async () => {
    const { retrieveCart } = await import("@lib/data/cart")
    sdkFetch.mockRejectedValue(new FetchError("boom", "Internal Server Error", 500))
    expect(await retrieveCart()).toBeNull()
    expect(await retrieveCart(undefined, undefined, { fresh: true })).toBeNull()
    sdkFetch.mockRejectedValue(new TypeError("fetch failed"))
    expect(await retrieveCart("cart_1")).toBeNull()
  })
})
