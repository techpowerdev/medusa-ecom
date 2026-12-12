import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { AuthWorkflowEvents, Modules } from "@medusajs/framework/utils"
import { EmailTemplates } from "../modules/resend/templates"

// LINE-3b (spec 11 กฎ 7c, ADR-048 D9): requestVerificationWorkflow ของ Medusa emit event พร้อม `code`
// ส่งอีเมล OTP 6 หลัก (ไม่มีลิงก์) ไปที่อีเมลที่ขอ (`entity_id`) เฉพาะ provider `line_otp` — provider อื่นไม่ทำอะไร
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
  const expiresAt = data.expires_at ? new Date(data.expires_at).getTime() : Date.now()

  await container.resolve(Modules.NOTIFICATION).createNotifications({
    to: data.entity_id,
    channel: "email",
    template: EmailTemplates.LINE_EMAIL_OTP,
    data: { code: data.code, expires_in_minutes: 15 },
    trigger_type: AuthWorkflowEvents.VERIFICATION_REQUESTED,
    resource_id: data.auth_identity_id ?? undefined,
    resource_type: "auth_identity",
    // หนึ่งคำขอ = หนึ่งอีเมล (event ถูกส่งซ้ำ → ไม่ส่งซ้ำ); ไม่มีอีเมล/OTP ใน key
    idempotency_key: `line-email-otp:${data.auth_identity_id}:${expiresAt}`,
  })
}

export const config: SubscriberConfig = {
  event: AuthWorkflowEvents.VERIFICATION_REQUESTED,
}
