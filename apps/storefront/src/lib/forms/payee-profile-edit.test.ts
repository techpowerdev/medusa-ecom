import { describe, expect, it } from "vitest"

import { formDataToObject, toFieldErrors } from "./form-data"
import { FAKE_TAX_ID, VALID_REGISTER_FIELDS } from "./affiliate-register.fixtures"
import {
  PAYEE_DOCUMENT_MAX_BYTES,
  type PayeeProfileCurrent,
  payeeDocumentUploadSchema,
  payeeProfileBody,
  payeeProfileSchema,
} from "./payee-profile"

// KYC-6c1 (spec 13 กฎ 2, 5, 6, 16, 20; nit #912 ข้อ 5): schema เดียวของฟอร์มแก้ข้อมูลผู้รับเงิน (หน้าโปรไฟล์) + ฟอร์มอัปเอกสาร
// และ body ที่ส่ง `POST /affiliate/me/payee` = เฉพาะ field ที่เปลี่ยน (ไม่ส่ง body ว่าง — `{}` รีเซ็ตเป็น pending_review)

const { countryCode: _cc, email: _e, password: _p, code: _c, ...PAYEE_FIELDS } = VALID_REGISTER_FIELDS

const form = (overrides: Record<string, string | null> = {}) => {
  const values: Record<string, string> = {}
  for (const [k, v] of Object.entries({ ...PAYEE_FIELDS, ...overrides })) if (v !== null) values[k] = v
  const f = new FormData()
  for (const [k, v] of Object.entries(values)) f.set(k, v)
  return formDataToObject(f)
}

/** ค่าปัจจุบันจาก `GET /affiliate/me/payee` (portal — ไม่มีเลขเต็ม) ของ profile ที่ตรงกับ VALID_REGISTER_FIELDS */
const CURRENT: PayeeProfileCurrent = {
  first_name: "แอน",
  last_name: "ใจดี",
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
  bank: { bank_code: "TH_KKB", account_name: "แอน ใจดี" },
  terms_outdated: false,
}

const parse = (current: PayeeProfileCurrent | null, values: Record<string, unknown>) => payeeProfileSchema(current).safeParse(values)

describe("payeeProfileSchema(null) — ยังไม่มี profile: ทุกช่องบังคับเหมือนหน้าสมัคร (กฎ 2)", () => {
  it("ขาดเลขผู้เสียภาษี/เลขบัญชี/ข้อตกลง → error ใต้ช่อง", () => {
    const r = parse(null, form({ tax_id: "", "bank.account_number": "", terms: null }))
    expect(r.success).toBe(false)
    const errors = toFieldErrors(r.error!)
    expect(Object.keys(errors)).toEqual(expect.arrayContaining(["tax_id", "bank.account_number", "terms"]))
  })

  it("ครบ → body เต็ม (account_type + accept_terms_version; ค่า normalize แล้ว) ไม่มี key terms", () => {
    const r = parse(null, form())
    expect(r.success).toBe(true)
    expect(payeeProfileBody(r.data!, null)).toEqual({
      account_type: "individual",
      first_name: "แอน",
      last_name: "ใจดี",
      tax_id: FAKE_TAX_ID,
      phone: "+66812345678",
      contact_email: "ann.contact@example.com",
      address: CURRENT.address,
      bank: { bank_code: "TH_KKB", account_number: "1234567890", account_name: "แอน ใจดี" },
      accept_terms_version: "2026-12-20",
    })
  })
})

