import { FAKE_TAX_ID, lineRegisterFormData, registerFormData } from "@lib/forms/affiliate-register.fixtures"
import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  AFFILIATE_EMAIL_EXISTS_MESSAGE,
  AFFILIATE_PAYEE_ADDRESS_INVALID_MESSAGE,
  AFFILIATE_PAYEE_INVALID_MESSAGE,
  AFFILIATE_PAYEE_TERMS_CHANGED_MESSAGE,
  AFFILIATE_RESERVED_CODE_MESSAGE,
} from "@lib/util/affiliate-register-error"
import { LINE_EMAIL_ERROR_MESSAGES } from "@lib/util/line-login-messages"
import { MedusaApiError } from "@lib/util/medusa-api-error"

// LINE-8a (spec 11 กฎ 12c–12e, 13a–13c, 14, 20; spec 05 กฎ 12–13): portal ด้วย LINE — แลก id_token ที่ `/auth/affiliate/line`,
// LINE ยังไม่มี affiliate → `_line_affiliate_pending` แล้วไป `affiliate/line/complete` (ชื่อ + รหัสแนะนำ; ไม่มีอีเมล = OTP ก่อน);
// อีเมลซ้ำ (code `LINE_EMAIL_ACCOUNT_EXISTS` หรือ unique ของ model ที่ไม่มี code — review #816) → หน้า login ของ portal `line_error=email_exists`
const medusaFetch = vi.fn()
const clientFetch = vi.fn()
const cookieSet = vi.fn()
const cookieDelete = vi.fn()
const setPending = vi.fn()
const getPending = vi.fn()
const removePending = vi.fn()
const redirectTo = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => clientFetch(...a) } } }))
vi.mock("next/headers", () => ({
  cookies: async () => ({ set: cookieSet, get: () => undefined, delete: cookieDelete }),
  headers: async () => ({ get: () => null }),
}))
vi.mock("@lib/data/cookies", () => ({
  setLinePendingToken: (...a: unknown[]) => setPending(...a),
  getLinePendingToken: (...a: unknown[]) => getPending(...a),
  removeLinePendingToken: (...a: unknown[]) => removePending(...a),
}))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    redirectTo(url)
    throw Object.assign(new Error("NEXT_REDIRECT"), { url })
  },
}))

const apiError = (over: Partial<{ status: number; type: string | null; code: string | null; message: string }> = {}) =>
  new MedusaApiError({ status: 400, type: "invalid_data", code: null, message: "x", ...over })

const form = (values: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries({ country_code: "th", ...values })) f.set(k, v)
  return f
}

const redirected = async (promise: Promise<unknown>) => {
  await expect(promise).rejects.toThrow("NEXT_REDIRECT")
  return redirectTo.mock.calls.at(-1)?.[0]
}

/** ตั้ง `_affiliate_jwt` ด้วย token นี้ */
const sessionSetTo = (token: string) =>
  cookieSet.mock.calls.some(([name, value]) => name === "_affiliate_jwt" && value === token)

beforeEach(() => {
  for (const fn of [medusaFetch, clientFetch, cookieSet, cookieDelete, setPending, getPending, removePending, redirectTo]) {
    fn.mockReset()
  }
  vi.spyOn(console, "warn").mockImplementation(() => {})
})

