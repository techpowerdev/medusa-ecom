import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { upsertAffiliatePayeeProfileWorkflow } from "../../../../workflows/affiliate/payee-profile"
import { readPayeeProfile, toPortalPayeeResponse } from "../../helpers"
import { PostAffiliatePayeeSchemaType } from "../../validators"

// spec 13 KYC-3: ข้อมูลผู้รับเงินของ affiliate เอง (ไม่มี id ใน path — กฎ 12); auth + สถานะ: src/api/affiliate/middlewares.ts
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json(toPortalPayeeResponse(await readPayeeProfile(req.auth_context.actor_id, req.scope)))
}

export async function POST(req: AuthenticatedMedusaRequest<PostAffiliatePayeeSchemaType>, res: MedusaResponse) {
  const affiliateId = req.auth_context.actor_id
  await upsertAffiliatePayeeProfileWorkflow(req.scope).run({
    input: { affiliate_id: affiliateId, body: req.validatedBody },
  })
  res.json(toPortalPayeeResponse(await readPayeeProfile(affiliateId, req.scope)))
}