describe("payeeProfileSchema(current) — แก้ profile เดิม: ส่งเฉพาะที่เปลี่ยน (กฎ 2 'field ที่ไม่ส่ง = คงเดิม')", () => {
  const blankSecrets = { tax_id: "", "bank.account_number": "", terms: null }

  it("ไม่แก้อะไร (เลขผู้เสียภาษี/เลขบัญชีเว้นว่าง = คงเดิม) → body ว่าง (ผู้เรียกต้องไม่ส่ง)", () => {
    const r = parse(CURRENT, form(blankSecrets))
    expect(r.success).toBe(true)
    expect(payeeProfileBody(r.data!, CURRENT)).toEqual({})
  })

  it("KYC-6c2: ช่องเบอร์แสดงค่าที่บันทึกเป็น 0XXXXXXXXX (ไม่มี +66 ใน UI) → ไม่ถือว่าเปลี่ยน ไม่ส่ง phone", () => {
    const r = parse(CURRENT, form({ ...blankSecrets, phone: "0812345678" }))
    expect(r.success).toBe(true)
    expect(payeeProfileBody(r.data!, CURRENT)).toEqual({})
  })

  it("แก้เบอร์โทรอย่างเดียว → { phone } ที่ normalize แล้ว", () => {
    const r = parse(CURRENT, form({ ...blankSecrets, phone: "0898765432" }))
    expect(payeeProfileBody(r.data!, CURRENT)).toEqual({ phone: "+66898765432" })
  })

  it("กรอกเลขผู้เสียภาษีใหม่ → { tax_id }; เลขผิด checksum → error ใต้ช่อง", () => {
    expect(payeeProfileBody(parse(CURRENT, form({ ...blankSecrets, tax_id: FAKE_TAX_ID })).data!, CURRENT)).toEqual({
      tax_id: FAKE_TAX_ID,
    })
    const bad = parse(CURRENT, form({ ...blankSecrets, tax_id: "1234567890123" }))
    expect(bad.success).toBe(false)
    expect(Object.keys(toFieldErrors(bad.error!))).toEqual(["tax_id"])
  })

  it("แก้ที่อยู่ช่องเดียว → ส่งก้อน address ทั้งก้อน (กฎ 4 แทนที่ทั้งก้อน)", () => {
    const r = parse(CURRENT, form({ ...blankSecrets, "address.address_line": "1 ถนนใหม่" }))
    expect(payeeProfileBody(r.data!, CURRENT)).toEqual({ address: { ...CURRENT.address, address_line: "1 ถนนใหม่" } })
  })

  it("เปลี่ยนธนาคารแต่ไม่กรอกเลขบัญชี → error ใต้เลขบัญชี (ก้อน bank แทนที่ทั้งก้อน — portal ไม่มีเลขเต็มเดิม)", () => {
    const r = parse(CURRENT, form({ ...blankSecrets, "bank.bank_code": "TH_SCB" }))
    expect(r.success).toBe(false)
    expect(Object.keys(toFieldErrors(r.error!))).toEqual(["bank.account_number"])
  })

  it("กรอกเลขบัญชีใหม่ → ส่งก้อน bank ทั้งก้อน", () => {
    const r = parse(CURRENT, form({ ...blankSecrets, "bank.bank_code": "TH_SCB", "bank.account_number": "9876543210" }))
    expect(payeeProfileBody(r.data!, CURRENT)).toEqual({
      bank: { bank_code: "TH_SCB", account_number: "9876543210", account_name: "แอน ใจดี" },
    })
  })

  it("ข้อตกลงเปลี่ยน version (terms_outdated) → ต้องติ๊กใหม่ แล้วส่ง accept_terms_version (กฎ 16, Q-KYC-13)", () => {
    const outdated = { ...CURRENT, terms_outdated: true }
    const r = parse(outdated, form(blankSecrets))
    expect(r.success).toBe(false)
    expect(Object.keys(toFieldErrors(r.error!))).toEqual(["terms"])
    const ok = parse(outdated, form({ ...blankSecrets, terms: "on" }))
    expect(payeeProfileBody(ok.data!, outdated)).toEqual({ accept_terms_version: "2026-12-20" })
  })
})

describe("payeeDocumentUploadSchema (กฎ 6) — ฟอร์มอัปเอกสารของหน้าโปรไฟล์ (FormData: kind + file)", () => {
  const file = (bytes: number, type: string, name = "doc.png") => new File([new Uint8Array(bytes)], name, { type })

  it("PNG ≤ 10 MB ผ่าน (รวมขนาดพอดี 10,485,760 ไบต์)", () => {
    expect(payeeDocumentUploadSchema.safeParse({ kind: "id_card", file: file(10, "image/png") }).success).toBe(true)
    expect(
      payeeDocumentUploadSchema.safeParse({ kind: "bank_book", file: file(PAYEE_DOCUMENT_MAX_BYTES, "image/png") }).success
    ).toBe(true)
  })

  it.each([
    ["ไม่ได้เลือกไฟล์ (browser ส่งไฟล์ว่างไม่มีชื่อ)", new File([], "", { type: "application/octet-stream" }), "กรุณาเลือก"],
    ["GIF", file(10, "image/gif", "a.gif"), "JPG, PNG หรือ PDF"],
    ["เกิน 10 MB", file(PAYEE_DOCUMENT_MAX_BYTES + 1, "image/png"), "10 MB"],
  ])("%s → error ไทยใต้ช่อง file", (_n, f, message) => {
    const r = payeeDocumentUploadSchema.safeParse({ kind: "id_card", file: f })
    expect(r.success).toBe(false)
    expect(toFieldErrors(r.error!).file).toContain(message)
  })

  it("kind อื่น → ไม่ผ่าน", () => {
    expect(payeeDocumentUploadSchema.safeParse({ kind: "selfie", file: file(10, "image/png") }).success).toBe(false)
  })
})