describe("loginAffiliateWithLine (กฎ 12c, 13a–13c)", () => {
  const input = { idToken: "mock.token", countryCode: "th", path: [] as string[], returnTo: null }
  const run = async (extra: Record<string, unknown> = {}) => {
    const { loginAffiliateWithLine } = await import("@lib/data/affiliate-portal")
    return loginAffiliateWithLine({ ...input, ...extra } as Parameters<typeof loginAffiliateWithLine>[0])
  }

  it("affiliate ที่ผูกแล้ว → `_affiliate_jwt` + ปลายทาง path ของ portal; ไม่แตะ session customer", async () => {
    medusaFetch.mockResolvedValue({ token: "tok" })
    clientFetch.mockResolvedValue({ affiliate: { id: "aff_1" } })
    await expect(run({ path: ["programs"] })).resolves.toEqual({ state: "success", redirectTo: "/th/affiliate/programs" })
    expect(medusaFetch).toHaveBeenCalledWith("/auth/affiliate/line", { id_token: "mock.token" }, {})
    expect(clientFetch.mock.calls[0][0]).toBe("/affiliate/me")
    expect(clientFetch.mock.calls[0][1].headers).toEqual({ authorization: "Bearer tok" })
    expect(sessionSetTo("tok")).toBe(true)
    expect(cookieSet.mock.calls.some(([name]) => name === "_medusa_jwt")).toBe(false)
  })

  it("qa #819 D1: login สำเร็จ → ลบ pending ของ affiliate (สมัครค้างของคนก่อนบนเครื่องเดียวกัน)", async () => {
    medusaFetch.mockResolvedValue({ token: "tok" })
    clientFetch.mockResolvedValue({ affiliate: { id: "aff_1" } })
    await run()
    expect(removePending).toHaveBeenCalledWith("affiliate")
  })

  it("ไม่มี path → return_to; ค่าไม่ปลอดภัย/หน้า LINE ของ portal → /<cc>/affiliate", async () => {
    medusaFetch.mockResolvedValue({ token: "tok" })
    clientFetch.mockResolvedValue({ affiliate: { id: "aff_1" } })
    await expect(run({ returnTo: "/th/affiliate/payouts" })).resolves.toEqual({
      state: "success",
      redirectTo: "/th/affiliate/payouts",
    })
    await expect(run({ returnTo: "//evil.example" })).resolves.toEqual({ state: "success", redirectTo: "/th/affiliate" })
    await expect(run({ path: ["line"] })).resolves.toEqual({ state: "success", redirectTo: "/th/affiliate" })
  })

  it("กฎ 15: friend_flag ส่งเฉพาะ boolean", async () => {
    medusaFetch.mockResolvedValue({ token: "tok" })
    clientFetch.mockResolvedValue({ affiliate: { id: "aff_1" } })
    await run({ friendFlag: true })
    expect(medusaFetch).toHaveBeenLastCalledWith("/auth/affiliate/line", { id_token: "mock.token", friend_flag: true }, {})
    await run({ friendFlag: "yes" })
    expect(medusaFetch).toHaveBeenLastCalledWith("/auth/affiliate/line", { id_token: "mock.token" }, {})
  })

  it("กฎ 13a/13c: LINE ยังไม่มี affiliate (401 ที่ /affiliate/me) → ล้าง `_affiliate_jwt`, token ลง pending ของ affiliate → affiliate/line/complete", async () => {
    medusaFetch.mockResolvedValue({ token: "tok" })
    clientFetch.mockRejectedValue(Object.assign(new Error("Unauthorized"), { status: 401 }))
    await expect(run()).resolves.toEqual({ state: "redirect", redirectTo: "/th/affiliate/line/complete" })
    expect(cookieDelete).toHaveBeenCalledWith("_affiliate_jwt")
    expect(setPending).toHaveBeenCalledWith("tok", "affiliate")
    expect(sessionSetTo("tok")).toBe(false)
    // return_to ที่ไม่ใช่ค่าเริ่มต้นติดไปกับหน้าสมัคร
    await expect(run({ returnTo: "/th/affiliate/payouts" })).resolves.toEqual({
      state: "redirect",
      redirectTo: "/th/affiliate/line/complete?return_to=%2Fth%2Faffiliate%2Fpayouts",
    })
  })

  it("verify ปฏิเสธ → failed; provider ถือ lock ไม่ได้ (LINE_AUTH_BUSY) → busy; id_token ว่าง → failed ไม่เรียก backend", async () => {
    medusaFetch.mockRejectedValueOnce(apiError({ status: 401, type: "unauthorized", message: "Authentication failed" }))
    await expect(run()).resolves.toEqual({ state: "error", reason: "failed" })
    medusaFetch.mockRejectedValueOnce(
      apiError({ status: 401, type: "unauthorized", message: "LINE authentication is busy, please try again" })
    )
    await expect(run()).resolves.toEqual({ state: "error", reason: "busy" })
    medusaFetch.mockClear()
    await expect(run({ idToken: "" })).resolves.toEqual({ state: "error", reason: "failed" })
    expect(medusaFetch).not.toHaveBeenCalled()
  })

  it("/affiliate/me ตอบ 5xx → failed ไม่ตั้ง session", async () => {
    medusaFetch.mockResolvedValue({ token: "tok" })
    clientFetch.mockRejectedValue(Object.assign(new Error("boom"), { status: 500 }))
    await expect(run()).resolves.toEqual({ state: "error", reason: "failed" })
    expect(cookieSet).not.toHaveBeenCalled()
  })
})

