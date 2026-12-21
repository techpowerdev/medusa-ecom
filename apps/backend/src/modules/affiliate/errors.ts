// error code ของ affiliate — ตัวที่เป็น 409 อยู่ใน BUSINESS_CONFLICT_CODES (src/api/error-handler.ts)
// AF-15 (spec 05 กฎ 39b): expected_status ไม่ตรงสถานะปัจจุบัน (กดจากหน้าเก่า)
export const AFFILIATE_STATUS_CHANGED = "AFFILIATE_STATUS_CHANGED"

// AF-N5 (spec 05 กฎ 57): expected_updated_at ของการแก้โปรแกรมไม่ตรงค่าปัจจุบัน (แอดมินอีกคนบันทึกก่อน)
export const AFFILIATE_PROGRAM_CHANGED = "AFFILIATE_PROGRAM_CHANGED"

// 400 INVALID_DATA (spec 05 กฎ 45): code คำสงวนตอน POST /affiliate/register — ไม่ใช่ 409 จึงไม่อยู่ใน BUSINESS_CONFLICT_CODES
// CORE-84 (spec 01 กฎข้อ 140, ADR-028): storefront ตัดสินจาก code นี้แทนข้อความ
export const AFFILIATE_CODE_RESERVED = "AFFILIATE_CODE_RESERVED"

// spec 12 (XP-4, ADR-028) — affiliate ขอถอนผ่าน Xendit: 400 INVALID_DATA
// กฎ 3, 19, 22: ปิดการถอน (ไม่ตั้ง XENDIT_SECRET_KEY / ยังไม่ตั้งค่าธรรมเนียม) หรือสกุลของ entry ไม่ใช่ thb
export const AFFILIATE_WITHDRAWAL_UNAVAILABLE = "AFFILIATE_WITHDRAWAL_UNAVAILABLE"
// กฎ 7: ข้อมูลรับเงินยังไม่พร้อมโอนผ่าน Xendit — ตั้งแต่ KYC-5a: profile ไม่พร้อมตาม spec 13 กฎ 8 (ครบ + verified); ชื่อคงเดิม (spec 12 กฎ 42f)
export const AFFILIATE_PAYOUT_INFO_REQUIRED = "AFFILIATE_PAYOUT_INFO_REQUIRED"
// กฎ 4, 37, 41c: ยอดขอถอน < ฿500 / ยอดสุทธิ > เพดาน (`XENDIT_TH_MAXIMUM_NET` — 700,000)
export const AFFILIATE_WITHDRAWAL_BELOW_MINIMUM = "AFFILIATE_WITHDRAWAL_BELOW_MINIMUM"
export const AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM = "AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM"
// 409 (อยู่ใน BUSINESS_CONFLICT_CODES) — กฎ 5: มีคำขอ requested/processing ค้าง / ยอดหรือค่าธรรมเนียมเปลี่ยนจากที่แสดง
export const AFFILIATE_WITHDRAWAL_IN_PROGRESS = "AFFILIATE_WITHDRAWAL_IN_PROGRESS"
export const AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED = "AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED"
// spec 12 กฎ 43a, d (XP-N19) — 400 INVALID_DATA: ยังไม่ตั้งอัตราหักภาษี ณ ที่จ่าย (สร้าง payout manual) หรือ draft manual ไม่มี snapshot ภาษี (mark paid)
export const AFFILIATE_WHT_RATE_REQUIRED = "AFFILIATE_WHT_RATE_REQUIRED"
export const AFFILIATE_WHT_RATE_REQUIRED_MESSAGE = "Withholding tax rate is not set"
export const AFFILIATE_WHT_SNAPSHOT_MISSING_MESSAGE =
  "This draft payout has no withholding tax snapshot; cancel it and create a new one"

// spec 13 (KYC-2, ADR-028) — ข้อมูลผู้รับเงิน: 400 INVALID_DATA (message บอกชื่อ field ไม่มีค่าของผู้ใช้)
// กฎ 1: account_type = business (v1 รับเฉพาะ individual)
export const AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED = "AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED"
// กฎ 2, 3, 5: ช่องขาด/ผิดรูปแบบ
export const AFFILIATE_PAYEE_INVALID = "AFFILIATE_PAYEE_INVALID"
// กฎ 4: ก้อน address ผิดรูปแบบหรือชุดตำบล/อำเภอ/จังหวัด/รหัสไม่ตรง dataset
export const AFFILIATE_PAYEE_ADDRESS_INVALID = "AFFILIATE_PAYEE_ADDRESS_INVALID"
// กฎ 16 (KYC-3): ไม่ยอมรับข้อตกลง version ปัจจุบัน (สร้างแถว/สมัคร) หรือส่ง terms_* โดยไม่มี accept_terms_version
export const AFFILIATE_PAYEE_TERMS_REQUIRED = "AFFILIATE_PAYEE_TERMS_REQUIRED"
// 409 (อยู่ใน BUSINESS_CONFLICT_CODES) — กฎ 11 (KYC-3): มี payout xendit requested/processing → แก้ข้อมูลผู้รับเงินไม่ได้
export const AFFILIATE_PAYEE_LOCKED = "AFFILIATE_PAYEE_LOCKED"
// กฎ 6 (KYC-4b): เอกสารไม่ใช่ JPEG/PNG/PDF (magic bytes), ขนาดนอก 1–10,485,760 ไบต์, base64 ผิดรูป หรือ kind อื่น
export const AFFILIATE_PAYEE_DOCUMENT_INVALID = "AFFILIATE_PAYEE_DOCUMENT_INVALID"
// 404 NOT_FOUND — กฎ 14 (KYC-4b): แอดมินเปิดเอกสารที่ยังไม่มี (ไม่มี profile/ยังไม่อัป/kind อื่น/ไฟล์หายจากที่เก็บ)
export const AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND = "AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND"

