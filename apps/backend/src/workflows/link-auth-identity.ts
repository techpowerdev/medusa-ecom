import { randomUUID } from "crypto"
import { ContainerRegistrationKeys, isDefined, MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep, setAuthAppMetadataStep } from "@medusajs/medusa/core-flows"
import { LINE_ALREADY_LINKED, LINE_ID_TOKEN_INVALID } from "../modules/line-auth/errors"

// LINE-5a (spec 11 กฎ 10, 4a, 20; ADR-048 D3): เชื่อม identity LINE เข้ากับ customer/affiliate ที่ล็อกอินอยู่
// LINE user หนึ่งคน = auth identity เดียว ผูกได้ทั้ง customer_id และ affiliate_id — แต่ละ actor มี LINE ได้ตัวเดียว
export type LinkableActorType = "customer" | "affiliate"

export type LinkAuthIdentityInput = {
  actorType: LinkableActorType
  actorId: string
  idToken: string
  /** กฎ 15: ส่งต่อให้ provider เฉพาะเมื่อเป็น boolean */
  friendFlag?: unknown
}

// lock ตาม spec 11 Non-functional: รอได้ 5 วิ (ค่าเริ่มต้น 0 = throw ทันที) และหมดอายุเองถ้า process ตายระหว่างถือ
export const LOCK_TIMEOUT_SECONDS = 5
export const LOCK_TTL_SECONDS = 30

// กฎ 4a: แลก id_token ก่อนถือ lock ใดๆ — provider ถือ `auth-link:<identity>` เองตอนอัปเดต identity เดิม (lock ไม่ reentrant)
// สำเร็จหรือไม่ก็ไม่มี compensation: ผลเท่ากับการล็อกอินด้วย LINE หนึ่งครั้ง (อัปเดตแค่ user_metadata ของ provider)
export const resolveLineIdentityStep = createStep(
  "resolve-line-identity",
  async (input: { idToken: string; friendFlag?: unknown }, { container }) => {
    const body: Record<string, unknown> = { id_token: input.idToken }
    if (typeof input.friendFlag === "boolean") body.friend_flag = input.friendFlag

    const result = await container
      .resolve(Modules.AUTH)
      // AuthenticationInput.body ประกาศเป็น Record<string, string> แต่ provider อ่าน friend_flag แบบ boolean (กฎ 15 — แบบเดียวกับ POST /auth/<actor>/line)
      .authenticate("line", { url: "", headers: {}, query: {}, protocol: "", body: body as Record<string, string> })
    if (!result.success || !result.authIdentity) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "The LINE id_token is invalid", LINE_ID_TOKEN_INVALID)
    }
    return new StepResponse(result.authIdentity.id)
  }
)

// อ่านใต้ lock: identity ยังไม่ผูก actor ชนิดนี้ และ actor ยังไม่มี identity `line` ตัวอื่น
export const validateLineLinkableStep = createStep(
  "validate-line-linkable",
  async (input: { actorType: LinkableActorType; actorId: string; authIdentityId: string }, { container }) => {
    const key = `${input.actorType}_id`
    const identity = await container.resolve(Modules.AUTH).retrieveAuthIdentity(input.authIdentityId)

    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: owned } = await query.graph({
      entity: "auth_identity",
      fields: ["id", "provider_identities.provider"],
      filters: { app_metadata: { [key]: input.actorId } },
    })
    const actorHasLine = owned.some((i) => i.provider_identities?.some((p) => p?.provider === "line"))

    if (isDefined(identity.app_metadata?.[key]) || actorHasLine) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "The LINE account is already linked", LINE_ALREADY_LINKED)
    }
    return new StepResponse(void 0)
  }
)

export const linkAuthIdentityWorkflow = createWorkflow("link-auth-identity", function (input: LinkAuthIdentityInput) {
  const authIdentityId = resolveLineIdentityStep({ idToken: input.idToken, friendFlag: input.friendFlag })

  // ลำดับ lock ตายตัวทั้งระบบ: `auth-link:<actor>:<id>` → `auth-link:<identity>` (spec 11 Non-functional)
  // ownerId ต่อการรัน: ถ้า acquire ได้บาง key แล้วล้ม รอบที่ลองใหม่ของ acquireLockStep ยึด key ของตัวเองคืนได้
  const lock = transform({ input, authIdentityId }, ({ input, authIdentityId }) => ({
    key: [`auth-link:${input.actorType}:${input.actorId}`, `auth-link:${authIdentityId}`],
    ownerId: `link-auth-identity:${randomUUID()}`,
  }))
  acquireLockStep({
    key: lock.key,
    ownerId: lock.ownerId,
    timeout: LOCK_TIMEOUT_SECONDS,
    ttl: LOCK_TTL_SECONDS,
    executeOnSubWorkflow: true,
  })

  validateLineLinkableStep({ actorType: input.actorType, actorId: input.actorId, authIdentityId })
  // compensation ของ Medusa ลบ key ที่เพิ่งตั้ง
  setAuthAppMetadataStep({ authIdentityId, actorType: input.actorType, value: input.actorId })

  releaseLockStep({ key: lock.key, ownerId: lock.ownerId, executeOnSubWorkflow: true })

  return new WorkflowResponse({ linked: true as const })
})
