import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { XENDIT_TH_BANK_CODES } from "../../../../modules/xendit-payout/banks"

// spec 13 AC-442 (KYC-6b0): `GET /store/affiliate/banks` สาธารณะ อ่านอย่างเดียว — ตัวเลือกธนาคารของฟอร์มผู้รับเงิน
// ลำดับตามค่าคงที่ ส่งเฉพาะ `code` + `name_th` (ไม่มี `name_en`/`swift`)
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.json({ banks: XENDIT_TH_BANK_CODES.map(({ code, name_th }) => ({ code, name_th })) })
}
