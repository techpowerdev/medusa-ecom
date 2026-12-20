// AF-21 (spec 05 กฎ 45d): POST /affiliate/register ตอบ 400 `invalid_data` code `AFFILIATE_CODE_RESERVED` เมื่อ code เป็นคำสงวน
// CORE-84 (spec 01 กฎข้อ 140, ADR-028): ตัดสินจาก `code` ของ `MedusaApiError` (`medusaFetch`) — ไม่เทียบข้อความของ backend
// code ตรงกับ `AFFILIATE_CODE_RESERVED` ของ backend (contract test)

import { isUncodedMedusaError } from "./medusa-api-error"

export const AFFILIATE_RESERVED_CODE = "AFFILIATE_CODE_RESERVED"

export const AFFILIATE_RESERVED_CODE_MESSAGE = "รหัสแนะนำนี้เป็นคำสงวน กรุณาเลือกรหัสอื่น"

/** error ของ POST /affiliate/register เป็นรหัสสงวน (400 + code `AFFILIATE_CODE_RESERVED`) — SFUI-26i: ผูกกับช่อง `code` */
export const isAffiliateReservedCodeError = (error: unknown): boolean => {
  const { status, code } = (typeof error === "object" && error !== null ? error : {}) as { status?: unknown; code?: unknown }
  return status === 400 && code === AFFILIATE_RESERVED_CODE
}

/** ข้อความไทยของ error จาก POST /affiliate/register: คำสงวน → ข้อความเฉพาะ; อื่นๆ → `fallback` */
export const affiliateRegisterError = (error: unknown, fallback: string): string =>
  isAffiliateReservedCodeError(error) ? AFFILIATE_RESERVED_CODE_MESSAGE : fallback

// LINE-8a (spec 11 กฎ 8, 14; review #816): อีเมลมีบัญชี affiliate แล้ว — code `LINE_EMAIL_ACCOUNT_EXISTS` (สมัครด้วย LINE) หรือ unique `email`
// ของ model ที่ไม่มี code (race / emailpass ชน affiliate ที่สมัครด้วย LINE)
export const AFFILIATE_EMAIL_EXISTS_MESSAGE = "อีเมลนี้มีบัญชีแอฟฟิลิเอตอยู่แล้ว กรุณาเข้าสู่ระบบด้วยวิธีที่ใช้สมัครไว้ (อีเมลและรหัสผ่าน หรือ LINE)"

export const isAffiliateEmailExistsError = (error: unknown): boolean => {
  const { status, code } = (typeof error === "object" && error !== null ? error : {}) as { status?: unknown; code?: unknown }
  return (status === 400 && code === "LINE_EMAIL_ACCOUNT_EXISTS") || isUncodedMedusaError(error, "AFFILIATE_EMAIL_EXISTS")
}

// KYC-6b (spec 13 กฎ 2, 4, 16; ADR-028): error ของข้อมูลผู้รับเงินจาก body ใหม่ — ตัดสินจาก `code` (ข้อความไทยอยู่ที่นี่)
// ที่อยู่ไม่ตรง dataset → ใต้ช่องค้นหาที่อยู่ (`address.subdistrict` — review #911 KYC-6b); version ข้อตกลงเปลี่ยนระหว่างกรอก → ใต้ checkbox;
// AFFILIATE_PAYEE_INVALID (message บอกชื่อ field เป็นอังกฤษ — ไม่ parse) → ระดับฟอร์ม (schema ของ client ตรวจกฎเดียวกันก่อนส่งอยู่แล้ว)
export const AFFILIATE_PAYEE_ADDRESS_INVALID_MESSAGE =
  "ไม่พบที่อยู่นี้ในรายการ กรุณาค้นหาและเลือกตำบล/แขวงใหม่ หรือกด \"ไม่พบที่อยู่ของฉัน\" เพื่อกรอกเอง"
export const AFFILIATE_PAYEE_TERMS_CHANGED_MESSAGE = "ข้อตกลงโปรแกรมมีการปรับปรุง กรุณาโหลดหน้าใหม่แล้วอ่านและยอมรับอีกครั้ง"
export const AFFILIATE_PAYEE_INVALID_MESSAGE = "ข้อมูลผู้รับเงินไม่ถูกต้อง กรุณาตรวจสอบแล้วลองใหม่อีกครั้ง"

const PAYEE_FIELD_ERRORS: Record<string, [field: string, message: string]> = {
  AFFILIATE_PAYEE_ADDRESS_INVALID: ["address.subdistrict", AFFILIATE_PAYEE_ADDRESS_INVALID_MESSAGE],
  AFFILIATE_PAYEE_TERMS_REQUIRED: ["terms", AFFILIATE_PAYEE_TERMS_CHANGED_MESSAGE],
}

/** error 400 ของข้อมูลผู้รับเงิน → `{ fieldErrors }` (ผูกช่อง) หรือ `{ error }` (ระดับฟอร์ม); ไม่ใช่ error ของผู้รับเงิน → null */
export const affiliatePayeeError = (
  error: unknown
): { fieldErrors: Record<string, string> } | { error: string } | null => {
  const { status, code } = (typeof error === "object" && error !== null ? error : {}) as { status?: unknown; code?: unknown }
  if (status !== 400 || typeof code !== "string") return null
  const mapped = PAYEE_FIELD_ERRORS[code]
  if (mapped) return { fieldErrors: { [mapped[0]]: mapped[1] } }
  return code === "AFFILIATE_PAYEE_INVALID" || code === "AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED"
    ? { error: AFFILIATE_PAYEE_INVALID_MESSAGE }
    : null
}
