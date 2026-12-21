import { model } from "@medusajs/framework/utils"

// spec 12 Data model (XP-3): method manual = ทางเดิม (draft → paid); xendit = affiliate ขอถอนเอง (requested → processing → paid/failed/…)
// failed/rejected คืน entry ให้ถอนใหม่ได้ (กฎ 2 — SQL ของ listPayableCommissionEntries)
export const PAYOUT_STATUSES = ["draft", "requested", "processing", "paid", "failed", "rejected", "reversed"] as const
export const PAYOUT_METHODS = ["manual", "xendit"] as const

const Payout = model
  .define("affiliate_payout", {
    id: model.id({ prefix: "affpay" }).primaryKey(),
    affiliate_id: model.text().index(),
    amount: model.bigNumber(),
    currency: model.text(),
    period_from: model.dateTime(),
    period_to: model.dateTime(),
    status: model.enum([...PAYOUT_STATUSES]).default("draft"),
    method: model.enum([...PAYOUT_METHODS]).default("manual"),
    // xendit: snapshot ค่าธรรมเนียม ณ ตอนขอ และ amount − fee (MathBN) — manual = null (กฎ 3, 22)
    fee: model.bigNumber().nullable(),
    net_amount: model.bigNumber().nullable(),
    // XP-N19 (กฎ 43b, d): snapshot อัตรา + ภาษีหัก ณ ที่จ่ายตอนสร้าง (ทั้งสอง method) — ตั้งแต่ XP-N19 manual มี net_amount = amount − wht_amount;
    // แถวก่อน XP-N19 = null (mark paid ของ draft แบบนี้ → AFFILIATE_WHT_RATE_REQUIRED)
    wht_rate: model.bigNumber().nullable(),
    wht_amount: model.bigNumber().nullable(),
    // กฎ 43e: snapshot ตัวตนผู้รับสำหรับ 50 ทวิ — PII: ไม่อยู่ใน response ใดนอก export (กฎ 44) และไม่ลง log
    wht_payee: model.json().nullable(),
    // snapshot ปลายทางครั้งแรกที่อนุมัติ ไม่เปลี่ยนอีก (กฎ 8) — เลขเต็ม: admin API คืนแบบ mask เท่านั้น (กฎ 17)
    destination: model.json().nullable(),
    xendit_payout_id: model.text().nullable(),
    xendit_status: model.text().nullable(),
    failure_code: model.text().nullable(),
    rejection_reason: model.text().nullable(),
    requested_at: model.dateTime().nullable(),
    approved_at: model.dateTime().nullable(),
    // admin user id ("system" สงวนไว้สำหรับโหมดอัตโนมัติในอนาคต — กฎ 10)
    approved_by: model.text().nullable(),
    // ตั้งเมื่อหยุดส่ง create ซ้ำ (กฎ 16b)
    resend_stopped_at: model.dateTime().nullable(),
    // XP-N5 (กฎ 24): create ครั้งใดเคยได้ HTTP 409 (ทุก error_code) — เขียนครั้งเดียว ไม่มีโค้ดล้าง (ล้างได้ตาม runbook Q-XP-8 เท่านั้น)
    // ตั้งแล้ว job ไม่ส่ง create อีก และ resolve not_found ได้ AFFILIATE_PAYOUT_XENDIT_CONFLICT
    xendit_conflict_at: model.dateTime().nullable(),
    // XP-N8 (กฎ 29): job xendit-payout-reconcile ตั้งก่อนตรวจทุกรอบ — เรียงคิว (null ก่อน) ไม่ให้รายการที่ล้มซ้ำค้างหัวคิว
    reconcile_checked_at: model.dateTime().nullable(),
    paid_at: model.dateTime().nullable(),
    reference: model.text().nullable(),
    entry_ids: model.array(),
  })
  .indexes([
    { on: ["xendit_payout_id"], unique: true, where: "xendit_payout_id IS NOT NULL" },
    // job xendit-payout-reconcile (กฎ 16): method = xendit AND status = processing AND updated_at < …
    { on: ["method", "status", "updated_at"] },
    // XP-N25 (AC-454): export WHT (กฎ 44 CSV / กฎ 45 RD Prep) — status = paid AND paid_at ในช่วง ORDER BY paid_at, id
    { on: ["status", "paid_at"] },
  ])

export default Payout
