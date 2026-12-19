import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MathBN } from "@medusajs/framework/utils"
import {
  quoteWithdrawal,
  WITHDRAWAL_MAXIMUM_NET,
  WITHDRAWAL_MINIMUM,
} from "../../../../workflows/affiliate/affiliate-withdrawal"

// spec 12 XP-4 (กฎ 3, 6, 19, 22): ยอดถอนได้ + ค่าธรรมเนียม + ปลายทางแบบ mask — ไม่คืน payout_info/เลขเต็ม/ชื่อบัญชี
// auth + สถานะ active: src/api/affiliate/middlewares.ts
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { entry_ids: _entries, period_from: _from, period_to: _to, ...quote } = await quoteWithdrawal(
    req.scope,
    req.auth_context.actor_id
  )
  res.json({
    ...quote,
    // XP-N3 กฎ 25a: ใต้ขั้นต่ำไม่แสดงยอดสุทธิ (เดิมยอด 0 ได้ -15) — ตัดสินที่ GET เท่านั้น, POST ยังได้ BELOW_MINIMUM จาก validateWithdrawalStep
    net_amount: MathBN.lt(quote.amount, WITHDRAWAL_MINIMUM) ? null : quote.net_amount,
    // XP-N3 กฎ 25b: เพดานยอดสุทธิ (string ทศนิยมแบบ amount) — portal ใช้ตัดสินปุ่ม (กฎ 26)
    maximum_net: WITHDRAWAL_MAXIMUM_NET,
  })
}
