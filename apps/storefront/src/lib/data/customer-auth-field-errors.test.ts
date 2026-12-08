import { beforeEach, describe, expect, it, vi } from "vitest"

import { login, signup } from "./customer"

// SFUI-26b (spec 09 กฎ 96b, 98): login/signup ตรวจ schema ก่อนเรียก Medusa — ไม่ผ่าน → state มี `fieldErrors`
// (key = name ใน FormData) + ค่าที่กรอก (ค่าเริ่มต้นของช่องเมื่อ server render ผลแบบไม่มี JS — กฎ 101) และไม่เรียก Medusa

const medusaFetch = vi.fn()
const authLogin = vi.fn()
const setPendingCustomer = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn(), unstable_rethrow: vi.fn() }))
vi.mock("@lib/config", () => ({
  sdk: { auth: { login: (...a: unknown[]) => authLogin(...a) }, store: { customer: {} }, client: { fetch: vi.fn() } },
}))
vi.mock("./medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("./cookies", () => ({
  getAuthHeaders: vi.fn(async () => ({})),
  getCacheOptions: vi.fn(async () => ({})),
  getCacheTag: vi.fn(async () => ""),
  getCartId: vi.fn(async () => undefined),
  getPendingCustomer: vi.fn(async () => null),
  removeAuthToken: vi.fn(),
  removeCartId: vi.fn(),
  removePendingCustomer: vi.fn(),
  setAuthToken: vi.fn(),
  setPendingCustomer: (...a: unknown[]) => setPendingCustomer(...a),
}))
vi.mock("./cart", () => ({ addToCart: vi.fn() }))
vi.mock("./regions", () => ({ getRegion: vi.fn() }))
vi.mock("./active-cart", () => ({ restoreActiveCart: vi.fn() }))
vi.mock("@lib/util/server-cart", () => ({ buyFromPermalink: vi.fn() }))


const formData = (values: Record<string, string>) => {
  const fd = new FormData()
  for (const [k, v] of Object.entries(values)) fd.append(k, v)
  return fd
}

beforeEach(() => {
  medusaFetch.mockReset()
  authLogin.mockReset()
  setPendingCustomer.mockReset()
})

describe("signup (กฎ 94 แถว register, AC-264)", () => {
  it("ชื่อที่มีแต่ช่องว่าง → fieldErrors.first_name และไม่เรียก Medusa; คงค่าที่กรอก", async () => {
    const state = await signup(
      null,
      formData({
        first_name: "   ",
        last_name: "ใจดี",
        email: "somchai@example.com",
        phone: "0812345678",
        password: "secret-1",
      })
    )
    expect(state).toEqual({
      state: "invalid",
      fieldErrors: { first_name: "กรุณากรอกชื่อ" },
      email: "somchai@example.com",
      fields: { first_name: "   ", last_name: "ใจดี", phone: "0812345678" },
    })
    expect(medusaFetch).not.toHaveBeenCalled()
    expect(setPendingCustomer).not.toHaveBeenCalled()
    expect(authLogin).not.toHaveBeenCalled()
  })

  it("อีเมลผิดรูปแบบ → fieldErrors.email", async () => {
    const state = await signup(
      null,
      formData({ first_name: "สมชาย", last_name: "ใจดี", email: "abc", password: "secret-1" })
    )
    expect(state && "fieldErrors" in state ? state.fieldErrors : undefined).toEqual({
      email: "กรุณากรอกอีเมลให้ถูกต้อง",
    })
    expect(medusaFetch).not.toHaveBeenCalled()
  })
})

describe("signup รหัสผ่านสั้น (SFUI-29 กฎ 113e, AC-300 (2))", () => {
  it("รหัส 7 ตัว → fieldErrors.password และไม่เรียก Medusa", async () => {
    const state = await signup(
      null,
      formData({ first_name: "สมชาย", last_name: "ใจดี", email: "somchai@example.com", password: "1234567" })
    )
    expect(state && "fieldErrors" in state ? state.fieldErrors : undefined).toEqual({
      password: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร",
    })
    expect(medusaFetch).not.toHaveBeenCalled()
    expect(setPendingCustomer).not.toHaveBeenCalled()
    expect(authLogin).not.toHaveBeenCalled()
  })
})

describe("login (กฎ 94 แถว login)", () => {
  it("ช่องว่าง → fieldErrors ของ email/password และไม่เรียก Medusa", async () => {
    const state = await login(null, formData({ email: "", password: "" }))
    expect(state).toEqual({
      state: "invalid",
      fieldErrors: { email: "กรุณากรอกอีเมล", password: "กรุณากรอกรหัสผ่าน" },
      email: "",
    })
    expect(authLogin).not.toHaveBeenCalled()
  })

  it("อีเมลผิดรูปแบบ → fieldErrors.email = title ของช่อง", async () => {
    const state = await login(null, formData({ email: "abc", password: "x" }))
    expect(state && "fieldErrors" in state ? state.fieldErrors : undefined).toEqual({
      email: "กรุณากรอกอีเมลให้ถูกต้อง",
    })
    expect(authLogin).not.toHaveBeenCalled()
  })
})
