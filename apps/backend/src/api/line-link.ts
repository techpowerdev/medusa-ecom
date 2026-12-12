import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { LINE_LINK_BUSY } from "../modules/line-auth/errors"
import { linkAuthIdentityWorkflow, type LinkableActorType } from "../workflows/link-auth-identity"
import { unlinkLineIdentityWorkflow } from "../workflows/unlink-line-identity"

// LINE-5a/5b (spec 11 กฎ 10, 11, 18): handler ร่วมของ `/store/customers/me/line` และ `/affiliate/me/line`
// ความยาว/รูปแบบของ id_token ให้ provider ตัดสิน (กฎ 2) → LINE_ID_TOKEN_INVALID; friend_flag ที่ไม่ใช่ boolean ถูกเพิกเฉย (กฎ 15)
export const PostLineLinkSchema = z.object({
  id_token: z.string(),
  friend_flag: z.unknown().optional(),
})
export type PostLineLinkSchemaType = z.infer<typeof PostLineLinkSchema>

// `{ linked, password_login }` จาก identity ทุกตัวที่ผูก actor นี้ (แบบ GET /admin/users/:id/auth-providers ของ Medusa)
export async function lineLinkStatus(req: AuthenticatedMedusaRequest, res: MedusaResponse, actorType: LinkableActorType) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "auth_identity",
    fields: ["provider_identities.provider"],
    filters: { app_metadata: { [`${actorType}_id`]: req.auth_context.actor_id } },
  })
  const providers = data.flatMap((identity) => identity.provider_identities?.map((p) => p?.provider) ?? [])
  res.json({ linked: providers.includes("line"), password_login: providers.includes("emailpass") })
}

// error ของ Locking module (in-memory: Error ธรรมดา, redis: CONFLICT) ไม่มี code — จับจากข้อความของ Medusa 2.23.1
// acquireLockStep เรียก `locking.acquire` อย่างเดียว (ข้อความ "Timed-out acquiring lock." มาจาก `execute` ซึ่งเฉพาะ provider `line` ใช้
// และแปลงเป็น LINE_AUTH_BUSY เอง) — unit ยืนยันกับ provider จริงทั้งสองตัว
export const LOCK_FAILURE = /^Failed to acquire lock for key /

// รอ lock `auth-link:*` หมดเวลา → LINE_LINK_BUSY (ลองใหม่ได้) ไม่ใช่ 500 — ใช้ร่วมกันทั้งเชื่อมและยกเลิก
async function mapLockFailure<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (LOCK_FAILURE.test((error as Error)?.message ?? "")) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Linking is in progress, please try again", LINE_LINK_BUSY)
    }
    throw error
  }
}

export async function linkLine(
  req: AuthenticatedMedusaRequest<PostLineLinkSchemaType>,
  res: MedusaResponse,
  actorType: LinkableActorType
) {
  const { id_token, friend_flag } = req.validatedBody
  await mapLockFailure(() =>
    linkAuthIdentityWorkflow(req.scope).run({
      input: { actorType, actorId: req.auth_context.actor_id, idToken: id_token, friendFlag: friend_flag },
    })
  )
  res.json({ linked: true })
}

// LINE-5b (spec 11 กฎ 11): ยกเลิกเชื่อม — ต้องเหลือ emailpass ไม่งั้น LINE_UNLINK_LAST_METHOD
export async function unlinkLine(req: AuthenticatedMedusaRequest, res: MedusaResponse, actorType: LinkableActorType) {
  await mapLockFailure(() =>
    unlinkLineIdentityWorkflow(req.scope).run({ input: { actorType, actorId: req.auth_context.actor_id } })
  )
  res.json({ linked: false })
}
