import { findXenditThBank } from "../../xendit-payout/banks"
import type { XenditAccountType, XenditPayoutDestination } from "../../xendit-payout/request"
import { isAccountNumber } from "./account-number"

// spec 12 กฎ 7 + กฎ 41 (XP-N17, owner Q-KYC-3 = ข): ปลายทางของ Xendit = บัญชีธนาคารอย่างเดียว (PromptPay ถูกตัด)
export const PAYOUT_ACCOUNT_TYPES = ["BANK_ACCOUNT"] as const satisfies readonly XenditAccountType[]

/** account_holder_name ของ Xendit v3 maxLength 255 (นับ code point) — request.ts ตัดไม่ได้ จึงจำกัดตั้งแต่ตอนบันทึก */
export const PAYOUT_ACCOUNT_NAME_MAX = 255

export const accountNameLength = (value: string) => Array.from(value).length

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
    default:
      return false
  }
}

const isAccountType = (value: unknown): value is XenditAccountType =>
  (PAYOUT_ACCOUNT_TYPES as readonly unknown[]).includes(value)

/**
 * กฎ 7, 41: ก้อนบัญชีพร้อมโอนผ่าน Xendit — ไม่มี bank_code หรือ account_type อื่น (PromptPay ก่อน XP-N17) = ไม่พร้อม
 * รับ unknown เพราะค่ามาจาก DB ที่อาจถูกแก้ตรง (spec 13 KYC-5a: ก้อน bank ของ profile ผ่าน payeeBankOf)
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
  if (!findXenditThBank(bank_code as string)) {
    return false
  }
  return isAccountNumberOfType(account_type, account_number)
}

/**
 * spec 12 กฎ 42 (spec 13 KYC-5a): field ของ `affiliate_payee_profile` ที่ทางถอนอ่าน — บัญชีปลายทาง (กฎ 5) + ชื่อ/ที่อยู่ผู้รับ (spec 13 กฎ 9)
 * รับค่าจาก DB ที่อาจถูกแก้ตรง จึงเป็น string กว้าง
 */
export type PayeePayoutSource = {
  first_name?: string | null
  last_name?: string | null
  address_line?: string | null
  subdistrict?: string | null
  district?: string | null
  province?: string | null
  postal_code?: string | null
  bank_code: string | null
  bank_account_number: string | null
  bank_account_name: string | null
}

/** กฎ 42a: ก้อนบัญชีของ profile ในรูปที่ isXenditPayoutReady/snapshot ใช้ — ไม่มีแถว → null */
export const payeeBankOf = (profile: PayeePayoutSource | null | undefined) =>
  profile
    ? {
        account_type: "BANK_ACCOUNT" as const,
        bank_code: profile.bank_code,
        account_number: profile.bank_account_number as string,
        account_name: profile.bank_account_name as string,
      }
    : null

/**
 * กฎ 8, 42b + spec 13 กฎ 9: snapshot `destination` จาก profile ที่พร้อมแล้ว (spec 13 กฎ 8 — ผู้เรียกตรวจก่อน) = บัญชี + `recipient`
 * ที่อยู่เก็บตามที่ profile เก็บ (street_line_2 = ตำบล/แขวง, city = อำเภอ/เขต) — คำนำหน้าเติมใน toXenditPayoutRequest ที่เดียว (spec 13 กฎ 10)
 */
export const toPayeeDestination = (profile: PayeePayoutSource): XenditPayoutDestination => ({
  ...payeeBankOf(profile)!,
  recipient: {
    type: "INDIVIDUAL",
    given_name: profile.first_name ?? "",
    surname: profile.last_name ?? "",
    address: {
      street_line_1: profile.address_line ?? "",
      street_line_2: profile.subdistrict ?? null,
      city: profile.district ?? "",
      province_state: profile.province ?? "",
      postal_code: profile.postal_code ?? "",
      country: "TH",
    },
  },
})

export type MaskedPayoutDestination = {
  /** snapshot ใน DB อาจเป็นชนิดที่ถูกตัดแล้ว (PromptPay ก่อน XP-N17 — กฎ 41g) จึงไม่จำกัดเป็น XenditAccountType */
  account_type: string
  bank_code?: string
  account_last4: string
  account_name: string
}

/** กฎ 17 + หัวข้อ API: admin เห็น destination เหลือ 4 ตัวท้ายเท่านั้น — ไม่มี `recipient` (ชื่อ/ที่อยู่ดูที่ route admin payee — spec 13 กฎ 13) */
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
