import { AuthenticatedMedusaRequest, MedusaResponse, refetchEntity } from "@medusajs/framework/http"
import { toAdminPayout } from "../../../../../../modules/affiliate/utils/payout-info"
import { rejectAffiliateWithdrawalWorkflow } from "../../../../../../workflows/affiliate/affiliate-withdrawal"
import { AdminRejectPayout } from "../../../validators"

// spec 12 XP-5b (กฎ 2, 9): ปฏิเสธคำขอถอน xendit `requested` → rejected (entry กลับมาถอนใหม่ได้)
export async function POST(req: AuthenticatedMedusaRequest<AdminRejectPayout>, res: MedusaResponse) {
  await rejectAffiliateWithdrawalWorkflow(req.scope).run({
    input: { id: req.params.id, reason: req.validatedBody.reason },
  })
  const payout = await refetchEntity({
    entity: "affiliate_payout",
    idOrFilter: req.params.id,
    scope: req.scope,
    fields: req.queryConfig.fields,
  })
  res.json({ payout: toAdminPayout(payout) })
}
