import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { readAdminPayeeProfile, toAdminPayeeResponse } from "../../../../../affiliate/helpers"

// spec 13 KYC-7a (AC-424, กฎ 13): ข้อมูลผู้รับเงินของ affiliate สำหรับ drawer "Payee profile" ของแอดมิน (อ่านอย่างเดียว — ไม่มีทางเขียน, คำตัดสินข้อ 11)
// เลขบัญชีเต็มคืนเฉพาะ route นี้ (แอดมินโอนเองทาง manual) และไม่ลง log; auth admin ของ Medusa (/admin/*)
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  // affiliate ไม่มีจริง → 404 (review #923 — convention เดียวกับ group-buy memberships); มีจริงแต่ไม่มี profile → 200 payee null
  await req.scope
    .resolve(ContainerRegistrationKeys.QUERY)
    .graph({ entity: "affiliate", fields: ["id"], filters: { id: req.params.id } }, { throwIfKeyNotFound: true })
  res.json(toAdminPayeeResponse(await readAdminPayeeProfile(req.params.id, req.scope)))
}
