import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { respondPayeeVerification } from "../../../../../../affiliate/helpers"
import type { AdminRejectAffiliatePayee } from "../../../../../affiliate/validators"

// spec 13 KYC-7b1 (กฎ 20): แอดมินปฏิเสธข้อมูลผู้รับเงินพร้อมเหตุผล (portal แสดงเหตุผล) → rejected; affiliate แก้แล้วกลับ pending_review
export async function POST(req: AuthenticatedMedusaRequest<AdminRejectAffiliatePayee>, res: MedusaResponse) {
  await respondPayeeVerification(req, res, { status: "rejected", reason: req.validatedBody.reason })
}
