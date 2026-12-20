// spec 13 (KYC-3): body ข้อมูลผู้รับเงินที่ผ่านทุกกฎ สำหรับ `POST /affiliate/register` (body ใหม่) และ `POST /affiliate/me/payee`
// ข้อมูลปลอมทั้งหมด (กฎ 13): เลขผู้เสียภาษีสร้างจาก checksum, ชื่อ/อีเมลสังเคราะห์, ip ในช่วงเอกสาร (RFC 5737)
import type { MedusaContainer } from "@medusajs/framework/types"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { AFFILIATE_TERMS_VERSION } from "../../src/modules/affiliate/utils/payee-profile"

/** เลข 13 หลักที่ผ่าน checksum จาก 12 หลักแรก */
export const withCheckDigit = (first12: string) => {
  let sum = 0
  for (let i = 0; i < 12; i++) {
    sum += Number(first12[i]) * (13 - i)
  }
  return `${first12}${(11 - (sum % 11)) % 10}`
}

export const PAYEE_TAX_ID = withCheckDigit("110170023070")

export const PAYEE_ADDRESS = {
  address_line: "99/1 หมู่บ้านทดสอบ",
  subdistrict: "พระบรมมหาราชวัง",
  district: "พระนคร",
  province: "กรุงเทพมหานคร",
  postal_code: "10200",
}

export const PAYEE_BANK = { bank_code: "TH_KKB", account_number: "123-4-56789-0", account_name: "ทดสอบ ระบบ" }

/** ทุกช่องบังคับ + ยอมรับข้อตกลง version ปัจจุบัน (กฎ 2, 16) */
export const payeeBody = (overrides: Record<string, unknown> = {}) => ({
  first_name: "ทดสอบ",
  last_name: "ระบบ",
  tax_id: PAYEE_TAX_ID,
  phone: "081-234-5678",
  contact_email: "payee@example.com",
  address: { ...PAYEE_ADDRESS },
  bank: { ...PAYEE_BANK },
  accept_terms_version: AFFILIATE_TERMS_VERSION,
  terms_ip: "203.0.113.7",
  terms_user_agent: "TestAgent/1.0",
  ...overrides,
})

/**
 * spec 13 กฎ 18c (KYC-6b2): body สมัคร `POST /affiliate/register` ที่ผ่านทุกกฎ (body เดิม `{ name, code }` ถูกปิดแล้ว)
 * `affiliate.name` = "ทดสอบ ระบบ" เว้นแต่ทับ `first_name`/`last_name` (ห้ามมีตัวเลข — กฎ 2)
 */
export const registerBody = (code: string, overrides: Record<string, unknown> = {}) => ({ code, ...payeeBody(overrides) })

// ---------------------------------------------------------------------------
// spec 13 KYC-5a (AC-421): profile ครบ + เอกสารปลอม + verified สำหรับเตรียมการถอน — แทนการตั้ง `payout_info`
// เอกสารเป็นแถว DB ล้วน (file id ปลอม ไม่มีไฟล์จริง — ไม่รอ KYC-4b); verified ตั้งใน DB ตรงจนกว่า KYC-7b1 (route verify ของแอดมิน)

/** เลขบัญชีที่เก็บ (normalize แล้ว) ของ PAYEE_BANK — ใช้ตรวจว่าไม่หลุดออก response/log */
export const PAYEE_ACCOUNT_NUMBER = PAYEE_BANK.account_number.replace(/[-\s]/g, "")

/**
 * สร้างแถว `affiliate_payee_profile` ผ่าน service ของ module ตรง (ค่าตรงตามที่ validator เก็บ) — ค่าเริ่มต้นพร้อมถอน (`missing` ว่าง)
 * `overrides` ทับ field ใดก็ได้ เช่น `{ verification_status: "pending_review" }` หรือ `{ bank_code: "TH_NOPE" }` (จำลองแก้ DB ตรง)
 */
export const createVerifiedPayeeProfile = async (
  container: MedusaContainer,
  affiliateId: string,
  overrides: Record<string, unknown> = {}
) => {
  const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
  const now = new Date()
  return service.createAffiliatePayeeProfiles({
    affiliate_id: affiliateId,
    account_type: "individual",
    first_name: "ทดสอบ",
    last_name: "ระบบ",
    tax_id: PAYEE_TAX_ID,
    phone: "+66812345678",
    contact_email: "payee@example.com",
    ...PAYEE_ADDRESS,
    address_manual: false,
    bank_code: PAYEE_BANK.bank_code,
    bank_account_number: PAYEE_ACCOUNT_NUMBER,
    bank_account_name: PAYEE_BANK.account_name,
    id_card_file_id: `private/kyc-fake-id-card-${affiliateId}`,
    id_card_mime: "image/png",
    id_card_uploaded_at: now,
    bank_book_file_id: `private/kyc-fake-bank-book-${affiliateId}`,
    bank_book_mime: "image/png",
    bank_book_uploaded_at: now,
    terms_version: AFFILIATE_TERMS_VERSION,
    terms_accepted_at: now,
    verification_status: "verified",
    verified_at: now,
    verified_by: "user_kyc_helper",
    submitted_at: now,
    ...overrides,
    // overrides ใส่ค่าที่ validator ไม่ยอม (จำลองแก้ DB ตรง) ได้ — type ของ DML จึงไม่ใช้ตรวจตรงนี้
  } as never) as unknown as Promise<{ id: string }>
}
