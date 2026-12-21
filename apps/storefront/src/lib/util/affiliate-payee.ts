import type { PayeeDocumentKind, PayeeProfileCurrent } from "@lib/forms/payee-profile"

// KYC-6c1 (spec 13 หัวข้อ API "portal", UI "หน้าโปรไฟล์", กฎ 7, 11, 13, 20; ADR-028): รูปของ `GET /affiliate/me/payee` + ข้อความไทยของหน้าโปรไฟล์
// (ไม่ใช่ "use server" — ใช้ได้ทั้ง server action, หน้า และ client component)

export type PayeeVerificationStatus = "pending_review" | "verified" | "rejected"
export type PortalPayeeDocument = { mime: string; uploaded_at: string } | null

/** กฎ 13: portal ไม่มีเลขผู้เสียภาษี/เลขบัญชีเต็ม ไม่มี file id/URL ไม่มี ip/user agent */
export type PortalPayee = {
  account_type: string
  first_name: string
  last_name: string
  tax_id_last4: string | null
  phone: string
  contact_email: string
  address: {
    address_line: string
    subdistrict: string
    district: string
    province: string
    postal_code: string
    manual: boolean
  }
  documents: Record<PayeeDocumentKind, PortalPayeeDocument>
  bank: { bank_code: string; bank_label: string | null; account_name: string; account_last4: string | null }
  terms_accepted_at: string | null
  terms_version: string | null
  verification: { status: PayeeVerificationStatus; rejection_reason: string | null }
}

export type PortalPayeeResponse = {
  /** null = affiliate เดิมที่ยังไม่มีแถว profile (กฎ 2) */
  payee: PortalPayee | null
  terms_current_version: string
  missing: string[]
  ready_for_withdrawal: boolean
}

/** ค่าที่ schema ของหน้าโปรไฟล์ใช้เทียบว่าช่องไหนเปลี่ยน (`payeeProfileSchema`/`payeeProfileBody`) */
export const payeeProfileCurrentOf = (response: PortalPayeeResponse): PayeeProfileCurrent | null => {
  const { payee } = response
  if (!payee) return null
  return {
    first_name: payee.first_name,
    last_name: payee.last_name,
    phone: payee.phone,
    contact_email: payee.contact_email,
    address: { ...payee.address, manual: payee.address.manual === true },
    bank: { bank_code: payee.bank.bank_code, account_name: payee.bank.account_name },
    terms_outdated: payee.terms_version !== response.terms_current_version,
  }
}

/** กฎ 7: ชื่อไทยของรหัสใน `missing` (ลำดับตาม API) — `verification` แสดงแยกเป็นสถานะการตรวจ */
export const PAYEE_MISSING_LABELS: Record<string, string> = {
  account_type: "ประเภทบัญชี",
  name: "ชื่อและนามสกุล",
  tax_id: "เลขประจำตัวผู้เสียภาษี",
  phone: "เบอร์โทรศัพท์",
  email: "อีเมลติดต่อ",
  terms: "การยอมรับข้อตกลงโปรแกรม",
  address: "ที่อยู่ตามบัตรประชาชน",
  id_card_document: "รูปบัตรประชาชน",
  bank_account: "บัญชีธนาคาร",
  bank_book_document: "รูปหน้าสมุดบัญชี",
}

export const payeeMissingLabels = (missing: string[]) =>
  missing.filter((code) => code !== "verification").map((code) => PAYEE_MISSING_LABELS[code] ?? code)

/** กฎ 20: สถานะการตรวจของแอดมิน */
export const PAYEE_VERIFICATION_LABELS: Record<PayeeVerificationStatus, string> = {
  pending_review: "รอตรวจ",
  verified: "ตรวจแล้ว",
  rejected: "ไม่ผ่าน",
}

