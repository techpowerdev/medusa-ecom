import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { quoteWithdrawal } from "../../../../workflows/affiliate/affiliate-withdrawal"

// spec 12 XP-4 (กฎ 3, 6, 19, 22): ยอดถอนได้ + ค่าธรรมเนียม + ปลายทางแบบ mask — ไม่คืน payout_info/เลขเต็ม/ชื่อบัญชี
// auth + สถานะ active: src/api/affiliate/middlewares.ts
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { entry_ids: _entries, period_from: _from, period_to: _to, ...quote } = await quoteWithdrawal(
    req.scope,
    req.auth_context.actor_id
  )
  res.json(quote)
}
