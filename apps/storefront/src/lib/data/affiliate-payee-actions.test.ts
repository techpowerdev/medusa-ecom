import { beforeEach, describe, expect, it, vi } from "vitest"

import { registerFormData, VALID_REGISTER_FIELDS } from "@lib/forms/affiliate-register.fixtures"
import { MedusaApiError } from "@lib/util/medusa-api-error"

// KYC-6c1 (spec 13 กฎ 6, 11, 16, 20; ADR-052 D2): server action ของหน้าโปรไฟล์ (แก้ข้อมูลผู้รับเงิน + อัปเอกสารทีละไฟล์)
// และขั้นอัปโหลดหลังสมัคร (สมัคร → session → อัปเอกสาร → ปิดขั้นด้วย finishAffiliateRegistration)
const medusaFetch = vi.fn()
const clientFetch = vi.fn()
const refresh = vi.fn()
const cookieSet = vi.fn()
const cookieDelete = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => clientFetch(...a) } } }))
vi.mock("next/cache", () => ({ refresh: () => refresh() }))
vi.mock("next/headers", () => ({
  cookies: async () => ({
    set: (...a: unknown[]) => cookieSet(...a),
    get: (name: string) => (name === "_affiliate_jwt" ? { value: "aff_session" } : undefined),
    delete: (...a: unknown[]) => cookieDelete(...a),
  }),
  headers: async () => ({ get: () => null }),
}))
vi.mock("@lib/data/cookies", () => ({
  getAffiliateAuthHeaders: async () => ({ authorization: "Bearer aff_session" }),
  getLinePendingToken: async () => "line_tok",
  removeLinePendingToken: async () => {},
  setLinePendingToken: async () => {},
}))
const redirectTo = vi.fn()
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    redirectTo(url)
    throw Object.assign(new Error("NEXT_REDIRECT"), { url })
  },
}))

beforeEach(() => {
  for (const fn of [medusaFetch, clientFetch, refresh, cookieSet, cookieDelete, redirectTo]) fn.mockReset()
})

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
const uploadForm = (file: File, kind = "id_card") => {
  const f = new FormData()
  f.set("kind", kind)
  f.set("file", file)
  return f
}
const png = () => new File([PNG], "บัตร.png", { type: "image/png" })

describe("uploadAffiliatePayeeDocument (กฎ 6; ADR-052 D2 — ทีละไฟล์, base64 ล้วน)", () => {
  it("ส่ง { content_base64 } เป็น base64 ล้วน (ไม่ใช่ data URL) ไป route ของ kind ด้วย token ของ session แล้ว refresh หน้า", async () => {
    medusaFetch.mockResolvedValue({ document: { kind: "id_card", mime: "image/png", uploaded_at: "2026-12-20T03:00:00.000Z" } })
    const { uploadAffiliatePayeeDocument } = await import("@lib/data/affiliate-portal")
    const state = await uploadAffiliatePayeeDocument(null, uploadForm(png()))
    expect(state).toEqual({ uploaded: { kind: "id_card", uploaded_at: "2026-12-20T03:00:00.000Z" } })
    const [path, body, headers] = medusaFetch.mock.calls[0]
    expect(path).toBe("/affiliate/me/payee/documents/id_card")
    expect(body).toEqual({ content_base64: Buffer.from(PNG).toString("base64") })
    expect((body as { content_base64: string }).content_base64.startsWith("data:")).toBe(false)
    expect(headers).toEqual({ authorization: "Bearer aff_session" })
    expect(refresh).toHaveBeenCalled()
  })

  it("GIF → error ใต้ช่องไฟล์ ไม่เรียก backend", async () => {
    const { uploadAffiliatePayeeDocument } = await import("@lib/data/affiliate-portal")
    const state = await uploadAffiliatePayeeDocument(null, uploadForm(new File([PNG], "a.gif", { type: "image/gif" })))
    expect(state).toEqual({ fieldErrors: { file: expect.stringContaining("JPG, PNG หรือ PDF") } })
    expect(medusaFetch).not.toHaveBeenCalled()
  })

  it.each([
    [400, "AFFILIATE_PAYEE_DOCUMENT_INVALID", { fieldErrors: { file: expect.stringMatching(/[ก-๙]/) } }],
    [400, "AFFILIATE_PAYEE_INVALID", { error: expect.stringContaining("บันทึกข้อมูลผู้รับเงิน") }],
    [409, "AFFILIATE_PAYEE_LOCKED", { error: expect.stringContaining("คำขอถอน") }],
    [403, null, { error: expect.stringMatching(/[ก-๙]/) }],
    [500, null, { error: expect.stringMatching(/[ก-๙]/) }],
  ])("backend %s %s → ข้อความไทย ไม่ refresh", async (status, code, expected) => {
    medusaFetch.mockRejectedValue(new MedusaApiError({ status, type: "invalid_data", code, message: "x" }))
    const { uploadAffiliatePayeeDocument } = await import("@lib/data/affiliate-portal")
    expect(await uploadAffiliatePayeeDocument(null, uploadForm(png()))).toEqual(expected)
    expect(refresh).not.toHaveBeenCalled()
  })
})

