// LINE-7 (spec 11 กฎ 10, 11, 12c, 18): ค่าล้วนของส่วน LINE ในโปรไฟล์ customer — ใช้ทั้ง client, server action และ e2e
// (ไฟล์ไม่มี import ให้ e2e อ่านข้อความจริงได้ — แนว CORE-83 D1)

/** code ของ `POST|DELETE /store/customers/me/line` (400 invalid_data + code — ADR-028) + `failed` = ล้มแบบอื่น */
export const LINE_LINK_MESSAGES = {
  LINE_ALREADY_LINKED: "บัญชี LINE นี้เชื่อมกับบัญชีอื่นอยู่แล้ว หรือบัญชีนี้เชื่อม LINE อยู่แล้ว",
  LINE_ID_TOKEN_INVALID: "ยืนยันบัญชี LINE ไม่สำเร็จหรือหมดเวลา กรุณากดเชื่อม LINE อีกครั้ง",
  LINE_LINK_BUSY: "ระบบกำลังดำเนินการเชื่อมหรือยกเลิก LINE ของบัญชีนี้อยู่ กรุณาลองใหม่อีกครั้ง",
  LINE_UNLINK_LAST_METHOD: "ยกเลิกการเชื่อมไม่ได้ เพราะ LINE เป็นวิธีเข้าสู่ระบบเดียวของบัญชีนี้",
  failed: "ดำเนินการกับบัญชี LINE ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
} as const

export type LineLinkCode = Exclude<keyof typeof LINE_LINK_MESSAGES, "failed">
export type LineLinkFailure = keyof typeof LINE_LINK_MESSAGES

export const LINE_LINK_SUCCESS_MESSAGE = "เชื่อมบัญชี LINE เรียบร้อยแล้ว"
export const LINE_UNLINK_SUCCESS_MESSAGE = "ยกเลิกการเชื่อมบัญชี LINE เรียบร้อยแล้ว"

const CODES: readonly LineLinkCode[] = ["LINE_ALREADY_LINKED", "LINE_ID_TOKEN_INVALID", "LINE_LINK_BUSY", "LINE_UNLINK_LAST_METHOD"]

/** code ของเชื่อม/ยกเลิก LINE ที่รู้จัก — อื่นๆ → null */
export const lineLinkCode = (value: unknown): LineLinkCode | null =>
  (CODES as readonly unknown[]).includes(value) ? (value as LineLinkCode) : null

const COUNTRY_RE = /^[a-z]{2}$/
const country = (countryCode: string) => (COUNTRY_RE.test(countryCode) ? countryCode : "th")

/** กฎ 18: `line-link-button` → หน้า LINE ของร้าน `intent=link` */
export const lineLinkHref = (countryCode: string) => `/${country(countryCode)}/line?intent=link`

/** กฎ 12c: หลังเชื่อม → โปรไฟล์ `line=linked` หรือ `line_error=<code>` */
export const lineLinkResultHref = (countryCode: string, failure: LineLinkFailure | null) =>
  `/${country(countryCode)}/account/profile?${failure ? `line_error=${failure}` : "line=linked"}`

export type LineLinkFlash = { state: "linked" } | { state: "error"; reason: LineLinkFailure }

/** query ของโปรไฟล์ → ข้อความผลการเชื่อม (allow-list — ค่าอื่นไม่แสดง) */
export const readLineLinkFlash = (query: Record<string, string | string[] | undefined>): LineLinkFlash | null => {
  const error = query.line_error
  if (error === "failed") return { state: "error", reason: "failed" }
  const code = lineLinkCode(error)
  if (code) return { state: "error", reason: code }
  return query.line === "linked" ? { state: "linked" } : null
}
