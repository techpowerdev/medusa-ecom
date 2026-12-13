// LINE-6a (spec 11 กฎ 12g): ข้อความไทยของแต่ละทางล้มบนหน้า LINE — ไฟล์ไม่มี import ให้ e2e อ่านค่าจริงได้ (แนว CORE-83 D1)
// LINE-6b (กฎ 14, 16): `busy` (provider ถือ lock ไม่ได้ — ลองใหม่), ข้อความบนหน้า login (`line_error`) และข้อความของฟอร์ม `line/complete`
export type LineLoginFailure = "cancelled" | "failed" | "busy" | "email_exists" | "expired"

export const LINE_LOGIN_MESSAGES: Record<LineLoginFailure, string> = {
  cancelled: "ยังไม่ได้เข้าสู่ระบบด้วย LINE กดลองใหม่เพื่อเข้าสู่ระบบอีกครั้ง",
  failed: "เข้าสู่ระบบด้วย LINE ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
  busy: "ระบบกำลังดำเนินการเข้าสู่ระบบด้วย LINE ของบัญชีนี้อยู่ กรุณาลองใหม่อีกครั้ง",
  email_exists: "อีเมลนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน แล้วเชื่อม LINE ที่หน้าบัญชี",
  expired: "การสมัครด้วย LINE หมดเวลาแล้ว กรุณาเข้าสู่ระบบด้วย LINE อีกครั้ง",
}

/** query ของหน้า login ที่บอกผลการสมัครด้วย LINE (กฎ 14) */
export const LINE_ERROR_PARAM = "line_error"

/** ค่าของ `line_error` ที่หน้า login แสดง — ค่าอื่นไม่แสดง (กฎ 14) */
const LOGIN_PAGE_ERRORS = ["email_exists", "failed", "expired"] as const
export type LineLoginPageError = (typeof LOGIN_PAGE_ERRORS)[number]

export const readLineLoginError = (value: string | null | undefined): LineLoginPageError | null =>
  (LOGIN_PAGE_ERRORS as readonly unknown[]).includes(value) ? (value as LineLoginPageError) : null

/** หน้า login พร้อม `line_error` */
export const lineLoginErrorHref = (countryCode: string, reason: LineLoginPageError) =>
  `/${countryCode}/account?${LINE_ERROR_PARAM}=${reason}`

// LINE-8a (กฎ 14, 20b): หน้า login ของ portal (`/<cc>/affiliate/login?line_error=`) — อีเมลซ้ำอ้าง Profile ของ portal
export const AFFILIATE_LINE_LOGIN_MESSAGES: Record<LineLoginPageError, string> = {
  ...LINE_LOGIN_MESSAGES,
  email_exists:
    "อีเมลนี้มีบัญชีแอฟฟิลิเอตอยู่แล้ว กรุณาเข้าสู่ระบบแอฟฟิลิเอตด้วยอีเมลและรหัสผ่าน แล้วเชื่อม LINE ที่หน้าโปรไฟล์ของแอฟฟิลิเอต",
}

/** หน้า login ของ portal พร้อม `line_error` */
export const affiliateLineLoginErrorHref = (countryCode: string, reason: LineLoginPageError) =>
  `/${countryCode}/affiliate/login?${LINE_ERROR_PARAM}=${reason}`

/** ข้อความของ code จาก route LINE (key = `LINE_ERROR_CODES` ใน medusa-api-error.ts — ไม่ import เพื่อให้ไฟล์นี้ไม่มี import) */
export const LINE_EMAIL_ERROR_MESSAGES = {
  LINE_EMAIL_INVALID: "กรุณากรอกอีเมลให้ถูกต้อง",
  LINE_EMAIL_VERIFICATION_LIMIT:
    "ขอรหัสยืนยันบ่อยเกินกำหนด กรุณารอ 2 นาทีก่อนขอรหัสใหม่ หากยังขอไม่ได้ กรุณาลองใหม่ในวันถัดไป",
  LINE_EMAIL_VERIFICATION_INVALID: "รหัสยืนยันไม่ถูกต้อง กรุณาตรวจสอบรหัสในอีเมลอีกครั้ง",
  LINE_EMAIL_VERIFICATION_EXPIRED: "รหัสยืนยันหมดอายุแล้ว กรุณากดขอรหัสใหม่",
  LINE_EMAIL_VERIFICATION_LOCKED: "กรอกรหัสผิดเกินจำนวนครั้งที่กำหนด รหัสนี้ใช้ไม่ได้แล้ว กรุณากดขอรหัสใหม่",
  LINE_EMAIL_NOT_ALLOWED: "บัญชี LINE นี้ยืนยันอีเมลเพิ่มไม่ได้ กรุณาเข้าสู่ระบบด้วย LINE อีกครั้ง",
  LINE_EMAIL_NOT_VERIFIED: "ยังไม่ได้ยืนยันอีเมล กรุณาขอรหัสยืนยันแล้วกรอกรหัสอีกครั้ง",
  LINE_LINK_BUSY: "ระบบกำลังดำเนินการคำขอก่อนหน้าของบัญชีนี้ กรุณาลองใหม่อีกครั้ง",
} as const

/** ช่องที่แสดง error ของแต่ละ code (กฎ 16); null = ระดับฟอร์ม */
export const LINE_EMAIL_ERROR_FIELD: Record<keyof typeof LINE_EMAIL_ERROR_MESSAGES, "email" | "code" | null> = {
  LINE_EMAIL_INVALID: "email",
  LINE_EMAIL_VERIFICATION_LIMIT: "email",
  LINE_EMAIL_VERIFICATION_INVALID: "code",
  LINE_EMAIL_VERIFICATION_EXPIRED: "code",
  LINE_EMAIL_VERIFICATION_LOCKED: "code",
  LINE_EMAIL_NOT_ALLOWED: null,
  LINE_EMAIL_NOT_VERIFIED: null,
  LINE_LINK_BUSY: null,
}

/**
 * review #817: ยืนยัน OTP แล้วแต่สร้างบัญชีล้ม (5xx) — OTP ถูกใช้ไปแล้ว (ยืนยันซ้ำได้ LINE_EMAIL_VERIFICATION_INVALID — กฎ 7c) จึงให้ล็อกอินด้วย LINE ใหม่
 * (identity มีอีเมลที่ยืนยันแล้ว → สร้างบัญชีทันที — กฎ 13c); LINE-N8 (กฎ 24): กดยืนยันซ้ำก็กู้ต่อให้ด้วย refresh pending token
 */
export const LINE_SIGNUP_RETRY_MESSAGE =
  "ยืนยันอีเมลแล้ว แต่สร้างบัญชีไม่สำเร็จ กรุณาเข้าสู่ระบบด้วย LINE อีกครั้ง ระบบจะสร้างบัญชีให้โดยไม่ต้องยืนยันอีเมลซ้ำ"
