import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { readAdminPayeeProfile, toAdminPayeeResponse } from "../../../../../affiliate/helpers"

// spec 13 KYC-7a (AC-424, กฎ 13): ข้อมูลผู้รับเงินของ affiliate สำหรับ drawer "Payee profile" ของแอดมิน (อ่านอย่างเดียว — ไม่มีทางเขียน, คำตัดสินข้อ 11)
// เลขบัญชีเต็มคืนเฉพาะ route นี้ (แอดมินโอนเองทาง manual) และไม่ลง log; auth admin ของ Medusa (/admin/*)
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json(toAdminPayeeResponse(await readAdminPayeeProfile(req.params.id, req.scope)))
}
