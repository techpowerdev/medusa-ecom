import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { respondPayeeVerification } from "../../../../../../affiliate/helpers"
import type { AdminVerifyAffiliatePayee } from "../../../../../affiliate/validators"

// spec 13 KYC-7b1 (กฎ 7, 8, 20): แอดมินยืนยันข้อมูลผู้รับเงิน → verified (ถอนผ่าน Xendit ได้เมื่อ missing ว่าง)
// expected_updated_at ไม่ตรง → 409 AFFILIATE_PAYEE_CHANGED; ยังขาดช่อง/เอกสาร → 400 AFFILIATE_PAYEE_INCOMPLETE
export async function POST(req: AuthenticatedMedusaRequest<AdminVerifyAffiliatePayee>, res: MedusaResponse) {
  await respondPayeeVerification(req, res, { status: "verified", actor_id: req.auth_context.actor_id })
}
