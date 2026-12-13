import type { FieldErrorMap } from "@lib/forms/form-data"

import { GENERIC_ERROR_MESSAGE } from "./error-message"
import { LINE_EMAIL_ERROR_FIELD, LINE_EMAIL_ERROR_MESSAGES } from "./line-login-messages"
import { lineErrorCode, MedusaApiError } from "./medusa-api-error"

// LINE-6b → LINE-8a (spec 11 กฎ 14, 16): error ของ route ขอ/ยืนยัน OTP (ร้าน `/store/customers/line-email/*`, portal `/affiliate/line-email/*`)
// → error ราย field/ระดับฟอร์ม; 401 (token ของ pending หมดอายุ) → `expired` ให้ผู้เรียกลบ pending ของ actor ตัวเองแล้วไปหน้า login
// log มีเฉพาะประเภทเหตุ + code (กฎ 6)
export type LineFormError = { expired: true } | { fieldErrors: FieldErrorMap } | { error: string }

export function lineFormErrorOf(error: unknown, context: string): LineFormError {
  if (error instanceof MedusaApiError && error.status === 401) return { expired: true }
  const code = lineErrorCode(error)
  console.warn("LINE signup failed", { reason: context, code: code ?? undefined })
  if (!code) return { error: GENERIC_ERROR_MESSAGE }
  const field = LINE_EMAIL_ERROR_FIELD[code]
  return field ? { fieldErrors: { [field]: LINE_EMAIL_ERROR_MESSAGES[code] } } : { error: LINE_EMAIL_ERROR_MESSAGES[code] }
}
