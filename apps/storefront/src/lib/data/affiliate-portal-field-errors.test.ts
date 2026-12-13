import { beforeEach, describe, expect, it, vi } from "vitest"

import { AFFILIATE_RESERVED_CODE_MESSAGE } from "@lib/util/affiliate-register-error"
import { valueMissingMessage } from "@lib/util/field-validation"
import { MedusaApiError } from "@lib/util/medusa-api-error"

// SFUI-26i (spec 09 กฎ 94, 96, 98, 102; AC-268): server action ของ portal ตรวจ schema ก่อนเรียก Medusa แล้วคืน `fieldErrors`
// รหัสสงวน (`AFFILIATE_CODE_RESERVED`) → ใต้ช่อง `code`; error ที่ไม่รู้ช่อง → `error` ระดับฟอร์มเดิม
// SFUI-26o (กฎ 110b, AC-288): ทุกกิ่งที่คืน state มี `values` = ค่าที่กรอกยกเว้นรหัสผ่าน (state ถูก serialize ลง HTML/RSC)
const medusaFetch = vi.fn()
const clientFetch = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => clientFetch(...a) } } }))
vi.mock("next/headers", () => ({ cookies: async () => ({ set: vi.fn(), get: () => undefined, delete: vi.fn() }) }))
const redirectTo = vi.fn()
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    redirectTo(url)
    throw Object.assign(new Error("NEXT_REDIRECT"), { url })
  },
}))

const form = (values: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries({ countryCode: "th", ...values })) f.set(k, v)
  return f
}

beforeEach(() => {
  medusaFetch.mockReset()
  clientFetch.mockReset()
  redirectTo.mockReset()
})

/** AC-288 (3): state ไม่มีรหัสผ่านที่ส่งและไม่มี key `password` (ยกเว้นใน `fieldErrors` ที่เป็นข้อความ error ของช่อง) */
const expectNoPassword = (state: unknown, password: string) => {
  const json = JSON.stringify(state)
  expect(json.includes(password), "state มีค่ารหัสผ่าน").toBe(false)
  const { fieldErrors: _fieldErrors, ...rest } = (state ?? {}) as Record<string, unknown>
  expect(JSON.stringify(rest).includes('"password"'), "state มี key password").toBe(false)
}

