import { FetchError } from "@medusajs/js-sdk"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { cartErrorNotice } from "@lib/util/cart-error"

// CORE-N21 (spec 01 กฎข้อ 201, AC-571): `/buy/[items]` ที่ใช้ไม่ได้ → 303 ไป `/<cc>/cart?error=buy_*` (ไม่มี cc ที่ใช้ได้ → `/cart?error=…`)
// ไม่ตอบ body `text/plain` และไม่มีรหัสภายใน (variant id / `{variant_id}`) ในข้อความที่ลูกค้าเห็น
const sdkFetch = vi.fn()
const cartCreate = vi.fn()
const createLineItem = vi.fn()
const authHeaders = vi.hoisted(() => ({ current: { authorization: "Bearer tok" } as Record<string, string> }))

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`)
  },
  unstable_rethrow: (error: unknown) => {
    if (error instanceof Error && error.message.startsWith("REDIRECT ")) throw error
  },
}))
vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("@lib/config", () => ({
  sdk: {
    client: { fetch: (...a: unknown[]) => sdkFetch(...a) },
    auth: { login: vi.fn().mockResolvedValue("tok") },
    store: {
      customer: { retrieve: vi.fn().mockResolvedValue({ customer: {} }) },
      cart: {
        create: (...a: unknown[]) => cartCreate(...a),
        createLineItem: (...a: unknown[]) => createLineItem(...a),
      },
    },
  },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: vi.fn(async () => authHeaders.current),
  hasSessionCheckMarker: vi.fn().mockResolvedValue(false),
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn().mockResolvedValue("t"),
  getCartId: vi.fn().mockResolvedValue(undefined),
  removeAuthToken: vi.fn(),
  setAuthToken: vi.fn(),
}))
vi.mock("@lib/data/cart", () => ({ addToCart: vi.fn() }))
vi.mock("@lib/data/regions", () => ({
  getRegion: vi.fn(async () => ({ id: "reg_th" })),
  listRegions: vi.fn(async () => [{ id: "reg_th", countries: [{ iso_2: "th" }] }]),
}))
vi.mock("@lib/data/active-cart", () => ({ restoreActiveCart: vi.fn(), setCartCookie: vi.fn() }))

const ORIGIN = "http://storefront.test"

const buy = async (items: string, query = "") => {
  const { GET } = await import("@/app/buy/[items]/route")
  return GET(new Request(`${ORIGIN}/buy/${items}${query}`), { params: Promise.resolve({ items }) })
}

const CODES = ["buy_invalid_link", "buy_region", "buy_not_found", "buy_unavailable"] as const
const THAI = /[฀-๿]/

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
  authHeaders.current = { authorization: "Bearer tok" }
  for (const fn of [sdkFetch, cartCreate, createLineItem]) fn.mockReset()
  sdkFetch.mockResolvedValue({ variants: [{ id: "variant_01OK" }] })
  cartCreate.mockResolvedValue({ cart: { id: "cart_new" } })
  createLineItem.mockResolvedValue({ cart: { id: "cart_new" } })
})

describe("/buy ที่ใช้ไม่ได้ → 303 ไปหน้า cart พร้อม error code (กฎข้อ 201b)", () => {
  it.each([
    ["รูปแบบผิด (ไม่มี `:`)", "abc", "", `${ORIGIN}/th/cart?error=buy_invalid_link`],
    ["ประเทศที่ร้านไม่จัดส่ง → ไม่มี cc", "variant_01OK:1", "?context/address_country=xx", `${ORIGIN}/cart?error=buy_region`],
    ["variant ไม่พบ", "variant_01NOTEXIST:1", "", `${ORIGIN}/th/cart?error=buy_not_found`],
  ])("%s", async (_name, items, query, location) => {
    if (items === "variant_01NOTEXIST:1") sdkFetch.mockResolvedValue({ variants: [] })
    const res = await buy(items, query)
    expect(res.status).toBe(303)
    expect(res.headers.get("location")).toBe(location)
    expect(res.headers.get("content-type") ?? "").not.toMatch(/text\/plain/)
    expect(await res.text()).toBe("")
    expect(res.headers.get("cache-control")).toBe("no-store")
    expect(res.headers.get("referrer-policy")).toBe("no-referrer")
    expect(cartCreate).not.toHaveBeenCalled()
  })

  it("สร้าง cart ล้ม (ซื้อไม่ได้) → buy_unavailable", async () => {
    createLineItem.mockRejectedValue(new FetchError("Variant is not available", "Bad Request", 400))
    const res = await buy("variant_01OK:1")
    expect(res.status).toBe(303)
    expect(res.headers.get("location")).toBe(`${ORIGIN}/th/cart?error=buy_unavailable`)
    expect(await res.text()).toBe("")
  })

  it("ลิงก์ที่ใช้ได้ยังไป checkout / login ตามเดิม", async () => {
    expect((await buy("variant_01OK:1")).headers.get("location")).toBe(`${ORIGIN}/th/checkout`)
    authHeaders.current = {}
    expect((await buy("variant_01OK:1")).headers.get("location")).toMatch(new RegExp(`^${ORIGIN}/th/account\\?return_to=`))
  })
})

describe("ข้อความของ code (กฎข้อ 201a)", () => {
  it.each(CODES)("%s → ข้อความไทย ไม่มีอักษรละติน ≥ 2 ตัวติดกัน / `{`", (code) => {
    const message = cartErrorNotice(code)
    expect(message).toMatch(THAI)
    expect(message).not.toMatch(/[A-Za-z]{2,}|[{}]/)
  })
})

describe("login ที่กลับจาก /buy แสดงข้อความไทยของ code เดียวกัน (กฎข้อ 201c)", () => {
  const loginWith = async (returnTo: string) => {
    const { login } = await import("@lib/data/customer")
    const form = new FormData()
    form.set("email", "a@example.com")
    form.set("password", "pw")
    form.set("return_to", returnTo)
    return login(null, form)
  }

  it("variant ไม่พบ → error = ข้อความของ buy_not_found (ไม่มี variant id)", async () => {
    sdkFetch.mockImplementation(async (path: string) =>
      path === "/store/product-variants" ? { variants: [] } : { customer: { metadata: null } }
    )
    const state = await loginWith("/buy/variant_01NOTEXIST:1")
    expect(state).toMatchObject({ state: "error", error: cartErrorNotice("buy_not_found") })
    expect(JSON.stringify(state)).not.toContain("variant_")
  })
})
