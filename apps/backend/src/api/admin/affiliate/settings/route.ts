import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { AFFILIATE_SETTING_SCOPE, readWithdrawalFee } from "../../../../modules/affiliate/utils/withdrawal-fee"
import { readWhtRate } from "../../../../modules/affiliate/utils/withholding"
import { updateAffiliateSettingsWorkflow } from "../../../../workflows/affiliate/affiliate-settings"
import type { AdminUpdateAffiliateSettings } from "../validators"

// spec 12 กฎ 22 (XP-3b), 43a (XP-N19): /admin/* บังคับ auth ของ admin user โดย Medusa อยู่แล้ว
async function currentSettings(req: AuthenticatedMedusaRequest) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
  const { data } = await query.graph({
    entity: "affiliate_setting",
    fields: ["withdrawal_fee", "raw_withdrawal_fee", "withdrawal_wht_rate", "raw_withdrawal_wht_rate"],
    filters: { scope: AFFILIATE_SETTING_SCOPE },
  })
  return { withdrawal_fee: readWithdrawalFee(data[0], logger), withdrawal_wht_rate: readWhtRate(data[0], logger) }
}

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json(await currentSettings(req))
}

export async function POST(req: AuthenticatedMedusaRequest<AdminUpdateAffiliateSettings>, res: MedusaResponse) {
  const { withdrawal_fee, withdrawal_wht_rate } = req.validatedBody
  await updateAffiliateSettingsWorkflow(req.scope).run({
    input: { withdrawal_fee, withdrawal_wht_rate, updated_by: req.auth_context.actor_id },
  })
  res.json(await currentSettings(req))
}