describe("registerAffiliateWithLine (กฎ 13c, 14, 20; spec 05 กฎ 13; KYC-6b1 body ใหม่ของ spec 13 กฎ 18)", () => {
  const run = async (overrides: Record<string, string | null> = { code: "ann-line" }) => {
    const { registerAffiliateWithLine } = await import("@lib/data/affiliate-portal")
    return registerAffiliateWithLine(null, lineRegisterFormData(overrides))
  }

  beforeEach(() => getPending.mockResolvedValue("pending-tok"))

  it("สำเร็จ → /affiliate/register body ใหม่ (ไม่มี name/อีเมล/รหัสผ่าน, ค่า normalize แล้ว) → refresh → `_affiliate_jwt` → ลบ pending → { registered } (KYC-6c1 อัปเอกสารต่อ)", async () => {
    medusaFetch.mockResolvedValueOnce({ affiliate: { id: "aff_1" } }).mockResolvedValueOnce({ token: "fresh" })
    expect(await run()).toEqual({ registered: true })
    expect(redirectTo).not.toHaveBeenCalled()
    expect(getPending).toHaveBeenCalledWith("affiliate")
    expect(medusaFetch).toHaveBeenNthCalledWith(
      1,
      "/affiliate/register",
      {
        code: "ann-line",
        account_type: "individual",
        first_name: "แอน",
        last_name: "ใจดี",
        tax_id: FAKE_TAX_ID,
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
      },
      { authorization: "Bearer pending-tok" }
    )
    expect(medusaFetch).toHaveBeenNthCalledWith(2, "/auth/token/refresh", undefined, { authorization: "Bearer pending-tok" })
    expect(sessionSetTo("fresh")).toBe(true)
    expect(removePending).toHaveBeenCalledWith("affiliate")
  })

  it("schema ไม่ผ่าน (รหัสผิดรูป, ชื่อว่าง, ไม่ติ๊กข้อตกลง) → fieldErrors ไม่เรียก backend; FormData `name` เดิมถูกละ", async () => {
    const state = await run({ code: "A B", first_name: "", terms: null, name: "แอน LINE" })
    expect(Object.keys(state?.fieldErrors ?? {}).sort()).toEqual(["code", "first_name", "terms"])
    expect(state).not.toHaveProperty("values")
    expect(medusaFetch).not.toHaveBeenCalled()
  })

  it("รหัสคำสงวน → ใต้ช่อง code ข้อความเดิม (spec 05 กฎ 45)", async () => {
    medusaFetch.mockRejectedValueOnce(apiError({ code: "AFFILIATE_CODE_RESERVED" }))
    expect(await run({ code: "admin" })).toEqual({ fieldErrors: { code: AFFILIATE_RESERVED_CODE_MESSAGE } })
  })

  it("ที่อยู่ไม่ตรง dataset / version ข้อตกลงเปลี่ยน / ข้อมูลผู้รับเงินผิด → ช่องเดียวกับหน้าสมัคร (affiliatePayeeError)", async () => {
    medusaFetch.mockRejectedValueOnce(apiError({ code: "AFFILIATE_PAYEE_ADDRESS_INVALID" }))
    expect(await run()).toEqual({ fieldErrors: { "address.subdistrict": AFFILIATE_PAYEE_ADDRESS_INVALID_MESSAGE } })
    medusaFetch.mockRejectedValueOnce(apiError({ code: "AFFILIATE_PAYEE_TERMS_REQUIRED" }))
    expect(await run()).toEqual({ fieldErrors: { terms: AFFILIATE_PAYEE_TERMS_CHANGED_MESSAGE } })
    medusaFetch.mockRejectedValueOnce(apiError({ code: "AFFILIATE_PAYEE_INVALID" }))
    expect(await run()).toEqual({ error: AFFILIATE_PAYEE_INVALID_MESSAGE })
    expect(redirectTo).not.toHaveBeenCalled()
  })

  it.each([
    ["LINE_EMAIL_ACCOUNT_EXISTS", apiError({ code: "LINE_EMAIL_ACCOUNT_EXISTS" })],
    ["unique ของ model ไม่มี code (review #816)", apiError({ message: "Affiliate with email: a@x.com, already exists." })],
  ])("อีเมลซ้ำ (%s) → ลบ pending → หน้า login ของ portal line_error=email_exists", async (_name, error) => {
    medusaFetch.mockRejectedValueOnce(error)
    expect(await redirected(run())).toBe("/th/affiliate/login?line_error=email_exists")
    expect(removePending).toHaveBeenCalledWith("affiliate")
    expect(cookieSet).not.toHaveBeenCalled()
  })

  it("รหัสแนะนำซ้ำ (unique ของ code ไม่มี code) → ไม่ใช่อีเมลซ้ำ: error ระดับฟอร์ม", async () => {
    medusaFetch.mockRejectedValueOnce(apiError({ message: "Affiliate with code: ann-line, already exists." }))
    const state = await run()
    expect(redirectTo).not.toHaveBeenCalled()
    expect(state?.error).toBeTruthy()
    expect(state?.error).not.toBe(AFFILIATE_EMAIL_EXISTS_MESSAGE)
  })

  it("LINE_EMAIL_NOT_VERIFIED → ข้อความไทยของ code", async () => {
    medusaFetch.mockRejectedValueOnce(apiError({ code: "LINE_EMAIL_NOT_VERIFIED" }))
    expect((await run())?.error).toBe(LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_NOT_VERIFIED)
  })

  it("ไม่มี pending หรือ token หมดอายุ (401) → หน้า login ของ portal line_error=expired", async () => {
    getPending.mockResolvedValueOnce(undefined)
    expect(await redirected(run())).toBe("/th/affiliate/login?line_error=expired")
    medusaFetch.mockRejectedValueOnce(apiError({ status: 401, type: "unauthorized" }))
    expect(await redirected(run())).toBe("/th/affiliate/login?line_error=expired")
  })
})