describe("affiliateLogin (กฎ 94 แถว 26i login)", () => {
  it("ช่องว่าง → fieldErrors ใต้สองช่อง ไม่เรียก Medusa", async () => {
    const { affiliateLogin } = await import("@lib/data/affiliate-portal")
    expect(await affiliateLogin(null, form({ email: "", password: "" }))).toEqual({
      fieldErrors: { email: valueMissingMessage("อีเมล"), password: valueMissingMessage("รหัสผ่าน") },
      values: { email: "" },
    })
    expect(clientFetch).not.toHaveBeenCalled()
  })

  it("401 → error ระดับฟอร์มเดิม ไม่มี fieldErrors", async () => {
    clientFetch.mockRejectedValue(Object.assign(new Error("Unauthorized"), { status: 401 }))
    const { affiliateLogin } = await import("@lib/data/affiliate-portal")
    const state = await affiliateLogin(null, form({ email: "ann@example.com", password: "pw-401-secret" }))
    expect(state).toEqual({ error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง", values: { email: "ann@example.com" } })
    expectNoPassword(state, "pw-401-secret")
  })

  it("AC-288 (1): อีเมลรูปแบบผิด → fieldErrors.email + values.email ไม่มีรหัสผ่าน ไม่เรียก Medusa", async () => {
    const { affiliateLogin } = await import("@lib/data/affiliate-portal")
    const state = await affiliateLogin(null, form({ email: "ann-at-example", password: "pw-format-secret" }))
    expect(state).toEqual({ fieldErrors: { email: expect.any(String) }, values: { email: "ann-at-example" } })
    expectNoPassword(state, "pw-format-secret")
    expect(clientFetch).not.toHaveBeenCalled()
  })

  it("AC-288 (3): identity ไม่มี affiliate (/affiliate/me 401) → error เดิม + values ไม่มีรหัสผ่าน", async () => {
    clientFetch.mockImplementation(async (p: string) => {
      if (p.startsWith("/auth/")) return { token: "tok" }
      throw Object.assign(new Error("Unauthorized"), { status: 401 })
    })
    const { affiliateLogin } = await import("@lib/data/affiliate-portal")
    const state = await affiliateLogin(null, form({ email: "ann@example.com", password: "pw-me-secret" }))
    expect(state).toEqual({
      error: "อีเมลนี้ยังไม่ได้สมัครแอฟฟิลิเอต กรุณาสมัครด้วยรหัสผ่านเดิม",
      values: { email: "ann@example.com" },
    })
    expectNoPassword(state, "pw-me-secret")
  })

  it("AC-288 (3): สำเร็จ → redirect ไป /<cc>/affiliate (เดิม)", async () => {
    clientFetch.mockImplementation(async (p: string) => (p.startsWith("/auth/") ? { token: "tok" } : { affiliate: {} }))
    const { affiliateLogin } = await import("@lib/data/affiliate-portal")
    await expect(affiliateLogin(null, form({ email: "ann@example.com", password: "pw" }))).rejects.toThrow("NEXT_REDIRECT")
    expect(redirectTo).toHaveBeenCalledWith("/th/affiliate")
  })

  // LINE-8b: หน้า LINE ของ portal `intent=link` โดยไม่มี session → login แล้วกลับมาเชื่อมต่อ; `return_to` อื่น (allow-list) → /<cc>/affiliate เดิม
  it("LINE-8b: return_to = หน้า LINE ของ portal intent=link → redirect กลับไปเชื่อม; ค่าอื่น → /<cc>/affiliate", async () => {
    clientFetch.mockImplementation(async (p: string) => (p.startsWith("/auth/") ? { token: "tok" } : { affiliate: {} }))
    const { affiliateLogin } = await import("@lib/data/affiliate-portal")
    await expect(
      affiliateLogin(null, form({ email: "ann@example.com", password: "pw", return_to: "/th/affiliate/line?intent=link" }))
    ).rejects.toThrow("NEXT_REDIRECT")
    expect(redirectTo).toHaveBeenLastCalledWith("/th/affiliate/line?intent=link")
    for (const bad of ["//evil.example", "/th/affiliate/line?intent=login", "/th/account"]) {
      await expect(affiliateLogin(null, form({ email: "ann@example.com", password: "pw", return_to: bad }))).rejects.toThrow(
        "NEXT_REDIRECT"
      )
      expect(redirectTo).toHaveBeenLastCalledWith("/th/affiliate")
    }
  })
})

describe("affiliateRegister (กฎ 94 แถว 26i สมัคร)", () => {
  const valid = { name: "แอน", code: "ann-01", email: "ann@example.com", password: "pw" }

  it("ชื่อช่องว่างล้วน → fieldErrors.name ไม่เรียก Medusa", async () => {
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, form({ ...valid, name: "   " }))
    expect(state).toEqual({
      fieldErrors: { name: valueMissingMessage("ชื่อ") },
      values: { name: "   ", code: valid.code, email: valid.email },
    })
    expectNoPassword(state, valid.password)
    expect(medusaFetch).not.toHaveBeenCalled()
    expect(clientFetch).not.toHaveBeenCalled()
  })

  it("400 AFFILIATE_CODE_RESERVED → fieldErrors.code = ข้อความคำสงวน ไม่มี error ระดับฟอร์ม", async () => {
    medusaFetch.mockImplementation(async (p: string) => {
      if (p.startsWith("/auth/")) return { token: "aff_tok" }
      throw new MedusaApiError({ status: 400, type: "invalid_data", code: "AFFILIATE_CODE_RESERVED", message: "changed" })
    })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, form({ ...valid, code: "admin" }))
    expect(state).toEqual({
      fieldErrors: { code: AFFILIATE_RESERVED_CODE_MESSAGE },
      values: { name: valid.name, code: "admin", email: valid.email },
    })
    expectNoPassword(state, valid.password)
  })

  it("409 อื่นของ /affiliate/register (ไม่รู้ว่าช่องไหน) → error ระดับฟอร์มเดิม", async () => {
    medusaFetch.mockImplementation(async (p: string) => {
      if (p.startsWith("/auth/")) return { token: "aff_tok" }
      throw new MedusaApiError({ status: 409, type: "duplicate_error", message: "exists" })
    })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, form(valid))
    expect(state).toEqual({
      error: "สมัครไม่สำเร็จ รหัสแนะนำนี้อาจถูกใช้แล้ว หรืออีเมลนี้สมัครแอฟฟิลิเอตไว้แล้ว",
      values: { name: valid.name, code: valid.code, email: valid.email },
    })
    expectNoPassword(state, valid.password)
  })

  it("AC-288 (2): อีเมลมีบัญชี (IDENTITY_EXISTS + รหัสผ่านไม่ตรง) → error เดิม + values ไม่มีรหัสผ่าน", async () => {
    medusaFetch.mockRejectedValue(
      new MedusaApiError({ status: 401, type: "unauthorized", message: "Identity with email already exists" })
    )
    clientFetch.mockRejectedValue(Object.assign(new Error("Unauthorized"), { status: 401 }))
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, form(valid))
    expect(state).toEqual({
      error: "อีเมลนี้มีบัญชีอยู่แล้ว กรุณาใช้รหัสผ่านเดิม",
      values: { name: valid.name, code: valid.code, email: valid.email },
    })
    expectNoPassword(state, valid.password)
  })

  it("AC-288 (3): register identity ล้มแบบอื่น → error เดิม + values ไม่มีรหัสผ่าน", async () => {
    medusaFetch.mockRejectedValue(new MedusaApiError({ status: 500, type: "unknown_error", message: "boom" }))
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, form(valid))
    expect(state).toEqual({
      error: "สมัครไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
      values: { name: valid.name, code: valid.code, email: valid.email },
    })
    expectNoPassword(state, valid.password)
  })

  it("AC-288 (3): login หลังสมัครล้ม → error เดิม + values ไม่มีรหัสผ่าน", async () => {
    medusaFetch.mockImplementation(async (p: string) => (p.startsWith("/auth/") ? { token: "aff_tok" } : { affiliate: {} }))
    clientFetch.mockRejectedValue(Object.assign(new Error("boom"), { status: 500 }))
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, form(valid))
    expect(state).toEqual({
      error: "สมัครไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
      values: { name: valid.name, code: valid.code, email: valid.email },
    })
    expectNoPassword(state, valid.password)
  })

  it("AC-288 (3): สำเร็จ → redirect ไป /<cc>/affiliate (เดิม)", async () => {
    medusaFetch.mockImplementation(async (p: string) => (p.startsWith("/auth/") ? { token: "aff_tok" } : { affiliate: {} }))
    clientFetch.mockResolvedValue({ token: "tok2" })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    await expect(affiliateRegister(null, form(valid))).rejects.toThrow("NEXT_REDIRECT")
    expect(redirectTo).toHaveBeenCalledWith("/th/affiliate")
  })
})

