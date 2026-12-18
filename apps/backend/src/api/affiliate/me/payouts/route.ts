import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { PORTAL_PAYOUT_FIELDS } from "../../helpers"
import { GetAffiliateListSchemaType } from "../../validators"

// payout ของตัวเองเท่านั้น (อ่านอย่างเดียว; Q6) ใหม่สุดก่อน
export async function GET(
  req: AuthenticatedMedusaRequest<unknown, GetAffiliateListSchemaType>,
  res: MedusaResponse
) {
  const { limit, offset } = req.validatedQuery
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: payouts, metadata } = await query.graph({
    entity: "affiliate_payout",
    fields: PORTAL_PAYOUT_FIELDS,
    filters: { affiliate_id: req.auth_context.actor_id },
    pagination: { skip: offset, take: limit, order: { created_at: "DESC", id: "DESC" } },
  })

  res.json({ payouts, count: metadata?.count ?? 0, limit, offset })
}
