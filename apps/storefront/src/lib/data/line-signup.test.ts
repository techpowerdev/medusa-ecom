import { beforeEach, describe, expect, it, vi } from "vitest"

import { MedusaApiError } from "@lib/util/medusa-api-error"

// LINE-6b (spec 11 กฎ 7f, 13c, 14): สร้าง customer จาก identity LINE แล้วตั้ง session — ใช้ร่วมระหว่างสร้างทันที (LINE มีอีเมล) และหลังยืนยัน OTP
const medusaFetch = vi.fn()
const establishCustomerSession = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/data/customer-session", () => ({
  establishCustomerSession: (...a: unknown[]) => establishCustomerSession(...a),
}))

const jwt = (payload: Record<string, unknown>) =>
  `h.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.s`

const load = () => import("@lib/data/line-signup")

describe("lineIdentityFromToken", () => {
  it("อ่าน email (normalize) และ name จาก user_metadata ของ token", async () => {
    const { lineIdentityFromToken } = await load()
    expect(lineIdentityFromToken(jwt({ user_metadata: { email: " A@Example.COM ", name: "ลูกค้า" } }))).toEqual({
      email: "a@example.com",
      name: "ลูกค้า",
    })
  })

  it.each([
    ["ไม่มี user_metadata", jwt({})],
    ["อีเมลไม่ใช่ string", jwt({ user_metadata: { email: 1, name: 2 } })],
    ["token ผิดรูป", "not-a-jwt"],
    ["payload ไม่ใช่ JSON", "h.!!!.s"],
  ])("%s → ไม่มี email/name", async (_name, token) => {
    const { lineIdentityFromToken } = await load()
    expect(lineIdentityFromToken(token)).toEqual({ email: null, name: null })
  })
})

describe("lineFirstName (กฎ 7f)", () => {
  it("ตัด 100 ตัว (นับเป็นอักขระ ไม่ตัดกลาง emoji) และไม่มีชื่อ → undefined", async () => {
    const { lineFirstName } = await load()
    expect(lineFirstName("ก".repeat(150))).toBe("ก".repeat(100))
    expect(lineFirstName(`${"a".repeat(99)}😀😀`)).toBe(`${"a".repeat(99)}😀`)
    expect(lineFirstName("  ")).toBeUndefined()
    expect(lineFirstName(null)).toBeUndefined()
  })
})

describe("signUpWithLine", () => {
  beforeEach(() => {
    medusaFetch.mockReset()
    establishCustomerSession.mockReset()
    vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  const input = { token: "pending", email: "a@example.com", name: "ลูกค้า LINE", countryCode: "th", destination: "/th/store" }

  it("สร้าง customer ด้วยอีเมล + ชื่อ LINE ไม่ส่ง last_name → refresh → ตั้ง session ด้วย token ใหม่ → ปลายทาง", async () => {
    medusaFetch.mockImplementation(async (path: string) =>
      path === "/auth/token/refresh" ? { token: "fresh" } : { customer: { id: "cus_1" } }
    )
    const { signUpWithLine } = await load()
    await expect(signUpWithLine(input)).resolves.toEqual({ state: "success", redirectTo: "/th/store" })
    expect(medusaFetch).toHaveBeenNthCalledWith(
      1,
      "/store/customers",
      { email: "a@example.com", first_name: "ลูกค้า LINE" },
      { authorization: "Bearer pending" }
    )
    expect(medusaFetch).toHaveBeenNthCalledWith(2, "/auth/token/refresh", undefined, { authorization: "Bearer pending" })
    expect(establishCustomerSession).toHaveBeenCalledWith("fresh", null)
  })

  it("ไม่มีชื่อ → ไม่ส่ง first_name", async () => {
    medusaFetch.mockResolvedValue({ token: "fresh" })
    const { signUpWithLine } = await load()
    await signUpWithLine({ ...input, name: null })
    expect(medusaFetch.mock.calls[0][1]).toEqual({ email: "a@example.com" })
  })

  it("duplicate_error ของ Medusa → หน้า login line_error=email_exists ไม่ตั้ง session (ไม่ auto-link)", async () => {
    medusaFetch.mockRejectedValue(
      new MedusaApiError({ status: 422, type: "duplicate_error", message: "Customer with this email already has an account" })
    )
    const { signUpWithLine } = await load()
    await expect(signUpWithLine(input)).resolves.toEqual({ state: "redirect", redirectTo: "/th/account?line_error=email_exists" })
    expect(establishCustomerSession).not.toHaveBeenCalled()
  })

  it("unauthorized ของ POST /store/customers → line_error=failed (ไม่ใช่ flow session หมดอายุ)", async () => {
    medusaFetch.mockRejectedValue(new MedusaApiError({ status: 401, type: "unauthorized", message: "x" }))
    const { signUpWithLine } = await load()
    await expect(signUpWithLine(input)).resolves.toEqual({ state: "redirect", redirectTo: "/th/account?line_error=failed" })
  })

  it.each([
    ["5xx", new MedusaApiError({ status: 500, type: "unknown_error", message: "x" })],
    ["network", new TypeError("fetch failed")],
  ])("สร้างล้มแบบ %s → error (ลองใหม่ได้) ไม่ตั้ง session; log ไม่มีอีเมล/token", async (_n, error) => {
    medusaFetch.mockRejectedValue(error)
    const { signUpWithLine } = await load()
    await expect(signUpWithLine(input)).resolves.toEqual({ state: "error" })
    expect(establishCustomerSession).not.toHaveBeenCalled()
    const logged = JSON.stringify(vi.mocked(console.warn).mock.calls)
    expect(logged).not.toContain("a@example.com")
    expect(logged).not.toContain("pending")
  })

  it("สร้างแล้วแต่ refresh ล้ม → line_error=failed (บัญชีมีแล้ว ล็อกอินด้วย LINE ใหม่ได้)", async () => {
    medusaFetch.mockImplementation(async (path: string) => {
      if (path === "/auth/token/refresh") throw new TypeError("fetch failed")
      return { customer: { id: "cus_1" } }
    })
    const { signUpWithLine } = await load()
    await expect(signUpWithLine(input)).resolves.toEqual({ state: "redirect", redirectTo: "/th/account?line_error=failed" })
  })
})