const PORTAL_PAYEE = {
  payee: {
    account_type: "individual",
    first_name: "แอน",
    last_name: "ใจดี",
    tax_id_last4: "1234",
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
    documents: { id_card: null, bank_book: null },
    bank: { bank_code: "TH_KKB", bank_label: "กสิกรไทย", account_name: "แอน ใจดี", account_last4: "7890" },
    terms_accepted_at: "2026-12-20T00:00:00.000Z",
    terms_version: "2026-12-20",
    verification: { status: "verified", rejection_reason: null },
  },
  terms_current_version: "2026-12-20",
  missing: [],
  ready_for_withdrawal: true,
}

const { countryCode: _cc, email: _e, password: _p, code: _c, ...PAYEE_FIELDS } = VALID_REGISTER_FIELDS
const payeeForm = (overrides: Record<string, string | null> = {}) => {
  const f = new FormData()
  for (const [k, v] of Object.entries({ countryCode: "th", ...PAYEE_FIELDS, ...overrides })) if (v !== null) f.set(k, v)
  return f
}
const blankSecrets = { tax_id: "", "bank.account_number": "", terms: null }
const payeePosts = () => medusaFetch.mock.calls.filter(([p]) => p === "/affiliate/me/payee")

describe("saveAffiliatePayee (กฎ 2, 11, 20; nit #912 ข้อ 5 — ไม่ส่ง body ว่าง)", () => {
  it("ไม่มีอะไรเปลี่ยน → ไม่ POST เลย (POST {} จะรีเซ็ตเป็น pending_review) + ข้อความไทย", async () => {
    clientFetch.mockResolvedValue(PORTAL_PAYEE)
    const { saveAffiliatePayee } = await import("@lib/data/affiliate-portal")
    const state = await saveAffiliatePayee(null, payeeForm(blankSecrets))
    expect(payeePosts()).toHaveLength(0)
    expect(state).toEqual({ error: expect.stringMatching(/[ก-๙]/) })
  })

  it("แก้เบอร์โทร → POST เฉพาะ { phone } แล้ว saved + refresh", async () => {
    clientFetch.mockResolvedValue(PORTAL_PAYEE)
    medusaFetch.mockResolvedValue(PORTAL_PAYEE)
    const { saveAffiliatePayee } = await import("@lib/data/affiliate-portal")
    const state = await saveAffiliatePayee(null, payeeForm({ ...blankSecrets, phone: "0898765432" }))
    expect(payeePosts()).toEqual([["/affiliate/me/payee", { phone: "+66898765432" }, { authorization: "Bearer aff_session" }]])
    expect(state).toEqual({ saved: true })
    expect(refresh).toHaveBeenCalled()
  })

  it("nit #928 ข้อ 2: แก้ชื่อบัญชีอย่างเดียวไม่กรอกเลขบัญชี → error ใต้เลขบัญชี ไม่ POST (ก้อน bank แทนที่ทั้งก้อน — กฎ 5)", async () => {
    clientFetch.mockResolvedValue(PORTAL_PAYEE)
    const { saveAffiliatePayee } = await import("@lib/data/affiliate-portal")
    const state = await saveAffiliatePayee(null, payeeForm({ ...blankSecrets, "bank.account_name": "แอน ใจงาม" }))
    expect(state).toEqual({ fieldErrors: { "bank.account_number": expect.stringMatching(/[ก-๙]/) } })
    expect(payeePosts()).toHaveLength(0)
  })

  it("nit #928 ข้อ 2: สองแท็บ — แท็บแรกบันทึกชื่อบัญชีใหม่แล้ว แท็บที่สองส่งค่าชุดเดียวกัน → server เทียบกับ GET ล่าสุด ไม่ POST", async () => {
    // แท็บแรกบันทึกแล้ว: GET ล่าสุดมีชื่อบัญชีใหม่ (เลขบัญชีเดิม) — แท็บที่สองเปิดค้างไว้แต่ผู้ใช้พิมพ์ชื่อเดียวกัน เลขบัญชีเว้นว่าง
    clientFetch.mockResolvedValue({ ...PORTAL_PAYEE, payee: { ...PORTAL_PAYEE.payee, bank: { ...PORTAL_PAYEE.payee.bank, account_name: "แอน ใจงาม" } } })
    const { saveAffiliatePayee } = await import("@lib/data/affiliate-portal")
    const state = await saveAffiliatePayee(null, payeeForm({ ...blankSecrets, "bank.account_name": "แอน ใจงาม" }))
    expect(payeePosts()).toHaveLength(0)
    expect(state).toEqual({ error: expect.stringMatching(/[ก-๙]/) })
  })

  it("409 AFFILIATE_PAYEE_LOCKED (มีคำขอถอนค้าง — กฎ 11) → ข้อความ locked ภาษาไทย", async () => {
    clientFetch.mockResolvedValue(PORTAL_PAYEE)
    medusaFetch.mockRejectedValue(new MedusaApiError({ status: 409, type: "not_allowed", code: "AFFILIATE_PAYEE_LOCKED", message: "x" }))
    const { saveAffiliatePayee } = await import("@lib/data/affiliate-portal")
    const state = await saveAffiliatePayee(null, payeeForm({ ...blankSecrets, phone: "0898765432" }))
    expect(state).toEqual({ error: expect.stringContaining("คำขอถอน") })
    expect(refresh).not.toHaveBeenCalled()
  })

  it("ยังไม่มี profile (affiliate เดิม) → POST body เต็ม + accept_terms_version", async () => {
    clientFetch.mockResolvedValue({ ...PORTAL_PAYEE, payee: null, missing: ["account_type"] })
    medusaFetch.mockResolvedValue(PORTAL_PAYEE)
    const { saveAffiliatePayee } = await import("@lib/data/affiliate-portal")
    expect(await saveAffiliatePayee(null, payeeForm())).toEqual({ saved: true })
    const [[, body]] = payeePosts()
    expect(body).toMatchObject({ account_type: "individual", tax_id: PAYEE_FIELDS.tax_id, accept_terms_version: "2026-12-20" })
    expect(body).not.toHaveProperty("terms")
  })
})

