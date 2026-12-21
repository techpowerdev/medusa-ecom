import type { BigNumberInput, BigNumberRawValue } from "@medusajs/framework/types"
import { MathBN } from "@medusajs/framework/utils"

// spec 12 กฎ 43 (XP-N19 — owner Q-KYC-17): ภาษีหัก ณ ที่จ่าย อัตราตั้งค่าได้ใน affiliate_setting แถว scope "global"
// pure: ไม่ resolve service ใด — เงินคำนวณด้วย MathBN ทุกจุด (ห้ามแปลงเป็นเลขทศนิยมของ JS)
export const WHT_RATE_MAX = 35
export const WHT_RATE_INVALID_LOG = "affiliate_withdrawal_wht_rate_invalid"

const RATE_PATTERN = /^\d+(\.\d{1,2})?$/
/** bignumber.js ROUND_DOWN (ปัดเข้าหาศูนย์) */
const ROUND_DOWN = 1

const inRange = (value: BigNumberInput) => MathBN.gte(value, 0) && MathBN.lte(value, WHT_RATE_MAX)

/** กฎ 43a: body ของ POST /admin/affiliate/settings — string ทศนิยม ≤ 2 ตำแหน่ง ใน [0, 35] */
export function isValidWhtRateInput(value: unknown): value is string {
  return typeof value === "string" && RATE_PATTERN.test(value) && inRange(value)
}

export type StoredWhtRateSetting = {
  withdrawal_wht_rate?: BigNumberInput | null
  raw_withdrawal_wht_rate?: BigNumberRawValue | null
}

/**
 * อัตราที่ใช้ได้เป็น string (เช่น "3", "0") หรือ null = ยังไม่ตั้ง (ปิดการถอน/การสร้าง payout manual)
 * ค่าที่อ่านได้นอกช่วง (แก้ DB ตรง) ถือว่ายังไม่ตั้ง + log warn (ไม่มีค่าใน log)
 */
export function readWhtRate(
  setting: StoredWhtRateSetting | null | undefined,
  logger?: { warn: (message: string) => unknown }
): string | null {
  const stored = setting?.raw_withdrawal_wht_rate ?? setting?.withdrawal_wht_rate
  if (stored === null || stored === undefined) {
    return null
  }
  const rate = MathBN.convert(stored)
  if (!rate.isFinite() || !inRange(rate) || (rate.decimalPlaces() ?? 0) > 2) {
    logger?.warn(
      `${WHT_RATE_INVALID_LOG}: อัตราหักภาษี ณ ที่จ่ายใน affiliate_setting อยู่นอกช่วง 0–${WHT_RATE_MAX} — ถือว่ายังไม่ตั้ง (spec 12 กฎ 43)`
    )
    return null
  }
  return rate.toFixed()
}

/** กฎ 43b: ปัดลงเป็นสตางค์(amount × rate ÷ 100) → string ทศนิยมเต็ม */
export function computeWithholding(amount: BigNumberInput, rate: BigNumberInput): string {
  return MathBN.div(MathBN.mult(amount, rate), 100).decimalPlaces(2, ROUND_DOWN).toFixed()
}

const WHT_PAYEE_KEYS = [
  "first_name",
  "last_name",
  "tax_id",
  "address_line",
  "subdistrict",
  "district",
  "province",
  "postal_code",
] as const

export type WhtPayee = Record<(typeof WHT_PAYEE_KEYS)[number], string | null>

/** กฎ 43e: snapshot ตัวตนผู้รับสำหรับ 50 ทวิ จาก profile (spec 13) — PII: ใช้เฉพาะ export (กฎ 44) ไม่อยู่ใน response อื่น/log */
export function toWhtPayee(profile: WhtPayee): WhtPayee {
  return Object.fromEntries(WHT_PAYEE_KEYS.map((key) => [key, profile[key] ?? null])) as WhtPayee
}
