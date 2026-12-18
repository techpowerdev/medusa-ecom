import { findXenditThBank } from "../../xendit-payout/banks"
import type { XenditAccountType, XenditPayoutDestination } from "../../xendit-payout/request"
import { isAccountNumber } from "./account-number"

// spec 12 กฎ 7 (Q-XP-5 = ก): ปลายทางของ Xendit = บัญชีธนาคาร / PromptPay เบอร์มือถือ / PromptPay เลขบัตรประชาชน
export const PAYOUT_ACCOUNT_TYPES = ["BANK_ACCOUNT", "MOBILE_NO", "NATIONAL_ID"] as const satisfies readonly XenditAccountType[]

/** account_holder_name ของ Xendit v3 maxLength 255 (นับ code point) — request.ts ตัดไม่ได้ จึงจำกัดตั้งแต่ตอนบันทึก */
export const PAYOUT_ACCOUNT_NAME_MAX = 255

export const accountNameLength = (value: string) => Array.from(value).length

export const isPromptPayMobile = (normalized: string) => /^0\d{9}$/.test(normalized)

/** เลขประจำตัวประชาชนไทย 13 หลัก: หลักที่ 13 = (11 − Σ dᵢ × (14 − i) mod 11) mod 10 */
export const isThaiNationalId = (normalized: string) => {
  if (!/^\d{13}$/.test(normalized)) {
    return false
  }
  let sum = 0
  for (let i = 0; i < 12; i++) {
    sum += Number(normalized[i]) * (13 - i)
  }
  return (11 - (sum % 11)) % 10 === Number(normalized[12])
}

/** รูปแบบเลขตาม account_type (เลขที่ตัด `-`/ช่องว่างแล้ว) — ใช้ร่วมกับ validator admin */
export const isAccountNumberOfType = (type: XenditAccountType, normalized: string) => {
  switch (type) {
    case "BANK_ACCOUNT":
      return isAccountNumber(normalized)
    case "MOBILE_NO":
      return isPromptPayMobile(normalized)
    case "NATIONAL_ID":
      return isThaiNationalId(normalized)
    default:
      return false
  }
}

const isAccountType = (value: unknown): value is XenditAccountType =>
  (PAYOUT_ACCOUNT_TYPES as readonly unknown[]).includes(value)

/**
 * กฎ 7: payout_info พร้อมโอนผ่าน Xendit — แถวเดิมที่ไม่มี bank_code = ไม่พร้อม (ทาง manual ยังใช้ได้)
 * รับ unknown เพราะ payout_info เป็น JSON ที่อาจถูกแก้ใน DB ตรง
 */
export const isXenditPayoutReady = (info: unknown): boolean => {
  if (!info || typeof info !== "object") {
    return false
  }
  const { account_type = "BANK_ACCOUNT", bank_code, account_number, account_name } = info as Record<string, unknown>
  if (typeof account_name !== "string" || !account_name.trim() || accountNameLength(account_name) > PAYOUT_ACCOUNT_NAME_MAX) {
    return false
  }
  if (typeof account_number !== "string" || !isAccountType(account_type)) {
    return false
  }
  if (account_type === "BANK_ACCOUNT" ? !findXenditThBank(bank_code as string) : bank_code != null) {
    return false
  }
  return isAccountNumberOfType(account_type, account_number)
}

export type MaskedPayoutDestination = {
  account_type: XenditAccountType
  bank_code?: string
  account_last4: string
  account_name: string
}

/** กฎ 17 + หัวข้อ API: admin เห็น destination เหลือ 4 ตัวท้ายเท่านั้น */
export const maskPayoutDestination = (
  destination: XenditPayoutDestination | null | undefined
): MaskedPayoutDestination | null => {
  if (!destination) {
    return null
  }
  return {
    account_type: destination.account_type,
    ...(destination.bank_code ? { bank_code: destination.bank_code } : {}),
    account_last4: String(destination.account_number ?? "").slice(-4),
    account_name: destination.account_name,
  }
}

/** payout ใน response ของ admin API ทุก route (list/detail/create/mark-paid) — ขอ field `destination` เองก็ได้แบบ mask */
export const toAdminPayout = <T extends Record<string, unknown>>(payout: T): T =>
  "destination" in payout
    ? { ...payout, destination: maskPayoutDestination(payout.destination as XenditPayoutDestination | null) }
    : payout
