import { beforeEach, describe, expect, it, vi } from "vitest"

import { registerFormData, VALID_REGISTER_FIELDS } from "@lib/forms/affiliate-register.fixtures"
import {
  AFFILIATE_PAYEE_ADDRESS_INVALID_MESSAGE,
  AFFILIATE_PAYEE_INVALID_MESSAGE,
  AFFILIATE_PAYEE_TERMS_CHANGED_MESSAGE,
  AFFILIATE_RESERVED_CODE_MESSAGE,
} from "@lib/util/affiliate-register-error"
import { valueMissingMessage } from "@lib/util/field-validation"
import { MedusaApiError } from "@lib/util/medusa-api-error"

// SFUI-26i (spec 09 กฎ 94, 96, 98, 102; AC-268): server action ของ portal ตรวจ schema ก่อนเรียก Medusa แล้วคืน `fieldErrors`
// รหัสสงวน (`AFFILIATE_CODE_RESERVED`) → ใต้ช่อง `code`; error ที่ไม่รู้ช่อง → `error` ระดับฟอร์มเดิม
// SFUI-26o (กฎ 110b, AC-288): ทุกกิ่งที่คืน state มี `values` = ค่าที่กรอกยกเว้นรหัสผ่าน (state ถูก serialize ลง HTML/RSC) — login เท่านั้น
// ตั้งแต่ KYC-6b (spec 09 กฎ 110f): สมัครต้องมี JS (ไม่ progressive) จึงไม่คืน `values`; ข้อห้ามรหัสผ่านใน state ยังใช้
const medusaFetch = vi.fn()
const clientFetch = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => clientFetch(...a) } } }))
const headerValues = new Map<string, string>()
vi.mock("next/headers", () => ({
  cookies: async () => ({ set: vi.fn(), get: () => undefined, delete: vi.fn() }),
  headers: async () => ({ get: (name: string) => headerValues.get(name.toLowerCase()) ?? null }),
}))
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
  headerValues.clear()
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

