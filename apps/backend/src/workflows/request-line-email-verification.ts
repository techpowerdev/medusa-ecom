import { createHmac, randomUUID } from "crypto"
import { isDefined, isEmail, MedusaError, Modules } from "@medusajs/framework/utils"
import type { FilterableAuthVerificationProps, IAuthModuleService } from "@medusajs/framework/types"
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep, requestVerificationWorkflow } from "@medusajs/medusa/core-flows"
import { deriveLineSubKey, LINE_EMAIL_LOCK_LABEL } from "../lib/auth-providers"
import { normalizeEmail } from "../lib/normalize-email"
import { LINE_EMAIL_WINDOW_MS, lineEmailRequestLimited } from "../lib/line-email-limits"
import {
  LINE_EMAIL_INVALID,
  LINE_EMAIL_NOT_ALLOWED,
  LINE_EMAIL_VERIFICATION_LIMIT,
} from "../modules/line-auth/errors"
import { LOCK_TIMEOUT_SECONDS, LOCK_TTL_SECONDS, type LinkableActorType } from "./link-auth-identity"

// LINE-3b (spec 11 กฎ 7a, 7b; ADR-048 D9): ขอ OTP 6 หลักยืนยันอีเมลที่ผู้ใช้ LINE กรอกเอง
// ใช้ requestVerificationWorkflow ของ Medusa กับ provider `line_otp` — subscriber line-email-verification ส่งอีเมล
// LINE-4 เรียกซ้ำด้วย actorType "affiliate"
export type RequestLineEmailVerificationInput = {
  actorType: LinkableActorType
  authIdentityId: string
  email: unknown
}

export const ENTITY_TYPE = "line_email"
export const CODE_PROVIDER = "line_otp"
// RFC 5321: path ยาวสุด 254 ตัว
const MAX_EMAIL_LENGTH = 254

/** ชื่อ lock ของอีเมล: HMAC ด้วยกุญแจย่อยจาก JWT_SECRET — ข้อความ error ของ Locking module มีชื่อ key (กฎ 6) และเดากลับจากรายชื่ออีเมลไม่ได้ */
export const lineEmailLockKey = (email: string) => {
  const key = deriveLineSubKey(process.env, LINE_EMAIL_LOCK_LABEL)
  if (!key) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "JWT_SECRET is required for LINE email verification")
  }
  return `line-email:${createHmac("sha256", Buffer.from(key, "hex")).update(email).digest("hex")}`
}

/**
 * กฎ 7a (ใช้ร่วม request/confirm): identity LINE ที่ยังไม่ผูก actor ของ route นี้ และยังไม่มีอีเมล — อ่านจาก DB
 * ไม่งั้น 400 LINE_EMAIL_NOT_ALLOWED; คืน identity และ provider identity `line`
 */
export async function retrieveLineEmailIdentity(
  auth: IAuthModuleService,
  authIdentityId: string,
  actorType: LinkableActorType
) {
  const identity = await auth.retrieveAuthIdentity(authIdentityId, { relations: ["provider_identities"] })
  const line = identity.provider_identities?.find((p) => p.provider === "line")
  if (!line || isDefined(identity.app_metadata?.[`${actorType}_id`]) || line.user_metadata?.email) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Email verification is not available for this account",
      LINE_EMAIL_NOT_ALLOWED
    )
  }
  return { identity, line }
}

export const normalizeLineEmailStep = createStep("normalize-line-email", async (input: { email: unknown }) => {
  const email = typeof input.email === "string" ? normalizeEmail(input.email) : ""
  if (email.length > MAX_EMAIL_LENGTH || !isEmail(email)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "The email address is invalid", LINE_EMAIL_INVALID)
  }
  return new StepResponse(email)
})

