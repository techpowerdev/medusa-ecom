import type { BigNumberInput, BigNumberRawValue } from "@medusajs/framework/types"
import { MathBN } from "@medusajs/framework/utils"

// spec 12 กฎ 22 (XP-3b, ADR-050 D3): ค่าธรรมเนียมถอนอยู่ใน affiliate_setting แถว scope "global" — ช่วง [0, 500) ทศนิยม ≤ 2
// pure: ไม่ resolve service ใด ผู้เรียกส่งแถวที่อ่านได้ (และ logger ถ้าต้องการ log ค่าที่ผิด)
export const WITHDRAWAL_FEE_MAX = 500
export const WITHDRAWAL_FEE_INVALID_LOG = "affiliate_withdrawal_fee_invalid"
export const AFFILIATE_SETTING_SCOPE = "global"

const FEE_PATTERN = /^\d+(\.\d{1,2})?$/

const inRange = (value: BigNumberInput) => MathBN.gte(value, 0) && MathBN.lt(value, WITHDRAWAL_FEE_MAX)

/** body ของ POST /admin/affiliate/settings: string ทศนิยม ≤ 2 ตำแหน่ง ใน [0, 500) — number ไม่รับ */
export function isValidWithdrawalFeeInput(value: unknown): value is string {
  return typeof value === "string" && FEE_PATTERN.test(value) && inRange(value)
}

export type StoredAffiliateSetting = {
  withdrawal_fee?: BigNumberInput | null
  raw_withdrawal_fee?: BigNumberRawValue | null
}

/**
 * ค่าธรรมเนียมที่ใช้ได้เป็น string (เช่น "15", "499.99") หรือ null = ยังไม่ตั้ง (ปิดการถอน)
 * ค่าที่อ่านได้นอกช่วง (แก้ DB ตรง) ถือว่ายังไม่ตั้ง + log warn `affiliate_withdrawal_fee_invalid` (ไม่มีค่าใน log)
 */
export function readWithdrawalFee(
  setting: StoredAffiliateSetting | null | undefined,
  logger?: { warn: (message: string) => unknown }
): string | null {
  const stored = setting?.raw_withdrawal_fee ?? setting?.withdrawal_fee
  if (stored === null || stored === undefined) {
    return null
  }
  const fee = MathBN.convert(stored)
  if (!fee.isFinite() || !inRange(fee) || (fee.decimalPlaces() ?? 0) > 2) {
    logger?.warn(`${WITHDRAWAL_FEE_INVALID_LOG}: ค่าธรรมเนียมถอนใน affiliate_setting อยู่นอกช่วง [0, ${WITHDRAWAL_FEE_MAX}) — ถือว่ายังไม่ตั้ง (spec 12 กฎ 22)`)
    return null
  }
  return fee.toFixed()
}
