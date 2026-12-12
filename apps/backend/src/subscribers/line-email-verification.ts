import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { AuthWorkflowEvents, MedusaError, Modules } from "@medusajs/framework/utils"
import { deriveLineSubKey, LINE_OTP_ENCRYPTION_LABEL, parseLineOtpEncryptionKey } from "../lib/auth-providers"
import { assertCiphertext, encryptSecret } from "../modules/evoucher/utils/crypto"
import { LINE_OTP_TTL_SECONDS } from "../modules/line-email-otp/constants"
import { EmailTemplates } from "../modules/resend/templates"

// LINE-3b (spec 11 กฎ 7c, ADR-048 D9): requestVerificationWorkflow ของ Medusa emit event พร้อม `code`
// ส่งอีเมล OTP 6 หลัก (ไม่มีลิงก์) ไปที่อีเมลที่ขอ (`entity_id`) เฉพาะ provider `line_otp` — provider อื่นไม่ทำอะไร
// OTP ใน notification.data เป็น ciphertext แบบ EV-4 (spec 02 กฎ 16) — DB/notification-local ไม่เห็นเลขดิบ; Resend ถอดตอน render
// ไม่ log อีเมลหรือ OTP (กฎ 6)
type VerificationRequested = {
  entity_id: string
  code_provider: string
  auth_identity_id?: string | null
  code?: string
  expires_at?: Date | string
}

export default async function lineEmailVerificationHandler({
  event: { data },
  container,
}: SubscriberArgs<VerificationRequested>) {
  if (data.code_provider !== "line_otp" || !data.code) {
    return
  }
  // provider line_otp คืน expires_at เสมอ — ไม่มีแปลว่า payload ผิดรูป (idempotency key ต้องคงที่เมื่อ event ถูกส่งซ้ำ)
  if (!data.expires_at || !data.auth_identity_id) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "line_otp verification event is missing expires_at or auth_identity_id")
  }
  const code = encryptSecret(data.code, parseLineOtpEncryptionKey(deriveLineSubKey(process.env, LINE_OTP_ENCRYPTION_LABEL)))
  assertCiphertext(code)

  await container.resolve(Modules.NOTIFICATION).createNotifications({
    to: data.entity_id,
    channel: "email",
    template: EmailTemplates.LINE_EMAIL_OTP,
    data: { code, expires_in_minutes: LINE_OTP_TTL_SECONDS / 60 },
    trigger_type: AuthWorkflowEvents.VERIFICATION_REQUESTED,
    resource_id: data.auth_identity_id,
    resource_type: "auth_identity",
    // หนึ่งคำขอ = หนึ่งอีเมล (event ถูกส่งซ้ำ → ไม่ส่งซ้ำ); ไม่มีอีเมล/OTP ใน key
    idempotency_key: `line-email-otp:${data.auth_identity_id}:${new Date(data.expires_at).getTime()}`,
  })
}

export const config: SubscriberConfig = {
  event: AuthWorkflowEvents.VERIFICATION_REQUESTED,
}
