import { FetchError } from "@medusajs/js-sdk"
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { ADD_TO_CART_RETRY } from "@lib/util/add-to-cart-error"

// route no-JS `cart/add` ใช้ `getOrSetCart` ตัวจริง (PAY-34) — mock ชั้น sdk/cookies/region/locale ข้างใต้
// `GET /store/carts/:id` (retrieveCart) ใช้ `sdk.client.fetch`
const sdkFetch = vi.fn()
const cartCreate = vi.fn()
const createLineItem = vi.fn()
const productRetrieve = vi.fn()
const jar = vi.hoisted(() => ({ cartId: undefined as string | undefined }))
const setCartCookie = vi.fn(async (id: string) => {
  jar.cartId = id
})
const activateCart = vi.fn(async (id: string) => {
  jar.cartId = id
})
const syncCartAffiliateToken = vi.fn()
const expireSession = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`)
  },
}))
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
      product: { retrieve: (...a: unknown[]) => productRetrieve(...a) },
    },
  },
}))
vi.mock("@lib/data/affiliate", () => ({
  syncCartAffiliateToken: (...args: unknown[]) => syncCartAffiliateToken(...args),
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: vi.fn().mockResolvedValue({ authorization: "Bearer t" }),
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn(async (tag: string) => `${tag}-cache`),
  getCartId: vi.fn(async () => jar.cartId),
  removeCartId: vi.fn(),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn().mockResolvedValue({ id: "reg_1" }) }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn(async () => null) }))
vi.mock("@lib/data/active-cart", () => ({ setCartCookie: (id: string) => setCartCookie(id) }))
vi.mock("@lib/data/payment", () => ({ createPaymentSession: vi.fn() }))
vi.mock("@lib/util/server-cart", () => ({ activateCart: (id: string) => activateCart(id) }))
vi.mock("@lib/util/site", () => ({ getRequestOrigin: () => "http://localhost:8000" }))
// CORE-102: 401 → expireSession (server-only) — ครอบใน core-102-session-expired.test.ts
vi.mock("@lib/data/session", () => ({
  expireSession: () => expireSession(),
  redirectIfSessionExpired: vi.fn(),
}))

const OPEN = { id: "cart_old", region_id: "reg_1", metadata: null, completed_at: null }
const COMPLETED = { ...OPEN, completed_at: "2026-12-07T10:00:00Z" }
const NEW_CART = { id: "cart_new", region_id: "reg_1", metadata: null }
const serverError = () => new FetchError("Internal Server Error", "Internal Server Error", 500)
const notFound = () => new FetchError("Cart not found", "Not Found", 404)
const unauthorized = () => new FetchError("Unauthorized", "Unauthorized", 401)
const networkError = () => new TypeError("fetch failed")
const RETRY_MESSAGE = "เพิ่มสินค้าลงตะกร้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
const cartGets = () => sdkFetch.mock.calls.filter(([url]) => String(url).startsWith("/store/carts/"))

const post = async (variantId = "variant_1") => {
  const { POST } = await import("./app/[countryCode]/(main)/cart/add/route")
  const form = new FormData()
  form.set("variant_id", variantId)
  const request = new NextRequest("http://localhost:8000/th/cart/add", { method: "POST", body: form })
  return POST(request, { params: Promise.resolve({ countryCode: "th" }) })
}

const expectCookieUntouched = () => {
  expect(cartCreate).not.toHaveBeenCalled()
  expect(setCartCookie).not.toHaveBeenCalled()
  expect(activateCart).not.toHaveBeenCalled()
  expect(jar.cartId).toBe("cart_old")
}

beforeEach(() => {
  vi.clearAllMocks()
  sdkFetch.mockReset()
  createLineItem.mockReset()
  jar.cartId = "cart_old"
  sdkFetch.mockResolvedValue({ cart: OPEN })
  cartCreate.mockResolvedValue({ cart: NEW_CART })
  createLineItem.mockImplementation(async (id: string) => ({ cart: { id, metadata: null } }))
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("POST /[countryCode]/cart/add เมื่อเพิ่มสินค้าไม่สำเร็จ (qa D-1)", () => {
  it.each([
    ["variant ไม่มีอยู่ (400)", new FetchError("Variants variant_bogus do not exist", "Bad Request", 400)],
    ["error อื่น (500)", serverError()],
  ])("%s → ข้อความไทย ไม่ส่งข้อความดิบของ backend", async (_name, error) => {
    createLineItem.mockRejectedValueOnce(error)
    const res = await post("variant_bogus")
    const text = await res.text()
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(text).toMatch(/[฀-๿]/)
    expect(text).not.toMatch(/[A-Za-z]{2,}/)
  })
})

// PAY-34 (spec 06 กฎข้อ 35, AC-297; ADR-045 ภาคผนวก ข): ทับ cookie ได้เฉพาะเมื่อยืนยันว่า cart เดิมใช้ไม่ได้
describe("PAY-34: POST /[countryCode]/cart/add ไม่ทับ cart เดิมที่ยังใช้ได้ (AC-297)", () => {
  it.each([
    ["(ก) createLineItem ตอบ 500", serverError],
    ["(ข) createLineItem network error", networkError],
  ])("%s → ไม่ cart.create, cookie ไม่ถูกทับ, error ไทย 5xx ไม่ redirect", async (_name, makeError) => {
    createLineItem.mockRejectedValueOnce(makeError())
    const res = await post()
    expect(res.status).toBeGreaterThanOrEqual(500)
    expect(res.headers.get("location")).toBeNull()
    expect(await res.text()).toBe(RETRY_MESSAGE)
    expect(createLineItem).toHaveBeenCalledTimes(1)
    expect(createLineItem.mock.calls[0][0]).toBe("cart_old")
    expectCookieUntouched()
  })

  it.each([
    ["(ค) อ่าน cart เดิมได้ completed_at", () => sdkFetch.mockResolvedValue({ cart: COMPLETED })],
    ["(ง) อ่าน cart เดิมได้ 404", () => sdkFetch.mockRejectedValue(notFound())],
  ])("%s → cart.create 1 ครั้ง, เพิ่มที่ id ใหม่, cookie = id ใหม่, redirect /th/cart", async (_name, arrange) => {
    arrange()
    const res = await post()
    expect(res.status).toBe(303)
    expect(res.headers.get("location")).toBe("http://localhost:8000/th/cart")
    expect(cartCreate).toHaveBeenCalledTimes(1)
    expect(createLineItem).toHaveBeenCalledTimes(1)
    expect(createLineItem.mock.calls[0][0]).toBe("cart_new")
    expect(jar.cartId).toBe("cart_new")
  })

  it.each([
    ["5xx", serverError],
    ["network", networkError],
  ])("(จ) อ่าน cart เดิมล้ม %s → ไม่ cart.create, ไม่เพิ่มสินค้า, cookie ไม่เปลี่ยน, error ไทย 5xx", async (_name, makeError) => {
    sdkFetch.mockRejectedValue(makeError())
    const res = await post()
    expect(res.status).toBeGreaterThanOrEqual(500)
    expect(await res.text()).toBe(RETRY_MESSAGE)
    expect(createLineItem).not.toHaveBeenCalled()
    expectCookieUntouched()
  })

  it.each([
    ["อ่าน cart เดิม", () => sdkFetch.mockRejectedValue(unauthorized())],
    ["createLineItem", () => createLineItem.mockRejectedValueOnce(unauthorized())],
  ])("(ฉ) 401 จาก%s → redirect login + session_expired ไม่ cart.create", async (_name, arrange) => {
    arrange()
    const res = await post()
    expect(res.status).toBe(303)
    expect(res.headers.get("location")).toBe(
      "http://localhost:8000/th/account?add_variant=variant_1&notice=session_expired"
    )
    expect(expireSession).toHaveBeenCalledTimes(1)
    expectCookieUntouched()
  })

  it("(ช) createLineItem 4xx (สต็อกหมด) กับ cart เดิม → 400 + friendlyErrorMessage เดิม, ไม่ cart.create, cookie เดิมคงอยู่", async () => {
    createLineItem.mockRejectedValueOnce(
      new FetchError("Some variant does not have the required inventory", "Bad Request", 400)
    )
    const res = await post()
    expect(res.status).toBe(400)
    const text = await res.text()
    expect(text).toMatch(/[฀-๿]/)
    expect(text).not.toBe(RETRY_MESSAGE)
    expect(createLineItem).toHaveBeenCalledTimes(1)
    expectCookieUntouched()
  })

  it("(ช) cart ใหม่ที่เพิ่งสร้าง createLineItem ล้ม → error 1 ครั้ง ไม่วนลองซ้ำ", async () => {
    sdkFetch.mockResolvedValue({ cart: COMPLETED })
    createLineItem.mockRejectedValueOnce(serverError())
    const res = await post()
    expect(res.status).toBeGreaterThanOrEqual(500)
    expect(cartCreate).toHaveBeenCalledTimes(1)
    expect(createLineItem).toHaveBeenCalledTimes(1)
  })

  it("อ่าน cart เดิมสด (no-store) 1 ครั้ง", async () => {
    const res = await post()
    expect(res.status).toBe(303)
    expect(cartGets()).toHaveLength(1)
    expect(cartGets()[0][1]).toEqual(expect.objectContaining({ cache: "no-store" }))
    expect(createLineItem.mock.calls[0][0]).toBe("cart_old")
    expect(cartCreate).not.toHaveBeenCalled()
  })
})

// AF-3b (กฎ 23): sync cookie `aff` ด้วย metadata ของ cart ที่อ่าน/สร้างแล้ว — ไม่อ่าน cart (`GET /store/carts/:id`) เพิ่ม
// PAY-34: getOrSetCart เป็นผู้ sync (กฎข้อ 35a)
describe("POST /[countryCode]/cart/add เมื่อเพิ่มสำเร็จ (AF-3b)", () => {
  it("ส่ง metadata ของ cart ให้ sync cookie aff 1 ครั้ง ไม่อ่าน cart ซ้ำ", async () => {
    sdkFetch.mockResolvedValue({ cart: { ...OPEN, metadata: { affiliate_token: "tok_ann" } } })
    const res = await post()
    expect(res.status).toBe(303)
    expect(cartGets()).toHaveLength(1)
    expect(syncCartAffiliateToken).toHaveBeenCalledTimes(1)
    expect(syncCartAffiliateToken).toHaveBeenCalledWith(
      "cart_old",
      { affiliate_token: "tok_ann" },
      { authorization: "Bearer t" }
    )
  })
})

// PAY-36 (spec 06 กฎข้อ 36e, AC-307): ฟอร์ม no-JS ที่ส่ง `options[...]` → route อ่านสินค้าเพื่อหา variant;
// อ่านล้มเพราะระบบ (5xx/network) = 503 "ลองใหม่" ไม่ใช่ 404 "ไม่พบสินค้า"
describe("PAY-36: resolveVariantId อ่านสินค้าล้ม (AC-307)", () => {
  const postOptions = async () => {
    const { POST } = await import("./app/[countryCode]/(main)/cart/add/route")
    const form = new FormData()
    form.set("product_id", "prod_1")
    form.set("options[opt_size]", "S")
    const request = new NextRequest("http://localhost:8000/th/cart/add", { method: "POST", body: form })
    return POST(request, { params: Promise.resolve({ countryCode: "th" }) })
  }

  beforeEach(() => {
    productRetrieve.mockReset()
  })

  it.each([
    ["500", serverError],
    ["network", networkError],
  ])("product.retrieve ล้ม %s → 503 + ADD_TO_CART_RETRY ไม่เพิ่มสินค้า ไม่แตะ cookie", async (_name, makeError) => {
    productRetrieve.mockRejectedValue(makeError())
    const res = await postOptions()
    expect(res.status).toBe(503)
    expect(await res.text()).toBe(ADD_TO_CART_RETRY)
    expect(createLineItem).not.toHaveBeenCalled()
    expectCookieUntouched()
  })

  it("product.retrieve 404 → 404 \"ไม่พบสินค้า\" (เดิม)", async () => {
    productRetrieve.mockRejectedValue(new FetchError("Product not found", "Not Found", 404))
    const res = await postOptions()
    expect(res.status).toBe(404)
    expect(await res.text()).toBe("ไม่พบสินค้า")
    expect(createLineItem).not.toHaveBeenCalled()
  })

  it("หา variant จาก options ได้ → เพิ่มสินค้าตามปกติ (303 /th/cart)", async () => {
    productRetrieve.mockResolvedValue({
      product: { id: "prod_1", variants: [{ id: "variant_s", options: [{ option_id: "opt_size", value: "S" }] }] },
    })
    const res = await postOptions()
    expect(res.status).toBe(303)
    expect(createLineItem.mock.calls[0][1]).toEqual({ variant_id: "variant_s", quantity: 1 })
  })
})