describe("สมัครแล้วอัปเอกสาร (กฎ 6 หน้าสมัคร): register ไม่ redirect เอง — finishAffiliateRegistration ปิดขั้น", () => {
  const okFetch = async (p: string) => (p.startsWith("/auth/") ? { token: "aff_tok" } : { affiliate: {} })

  it("affiliateRegister สำเร็จ → { registered: true } + session + cookie ขั้นอัปเอกสาร (หน้าสมัครยังไม่ redirect)", async () => {
    medusaFetch.mockImplementation(okFetch)
    clientFetch.mockResolvedValue({ token: "tok2" })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    expect(await affiliateRegister(null, registerFormData())).toEqual({ registered: true })
    expect(redirectTo).not.toHaveBeenCalled()
    expect(cookieSet).toHaveBeenCalledWith("_affiliate_jwt", "tok2", expect.anything())
    expect(cookieSet).toHaveBeenCalledWith("_affiliate_documents_pending", "1", expect.objectContaining({ httpOnly: true }))
  })

  it.each([
    [true, null, "/th/affiliate"],
    [true, "/th/affiliate/payouts", "/th/affiliate/payouts"],
    [true, "//evil.example", "/th/affiliate"],
    [false, "/th/affiliate/payouts", "/th/affiliate/profile?documents=retry"],
  ])("finishAffiliateRegistration(uploaded=%s, returnTo=%s) → ลบ cookie ขั้นอัปเอกสาร แล้ว redirect %s", async (uploaded, returnTo, to) => {
    const { finishAffiliateRegistration } = await import("@lib/data/affiliate-portal")
    await expect(finishAffiliateRegistration({ countryCode: "th", returnTo, uploaded })).rejects.toThrow("NEXT_REDIRECT")
    expect(cookieDelete).toHaveBeenCalledWith("_affiliate_documents_pending")
    expect(redirectTo).toHaveBeenCalledWith(to)
  })
})

