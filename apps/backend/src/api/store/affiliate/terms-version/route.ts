import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { AFFILIATE_TERMS_VERSION } from "../../../../modules/affiliate/utils/payee-profile"

// spec 13 กฎ 16, AC-442 (KYC-6b0): `GET /store/affiliate/terms-version` สาธารณะ อ่านอย่างเดียว
// (`/store/*` ของ Medusa บังคับ publishable key อยู่แล้ว) — หน้าสมัครและหน้า terms อ่านค่าจากที่นี่ ไม่ซ้ำค่าคงที่
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.json({ terms_version: AFFILIATE_TERMS_VERSION })
}
