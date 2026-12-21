import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MathBN } from "@medusajs/framework/utils"
import { quoteWithdrawal, WITHDRAWAL_MINIMUM } from "../../../../workflows/affiliate/affiliate-withdrawal"

// spec 12 XP-4 (กฎ 3, 6, 19, 22): ยอดถอนได้ + ค่าธรรมเนียม + ปลายทางแบบ mask — ไม่คืนข้อมูลบัญชี/เลขเต็ม/ชื่อบัญชี
// auth + สถานะ active: src/api/affiliate/middlewares.ts
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { entry_ids: _entries, period_from: _from, period_to: _to, ...quote } = await quoteWithdrawal(
    req.scope,
    req.auth_context.actor_id
  )
  res.json({
    // XP-N3 กฎ 25b: quote.maximum_net = เพดานยอดสุทธิตามชนิดปลายทาง (XP-N14 กฎ 37b) — portal ใช้ตัดสินปุ่ม (กฎ 26)
    ...quote,
    // XP-N3 กฎ 25a: ใต้ขั้นต่ำ หรือ (owner 2026-12-21 Q1, กฎ 43c) ยอดสุทธิ ≤ 0 → ไม่แสดงยอดสุทธิ (ไม่คืนค่าติดลบ/ศูนย์)
    // ตัดสินที่ GET เท่านั้น, POST ยังได้ BELOW_MINIMUM จาก validateWithdrawalStep; portal แยกเหตุจาก amount ≥ minimum && net_amount == null
    net_amount:
      MathBN.lt(quote.amount, WITHDRAWAL_MINIMUM) || (quote.net_amount !== null && MathBN.lte(quote.net_amount, 0))
        ? null
        : quote.net_amount,
  })
}
