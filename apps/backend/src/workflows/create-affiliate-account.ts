import { randomUUID } from "crypto"
import { isDefined, MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { createAffiliateStep } from "./steps/create-affiliate"
import { getAuthIdentityEmailStep } from "./steps/get-auth-identity-email"
import { setAuthAppMetadataKeyStep } from "./steps/auth-app-metadata-key"
import { LOCK_TIMEOUT_SECONDS, LOCK_TTL_SECONDS } from "./link-auth-identity"
import { createPayeeProfileStep, type PayeeBody, validatePayeeRegistrationStep } from "./affiliate/payee-profile"

// spec 13 กฎ 18a (KYC-3 → KYC-6b2): body เดิม `{ name, code }` (ไม่มี profile) หรือ body ใหม่ `{ code, payee }` (name คำนวณจากชื่อ-นามสกุล)
export type CreateAffiliateAccountInput = {
  authIdentityId: string
  code: string
} & ({ name: string; payee?: undefined } | { name?: undefined; payee: PayeeBody })

// spec 11 กฎ 21a (LINE-N4): อ่าน identity ใต้ lock — ยิงพร้อมกันด้วย token เดียวกัน สายที่สองเห็น key ของสายแรก
export const validateAffiliateKeyUnsetStep = createStep(
  "validate-affiliate-key-unset",
  async (authIdentityId: string, { container }) => {
    const identity = await container.resolve(Modules.AUTH).retrieveAuthIdentity(authIdentityId)
    if (isDefined(identity.app_metadata?.affiliate_id)) {
      // ข้อความเดียวกับ guard ของ route /affiliate/register
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Request already authenticated as an affiliate.")
    }
    return new StepResponse(void 0)
  }
)

// Medusa "custom actor type" pattern: create the actor, then set app_metadata.affiliate_id
// กฎ 21 (LINE-N4): ถือ `auth-link:<identity>` ตั้งแต่ก่อนอ่านอีเมล/ตรวจซ้ำจนตั้ง key เสร็จ (ลำดับ lock เดียวกับ link-auth-identity)
// ตั้ง key ด้วย setAuthAppMetadataKeyStep — เขียนเฉพาะ `affiliate_id` และ compensation ลบ key ได้จริง (LINE-N1)
// spec 13 (KYC-3): ตรวจข้อมูลผู้รับเงินทั้งหมด (รวมที่อยู่กับ dataset) ก่อนเขียนใดๆ → สร้าง affiliate → profile → ตั้ง key เป็น step สุดท้าย (กฎ 18)
export const createAffiliateAccountWorkflow = createWorkflow(
  "create-affiliate-account",
  function (input: CreateAffiliateAccountInput) {
    const payee = validatePayeeRegistrationStep(input.payee)

    const lock = transform({ input }, ({ input }) => ({
      key: `auth-link:${input.authIdentityId}`,
      ownerId: `create-affiliate-account:${randomUUID()}`,
    }))
    acquireLockStep({
      key: lock.key,
      ownerId: lock.ownerId,
      timeout: LOCK_TIMEOUT_SECONDS,
      ttl: LOCK_TTL_SECONDS,
      executeOnSubWorkflow: true,
    })

    validateAffiliateKeyUnsetStep(input.authIdentityId)
    const email = getAuthIdentityEmailStep(input.authIdentityId)

    const affiliateData = transform({ input, email, payee }, ({ input, email, payee }) => ({
      email,
      name: payee ? `${payee.first_name} ${payee.last_name}` : (input.name as string),
      code: input.code,
    }))
    const affiliate = createAffiliateStep(affiliateData)
    createPayeeProfileStep(
      transform({ affiliate, payee }, ({ affiliate, payee }) => ({ affiliate_id: affiliate.id, data: payee }))
    )

    setAuthAppMetadataKeyStep({
      authIdentityId: input.authIdentityId,
      actorType: "affiliate",
      value: affiliate.id,
    })

    releaseLockStep({ key: lock.key, ownerId: lock.ownerId, executeOnSubWorkflow: true })

    return new WorkflowResponse(affiliate)
  }
)
