import { FetchError } from "@medusajs/js-sdk"
import { beforeEach, describe, expect, it, vi } from "vitest"

// LINE-6a (spec 11 กฎ 12c, 12g, 13b; review #809 nit 1): ผลของ loginWithLine ตามคำตอบของ backend
// 401 จาก /store/customers/me (token ยังไม่ผูก customer) = no_account; 5xx/network = failed (ไม่ใช่ no_account)
const medusaFetch = vi.fn()
const customerRetrieve = vi.fn()
const establishCustomerSession = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  sdk: { store: { customer: { retrieve: (...a: unknown[]) => customerRetrieve(...a) } } },
}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/data/customer-session", () => ({
  establishCustomerSession: (...a: unknown[]) => establishCustomerSession(...a),
}))

const input = { idToken: "mock.token", countryCode: "th", path: [], returnTo: "/th/store" }

const run = async () => {
  const { loginWithLine } = await import("@lib/data/line-auth")
  return loginWithLine(input)
}

describe("loginWithLine", () => {
  beforeEach(() => {
    for (const fn of [medusaFetch, customerRetrieve, establishCustomerSession]) fn.mockReset()
    medusaFetch.mockResolvedValue({ token: "tok" })
    vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  it("customer ที่ผูกแล้ว → ตั้ง session แล้วคืนปลายทาง return_to", async () => {
    customerRetrieve.mockResolvedValue({ customer: { id: "cus_1", metadata: { active_cart_id: "cart_1" } } })
    await expect(run()).resolves.toEqual({ state: "success", redirectTo: "/th/store" })
    expect(medusaFetch).toHaveBeenCalledWith("/auth/customer/line", { id_token: "mock.token" }, {})
    expect(establishCustomerSession).toHaveBeenCalledWith("tok", { active_cart_id: "cart_1" })
  })

  it("/store/customers/me ตอบ 401 → no_account และไม่ตั้ง session", async () => {
    customerRetrieve.mockRejectedValue(new FetchError("Unauthorized", "Unauthorized", 401))
    await expect(run()).resolves.toEqual({ state: "error", reason: "no_account" })
    expect(establishCustomerSession).not.toHaveBeenCalled()
  })

  it.each([
    ["5xx", new FetchError("boom", "Internal Server Error", 500)],
    ["network", new TypeError("fetch failed")],
  ])("/store/customers/me ล้มแบบ %s → failed (ไม่ใช่ no_account)", async (_name, error) => {
    customerRetrieve.mockRejectedValue(error)
    await expect(run()).resolves.toEqual({ state: "error", reason: "failed" })
    expect(establishCustomerSession).not.toHaveBeenCalled()
  })

  it("แลก id_token ไม่สำเร็จ → failed ไม่ถาม customer; log ไม่มี id_token", async () => {
    medusaFetch.mockRejectedValue(new TypeError("fetch failed"))
    await expect(run()).resolves.toEqual({ state: "error", reason: "failed" })
    expect(customerRetrieve).not.toHaveBeenCalled()
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain("mock.token")
  })
})
