import { AuthenticatedMedusaRequest, MedusaResponse, refetchEntity } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { AFFILIATE_MODULE } from "../../../../../modules/affiliate"
import AffiliateModuleService from "../../../../../modules/affiliate/service"
import { getPayeeMissing } from "../../../../../modules/affiliate/utils/payee-profile"
import {
  maskPayoutDestination,
  type MaskedPayoutDestination,
  toAdminPayout,
  toPayeeDestination,
} from "../../../../../modules/affiliate/utils/payout-info"
import { cancelAffiliatePayoutWorkflow } from "../../../../../workflows/affiliate/affiliate-payout"
import { retrievePayeeProfile } from "../../../../../workflows/affiliate/affiliate-withdrawal"

/**
 * XP-N8 กฎ 30: ปลายทางที่จะ snapshot ถ้าอนุมัติตอนนี้ (mask) — ให้ prompt อนุมัติไม่ต้องดึงบัญชีเต็มมา browser
 * อ่าน field ที่ต้องใช้เอง (ไม่ขึ้นกับ fields ที่ client ขอ); ไม่ใช่ xendit + requested + ยังไม่มี destination → null
 * spec 12 กฎ 42b (KYC-5a): ปลายทางจาก profile — ใช้ประตูเดียวกับ approve (spec 13 กฎ 8: ครบ + verified) ไม่พร้อม → null (อนุมัติไม่ได้อยู่แล้ว)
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
  const service: AffiliateModuleService = req.scope.resolve(AFFILIATE_MODULE)
  const profile = await retrievePayeeProfile(service, payout.affiliate_id)
  if (!profile || getPayeeMissing(profile).length) {
    return null
  }
  return maskPayoutDestination(toPayeeDestination(profile))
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