// review #755 (open redirect): `countryCode` จาก FormData ต้องเป็นรหัสประเทศ 2 ตัว ไม่งั้น path ไม่มีประเทศ (middleware เลือกประเทศหลักของร้าน)
// — redirect ไป path ภายในเท่านั้น
describe("redirect หลังสำเร็จใช้ countryCode ที่ตรวจแล้ว", () => {
  const BAD = ["/evil.com", "//x", "th/../..", "TH", "", "thx"]

  it.each(BAD)("affiliateLogin countryCode = %j → /affiliate (ไม่มีประเทศ)", async (countryCode) => {
    clientFetch.mockImplementation(async (p: string) => (p.startsWith("/auth/") ? { token: "tok" } : { affiliate: {} }))
    const { affiliateLogin } = await import("@lib/data/affiliate-portal")
    await expect(affiliateLogin(null, form({ email: "ann@example.com", password: "pw", countryCode }))).rejects.toThrow(
      "NEXT_REDIRECT"
    )
    expect(redirectTo).toHaveBeenCalledWith("/affiliate")
  })

  it.each(BAD)("affiliateRegister countryCode = %j → /affiliate (ไม่มีประเทศ)", async (countryCode) => {
    medusaFetch.mockImplementation(async (p: string) => (p.startsWith("/auth/") ? { token: "aff_tok" } : { affiliate: {} }))
    clientFetch.mockResolvedValue({ token: "tok2" })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    await expect(
      affiliateRegister(null, form({ name: "แอน", code: "ann-01", email: "ann@example.com", password: "pw", countryCode }))
    ).rejects.toThrow("NEXT_REDIRECT")
    expect(redirectTo).toHaveBeenCalledWith("/affiliate")
  })

  it("affiliateLogout countryCode = \"//evil.com\" → /affiliate (ไม่มีประเทศ)/login", async () => {
    const { affiliateLogout } = await import("@lib/data/affiliate-portal")
    const f = new FormData()
    f.set("countryCode", "//evil.com")
    await expect(affiliateLogout(f)).rejects.toThrow("NEXT_REDIRECT")
    expect(redirectTo).toHaveBeenCalledWith("/affiliate/login")
  })
})
