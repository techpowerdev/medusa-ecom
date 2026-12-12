// error code ของ LINE login (spec 11 "API routes", ADR-028: 400 `invalid_data` + `code`)
// กฎ 7d / 9: identity LINE ยังไม่มีอีเมล (จาก LINE หรือยืนยันแล้ว) จึงสร้าง customer/affiliate ไม่ได้
export const LINE_EMAIL_NOT_VERIFIED = "LINE_EMAIL_NOT_VERIFIED"
// กฎ 8, 9 (LINE-4): อีเมลของ identity LINE ตรงกับ affiliate ที่มีอยู่แล้ว — ไม่ auto-link (Q-R60-2)
export const LINE_EMAIL_ACCOUNT_EXISTS = "LINE_EMAIL_ACCOUNT_EXISTS"
// กฎ 7a: ขอ OTP ได้เฉพาะ identity LINE ที่ยังไม่ผูก actor ของ route นั้นและยังไม่มีอีเมล (และปิด route verification ของ Medusa — กฎ 7e)
export const LINE_EMAIL_NOT_ALLOWED = "LINE_EMAIL_NOT_ALLOWED"
// กฎ 7a: อีเมลไม่ผ่าน isEmail หลัง normalize
export const LINE_EMAIL_INVALID = "LINE_EMAIL_INVALID"
// กฎ 7b: เกินเพดานการขอ OTP (ต่อ identity หรือต่ออีเมลข้าม identity)
export const LINE_EMAIL_VERIFICATION_LIMIT = "LINE_EMAIL_VERIFICATION_LIMIT"
// กฎ 7c: OTP ผิด / ไม่มีแถวที่ใช้ได้ (ใช้แล้ว, ของ identity อื่น), ผิดครบ max_attempts, เกินอายุ 15 นาที
export const LINE_EMAIL_VERIFICATION_INVALID = "LINE_EMAIL_VERIFICATION_INVALID"
export const LINE_EMAIL_VERIFICATION_LOCKED = "LINE_EMAIL_VERIFICATION_LOCKED"
export const LINE_EMAIL_VERIFICATION_EXPIRED = "LINE_EMAIL_VERIFICATION_EXPIRED"
// กฎ 10: id_token ไม่ผ่านการตรวจกับ LINE (กฎ 2–3) ตอนเชื่อมบัญชี
export const LINE_ID_TOKEN_INVALID = "LINE_ID_TOKEN_INVALID"
// กฎ 10: identity LINE ผูก actor ชนิดเดียวกันแล้ว หรือ actor มี identity `line` อยู่แล้ว
export const LINE_ALREADY_LINKED = "LINE_ALREADY_LINKED"
// spec 11 Non-functional: รอ lock `auth-link:*` เกิน timeout → ให้ storefront บอกให้ลองใหม่ (ไม่ใช่ 500)
export const LINE_LINK_BUSY = "LINE_LINK_BUSY"
// LINE-N1: ข้อความ `error` ของ provider `line` เมื่อถือ lock `auth-link:<identity>` ไม่ได้ (หมดเวลา/locking ล่ม) — แยกจาก "Authentication failed"
// ของ verify ล้ม เพื่อให้ workflow เชื่อมบัญชีตอบ LINE_LINK_BUSY (ลองใหม่) ได้; เกิดหลัง LINE verify token ผ่านแล้วเท่านั้น
export const LINE_AUTH_BUSY = "LINE authentication is busy, please try again"

// error ของ Locking module (in-memory: Error ธรรมดา, redis: CONFLICT) ไม่มี code — จับจากข้อความของ Medusa 2.23.1 (unit ยืนยันกับ provider จริงทั้งสองตัว)
// acquireLockStep เรียก `locking.acquire` อย่างเดียว → LOCK_FAILURE (route map เป็น LINE_LINK_BUSY)
export const LOCK_FAILURE = /^Failed to acquire lock for key /
// `locking.execute` (เฉพาะ provider `line`) reject ด้วยข้อความนี้เมื่อรอเกิน timeout → provider ตอบ LINE_AUTH_BUSY เอง
export const LOCK_TIMED_OUT = "Timed-out acquiring lock."
// กฎ 11: ยกเลิกเชื่อม LINE ไม่ได้เพราะ actor ไม่มี identity `emailpass` (ห้ามถอดวิธีล็อกอินสุดท้าย)
export const LINE_UNLINK_LAST_METHOD = "LINE_UNLINK_LAST_METHOD"
