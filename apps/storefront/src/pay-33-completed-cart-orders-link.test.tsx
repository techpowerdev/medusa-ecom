import { FetchError } from "@medusajs/js-sdk"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { beforeEach, describe, expect, it, vi } from "vitest"

// PAY-33 (spec 06 กฎข้อ 34g, AC-296; ADR-045 ภาคผนวก ก): ปุ่ม "ดูคำสั่งซื้อ" ใน notice ของ /cart = server action
// ลบ cookie `_medusa_cart_id` เฉพาะเมื่อ (1) มี JWT (2) cookie = cart_id ที่ส่งมา (3) อ่านสดเห็น completed_at (4) พบ order
// ไม่ครบ → ไม่ลบ แต่พาไปปลายทางเสมอ (พบ order → /<cc>/order/<id>/confirmed; ไม่พบ/ล้ม → /<cc>/account/orders)
const sdkFetch = vi.fn()
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT ${url}`)
})
const revalidateTag = vi.fn()
const removeCartId = vi.fn()
const jar = vi.hoisted(() => ({ cartId: "cart_done" as string | undefined, jwt: "Bearer t" as string | null }))

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }))
vi.mock("next/cache", () => ({ revalidateTag: (...a: unknown[]) => revalidateTag(...a) }))
vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  MEDUSA_PUBLISHABLE_KEY: "pk_test",
  sdk: { client: { fetch: (...a: unknown[]) => sdkFetch(...a) }, store: { cart: {} } },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: async () => (jar.jwt ? { authorization: jar.jwt } : {}),
  hasSessionCheckMarker: async () => false,
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn(async (tag: string) => `${tag}-cache`),
  getCartId: vi.fn(async () => jar.cartId),
  removeAuthToken: vi.fn(),
  removeCartId: () => removeCartId(),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn(async () => ({ id: "reg_th" })) }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn(async () => null) }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("@lib/data/active-cart", () => ({ setCartCookie: vi.fn() }))
vi.mock("@lib/data/payment", () => ({ createPaymentSession: vi.fn() }))

const COMPLETED = { id: "cart_done", completed_at: "2026-12-07T10:00:00Z" }
const OPEN = { id: "cart_done", completed_at: null }
const ORDERS = { orders: [{ id: "order_1", cart: { id: "cart_done" } }] }

type Backend = { cart?: () => unknown; orders?: () => unknown }
/** sdk.client.fetch ปลอม: `/store/carts/:id` และ `/store/orders` แยกกัน (ค่า throw = ล้ม) */
const backend = ({ cart = () => ({ cart: COMPLETED }), orders = () => ORDERS }: Backend = {}) =>
  sdkFetch.mockImplementation(async (url: string) => (String(url).startsWith("/store/orders") ? orders() : cart()))
const cartGets = () => sdkFetch.mock.calls.filter(([url]) => String(url).startsWith("/store/carts/"))

const submit = async (fields: Record<string, string> = {}) => {
  const formData = new FormData()
  Object.entries({ cart_id: "cart_done", country_code: "th", ...fields }).forEach(([k, v]) => formData.set(k, v))
  const { viewCompletedCartOrders } = await import("@lib/data/cart")
  return viewCompletedCartOrders(formData)
}

beforeEach(() => {
  vi.clearAllMocks()
  sdkFetch.mockReset()
  jar.cartId = "cart_done"
  jar.jwt = "Bearer t"
})

describe("viewCompletedCartOrders (กฎข้อ 34g, AC-296)", () => {
  it("(ก) cookie = cart_id + อ่านสดได้ completed_at + พบ order → removeCartId 1 ครั้ง + revalidateTag + /th/order/<id>/confirmed", async () => {
    backend()
    await expect(submit()).rejects.toThrow("REDIRECT /th/order/order_1/confirmed")
    expect(removeCartId).toHaveBeenCalledTimes(1)
    expect(revalidateTag).toHaveBeenCalledWith("carts-cache", { expire: 0 })
    // อ่าน cart สด (no-store) ที่ id ที่ส่งมา
    expect(cartGets()).toHaveLength(1)
    expect(cartGets()[0][0]).toBe("/store/carts/cart_done")
    expect(cartGets()[0][1]).toEqual(expect.objectContaining({ cache: "no-store" }))
  })

  it.each([
    ["500", () => {
      throw new FetchError("boom", "Internal Server Error", 500)
    }],
    ["network", () => {
      throw new TypeError("fetch failed")
    }],
  ])("(ข) อ่าน cart สดล้ม (%s) → ไม่ลบ, ยังไปหน้า order ที่พบ", async (_label, cart) => {
    backend({ cart })
    await expect(submit()).rejects.toThrow("REDIRECT /th/order/order_1/confirmed")
    expect(removeCartId).not.toHaveBeenCalled()
    expect(revalidateTag).not.toHaveBeenCalled()
  })

  it("(ข) อ่าน cart ล้มและหา order ล้ม → ไม่ลบ, /th/account/orders", async () => {
    sdkFetch.mockRejectedValue(new FetchError("boom", "Internal Server Error", 500))
    await expect(submit()).rejects.toThrow("REDIRECT /th/account/orders")
    expect(removeCartId).not.toHaveBeenCalled()
  })

  it("(ค) อ่านได้แต่ไม่มี completed_at → ไม่ลบ", async () => {
    backend({ cart: () => ({ cart: OPEN }) })
    await expect(submit()).rejects.toThrow("REDIRECT /th/order/order_1/confirmed")
    expect(removeCartId).not.toHaveBeenCalled()
  })

  it("(ค) cart ที่อ่านได้ id ไม่ตรง → ไม่ลบ", async () => {
    backend({ cart: () => ({ cart: { ...COMPLETED, id: "cart_other" } }) })
    await expect(submit()).rejects.toThrow("REDIRECT /th/order/order_1/confirmed")
    expect(removeCartId).not.toHaveBeenCalled()
  })

  it.each([["cookie ชี้ใบอื่น (อีกแท็บ)", "cart_new"], ["ไม่มี cookie", undefined]])(
    "(ง) %s → ไม่ลบ ไม่อ่าน cart แต่ยังไปหน้า order เดิม",
    async (_label, cookie) => {
      jar.cartId = cookie
      backend()
      await expect(submit()).rejects.toThrow("REDIRECT /th/order/order_1/confirmed")
      expect(removeCartId).not.toHaveBeenCalled()
      expect(cartGets()).toHaveLength(0)
    }
  )

  it("(จ) ไม่มี JWT → ไม่ลบ ไม่เรียก backend, /th/account/orders", async () => {
    jar.jwt = null
    backend()
    await expect(submit()).rejects.toThrow("REDIRECT /th/account/orders")
    expect(removeCartId).not.toHaveBeenCalled()
    expect(sdkFetch).not.toHaveBeenCalled()
  })

  it.each(["", "order_1", "cart_../x", "cart_done/../../x", "x".repeat(10)])(
    "(ฉ) cart_id ผิดรูปแบบ (%j) → ไม่ลบ ไม่เรียก backend, /th/account/orders",
    async (cartId) => {
      jar.cartId = cartId
      backend()
      await expect(submit({ cart_id: cartId })).rejects.toThrow("REDIRECT /th/account/orders")
      expect(removeCartId).not.toHaveBeenCalled()
      expect(sdkFetch).not.toHaveBeenCalled()
    }
  )

  it.each(["/example.org", "TH", "", "tha"])(
    "(ฉ) country_code ผิดรูปแบบ (%j) → path ไม่มี prefix ประเทศ",
    async (countryCode) => {
      backend()
      await expect(submit({ country_code: countryCode })).rejects.toThrow("REDIRECT /order/order_1/confirmed")
      expect(removeCartId).toHaveBeenCalledTimes(1)
    }
  )

  it.each([
    ["ไม่พบ order ของ cart นี้", () => ({ orders: [{ id: "order_x", cart: { id: "cart_other" } }] })],
    ["หา order ล้ม", () => {
      throw new FetchError("boom", "Internal Server Error", 500)
    }],
  ])("(ช) completed_at มีค่าแต่ %s → ไม่ลบ, /th/account/orders", async (_label, orders) => {
    backend({ orders })
    await expect(submit()).rejects.toThrow("REDIRECT /th/account/orders")
    expect(removeCartId).not.toHaveBeenCalled()
    expect(revalidateTag).not.toHaveBeenCalled()
  })

  it("idempotent: ส่งซ้ำหลังลบแล้ว (cookie หายแล้ว) → ไม่ลบซ้ำ ไปหน้า order เดิม", async () => {
    backend()
    await expect(submit()).rejects.toThrow("REDIRECT /th/order/order_1/confirmed")
    jar.cartId = undefined
    await expect(submit()).rejects.toThrow("REDIRECT /th/order/order_1/confirmed")
    expect(removeCartId).toHaveBeenCalledTimes(1)
  })
})

describe("notice: ปุ่มคำสั่งซื้อเป็นฟอร์มของ server action (static, กฎข้อ 34c/34g)", () => {
  const source = readFileSync(join(__dirname, "modules/cart/components/cart-completed-notice/index.tsx"), "utf8")

  it("ใช้ <form action={viewCompletedCartOrders}> ที่ import ตรงจาก @lib/data/cart + SubmitButton variant=\"link\" ไม่ใช่ลิงก์", () => {
    expect(source).toMatch(/import\s*\{[^}]*\bviewCompletedCartOrders\b[^}]*\}\s*from\s*"@lib\/data\/cart"/)
    expect(source).toMatch(/<form[^>]*action=\{viewCompletedCartOrders\}/)
    expect(source).toMatch(/<SubmitButton[^>]*variant="link"[^>]*data-testid="cart-completed-orders-link"/)
    expect(source).not.toMatch(/LocalizedClientLink|<a\b/)
    expect(source).toMatch(/name="cart_id"/)
    expect(source).toMatch(/name="country_code"/)
  })
})