// กฎ 20 (KYC-7b1): แอดมิน verify ขณะ profile ยังขาดช่อง/เอกสาร (`missing` ไม่นับ verification ไม่ว่าง) — 400 INVALID_DATA
export const AFFILIATE_PAYEE_INCOMPLETE = "AFFILIATE_PAYEE_INCOMPLETE"
// 409 (อยู่ใน BUSINESS_CONFLICT_CODES) — กฎ 20 (KYC-7b1): expected_updated_at ของ verify/reject ไม่ตรง updated_at ของแถว (affiliate แก้หลังแอดมินโหลด)
export const AFFILIATE_PAYEE_CHANGED = "AFFILIATE_PAYEE_CHANGED"
// KYC-7b2: ข้อความของสองรหัสข้างบน — admin หารหัสจากข้อความ (FetchError ของ JS SDK ไม่เก็บ `code`) แล้วแสดง toast i18n (`src/admin/lib/affiliate-payee.ts`)
export const AFFILIATE_PAYEE_INCOMPLETE_MESSAGE = "Payee profile is incomplete and cannot be verified"
export const AFFILIATE_PAYEE_CHANGED_MESSAGE = "Payee profile was changed after it was loaded; reload and try again"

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
// XP-N5 กฎ 24c: resolve not_found ของ payout ที่เคยได้ 409 (`xendit_conflict_at` ไม่ว่าง) — Xendit มีรายการของ key นี้แล้ว
export const AFFILIATE_PAYOUT_XENDIT_CONFLICT = "AFFILIATE_PAYOUT_XENDIT_CONFLICT"
export const AFFILIATE_PAYOUT_XENDIT_CONFLICT_MESSAGE =
  "This payout got HTTP 409 from Xendit: link it with xendit_payout_id or contact Xendit support"

// XP-8b (ADR-028): ข้อความคงที่ที่ workflow approve/reject throw คู่กับรหัส — workflow ใช้ constant เหล่านี้ตรงๆ
export const XENDIT_PAYOUT_REJECTED_MESSAGE_PREFIX = "Xendit rejected the payout: "
export const PAYOUT_NOT_APPROVABLE_MESSAGE = "Only requested withdrawals can be approved"
export const PAYOUT_NOT_REJECTABLE_MESSAGE = "Only requested withdrawals can be rejected"
export const AFFILIATE_NOT_ACTIVE_MESSAGE = "Affiliate is not active"
export const AFFILIATE_PAYOUT_INFO_REQUIRED_MESSAGE = "Payout information is not ready for transfer"
// spec 13 กฎ 25 (KYC-12a): ทาง manual — ข้อความตามด้วยรหัสใน `missing` คั่นด้วย ", " (ไม่มีค่าของผู้ใช้)
export const AFFILIATE_PAYOUT_INFO_MISSING_MESSAGE_PREFIX = "Payout information is not ready for transfer: "
export const AFFILIATE_WITHDRAWAL_UNAVAILABLE_MESSAGE = "Withdrawals are not available"
// XP-N14 กฎ 37d: approve เกินเพดานของปลายทางที่จะโอน — ตามด้วยเพดาน (เช่น "700000")
export const PAYOUT_ABOVE_MAXIMUM_MESSAGE_PREFIX = "Net amount exceeds the transfer limit of this destination: "

/**
 * FetchError ของ JS SDK 2.23.1 เก็บเฉพาะ `message` (ไม่มี `code` ของ body) หน้า admin จึงหารหัสจากข้อความ (ตารางนี้) แล้วแสดงข้อความ i18n ตามรหัส
 * `prefix` = ข้อความขึ้นต้น ตามด้วยรหัสของ Xendit
 */
export const PAYOUT_ACTION_ERROR_MESSAGES: readonly { code: string; message: string; prefix?: boolean }[] = [
  { code: XENDIT_PAYOUT_REJECTED, message: XENDIT_PAYOUT_REJECTED_MESSAGE_PREFIX, prefix: true },
  { code: AFFILIATE_PAYOUT_NOT_REQUESTED, message: PAYOUT_NOT_APPROVABLE_MESSAGE },
  { code: AFFILIATE_PAYOUT_NOT_REQUESTED, message: PAYOUT_NOT_REJECTABLE_MESSAGE },
  { code: AFFILIATE_NOT_ACTIVE, message: AFFILIATE_NOT_ACTIVE_MESSAGE },
  { code: AFFILIATE_PAYOUT_INFO_REQUIRED, message: AFFILIATE_PAYOUT_INFO_REQUIRED_MESSAGE },
  { code: AFFILIATE_PAYOUT_INFO_REQUIRED, message: AFFILIATE_PAYOUT_INFO_MISSING_MESSAGE_PREFIX, prefix: true },
  { code: AFFILIATE_WITHDRAWAL_UNAVAILABLE, message: AFFILIATE_WITHDRAWAL_UNAVAILABLE_MESSAGE },
  { code: AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM, message: PAYOUT_ABOVE_MAXIMUM_MESSAGE_PREFIX, prefix: true },
]
