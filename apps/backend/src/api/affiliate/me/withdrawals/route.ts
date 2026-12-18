import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requestAffiliateWithdrawalWorkflow } from "../../../../workflows/affiliate/affiliate-withdrawal"
import { refetchPortalPayout } from "../../helpers"
import { PostAffiliateWithdrawalSchemaType } from "../../validators"

// spec 12 XP-4 (กฎ 3–5): ขอถอนทั้งยอดที่ถอนได้ → payout `requested` แบบ xendit (แอดมินอนุมัติก่อนโอน — owner ข้อ 1)
// ไม่ใช่ POST /affiliate/me/payouts (AC-32 คง 404)
export async function POST(
  req: AuthenticatedMedusaRequest<PostAffiliateWithdrawalSchemaType>,
  res: MedusaResponse
) {
  const { result } = await requestAffiliateWithdrawalWorkflow(req.scope).run({
    input: { affiliate_id: req.auth_context.actor_id, ...req.validatedBody },
  })
  res.json({ payout: await refetchPortalPayout(result.id, req.scope) })
}
