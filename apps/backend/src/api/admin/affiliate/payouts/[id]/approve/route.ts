import { AuthenticatedMedusaRequest, MedusaResponse, refetchEntity } from "@medusajs/framework/http"
import { toAdminPayout } from "../../../../../../modules/affiliate/utils/payout-info"
import { approveAffiliateWithdrawalWorkflow } from "../../../../../../workflows/affiliate/approve-affiliate-withdrawal"
import { AdminApprovePayout } from "../../../validators"

// spec 12 XP-5a (กฎ 9–11): แอดมินอนุมัติคำขอถอน → ส่งโอนผ่าน Xendit; approved_by = admin ที่ login (กฎ 10)
// ผลไม่แน่ชัดจาก Xendit = 200 + processing (job XP-7 ตามต่อ); Xendit ปฏิเสธ = 400 XENDIT_PAYOUT_REJECTED + payout กลับ requested
export async function POST(req: AuthenticatedMedusaRequest<AdminApprovePayout>, res: MedusaResponse) {
  await approveAffiliateWithdrawalWorkflow(req.scope).run({
    input: { id: req.params.id, approved_by: req.auth_context.actor_id },
  })
  const payout = await refetchEntity({
    entity: "affiliate_payout",
    idOrFilter: req.params.id,
    scope: req.scope,
    fields: req.queryConfig.fields,
  })
  res.json({ payout: toAdminPayout(payout) })
}
