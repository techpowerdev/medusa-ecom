import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { LINE_LINK_BUSY } from "../modules/line-auth/errors"
import { linkAuthIdentityWorkflow, type LinkableActorType } from "../workflows/link-auth-identity"

// LINE-5a (spec 11 กฎ 10, 18): handler ร่วมของ `/store/customers/me/line` และ `/affiliate/me/line`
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
export const LOCK_FAILURE = /^(Timed-out acquiring lock\.|Failed to acquire lock for key )/

export async function linkLine(
  req: AuthenticatedMedusaRequest<PostLineLinkSchemaType>,
  res: MedusaResponse,
  actorType: LinkableActorType
) {
  const { id_token, friend_flag } = req.validatedBody
  try {
    await linkAuthIdentityWorkflow(req.scope).run({
      input: { actorType, actorId: req.auth_context.actor_id, idToken: id_token, friendFlag: friend_flag },
    })
  } catch (error) {
    if (LOCK_FAILURE.test((error as Error)?.message ?? "")) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Linking is in progress, please try again", LINE_LINK_BUSY)
    }
    throw error
  }
  res.json({ linked: true })
}
