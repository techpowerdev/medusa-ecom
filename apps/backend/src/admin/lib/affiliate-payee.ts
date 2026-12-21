import { AFFILIATE_PAYEE_INCOMPLETE_MESSAGE } from "../../modules/affiliate/errors"
import { t } from "../i18n/t"
import type { PayeeVerificationStatus } from "./affiliate"
import { isConflict } from "./fetch-error"

// spec 13 KYC-7b2 (AC-429, กฎ 20): ส่วน pure ของปุ่ม Verify/Reject ใน drawer "Payee profile"

/** Verify ได้เมื่อยังไม่ verified และ `missing` เหลือแค่ `verification` (ไม่งั้น backend ตอบ 400 AFFILIATE_PAYEE_INCOMPLETE) */
export const canVerifyPayee = (status: PayeeVerificationStatus, missing: readonly string[]) =>
  status !== "verified" && missing.every((code) => code === "verification")

/** Reject ได้เมื่อยังไม่ rejected — รวม verified (แอดมินถอนการยืนยันเมื่อพบปัญหาภายหลัง) */
export const canRejectPayee = (status: PayeeVerificationStatus) => status !== "rejected"

// validator ของ reject (KYC-7b1) = `reason` trim 1–500 บังคับ — ตรวจก่อนส่ง (ไม่มี request)
export const PAYEE_REJECT_REASON_MAX = 500

export const payeeRejectReason = (reason: string): { reason: string } | { error: string } => {
  const trimmed = reason.trim()
  if (!trimmed) {
    return { error: t("ecom-affiliate", "payee.rejectPrompt.errors.required") }
  }
  if (trimmed.length > PAYEE_REJECT_REASON_MAX) {
    return { error: t("ecom-affiliate", "payee.rejectPrompt.errors.tooLong", { max: PAYEE_REJECT_REASON_MAX }) }
  }
  return { reason: trimmed }
}

/**
 * FetchError ของ JS SDK 2.23.1 เก็บแค่ message + status (ไม่มี `code`): 409 = AFFILIATE_PAYEE_CHANGED (route นี้มี 409 รหัสเดียว — แบบ AF-N5),
 * 400 AFFILIATE_PAYEE_INCOMPLETE หาจากข้อความคงที่ของ backend; อื่น = message เดิม
 */
export const payeeActionErrorMessage = (error: Error): string => {
  if (isConflict(error)) {
    return t("ecom-affiliate", "payee.errors.changed")
  }
  if (error.message === AFFILIATE_PAYEE_INCOMPLETE_MESSAGE) {
    return t("ecom-affiliate", "payee.errors.incomplete")
  }
  return error.message
}
