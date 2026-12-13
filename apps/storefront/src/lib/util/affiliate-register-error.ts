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
