// error code ของ affiliate — ตัวที่เป็น 409 อยู่ใน BUSINESS_CONFLICT_CODES (src/api/error-handler.ts)
// AF-15 (spec 05 กฎ 39b): expected_status ไม่ตรงสถานะปัจจุบัน (กดจากหน้าเก่า)
export const AFFILIATE_STATUS_CHANGED = "AFFILIATE_STATUS_CHANGED"

// 400 INVALID_DATA (spec 05 กฎ 45): code คำสงวนตอน POST /affiliate/register — ไม่ใช่ 409 จึงไม่อยู่ใน BUSINESS_CONFLICT_CODES
// CORE-84 (spec 01 กฎข้อ 140, ADR-028): storefront ตัดสินจาก code นี้แทนข้อความ
export const AFFILIATE_CODE_RESERVED = "AFFILIATE_CODE_RESERVED"

// spec 12 (XP-4, ADR-028) — affiliate ขอถอนผ่าน Xendit: 400 INVALID_DATA
// กฎ 3, 19, 22: ปิดการถอน (ไม่ตั้ง XENDIT_SECRET_KEY / ยังไม่ตั้งค่าธรรมเนียม) หรือสกุลของ entry ไม่ใช่ thb
export const AFFILIATE_WITHDRAWAL_UNAVAILABLE = "AFFILIATE_WITHDRAWAL_UNAVAILABLE"
// กฎ 7: payout_info ยังไม่พร้อมโอนผ่าน Xendit
export const AFFILIATE_PAYOUT_INFO_REQUIRED = "AFFILIATE_PAYOUT_INFO_REQUIRED"
// กฎ 4: ยอดขอถอน < ฿500 / ยอดสุทธิ > 2,000,000
export const AFFILIATE_WITHDRAWAL_BELOW_MINIMUM = "AFFILIATE_WITHDRAWAL_BELOW_MINIMUM"
export const AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM = "AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM"
// 409 (อยู่ใน BUSINESS_CONFLICT_CODES) — กฎ 5: มีคำขอ requested/processing ค้าง / ยอดหรือค่าธรรมเนียมเปลี่ยนจากที่แสดง
export const AFFILIATE_WITHDRAWAL_IN_PROGRESS = "AFFILIATE_WITHDRAWAL_IN_PROGRESS"
export const AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED = "AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED"

// spec 12 (XP-5b) — 400 NOT_ALLOWED
// กฎ 1: mark paid/cancel ทำได้เฉพาะ payout manual (`draft`) — payout xendit ทุกสถานะ → code นี้
export const AFFILIATE_PAYOUT_NOT_MANUAL = "AFFILIATE_PAYOUT_NOT_MANUAL"
export const AFFILIATE_PAYOUT_NOT_MANUAL_MESSAGE = "Only manual draft payouts can be marked paid or cancelled"
// กฎ 9: approve/reject ได้เฉพาะ payout xendit สถานะ `requested`
export const AFFILIATE_PAYOUT_NOT_REQUESTED = "AFFILIATE_PAYOUT_NOT_REQUESTED"

// spec 12 (XP-5a) — 400 INVALID_DATA
// กฎ 9: affiliate ต้องยัง active ตอนอนุมัติ (ไม่งั้นแอดมิน Reject)
export const AFFILIATE_NOT_ACTIVE = "AFFILIATE_NOT_ACTIVE"
// กฎ 11: Xendit ปฏิเสธถาวร (HTTP 400/401/403/404 หรือแปลง request ไม่ได้) — payout กลับ requested
export const XENDIT_PAYOUT_REJECTED = "XENDIT_PAYOUT_REJECTED"

// spec 12 (XP-7) — 400 INVALID_DATA
// กฎ 16c: resolve ได้เฉพาะ processing + ไม่มี xendit_payout_id + (เลยเพดานส่งซ้ำ หรือ resend_stopped_at ตั้งแล้ว)
export const AFFILIATE_PAYOUT_NOT_RESOLVABLE = "AFFILIATE_PAYOUT_NOT_RESOLVABLE"
// กฎ 13b, 16c: รายการของ Xendit ที่แอดมินระบุไม่ตรง reference/ยอด/สกุล หรือไม่มีที่ Xendit
export const XENDIT_PAYOUT_MISMATCH = "XENDIT_PAYOUT_MISMATCH"
// กฎ 16c: แอดมินยืนยันว่าไม่มีรายการใน dashboard ของ Xendit
export const NOT_FOUND_AT_XENDIT = "NOT_FOUND_AT_XENDIT"