/** แถว "ข้อมูลรับเงิน" (`affiliate-payout-info-status`) ของหน้าโปรไฟล์ — สรุปจาก `missing`/การตรวจ (เดิมจาก has_payout_info) */
export const payeeStatusSummary = (response: PortalPayeeResponse | null) => {
  if (!response) return "ยังไม่มีข้อมูลผู้รับเงิน กรุณากรอกข้อมูลด้านล่าง"
  if (response.ready_for_withdrawal) return "ข้อมูลผู้รับเงินพร้อมสำหรับการถอน"
  if (!response.payee || payeeMissingLabels(response.missing).length > 0) {
    return "ข้อมูลผู้รับเงินยังไม่ครบ กรุณากรอกและอัปโหลดเอกสารให้ครบ"
  }
  return response.payee.verification.status === "rejected"
    ? "ข้อมูลผู้รับเงินไม่ผ่านการตรวจ กรุณาแก้ไขแล้วส่งใหม่"
    : "ส่งข้อมูลผู้รับเงินครบแล้ว รอแอดมินตรวจ"
}

// ---- ข้อความ error ของการเขียน (ตัดสินจาก status/code ของ error — ADR-028) ----
export const PAYEE_LOCKED_MESSAGE = "แก้ไขข้อมูลผู้รับเงินไม่ได้ระหว่างมีคำขอถอนที่รอดำเนินการ กรุณารอให้คำขอเสร็จสิ้นก่อน"
export const PAYEE_DOCUMENT_INVALID_MESSAGE = "ไฟล์ต้องเป็น JPG, PNG หรือ PDF ขนาดไม่เกิน 10 MB"
export const PAYEE_PROFILE_REQUIRED_MESSAGE = "กรุณาบันทึกข้อมูลผู้รับเงินให้ครบก่อนอัปโหลดเอกสาร"
export const PAYEE_FORBIDDEN_MESSAGE = "บัญชีของคุณแก้ไขข้อมูลผู้รับเงินไม่ได้ในขณะนี้"
export const PAYEE_SESSION_MESSAGE = "เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง"
export const PAYEE_NO_CHANGES_MESSAGE = "ไม่มีข้อมูลที่เปลี่ยนแปลง"
export const PAYEE_SAVE_FAILED_MESSAGE = "บันทึกข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
export const PAYEE_UPLOAD_FAILED_MESSAGE = "อัปโหลดเอกสารไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
export const PAYEE_DOCUMENT_RETRY_MESSAGE = "สมัครสำเร็จ แต่อัปโหลดเอกสารไม่สำเร็จ กรุณาอัปโหลดอีกครั้ง"

/** KYC-6c2 (กฎ 19): หน้าอื่นของ portal พามาหน้าโปรไฟล์เพราะข้อมูลผู้รับเงิน/เอกสารยังไม่ครบ (`?payee=required`) */
export const PAYEE_REQUIRED_MESSAGE = "กรุณากรอกข้อมูลผู้รับเงินและอัปโหลดเอกสารให้ครบก่อนใช้งานส่วนอื่นของแอฟฟิลิเอต"

const errorParts = (error: unknown) => {
  const { status, code } = (typeof error === "object" && error !== null ? error : {}) as { status?: unknown; code?: unknown }
  return { status, code }
}

/** error ที่ใช้ร่วมของการเขียน profile/เอกสาร: 409 ล็อก (กฎ 11), 403 สถานะ affiliate (กฎ 12), 401 session — อื่น → null */
export const payeeWriteError = (error: unknown): string | null => {
  const { status, code } = errorParts(error)
  if (status === 409 && code === "AFFILIATE_PAYEE_LOCKED") return PAYEE_LOCKED_MESSAGE
  if (status === 403) return PAYEE_FORBIDDEN_MESSAGE
  if (status === 401) return PAYEE_SESSION_MESSAGE
  return null
}

/** error ของ `POST /affiliate/me/payee/documents/:kind` → ใต้ช่องไฟล์ หรือระดับฟอร์ม */
export const payeeDocumentError = (error: unknown): { fieldErrors: { file: string } } | { error: string } => {
  const { status, code } = errorParts(error)
  if (status === 400 && code === "AFFILIATE_PAYEE_DOCUMENT_INVALID") return { fieldErrors: { file: PAYEE_DOCUMENT_INVALID_MESSAGE } }
  // ยังไม่มีแถว profile (กฎ 2 — validatePayeeEditableStep)
  if (status === 400 && code === "AFFILIATE_PAYEE_INVALID") return { error: PAYEE_PROFILE_REQUIRED_MESSAGE }
  return { error: payeeWriteError(error) ?? PAYEE_UPLOAD_FAILED_MESSAGE }
}
