import { AuthenticatedMedusaRequest, MedusaResponse, refetchEntity } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  isXenditPayoutReady,
  maskPayoutDestination,
  type MaskedPayoutDestination,
  toAdminPayout,
} from "../../../../../modules/affiliate/utils/payout-info"
import { cancelAffiliatePayoutWorkflow } from "../../../../../workflows/affiliate/affiliate-payout"
import { toPayoutDestination } from "../../../../../workflows/affiliate/approve-affiliate-withdrawal"

/**
 * XP-N8 กฎ 30: ปลายทางที่จะ snapshot ถ้าอนุมัติตอนนี้ (mask) — ให้ prompt อนุมัติไม่ต้องดึง payout_info เต็มมา browser
 * อ่าน field ที่ต้องใช้เอง (ไม่ขึ้นกับ fields ที่ client ขอ); ไม่ใช่ xendit + requested + ยังไม่มี destination + payout_info พร้อม → null
 */
async function destinationPreview(req: AuthenticatedMedusaRequest, id: string): Promise<MaskedPayoutDestination | null> {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [payout],
  } = await query.graph({
    entity: "affiliate_payout",
    fields: ["method", "status", "destination", "affiliate_id"],
    filters: { id },
  })
  if (!payout || payout.method !== "xendit" || payout.status !== "requested" || payout.destination) {
    return null
  }
  const {
    data: [affiliate],
  } = await query.graph({ entity: "affiliate", fields: ["payout_info"], filters: { id: payout.affiliate_id } })
  if (!affiliate || !isXenditPayoutReady(affiliate.payout_info)) {
    return null
  }
  return maskPayoutDestination(toPayoutDestination(affiliate.payout_info as Record<string, unknown>))
}

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const payout = await refetchEntity({
    entity: "affiliate_payout",
    idOrFilter: req.params.id,
    scope: req.scope,
    fields: req.queryConfig.fields,
    options: { throwIfKeyNotFound: true },
  })
  res.json({ payout: { ...toAdminPayout(payout), destination_preview: await destinationPreview(req, req.params.id) } })
}

// AF-9: cancel a draft payout (soft-delete, Q9); paid → 400 NOT_ALLOWED
export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await cancelAffiliatePayoutWorkflow(req.scope).run({ input: { id: req.params.id } })
  res.json({ id: req.params.id, object: "affiliate_payout", deleted: true })
}
