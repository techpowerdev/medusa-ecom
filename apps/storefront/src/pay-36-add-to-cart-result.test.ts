import { FetchError } from "@medusajs/js-sdk"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { ADD_TO_CART_REJECTED } from "@lib/util/add-to-cart-error"

// PAY-36 (spec 06 กฎข้อ 36a, AC-306 (1)): `addToCart` คืนผลแทน throw — Next production ซ่อนข้อความ/สถานะของ error ที่ throw ข้าม
// server action (spec 01 กฎข้อ 72) ทำให้ PDP แสดง "สินค้าหมด" ทุกครั้งที่ระบบล้ม; redirect ของ login ยัง throw ได้
const sdkFetch = vi.fn()
const cartCreate = vi.fn()
const createLineItem = vi.fn()
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT ${url}`)
})
const jar = vi.hoisted(() => ({ cartId: "cart_1" as string | undefined, jwt: "Bearer t" as string | null }))
const removeAuthToken = vi.fn(async () => {
  jar.jwt = null
})

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  MEDUSA_PUBLISHABLE_KEY: "pk_test",
  sdk: {
    client: { fetch: (...a: unknown[]) => sdkFetch(...a) },
    store: {
      cart: {
        create: (...a: unknown[]) => cartCreate(...a),
        createLineItem: (...a: unknown[]) => createLineItem(...a),
        update: vi.fn(),
      },
    },
  },
}))
vi.mock("@lib/data/cookies", () => ({
  // CORE-N34: cookie โค้ดที่รอใช้ (`_pending_promo`)
  getPendingPromoCookie: vi.fn().mockResolvedValue(undefined),
  removePendingPromoCookie: vi.fn(),
  getAuthHeaders: async () => (jar.jwt ? { authorization: jar.jwt } : {}),
  hasSessionCheckMarker: async () => false,
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn(async (tag: string) => `${tag}-cache`),
  getCartId: vi.fn(async () => jar.cartId),
  removeAuthToken: () => removeAuthToken(),
  removeCartId: vi.fn(),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn(async () => ({ id: "reg_th" })) }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn(async () => null) }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("@lib/data/active-cart", () => ({ setCartCookie: vi.fn() }))
vi.mock("@lib/data/payment", () => ({ createPaymentSession: vi.fn() }))

const OPEN = { id: "cart_1", region_id: "reg_th", metadata: null, completed_at: null }
const LOGIN = "/th/account?add_variant=variant_1"

const add = async () =>
  (await import("@lib/data/cart")).addToCart({ variantId: "variant_1", quantity: 1, countryCode: "th" })

beforeEach(() => {
  vi.clearAllMocks()
  sdkFetch.mockReset()
  createLineItem.mockReset()
  jar.cartId = "cart_1"
  jar.jwt = "Bearer t"
  sdkFetch.mockResolvedValue({ cart: OPEN })
  createLineItem.mockResolvedValue({ cart: OPEN })
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("addToCart คืนผลแทน throw (PAY-36, กฎข้อ 36a)", () => {
  it("สำเร็จ → { ok: true }", async () => {
    await expect(add()).resolves.toEqual({ ok: true })
  })

  it("createLineItem 500 → { error: \"failed\" }", async () => {
    createLineItem.mockRejectedValue(new FetchError("boom", "Internal Server Error", 500))
    await expect(add()).resolves.toEqual({ error: "failed" })
    expect(redirect).not.toHaveBeenCalled()
  })

  it("createLineItem network error (ไม่มี status) → { error: \"failed\" }", async () => {
    createLineItem.mockRejectedValue(new TypeError("fetch failed"))
    await expect(add()).resolves.toEqual({ error: "failed" })
  })

  it("getOrSetCart อ่าน cart ล้ม 500 → { error: \"failed\" } ไม่มี cart.create ไม่มี createLineItem", async () => {
    sdkFetch.mockRejectedValue(new FetchError("boom", "Internal Server Error", 500))
    await expect(add()).resolves.toEqual({ error: "failed" })
    expect(cartCreate).not.toHaveBeenCalled()
    expect(createLineItem).not.toHaveBeenCalled()
  })

  it("createLineItem 400 (เช่นเกินสต็อก) → { error: ADD_TO_CART_REJECTED }", async () => {
    createLineItem.mockRejectedValue(new FetchError("Some variant does not have the required inventory", "Bad Request", 400))
    await expect(add()).resolves.toEqual({ error: ADD_TO_CART_REJECTED })
  })

  it("createLineItem 403 → { error: \"unauthorized\" }", async () => {
    createLineItem.mockRejectedValue(new FetchError("Forbidden", "Forbidden", 403))
    await expect(add()).resolves.toEqual({ error: "unauthorized" })
  })

  it("createLineItem 401 → ล้าง JWT แล้ว redirect หน้า login เดิมพร้อม notice (throw redirect)", async () => {
    createLineItem.mockRejectedValue(new FetchError("Unauthorized", "Unauthorized", 401))
    await expect(add()).rejects.toThrow(`REDIRECT ${LOGIN}&notice=session_expired`)
    expect(removeAuthToken).toHaveBeenCalledTimes(1)
  })

  it("ยังไม่ login → redirect หน้า login (throw redirect เดิม)", async () => {
    jar.jwt = null
    await expect(add()).rejects.toThrow(`REDIRECT ${LOGIN}`)
    expect(createLineItem).not.toHaveBeenCalled()
  })
})
