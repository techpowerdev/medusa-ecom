import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { uploadAffiliatePayeeDocument } from "../../../../../../workflows/affiliate/payee-document"
import { PostAffiliatePayeeDocumentSchemaType } from "../../../../validators"

// spec 13 KYC-4b (กฎ 6, ADR-052 D2): affiliate อัปเอกสารของตัวเอง (body JSON base64 — bodyParser 14mb เฉพาะ path นี้)
// auth + สถานะ (pending/active — กฎ 12): src/api/affiliate/middlewares.ts; ไม่มี GET (portal ไม่ดาวน์โหลด — กฎ 14)
export async function POST(req: AuthenticatedMedusaRequest<PostAffiliatePayeeDocumentSchemaType>, res: MedusaResponse) {
  const document = await uploadAffiliatePayeeDocument(req.scope, {
    affiliate_id: req.auth_context.actor_id,
    kind: req.params.kind,
    content_base64: req.validatedBody.content_base64,
  })
  res.json({ document })
}
