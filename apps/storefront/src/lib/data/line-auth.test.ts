import { FetchError } from "@medusajs/js-sdk"
import { beforeEach, describe, expect, it, vi } from "vitest"

// LINE-6a (spec 11 กฎ 12c, 12g, 13b; review #809 nit 1): ผลของ loginWithLine ตามคำตอบของ backend
// 401 จาก /store/customers/me (token ยังไม่ผูก customer) = no_account; 5xx/network = failed (ไม่ใช่ no_account)
// LINE-6c (กฎ 13a, 15): เครื่องใช้ร่วม — session เดิมไม่ตรงกับ LINE → ล้างก่อน; friend_flag ส่งเฉพาะ boolean
const medusaFetch = vi.fn()
const customerRetrieve = vi.fn()
const establishCustomerSession = vi.fn()
const currentSessionCustomerId = vi.fn()
const clearCustomerSession = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  sdk: { store: { customer: { retrieve: (...a: unknown[]) => customerRetrieve(...a) } } },
}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/data/customer-session", () => ({
  establishCustomerSession: (...a: unknown[]) => establishCustomerSession(...a),
  currentSessionCustomerId: (...a: unknown[]) => currentSessionCustomerId(...a),
  clearCustomerSession: (...a: unknown[]) => clearCustomerSession(...a),
}))

const input = { idToken: "mock.token", countryCode: "th", path: [], returnTo: "/th/store" }

const run = async (extra: Record<string, unknown> = {}) => {
  const { loginWithLine } = await import("@lib/data/line-auth")
  return loginWithLine({ ...input, ...extra } as Parameters<typeof loginWithLine>[0])
}

describe("loginWithLine", () => {
  beforeEach(() => {
    for (const fn of [medusaFetch, customerRetrieve, establishCustomerSession, currentSessionCustomerId, clearCustomerSession]) {
      fn.mockReset()
    }
    medusaFetch.mockResolvedValue({ token: "tok" })
    currentSessionCustomerId.mockResolvedValue(undefined)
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

  describe("กฎ 15: friend_flag", () => {
    beforeEach(() => customerRetrieve.mockResolvedValue({ customer: { id: "cus_1", metadata: null } }))

    it.each([true, false])("friendFlag = %s → ส่ง friend_flag ไปพร้อม id_token", async (flag) => {
      await run({ friendFlag: flag })
      expect(medusaFetch).toHaveBeenCalledWith("/auth/customer/line", { id_token: "mock.token", friend_flag: flag }, {})
    })

    it.each([undefined, "true", 1, null])("friendFlag = %j (ไม่ใช่ boolean) → ไม่มี friend_flag ใน body", async (flag) => {
      await run({ friendFlag: flag })
      expect(medusaFetch).toHaveBeenCalledWith("/auth/customer/line", { id_token: "mock.token" }, {})
    })
  })

  describe("กฎ 13a: เครื่องใช้ร่วม", () => {
    const order: string[] = []
    beforeEach(() => {
      order.length = 0
      customerRetrieve.mockResolvedValue({ customer: { id: "cus_B", metadata: null } })
      clearCustomerSession.mockImplementation(async () => void order.push("clear"))
      establishCustomerSession.mockImplementation(async () => void order.push("establish"))
    })

    it("session เดิมเป็น customer เดียวกับ LINE → คง session (ไม่ล้าง)", async () => {
      currentSessionCustomerId.mockResolvedValue("cus_B")
      await expect(run()).resolves.toMatchObject({ state: "success" })
      expect(clearCustomerSession).not.toHaveBeenCalled()
      expect(order).toEqual(["establish"])
    })

    it("session เดิมเป็น customer อื่น → ล้าง token + cookie cart ก่อนตั้ง session ใหม่", async () => {
      currentSessionCustomerId.mockResolvedValue("cus_A")
      await expect(run()).resolves.toMatchObject({ state: "success" })
      expect(order).toEqual(["clear", "establish"])
    })

    it("cookie token เดิมใช้ไม่ได้ (null) → ล้างก่อน", async () => {
      currentSessionCustomerId.mockResolvedValue(null)
      await run()
      expect(order).toEqual(["clear", "establish"])
    })

    it("ไม่มี session เดิม → ไม่ล้าง", async () => {
      await run()
      expect(order).toEqual(["establish"])
    })

    it("LINE ยังไม่มี customer + มี session เดิม → ล้าง session เดิม แล้ว no_account", async () => {
      customerRetrieve.mockRejectedValue(new FetchError("Unauthorized", "Unauthorized", 401))
      currentSessionCustomerId.mockResolvedValue("cus_A")
      await expect(run()).resolves.toEqual({ state: "error", reason: "no_account" })
      expect(order).toEqual(["clear"])
    })

    it("แลก id_token ล้ม → ไม่แตะ session เดิม", async () => {
      medusaFetch.mockRejectedValue(new TypeError("fetch failed"))
      currentSessionCustomerId.mockResolvedValue("cus_A")
      await expect(run()).resolves.toEqual({ state: "error", reason: "failed" })
      expect(clearCustomerSession).not.toHaveBeenCalled()
    })
  })
})