// nit #928 ข้อ 1 (บทเรียน LINE-N3 — เครื่องใช้ร่วม): cookie ขั้นอัปเอกสาร `_affiliate_documents_pending` อายุ 600 วิ และถูกลบทุกครั้งที่ตั้ง/ล้าง session
describe("cookie ขั้นอัปเอกสารหลังสมัคร: maxAge 600 + ล้างเมื่อ login/logout", () => {
  it("สมัครสำเร็จ → ตั้ง cookie httpOnly maxAge 600", async () => {
    medusaFetch.mockImplementation(async (p: string) => (p.startsWith("/auth/") ? { token: "aff_tok" } : { affiliate: {} }))
    clientFetch.mockResolvedValue({ token: "tok2" })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    await affiliateRegister(null, registerFormData())
    expect(cookieSet).toHaveBeenCalledWith(
      "_affiliate_documents_pending",
      "1",
      expect.objectContaining({ maxAge: 600, httpOnly: true, sameSite: "lax" })
    )
  })

  it("login (ตั้ง session ใหม่) → ลบ cookie ขั้นอัปเอกสาร", async () => {
    clientFetch.mockImplementation(async (p: string) => (p === "/auth/affiliate/emailpass" ? { token: "tok" } : { affiliate: {} }))
    const { affiliateLogin } = await import("@lib/data/affiliate-portal")
    const f = new FormData()
    f.set("countryCode", "th")
    f.set("email", "ann@example.com")
    f.set("password", "pw-secret-1")
    await expect(affiliateLogin(null, f)).rejects.toThrow("NEXT_REDIRECT")
    expect(cookieSet).toHaveBeenCalledWith("_affiliate_jwt", "tok", expect.anything())
    expect(cookieDelete).toHaveBeenCalledWith("_affiliate_documents_pending")
  })

  it("logout (ล้าง session) → ลบ cookie ขั้นอัปเอกสาร", async () => {
    const { affiliateLogout } = await import("@lib/data/affiliate-portal")
    const f = new FormData()
    f.set("countryCode", "th")
    await expect(affiliateLogout(f)).rejects.toThrow("NEXT_REDIRECT")
    expect(cookieDelete).toHaveBeenCalledWith("_affiliate_jwt")
    expect(cookieDelete).toHaveBeenCalledWith("_affiliate_documents_pending")
  })
})
