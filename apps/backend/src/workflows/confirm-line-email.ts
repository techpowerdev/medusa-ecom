import { randomUUID } from "crypto"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import {
  LINE_EMAIL_VERIFICATION_EXPIRED,
  LINE_EMAIL_VERIFICATION_INVALID,
  LINE_EMAIL_VERIFICATION_LOCKED,
} from "../modules/line-auth/errors"
import type { LineOtpFailure } from "../modules/line-email-otp/service"
import { LOCK_TIMEOUT_SECONDS, LOCK_TTL_SECONDS, type LinkableActorType } from "./link-auth-identity"
import { CODE_PROVIDER, retrieveLineEmailIdentity } from "./request-line-email-verification"

// LINE-3c (spec 11 กฎ 7c; ADR-048 D9): ยืนยัน OTP 6 หลักของ provider `line_otp` แล้วตั้งอีเมลของ identity LINE
// อีเมลตั้งได้ทางนี้ทางเดียว; LINE-4 เรียกซ้ำด้วย actorType "affiliate"
export type ConfirmLineEmailInput = {
  actorType: LinkableActorType
  authIdentityId: string
  code: string
}

const FAILURE_CODES: Record<LineOtpFailure, string> = {
  invalid: LINE_EMAIL_VERIFICATION_INVALID,
  locked: LINE_EMAIL_VERIFICATION_LOCKED,
  expired: LINE_EMAIL_VERIFICATION_EXPIRED,
}

const verificationFailed = (failure: LineOtpFailure = "invalid") =>
  new MedusaError(MedusaError.Types.INVALID_DATA, "The verification code is not valid", FAILURE_CODES[failure])

// อ่านใต้ lock `auth-link:<identity>`: แถว `line_otp` ที่ยังไม่ verified และไม่ superseded (เลือกแบบเดียวกับ provider)
// ไม่มี (ไม่เคยขอ, ใช้แล้ว, OTP ของ identity อื่น) → INVALID ก่อนตรวจกฎ 7a — "ใช้แล้ว → INVALID" (กฎ 7c)
export const findActiveLineEmailVerificationStep = createStep(
  "find-active-line-email-verification",
  async (input: { actorType: LinkableActorType; authIdentityId: string }, { container }) => {
    const auth = container.resolve(Modules.AUTH)
    const rows = await auth.listAuthVerifications({ auth_identity_id: input.authIdentityId, code_provider: CODE_PROVIDER })
    const active = rows
      .filter((r) => !r.verified_at && !(r.provider_metadata as { superseded?: boolean } | null)?.superseded)
      .sort((a, b) => new Date(b.requested_at).getTime() - new Date(a.requested_at).getTime())[0]
    if (!active) {
      throw verificationFailed()
    }
    const { line } = await retrieveLineEmailIdentity(auth, input.authIdentityId, input.actorType)
    return new StepResponse({ email: active.entity_id, providerIdentityId: line.id })
  }
)

type EmailKeys = { email?: unknown; email_source?: unknown }

// อ่าน user_metadata ล่าสุดแล้วตั้งเฉพาะ email/email_source; compensation คืนเฉพาะสอง key นี้
// updateProviderIdentities ของ 2.23.1 merge JSON เข้ากับค่าเดิม — key ที่ต้องลบส่งเป็น `undefined` (review #810)
export const setLineIdentityEmailStep = createStep(
  "set-line-identity-email",
  async (input: { providerIdentityId: string; email: string }, { container }) => {
    const auth = container.resolve(Modules.AUTH)
    const [current] = await auth.listProviderIdentities({ id: [input.providerIdentityId] })
    const metadata = current.user_metadata ?? {}
    const previous: EmailKeys = { email: metadata.email, email_source: metadata.email_source }
    await auth.updateProviderIdentities({
      id: input.providerIdentityId,
      user_metadata: { ...metadata, email: input.email, email_source: "verified" },
    })
    return new StepResponse(void 0, { id: input.providerIdentityId, previous })
  },
  async (saved, { container }) => {
    if (!saved) return
    const auth = container.resolve(Modules.AUTH)
    const [current] = await auth.listProviderIdentities({ id: [saved.id] })
    await auth.updateProviderIdentities({
      id: saved.id,
      user_metadata: { ...(current.user_metadata ?? {}), ...saved.previous },
    })
  }
)

// step สุดท้าย: provider ไม่ throw เมื่อรหัสผิด (ตัวนับ attempts ต้องคงอยู่) — คืนแถวที่ verified_at ว่าง + provider_metadata.failure
// throw ที่นี่ทำให้ setLineIdentityEmailStep ถอยอีเมลคืน
export const confirmLineEmailVerificationStep = createStep(
  "confirm-line-email-verification",
  async (input: { authIdentityId: string; code: string }, { container }) => {
    const auth = container.resolve(Modules.AUTH)
    let result: Awaited<ReturnType<typeof auth.confirmAuthVerification>>
    try {
      result = await auth.confirmAuthVerification({
        auth_identity_id: input.authIdentityId,
        code: input.code,
        code_provider: CODE_PROVIDER,
      })
    } catch (error) {
      // provider: ไม่พบแถว active (NOT_ALLOWED) / รหัสว่าง (INVALID_DATA)
      const type = (error as MedusaError)?.type
      if (type === MedusaError.Types.NOT_ALLOWED || type === MedusaError.Types.INVALID_DATA) {
        throw verificationFailed()
      }
      throw error
    }
    if (!result.verified_at) {
      const failure = (result.provider_metadata as { failure?: LineOtpFailure } | null)?.failure
      throw verificationFailed(failure && failure in FAILURE_CODES ? failure : "invalid")
    }
    return new StepResponse(result.entity_id)
  }
)

export const confirmLineEmailWorkflow = createWorkflow("confirm-line-email", function (input: ConfirmLineEmailInput) {
  // lock เดียวกับ provider `line` (กฎ 4a) และ request — ไม่เรียก authenticate("line") ภายใน lock (ไม่ reentrant)
  // ownerId ต่อการรัน แบบเดียวกับ unlink-line-identity
  const lock = transform({ input }, ({ input }) => ({
    key: `auth-link:${input.authIdentityId}`,
    ownerId: `confirm-line-email:${randomUUID()}`,
  }))
  acquireLockStep({
    key: lock.key,
    ownerId: lock.ownerId,
    timeout: LOCK_TIMEOUT_SECONDS,
    ttl: LOCK_TTL_SECONDS,
    executeOnSubWorkflow: true,
  })

  const active = findActiveLineEmailVerificationStep({ actorType: input.actorType, authIdentityId: input.authIdentityId })
  setLineIdentityEmailStep({ providerIdentityId: active.providerIdentityId, email: active.email })
  const email = confirmLineEmailVerificationStep({ authIdentityId: input.authIdentityId, code: input.code })

  releaseLockStep({ key: lock.key, ownerId: lock.ownerId, executeOnSubWorkflow: true })

  return new WorkflowResponse({ email })
})
