import { randomUUID } from "crypto"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { LINE_UNLINK_LAST_METHOD } from "../modules/line-auth/errors"
import { LOCK_TIMEOUT_SECONDS, LOCK_TTL_SECONDS, type LinkableActorType } from "./link-auth-identity"

// LINE-5b (spec 11 กฎ 11, 20; ADR-048 D3): ยกเลิกเชื่อม LINE ของ customer/affiliate ที่ล็อกอินอยู่
// ห้ามถอดวิธีล็อกอินสุดท้าย และลบเฉพาะ key `<actor>_id` — actor ชนิดอื่นบน identity เดียวกันไม่ถูกแตะ
export type UnlinkLineIdentityInput = {
  actorType: LinkableActorType
  actorId: string
}

const providersOf = (identity: { provider_identities?: ({ provider?: string } | null)[] | null }) =>
  identity.provider_identities?.map((p) => p?.provider) ?? []

// อ่านใต้ lock ของ actor: ต้องมี identity `emailpass` (ที่ไม่ใช่ identity LINE) ผูก actor เดียวกัน
// คืน id ของ identity LINE ที่ผูกอยู่ (null = ไม่ได้เชื่อม → ไม่มีอะไรต้องลบ)
export const validateLineUnlinkableStep = createStep(
  "validate-line-unlinkable",
  async (input: UnlinkLineIdentityInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: owned } = await query.graph({
      entity: "auth_identity",
      fields: ["id", "provider_identities.provider"],
      filters: { app_metadata: { [`${input.actorType}_id`]: input.actorId } },
    })
    const line = owned.find((i) => providersOf(i).includes("line"))
    const passwordLogin = owned.some((i) => i !== line && providersOf(i).includes("emailpass"))

    if (!passwordLogin) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Cannot unlink the last login method",
        LINE_UNLINK_LAST_METHOD
      )
    }
    return new StepResponse(line?.id ?? null)
  }
)

// setAuthAppMetadataStep({ value: null }) ของ Medusa เหลือ key ค่า null → link/สมัครครั้งต่อไป throw "already exists"
// จึงลบ key ออกจริง; compensation คืนค่าเดิม
// updateAuthIdentities merge JSON เข้ากับค่าเดิม (repository ของ Medusa 2.23.1 `assign(..., { mergeObjectProperties: true })`)
// การส่ง object ที่ไม่มี key จึงไม่ลบ — ต้องส่ง key เป็น `undefined` (merge ตั้ง undefined แล้ว JSON ตัด key ทิ้งตอนบันทึก; AC-333 ตรวจใน DB)
export const removeAuthAppMetadataKeyStep = createStep(
  "remove-auth-app-metadata-key",
  async (input: { authIdentityId: string | null; actorType: LinkableActorType }, { container }) => {
    if (!input.authIdentityId) return new StepResponse(void 0)

    const auth = container.resolve(Modules.AUTH)
    const key = `${input.actorType}_id`
    const identity = await auth.retrieveAuthIdentity(input.authIdentityId)
    const oldValue = identity.app_metadata?.[key]
    await auth.updateAuthIdentities({ id: identity.id, app_metadata: { [key]: undefined } })

    return new StepResponse(void 0, { id: identity.id, key, oldValue })
  },
  async (removed, { container }) => {
    if (!removed) return
    const auth = container.resolve(Modules.AUTH)
    await auth.updateAuthIdentities({ id: removed.id, app_metadata: { [removed.key]: removed.oldValue } })
  }
)

export const unlinkLineIdentityWorkflow = createWorkflow("unlink-line-identity", function (input: UnlinkLineIdentityInput) {
  // ลำดับ lock ตายตัวทั้งระบบ: `auth-link:<actor>:<id>` → `auth-link:<identity>` (spec 11 Non-functional)
  // ownerId ต่อการรัน แบบเดียวกับ link-auth-identity (รอบที่ลองใหม่ของ acquireLockStep ยึด key ของตัวเองคืนได้)
  const actorLock = transform({ input }, ({ input }) => ({
    key: `auth-link:${input.actorType}:${input.actorId}`,
    ownerId: `unlink-line-identity:${randomUUID()}`,
  }))
  acquireLockStep({
    key: actorLock.key,
    ownerId: actorLock.ownerId,
    timeout: LOCK_TIMEOUT_SECONDS,
    ttl: LOCK_TTL_SECONDS,
    executeOnSubWorkflow: true,
  })

  const authIdentityId = validateLineUnlinkableStep(input)

  // app_metadata เป็น read-modify-write ทั้งก้อน: กันการเชื่อม actor ชนิดอื่นบน identity เดียวกันพร้อมกัน
  // (link-auth-identity ถือ `auth-link:<identity>`) ไม่ให้ key ของอีกฝั่งหาย
  const identityLock = transform({ authIdentityId, actorLock }, ({ authIdentityId, actorLock }) => ({
    key: authIdentityId ? [`auth-link:${authIdentityId}`] : [],
    ownerId: actorLock.ownerId,
  }))
  acquireLockStep({
    key: identityLock.key,
    ownerId: identityLock.ownerId,
    timeout: LOCK_TIMEOUT_SECONDS,
    ttl: LOCK_TTL_SECONDS,
    executeOnSubWorkflow: true,
  }).config({ name: "acquire-identity-lock" })

  removeAuthAppMetadataKeyStep({ authIdentityId, actorType: input.actorType })

  releaseLockStep({ key: identityLock.key, ownerId: identityLock.ownerId, executeOnSubWorkflow: true }).config({
    name: "release-identity-lock",
  })
  releaseLockStep({ key: actorLock.key, ownerId: actorLock.ownerId, executeOnSubWorkflow: true })

  return new WorkflowResponse({ linked: false as const })
})