describe("ขอ/ยืนยัน OTP ของ portal (กฎ 7, 16 — route ของ LINE-4)", () => {
  beforeEach(() => getPending.mockResolvedValue("pending-tok"))

  it("ขอรหัส → /affiliate/line-email/request ด้วย token pending ของ affiliate; LIMIT → ช่องอีเมล", async () => {
    const { requestAffiliateLineEmailCode } = await import("@lib/data/affiliate-portal")
    medusaFetch.mockResolvedValueOnce({ requested: true })
    expect(await requestAffiliateLineEmailCode(null, form({ email: " Ann@Example.COM " }))).toEqual({
      state: "code_sent",
      email: "ann@example.com",
    })
    expect(medusaFetch).toHaveBeenCalledWith(
      "/affiliate/line-email/request",
      { email: "ann@example.com" },
      { authorization: "Bearer pending-tok" }
    )
    medusaFetch.mockRejectedValueOnce(apiError({ code: "LINE_EMAIL_VERIFICATION_LIMIT" }))
    expect(await requestAffiliateLineEmailCode(null, form({ email: "ann@example.com" }))).toEqual({
      state: "invalid",
      fieldErrors: { email: LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_VERIFICATION_LIMIT },
      email: "ann@example.com",
    })
  })

  it("ยืนยันรหัสสำเร็จ → refresh token (อีเมลที่ยืนยันอยู่ใน token ใหม่) → pending ใหม่ → กลับหน้า complete (ขั้นชื่อ + รหัสแนะนำ)", async () => {
    const { confirmAffiliateLineEmailCode } = await import("@lib/data/affiliate-portal")
    medusaFetch.mockResolvedValueOnce({ email: "ann@example.com" }).mockResolvedValueOnce({ token: "fresh" })
    expect(await redirected(confirmAffiliateLineEmailCode(null, form({ code: "123 456" })))).toBe("/th/affiliate/line/complete")
    expect(medusaFetch).toHaveBeenNthCalledWith(
      1,
      "/affiliate/line-email/confirm",
      { code: "123456" },
      { authorization: "Bearer pending-tok" }
    )
    expect(setPending).toHaveBeenCalledWith("fresh", "affiliate")
  })

  it("รหัสผิด → ช่องรหัส; LINE_LINK_BUSY → ระดับฟอร์ม; 401 → expired", async () => {
    const { confirmAffiliateLineEmailCode } = await import("@lib/data/affiliate-portal")
    medusaFetch.mockRejectedValueOnce(apiError({ code: "LINE_EMAIL_VERIFICATION_INVALID" }))
    expect(await confirmAffiliateLineEmailCode(null, form({ code: "000000" }))).toEqual({
      state: "invalid",
      fieldErrors: { code: LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_VERIFICATION_INVALID },
    })
    medusaFetch.mockRejectedValueOnce(apiError({ code: "LINE_LINK_BUSY" }))
    expect(await confirmAffiliateLineEmailCode(null, form({ code: "000000" }))).toEqual({
      state: "error",
      error: LINE_EMAIL_ERROR_MESSAGES.LINE_LINK_BUSY,
    })
    medusaFetch.mockRejectedValueOnce(apiError({ status: 401, type: "unauthorized" }))
    expect(await redirected(confirmAffiliateLineEmailCode(null, form({ code: "000000" })))).toBe(
      "/th/affiliate/login?line_error=expired"
    )
    expect(removePending).toHaveBeenCalledWith("affiliate")
  })
})

