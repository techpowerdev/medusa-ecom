import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { AFFILIATE_SETTING_SCOPE, readWithdrawalFee } from "../../../../modules/affiliate/utils/withdrawal-fee"
import { updateAffiliateSettingsWorkflow } from "../../../../workflows/affiliate/affiliate-settings"
import type { AdminUpdateAffiliateSettings } from "../validators"

// spec 12 กฎ 22 (XP-3b): /admin/* บังคับ auth ของ admin user โดย Medusa อยู่แล้ว
async function currentWithdrawalFee(req: AuthenticatedMedusaRequest): Promise<string | null> {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "affiliate_setting",
    fields: ["withdrawal_fee", "raw_withdrawal_fee"],
    filters: { scope: AFFILIATE_SETTING_SCOPE },
  })
  return readWithdrawalFee(data[0], req.scope.resolve(ContainerRegistrationKeys.LOGGER))
}

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json({ withdrawal_fee: await currentWithdrawalFee(req) })
}

export async function POST(req: AuthenticatedMedusaRequest<AdminUpdateAffiliateSettings>, res: MedusaResponse) {
  await updateAffiliateSettingsWorkflow(req.scope).run({
    input: { withdrawal_fee: req.validatedBody.withdrawal_fee, updated_by: req.auth_context.actor_id },
  })
  res.json({ withdrawal_fee: await currentWithdrawalFee(req) })
}
