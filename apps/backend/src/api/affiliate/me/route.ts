import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { hasPayoutInfo, isPayeeComplete, readPayeeProfile, refetchAffiliate } from "../helpers"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const id = req.auth_context.actor_id
  const affiliate = await refetchAffiliate(id, req.scope)

  // spec 13 กฎ 19 (KYC-3): storefront ใช้บังคับกรอกข้อมูลผู้รับเงินก่อนใช้หน้าอื่นของ portal
  // has_payout_info (spec 05 กฎ 34) อ่านจาก profile เดียวกัน (spec 13 กฎ 22) — ส่งแค่ boolean ไม่ส่งข้อมูลบัญชี (กฎ 8)
  const payee = await readPayeeProfile(id, req.scope)

  res.json({
    affiliate: { ...affiliate, has_payout_info: hasPayoutInfo(payee), payee_complete: isPayeeComplete(payee) },
  })
}