describe("affiliateRegister (emailpass) — อีเมลชน affiliate ที่สมัครด้วย LINE (review #816 กรณีกลับกัน)", () => {
  it("400 invalid_data ไม่มี code 'Affiliate with email: …' → ข้อความอีเมลมีบัญชีแล้ว", async () => {
    medusaFetch.mockResolvedValueOnce({ token: "tok" })
    medusaFetch.mockRejectedValueOnce(apiError({ message: "Affiliate with email: a@x.com, already exists." }))
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    // KYC-6b: ฟอร์มสมัครแบบใหม่ (spec 13 กฎ 18) — ต้องมี JS จึงไม่คืน values
    expect(await affiliateRegister(null, registerFormData({ email: "a@x.com" }))).toEqual({ error: AFFILIATE_EMAIL_EXISTS_MESSAGE })
  })
})

describe("qa #819 D1: session ของ portal ทางอื่นก็ลบ pending ของ affiliate", () => {
  it("login ด้วยอีเมล/รหัสผ่านสำเร็จ → ลบ pending", async () => {
    clientFetch.mockResolvedValueOnce({ token: "tok" }).mockResolvedValueOnce({ affiliate: { id: "aff_1" } })
    const { affiliateLogin } = await import("@lib/data/affiliate-portal")
    const f = new FormData()
    for (const [k, v] of Object.entries({ countryCode: "th", email: "a@x.com", password: "pw" })) f.set(k, v)
    await expect(affiliateLogin(null, f)).rejects.toThrow("NEXT_REDIRECT")
    expect(sessionSetTo("tok")).toBe(true)
    expect(removePending).toHaveBeenCalledWith("affiliate")
  })

  it("ออกจากระบบ → ลบ `_affiliate_jwt` และ pending", async () => {
    const { affiliateLogout } = await import("@lib/data/affiliate-portal")
    const f = new FormData()
    f.set("countryCode", "th")
    await expect(affiliateLogout(f)).rejects.toThrow("NEXT_REDIRECT")
    expect(cookieDelete).toHaveBeenCalledWith("_affiliate_jwt")
    expect(removePending).toHaveBeenCalledWith("affiliate")
  })
})
