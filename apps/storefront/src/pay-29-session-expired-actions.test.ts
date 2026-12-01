import { FetchError } from "@medusajs/js-sdk"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { MedusaApiError } from "@lib/util/medusa-api-error"

// PAY-29 (spec 06 กฎข้อ 31a/d, AC-230/231): session ลูกค้าหมดระหว่างยืนยันคำสั่งซื้อ — 401 ล้าง JWT ด้วย `expireSession`
// (spec 01 กฎข้อ 164a) แล้วบอกผู้เรียกว่า `expired`; 403 ไม่ล้าง (กฎข้อ 25d); error อื่นคงพฤติกรรมเดิม
const complete = vi.fn()
const fetch = vi.fn()
const expireSession = vi.fn()
const getAuthHeaders = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  sdk: { client: { fetch: (...a: unknown[]) => fetch(...a) } },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: () => getAuthHeaders(),
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn().mockResolvedValue("carts-t"),
  getCartId: vi.fn().mockResolvedValue("cart_1"),
  removeCartId: vi.fn(),
  setCartId: vi.fn(),
}))
vi.mock("@lib/data/session", () => ({
  expireSession: (...a: unknown[]) => expireSession(...a),
  redirectIfSessionExpired: vi.fn(),
}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => complete(...a) }))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn() }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn().mockResolvedValue(null) }))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`)
  },
}))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))

const apiError = (status: number) => new MedusaApiError({ status, type: "unauthorized", code: null, message: "Unauthorized" })
const cartData = () => import("@lib/data/cart")

beforeEach(() => {
  vi.clearAllMocks()
  getAuthHeaders.mockResolvedValue({ authorization: "Bearer stale" })
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("placeOrder: 401/403 ตอน complete (กฎข้อ 31a)", () => {
  it("401 → expireSession 1 ครั้ง และคืน { kind: unauthorized, expired: true } ไม่ throw/redirect", async () => {
    complete.mockRejectedValueOnce(apiError(401))
    await expect((await cartData()).placeOrder("cart_1")).resolves.toEqual({ kind: "unauthorized", expired: true })
    expect(expireSession).toHaveBeenCalledTimes(1)
  })

  it("403 → ไม่ล้าง JWT ไม่มี expired", async () => {
    complete.mockRejectedValueOnce(apiError(403))
    await expect((await cartData()).placeOrder("cart_1")).resolves.toEqual({ kind: "unauthorized" })
    expect(expireSession).not.toHaveBeenCalled()
  })

  it("error อื่น (500) → failed เดิม ไม่ล้าง JWT", async () => {
    complete.mockRejectedValueOnce(apiError(500))
    await expect((await cartData()).placeOrder("cart_1")).resolves.toEqual({ kind: "failed" })
    expect(expireSession).not.toHaveBeenCalled()
  })
})

describe("getPromptPayState: 401 ระหว่าง poll (กฎข้อ 31d)", () => {
  it("401 → expireSession 1 ครั้ง และคืน \"unauthorized\"", async () => {
    fetch.mockRejectedValueOnce(new FetchError("Unauthorized", "Unauthorized", 401))
    await expect((await cartData()).getPromptPayState("cart_1")).resolves.toBe("unauthorized")
    expect(expireSession).toHaveBeenCalledTimes(1)
  })

  it.each([
    ["500", new FetchError("x", "Internal Server Error", 500)],
    ["403", new FetchError("x", "Forbidden", 403)],
    ["network", new TypeError("fetch failed")],
  ])("%s → \"pending\" เดิม ไม่ล้าง JWT", async (_label, error) => {
    fetch.mockRejectedValueOnce(error)
    await expect((await cartData()).getPromptPayState("cart_1")).resolves.toBe("pending")
    expect(expireSession).not.toHaveBeenCalled()
  })

  it("อ่านได้ → สถานะจาก cart ตามเดิม", async () => {
    fetch.mockResolvedValueOnce({ cart: { id: "cart_1", completed_at: "2026-12-02T00:00:00Z" } })
    await expect((await cartData()).getPromptPayState("cart_1")).resolves.toBe("paid")
  })
})
