// spec 13 (KYC-3): body ข้อมูลผู้รับเงินที่ผ่านทุกกฎ สำหรับ `POST /affiliate/register` (body ใหม่) และ `POST /affiliate/me/payee`
// ข้อมูลปลอมทั้งหมด (กฎ 13): เลขผู้เสียภาษีสร้างจาก checksum, ชื่อ/อีเมลสังเคราะห์, ip ในช่วงเอกสาร (RFC 5737)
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