// อ่านใต้ lock `[auth-link:<identity>, line-email:<อีเมล>]` — การนับ (กฎ 7b) กับการสร้างแถวอยู่ใน lock เดียวกัน
export const validateLineEmailRequestStep = createStep(
  "validate-line-email-request",
  async (input: { actorType: LinkableActorType; authIdentityId: string; email: string }, { container }) => {
    const auth = container.resolve(Modules.AUTH)
    const { identity } = await retrieveLineEmailIdentity(auth, input.authIdentityId, input.actorType)

    const now = Date.now()
    const ownRows = await auth.listAuthVerifications({ auth_identity_id: identity.id, entity_type: ENTITY_TYPE })
    // กฎ 7b(2): identity อื่นที่ขอ OTP ให้อีเมลนี้ภายใน 24 ชม. (แถวต่อ identity ต่ออีเมลมีแถวเดียว — provider upsert)
    // type ของ 2.23.1 ไม่ประกาศ operator/requested_at แต่ filter ส่งต่อถึง ORM ตรงตัว — ยืนยันใน integration (AC-350)
    const othersFilter = {
      entity_id: input.email,
      entity_type: ENTITY_TYPE,
      requested_at: { $gte: new Date(now - LINE_EMAIL_WINDOW_MS) },
      auth_identity_id: { $ne: identity.id },
    } as unknown as FilterableAuthVerificationProps
    const [, otherIdentities] = await auth.listAndCountAuthVerifications(othersFilter)
    if (lineEmailRequestLimited({ email: input.email, ownRows, otherIdentities, now })) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Too many verification requests, please try again later",
        LINE_EMAIL_VERIFICATION_LIMIT
      )
    }
    return new StepResponse(void 0)
  }
)

export const requestLineEmailVerificationWorkflow = createWorkflow(
  "request-line-email-verification",
  function (input: RequestLineEmailVerificationInput) {
    const email = normalizeLineEmailStep({ email: input.email })

    // ลำดับ lock ตายตัวทั้งระบบ: `auth-link:<identity>` → `line-email:<อีเมล>` (spec 11 Non-functional)
    // acquire ทีละ key: acquireLockStep แบบ array ที่ได้ key แรกแล้วรอ key ที่สองจนหมดเวลาจะ FAILED โดยไม่ compensate
    // → `auth-link:<identity>` ค้างจน ttl (login LINE ของคนนั้นติด — กฎ 4a); แยก step แล้ว key แรกถูกปล่อยด้วย compensation
    // key ของอีเมลเป็น HMAC (lineEmailLockKey) — ห้ามอีเมลใน log (กฎ 6)
    const lock = transform({ input, email }, ({ input, email }) => ({
      identityKey: `auth-link:${input.authIdentityId}`,
      emailKey: lineEmailLockKey(email),
      ownerId: `request-line-email-verification:${randomUUID()}`,
    }))
    acquireLockStep({
      key: lock.identityKey,
      ownerId: lock.ownerId,
      timeout: LOCK_TIMEOUT_SECONDS,
      ttl: LOCK_TTL_SECONDS,
      executeOnSubWorkflow: true,
    })
    acquireLockStep({
      key: lock.emailKey,
      ownerId: lock.ownerId,
      timeout: LOCK_TIMEOUT_SECONDS,
      ttl: LOCK_TTL_SECONDS,
      executeOnSubWorkflow: true,
    }).config({ name: "acquire-line-email-lock" })

    validateLineEmailRequestStep({ actorType: input.actorType, authIdentityId: input.authIdentityId, email })

    const verification = transform({ input, email }, ({ input, email }) => ({
      auth_identity_id: input.authIdentityId,
      entity_id: email,
      entity_type: ENTITY_TYPE,
      code_provider: CODE_PROVIDER,
    }))
    requestVerificationWorkflow.runAsStep({ input: verification })

    releaseLockStep({ key: lock.emailKey, ownerId: lock.ownerId, executeOnSubWorkflow: true }).config({
      name: "release-line-email-lock",
    })
    releaseLockStep({ key: lock.identityKey, ownerId: lock.ownerId, executeOnSubWorkflow: true })

    return new WorkflowResponse({ requested: true as const })
  }
)