describe("affiliateRegister (KYC-6b — body ใหม่ของ spec 13 กฎ 18; ต้องมี JS จึงไม่คืน values)", () => {
  const valid = VALID_REGISTER_FIELDS
  const registerBody = () => medusaFetch.mock.calls.find(([p]) => p === "/affiliate/register")?.[1] as Record<string, unknown>
  const okFetch = async (p: string) => (p.startsWith("/auth/") ? { token: "aff_tok" } : { affiliate: {} })

  it("ชื่อช่องว่างล้วน → fieldErrors.first_name ไม่เรียก Medusa", async () => {
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, registerFormData({ first_name: "   " }))
    expect(state).toEqual({ fieldErrors: { first_name: valueMissingMessage("ชื่อ") } })
    expectNoPassword(state, valid.password)
    expect(medusaFetch).not.toHaveBeenCalled()
    expect(clientFetch).not.toHaveBeenCalled()
  })

  it("สำเร็จ → body ใหม่ (ไม่มี name/email/password/terms; ค่าที่ normalize แล้ว + terms_user_agent ≤ 512) แล้ว redirect /<cc>/affiliate", async () => {
    headerValues.set("user-agent", `Mozilla/5.0 ${"x".repeat(600)}`)
    medusaFetch.mockImplementation(okFetch)
    clientFetch.mockResolvedValue({ token: "tok2" })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    await expect(affiliateRegister(null, registerFormData())).rejects.toThrow("NEXT_REDIRECT")
    expect(redirectTo).toHaveBeenCalledWith("/th/affiliate")
    const body = registerBody()
    expect(body).toEqual({
      code: "ann-01",
      account_type: "individual",
      first_name: "แอน",
      last_name: "ใจดี",
      tax_id: valid.tax_id,
      phone: "+66812345678",
      contact_email: "ann.contact@example.com",
      address: {
        address_line: "99/1 ซอยสุขุมวิท 1",
        subdistrict: "พระบรมมหาราชวัง",
        district: "พระนคร",
        province: "กรุงเทพมหานคร",
        postal_code: "10200",
        manual: false,
      },
      bank: { bank_code: "TH_KKB", account_number: "1234567890", account_name: "แอน ใจดี" },
      accept_terms_version: "2026-12-20",
      terms_user_agent: `Mozilla/5.0 ${"x".repeat(600)}`.slice(0, 512),
    })
    expect(medusaFetch.mock.calls[0]).toEqual(["/auth/affiliate/emailpass/register", { email: "ann@example.com", password: valid.password }, {}])
  })

  it("terms_ip มาจาก CF-Connecting-IP เท่านั้น — X-Forwarded-For ไม่ถูกใช้; ไม่มี header → ไม่ส่ง terms_ip/terms_user_agent", async () => {
    medusaFetch.mockImplementation(okFetch)
    clientFetch.mockResolvedValue({ token: "tok2" })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")

    headerValues.set("x-forwarded-for", "203.0.113.9")
    await expect(affiliateRegister(null, registerFormData())).rejects.toThrow("NEXT_REDIRECT")
    expect(registerBody()).not.toHaveProperty("terms_ip")
    expect(registerBody()).not.toHaveProperty("terms_user_agent")

    medusaFetch.mockClear()
    headerValues.set("cf-connecting-ip", "198.51.100.7")
    await expect(affiliateRegister(null, registerFormData())).rejects.toThrow("NEXT_REDIRECT")
    expect(registerBody().terms_ip).toBe("198.51.100.7")
  })

  it.each([
    ["ผิดรูป", "not-an-ip", undefined],
    ["หลายค่าคั่น comma", "198.51.100.7, 203.0.113.9", undefined],
    ["IPv4 เกินช่วง", "999.1.1.1", undefined],
    ["IPv6", "2001:db8::1", "2001:db8::1"],
  ])("review #922 nit 6: CF-Connecting-IP %s (%s) → ส่ง terms_ip เฉพาะค่าที่ net.isIP ของ backend รับ (ผิด = ไม่ส่ง)", async (_n, header, expected) => {
    medusaFetch.mockImplementation(okFetch)
    clientFetch.mockResolvedValue({ token: "tok2" })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    headerValues.set("cf-connecting-ip", header)
    await expect(affiliateRegister(null, registerFormData())).rejects.toThrow("NEXT_REDIRECT")
    if (expected === undefined) expect(registerBody()).not.toHaveProperty("terms_ip")
    else expect(registerBody().terms_ip).toBe(expected)
  })

  it("400 AFFILIATE_CODE_RESERVED → fieldErrors.code = ข้อความคำสงวน ไม่มี error ระดับฟอร์ม", async () => {
    medusaFetch.mockImplementation(async (p: string) => {
      if (p.startsWith("/auth/")) return { token: "aff_tok" }
      throw new MedusaApiError({ status: 400, type: "invalid_data", code: "AFFILIATE_CODE_RESERVED", message: "changed" })
    })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, registerFormData({ code: "admin" }))
    expect(state).toEqual({ fieldErrors: { code: AFFILIATE_RESERVED_CODE_MESSAGE } })
    expectNoPassword(state, valid.password)
  })

  it("400 AFFILIATE_PAYEE_ADDRESS_INVALID → fieldErrors ที่ address.subdistrict (ใต้ช่องค้นหาที่อยู่)", async () => {
    medusaFetch.mockImplementation(async (p: string) => {
      if (p.startsWith("/auth/")) return { token: "aff_tok" }
      throw new MedusaApiError({ status: 400, type: "invalid_data", code: "AFFILIATE_PAYEE_ADDRESS_INVALID", message: "x" })
    })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, registerFormData())
    expect(state).toEqual({ fieldErrors: { "address.subdistrict": AFFILIATE_PAYEE_ADDRESS_INVALID_MESSAGE } })
  })

  it("400 AFFILIATE_PAYEE_TERMS_REQUIRED (version เปลี่ยนระหว่างกรอก) → fieldErrors.terms", async () => {
    medusaFetch.mockImplementation(async (p: string) => {
      if (p.startsWith("/auth/")) return { token: "aff_tok" }
      throw new MedusaApiError({ status: 400, type: "invalid_data", code: "AFFILIATE_PAYEE_TERMS_REQUIRED", message: "x" })
    })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, registerFormData())
    expect(state).toEqual({ fieldErrors: { terms: AFFILIATE_PAYEE_TERMS_CHANGED_MESSAGE } })
  })

  it("400 AFFILIATE_PAYEE_INVALID (ไม่รู้ช่อง) → error ระดับฟอร์ม", async () => {
    medusaFetch.mockImplementation(async (p: string) => {
      if (p.startsWith("/auth/")) return { token: "aff_tok" }
      throw new MedusaApiError({ status: 400, type: "invalid_data", code: "AFFILIATE_PAYEE_INVALID", message: "Invalid payee field: phone" })
    })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, registerFormData())
    expect(state).toEqual({ error: AFFILIATE_PAYEE_INVALID_MESSAGE })
  })

  it("409 อื่นของ /affiliate/register (ไม่รู้ว่าช่องไหน) → error ระดับฟอร์มเดิม", async () => {
    medusaFetch.mockImplementation(async (p: string) => {
      if (p.startsWith("/auth/")) return { token: "aff_tok" }
      throw new MedusaApiError({ status: 409, type: "duplicate_error", message: "exists" })
    })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, registerFormData())
    expect(state).toEqual({ error: "สมัครไม่สำเร็จ รหัสแนะนำนี้อาจถูกใช้แล้ว หรืออีเมลนี้สมัครแอฟฟิลิเอตไว้แล้ว" })
    expectNoPassword(state, valid.password)
  })

  it("AC-288 (3): อีเมลมีบัญชี (IDENTITY_EXISTS + รหัสผ่านไม่ตรง) → error เดิม ไม่มีรหัสผ่าน", async () => {
    medusaFetch.mockRejectedValue(
      new MedusaApiError({ status: 401, type: "unauthorized", message: "Identity with email already exists" })
    )
    clientFetch.mockRejectedValue(Object.assign(new Error("Unauthorized"), { status: 401 }))
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    const state = await affiliateRegister(null, registerFormData())
    expect(state).toEqual({ error: "อีเมลนี้มีบัญชีอยู่แล้ว กรุณาใช้รหัสผ่านเดิม" })
    expectNoPassword(state, valid.password)
  })

  it("AC-288 (3): register identity ล้มแบบอื่น / login หลังสมัครล้ม → error เดิม ไม่มีรหัสผ่าน", async () => {
    medusaFetch.mockRejectedValue(new MedusaApiError({ status: 500, type: "unknown_error", message: "boom" }))
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    let state = await affiliateRegister(null, registerFormData())
    expect(state).toEqual({ error: "สมัครไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" })
    expectNoPassword(state, valid.password)

    medusaFetch.mockImplementation(okFetch)
    clientFetch.mockRejectedValue(Object.assign(new Error("boom"), { status: 500 }))
    state = await affiliateRegister(null, registerFormData())
    expect(state).toEqual({ error: "สมัครไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" })
    expectNoPassword(state, valid.password)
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
      affiliateRegister(null, registerFormData({ countryCode }))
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
