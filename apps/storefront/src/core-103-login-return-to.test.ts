import { FetchError } from "@medusajs/js-sdk"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { CURRENT_PATH_HEADER } from "@lib/util/login-return"

// CORE-103 (spec 01 กฎข้อ 165, AC-208): login/สมัครสำเร็จกลับหน้าเดิม — ลำดับ payment_received → add_variant → return_to → /account
// และหน้าที่ไม่ได้รับ searchParams (หน้าย่อยบัญชี, /cart, /checkout) ใส่ return_to จาก header ของ middleware ตอน token ค้าง (401)
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT ${url}`)
})
const addToCart = vi.fn()
const sdkFetch = vi.fn()
const requestHeaders = vi.hoisted(() => ({ current: new Headers() }))

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirect(url),
  unstable_rethrow: (error: unknown) => {
    if (error instanceof Error && error.message.startsWith("REDIRECT ")) throw error
  },
}))
vi.mock("next/headers", () => ({ headers: async () => requestHeaders.current }))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("@lib/config", () => ({
  sdk: {
    client: { fetch: (...a: unknown[]) => sdkFetch(...a) },
    auth: { login: vi.fn().mockResolvedValue("tok") },
    store: { customer: { retrieve: vi.fn().mockResolvedValue({ customer: {} }) } },
  },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: vi.fn().mockResolvedValue({ authorization: "Bearer stale" }),
  hasSessionCheckMarker: vi.fn().mockResolvedValue(false),
  getCacheTag: vi.fn().mockResolvedValue("t"),
  getCartId: vi.fn().mockResolvedValue(undefined),
  removeAuthToken: vi.fn(),
  setAuthToken: vi.fn(),
}))
vi.mock("@lib/data/cart", () => ({ addToCart: (...a: unknown[]) => addToCart(...a) }))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn(async () => ({ id: "reg_th" })) }))
vi.mock("@lib/data/active-cart", () => ({ restoreActiveCart: vi.fn() }))
vi.mock("@lib/util/server-cart", () => ({ buyFromPermalink: vi.fn() }))

const loginWith = async (entries: Record<string, string>) => {
  const { login } = await import("@lib/data/customer")
  const form = new FormData()
  form.set("email", "a@example.com")
  form.set("password", "pw")
  Object.entries(entries).forEach(([k, v]) => form.set(k, v))
  return login(null, form)
}

beforeEach(() => {
  vi.clearAllMocks()
  requestHeaders.current = new Headers()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("ปลายทางหลัง login (กฎข้อ 165d)", () => {
  it("return_to หน้าในร้าน (+ query) → กลับหน้านั้น", async () => {
    await expect(loginWith({ return_to: "/th/products/t-shirt?ref=1" })).rejects.toThrow(
      /^REDIRECT \/th\/products\/t-shirt\?ref=1$/
    )
  })

  it("return_to เป็นหน้า auth/ไม่ปลอดภัย → ไม่ redirect (อยู่ /account)", async () => {
    for (const return_to of ["/th/account/register", "/th/verify-account", "//evil.example", "/th/affiliate/login"]) {
      await expect(loginWith({ return_to }), return_to).resolves.toMatchObject({ state: "success" })
    }
    expect(redirect).not.toHaveBeenCalled()
  })

  it("(1) notice=payment_received ชนะ return_to → หน้า orders", async () => {
    await expect(
      loginWith({ notice: "payment_received", country_code: "th", return_to: "/th/products/t-shirt" })
    ).rejects.toThrow(/^REDIRECT \/th\/account\/orders$/)
  })

  // CORE-104 (กฎข้อ 165d แก้ใหม่ — owner 2026-12-01): เพิ่มลง cart ก่อน แล้วกลับหน้าที่กด (+ notice=cart_added) แทน /cart
  it("(2) add_variant มาก่อน return_to → เพิ่มลง cart แล้วกลับหน้าที่กด", async () => {
    await expect(
      loginWith({ add_variant: "variant_01", country_code: "th", return_to: "/th/products/t-shirt" })
    ).rejects.toThrow(/^REDIRECT \/th\/products\/t-shirt\?notice=cart_added$/)
    expect(addToCart).toHaveBeenCalledWith({ variantId: "variant_01", countryCode: "th", quantity: 1 })
  })

  it("login ล้ม → ไม่ redirect แม้มี return_to", async () => {
    const { sdk } = await import("@lib/config")
    vi.mocked(sdk.auth.login).mockRejectedValueOnce(new FetchError("Invalid email or password", "Unauthorized", 401))
    await expect(loginWith({ return_to: "/th/cart" })).resolves.toMatchObject({ state: "error" })
    expect(redirect).not.toHaveBeenCalled()
  })
})

describe("redirectIfStaleSession ใส่ return_to จาก path ปัจจุบัน (กฎข้อ 165a)", () => {
  const gate = async (query?: URLSearchParams) => (await import("@lib/data/session")).redirectIfStaleSession("th", query)

  beforeEach(() => {
    sdkFetch.mockRejectedValue(new FetchError("Unauthorized", "Unauthorized", 401))
  })

  it("หน้าย่อยของบัญชี / cart / checkout → return_to = path + query", async () => {
    for (const path of ["/th/account/orders?page=2", "/th/cart", "/th/checkout?step=delivery"]) {
      requestHeaders.current = new Headers({ [CURRENT_PATH_HEADER]: path })
      await expect(gate(), path).rejects.toThrow(
        `REDIRECT /api/session-expired?${new URLSearchParams({ country_code: "th", return_to: path })}`
      )
    }
  })

  it("หน้า login เอง / ไม่มี header / ค่าไม่ปลอดภัย → ไม่ใส่ return_to", async () => {
    for (const path of ["/th/account", "/th/account?notice=payment_received", "//evil.example", null]) {
      requestHeaders.current = new Headers(path ? { [CURRENT_PATH_HEADER]: path } : {})
      await expect(gate(), String(path)).rejects.toThrow(/^REDIRECT \/api\/session-expired\?country_code=th$/)
    }
  })

  it("query มี return_to อยู่แล้ว → คงตัวเดิม", async () => {
    requestHeaders.current = new Headers({ [CURRENT_PATH_HEADER]: "/th/account?return_to=%2Fth%2Fg%2Fabc" })
    await expect(gate(new URLSearchParams({ return_to: "/th/g/abc" }))).rejects.toThrow(
      "REDIRECT /api/session-expired?country_code=th&return_to=%2Fth%2Fg%2Fabc"
    )
  })
})
