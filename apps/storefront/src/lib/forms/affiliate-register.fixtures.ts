// KYC-6b (spec 13 AC-422): ข้อมูลปลอมของฟอร์มสมัคร affiliate ที่ test ใช้ร่วม (Vitest + e2e) — ไม่ใช่ข้อมูลจริง (กฎ 13)

/** เลขประจำตัวประชาชน 13 หลักที่ผ่าน check digit จาก 12 หลักแรก (กฎ 3) */
export function thaiTaxIdFrom(first12: string): string {
  let sum = 0
  for (let i = 0; i < 12; i++) sum += Number(first12[i]) * (13 - i)
  return `${first12}${(11 - (sum % 11)) % 10}`
}

export const FAKE_TAX_ID = thaiTaxIdFrom("110170012345")

/** FormData (ชื่อ control แบบจุด) ของฟอร์มสมัครที่ผ่าน schema — ที่อยู่เลือกจากรายการ "พระบรมมหาราชวัง" */
export const VALID_REGISTER_FIELDS: Record<string, string> = {
  countryCode: "th",
  email: "ann@example.com",
  password: "pw-secret-1",
  code: "ann-01",
  account_type: "individual",
  first_name: "แอน",
  last_name: "ใจดี",
  tax_id: FAKE_TAX_ID,
  phone: "081-234-5678",
  contact_email: "ann.contact@example.com",
  "address.address_line": "99/1 ซอยสุขุมวิท 1",
  "address.subdistrict": "พระบรมมหาราชวัง",
  "address.district": "พระนคร",
  "address.province": "กรุงเทพมหานคร",
  "address.postal_code": "10200",
  "address.manual": "false",
  "bank.account_name": "แอน ใจดี",
  "bank.bank_code": "TH_KKB",
  "bank.account_number": "123-4-56789-0",
  terms: "on",
  accept_terms_version: "2026-12-20",
}

export function registerFormData(overrides: Record<string, string | null> = {}): FormData {
  const f = new FormData()
  for (const [k, v] of Object.entries({ ...VALID_REGISTER_FIELDS, ...overrides })) if (v !== null) f.set(k, v)
  return f
}

/**
 * KYC-6b1 (spec 13 AC-444): FormData ของฟอร์มสมัครด้วย LINE — ช่องผู้รับเงินชุดเดียวกัน ไม่มีอีเมล/รหัสผ่าน (identity มีอีเมลแล้ว)
 * hidden ของหน้า LINE ชื่อ `country_code` (ไม่ใช่ `countryCode` ของหน้าสมัคร)
 */
export function lineRegisterFormData(overrides: Record<string, string | null> = {}): FormData {
  const { countryCode: _cc, email: _email, password: _password, ...payee } = VALID_REGISTER_FIELDS
  const f = new FormData()
  for (const [k, v] of Object.entries({ country_code: "th", ...payee, ...overrides })) if (v !== null) f.set(k, v)
  return f
}
