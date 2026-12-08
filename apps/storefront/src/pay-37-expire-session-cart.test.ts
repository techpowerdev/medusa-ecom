import { FetchError } from "@medusajs/js-sdk"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { addToCart } from "@lib/data/cart"
import { expireSession } from "@lib/data/session"

// PAY-37 (spec 06 กฎข้อ 37a–b, AC-313): session หมด (backend ตอบ 401) → `expireSession` ล้าง cookie cart พร้อม JWT ใน response เดียวกัน
// cookie store ปลอมจำ `set` ครั้งสุดท้ายต่อชื่อ (เหมือน `ResponseCookies` ของ Next — ค่าหลังสุดของชื่อเดียวกันใน response ชนะ)
// ใช้ `@lib/data/cookies`, `session`, `active-cart` และ `cart` ของจริง — mock แค่ขอบ (next/headers, next/cache, SDK)
type CookieSet = { value: string; maxAge?: number }

const jar = vi.hoisted(() => ({
  request: new Map<string, string>(),
  lastSet: new Map<string, CookieSet>(),
  history: [] as [string, CookieSet][],
}))
const revalidateTag = vi.hoisted(() => vi.fn())
const cartCreate = vi.hoisted(() => vi.fn())
const createLineItem = vi.hoisted(() => vi.fn())
const customerUpdate = vi.hoisted(() => vi.fn())
const clientFetch = vi.hoisted(() => vi.fn())

vi.mock("server-only", () => ({}))
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const set = jar.lastSet.get(name)
      if (set) return set.maxAge !== undefined && set.maxAge <= 0 ? undefined : { name, value: set.value }
      const value = jar.request.get(name)
      return value === undefined ? undefined : { name, value }
    },
    has: (name: string) => jar.request.has(name),
    set: (name: string, value: string, options: { maxAge?: number } = {}) => {
      jar.lastSet.set(name, { value, maxAge: options.maxAge })
      jar.history.push([name, { value, maxAge: options.maxAge }])
    },
  }),
  headers: async () => new Headers(),
}))
vi.mock("next/cache", () => ({ revalidateTag: (...a: unknown[]) => revalidateTag(...a) }))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`)
  },
}))
vi.mock("@lib/config", () => ({
  sdk: {
    client: { fetch: (...a: unknown[]) => clientFetch(...a) },
    store: {
      cart: {
        create: (...a: unknown[]) => cartCreate(...a),
        createLineItem: (...a: unknown[]) => createLineItem(...a),
        update: vi.fn(),
      },
      customer: { update: (...a: unknown[]) => customerUpdate(...a) },
    },
  },
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn(async () => ({ id: "reg_th" })) }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn(async () => null) }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("@lib/data/payment", () => ({ createPaymentSession: vi.fn() }))
vi.mock("@lib/util/server-cart", () => ({ activateCart: vi.fn(), buyFromPermalink: vi.fn() }))
vi.mock("@lib/util/site", () => ({ getRequestOrigin: () => "http://localhost:8000" }))

const deleted = (name: string) => {
  const set = jar.lastSet.get(name)
  return set !== undefined && set.maxAge !== undefined && set.maxAge <= 0
}
const revalidated = () => revalidateTag.mock.calls.map(([tag]) => tag)

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
  jar.request = new Map([
    ["_medusa_jwt", "stale"],
    ["_medusa_cache_id", "c1"],
  ])
  jar.lastSet = new Map()
  jar.history = []
  customerUpdate.mockResolvedValue({ customer: {} })
})

describe("AC-313 expireSession ล้าง cookie cart พร้อม JWT", () => {
  it("(1) มี JWT + cart_A → ค่าสุดท้ายของทั้งสอง cookie เป็นการลบ และ revalidate carts + customers", async () => {
    jar.request.set("_medusa_cart_id", "cart_A")

    await expireSession()

    expect(deleted("_medusa_jwt")).toBe(true)
    expect(deleted("_medusa_cart_id")).toBe(true)
    expect(revalidated()).toEqual(expect.arrayContaining(["carts-c1", "customers-c1"]))
  })

  it("(2) addToCart สร้าง cart_new แล้ว createLineItem ได้ 401 → redirect login + notice, cookie cart สุดท้าย = ลบ, active_cart_id = cart_new", async () => {
    cartCreate.mockResolvedValue({ cart: { id: "cart_new", region_id: "reg_th", metadata: null } })
    createLineItem.mockRejectedValue(new FetchError("Unauthorized", "Unauthorized", 401))

    // ใช้ได้ทั้ง contract เดิม (throw) และ PAY-36 (คืน ActionResult) — ทาง 401 ยัง throw redirect เหมือนกัน
    await expect(addToCart({ variantId: "variant_1", quantity: 3, countryCode: "th" })).rejects.toThrow(
      /^REDIRECT \/th\/account\?.*notice=session_expired/
    )

    expect(cartCreate).toHaveBeenCalledTimes(1)
    expect(customerUpdate).toHaveBeenCalledWith(
      { metadata: { active_cart_id: "cart_new" } },
      {},
      { authorization: "Bearer stale" }
    )
    // ตั้งเป็น cart_new ก่อน (getOrSetCart) แล้วค่าหลังสุดคือการลบ
    const cartSets = jar.history.filter(([name]) => name === "_medusa_cart_id").map(([, set]) => set.value)
    expect(cartSets[0]).toBe("cart_new")
    expect(deleted("_medusa_cart_id")).toBe(true)
    expect(deleted("_medusa_jwt")).toBe(true)
  })
})
