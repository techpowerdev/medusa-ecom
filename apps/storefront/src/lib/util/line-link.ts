// LINE-7 (spec 11 กฎ 10, 11, 12c, 18): ค่าล้วนของส่วน LINE ในโปรไฟล์ customer — ใช้ทั้ง client, server action และ e2e
// (ไฟล์ไม่มี import ให้ e2e อ่านข้อความจริงได้ — แนว CORE-83 D1)
// LINE-8b: Profile ของ portal ใช้ชุดเดียวกันด้วย actor `affiliate` (หน้า LINE ของ portal, Profile ของ portal, scope note ของตัวเอง)

/** actor ที่เชื่อม LINE ในโปรไฟล์ได้ — ร้าน (`_medusa_jwt`) / portal (`_affiliate_jwt`) เชื่อมแยกกัน (กฎ 18, 20) */
export type LineLinkActor = "customer" | "affiliate"

export const isLineLinkActor = (value: unknown): value is LineLinkActor => value === "customer" || value === "affiliate"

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

/** กฎ 18, 20: `line-link-scope-note` / `affiliate-line-link-scope-note` — การเชื่อมมีผลกับบัญชีของหน้านั้นเท่านั้น */
export const LINE_LINK_SCOPE_NOTES: Record<LineLinkActor, string> = {
  customer:
    "การเชื่อม LINE ที่นี่มีผลกับบัญชีร้านค้านี้เท่านั้น หากคุณเป็นแอฟฟิลิเอต ต้องเชื่อม LINE ที่หน้าโปรไฟล์แอฟฟิลิเอตแยกต่างหาก",
  affiliate:
    "การเชื่อม LINE ที่นี่มีผลกับบัญชีแอฟฟิลิเอตนี้เท่านั้น หากคุณมีบัญชีลูกค้าของร้าน ต้องเชื่อม LINE ที่หน้าโปรไฟล์ของบัญชีร้านค้าแยกต่างหาก",
}

export const LINE_LINK_SUCCESS_MESSAGE = "เชื่อมบัญชี LINE เรียบร้อยแล้ว"
export const LINE_UNLINK_SUCCESS_MESSAGE = "ยกเลิกการเชื่อมบัญชี LINE เรียบร้อยแล้ว"

const CODES: readonly LineLinkCode[] = ["LINE_ALREADY_LINKED", "LINE_ID_TOKEN_INVALID", "LINE_LINK_BUSY", "LINE_UNLINK_LAST_METHOD"]

/** code ของเชื่อม/ยกเลิก LINE ที่รู้จัก — อื่นๆ → null */
export const lineLinkCode = (value: unknown): LineLinkCode | null =>
  (CODES as readonly unknown[]).includes(value) ? (value as LineLinkCode) : null

const COUNTRY_RE = /^[a-z]{2}$/
const country = (countryCode: string) => (COUNTRY_RE.test(countryCode) ? countryCode : "th")

const PAGES: Record<LineLinkActor, { line: string; profile: string }> = {
  customer: { line: "/line", profile: "/account/profile" },
  affiliate: { line: "/affiliate/line", profile: "/affiliate/profile" },
}

/** กฎ 18: `line-link-button` → หน้า LINE ของร้าน (portal: หน้า LINE ของ portal) `intent=link` */
export const lineLinkHref = (countryCode: string, actor: LineLinkActor = "customer") =>
  `/${country(countryCode)}${PAGES[actor].line}?intent=link`

/** กฎ 12c: หลังเชื่อม → โปรไฟล์ของ actor นั้น `line=linked` หรือ `line_error=<code>` */
export const lineLinkResultHref = (countryCode: string, failure: LineLinkFailure | null, actor: LineLinkActor = "customer") =>
  `/${country(countryCode)}${PAGES[actor].profile}?${failure ? `line_error=${failure}` : "line=linked"}`

// LINE-8b: หน้า LINE ของ portal `intent=link` โดยไม่มี `_affiliate_jwt` → login portal ก่อน (ไม่โหลด LIFF) แล้วกลับมาเชื่อมต่อ
// `return_to` ของ portal รับเฉพาะหน้านี้ (allow-list — `safeReturnTo` ของร้านไม่รับ path ของ portal: CORE-103 `AUTH_RETURN_EXCLUDED`)
const AFFILIATE_LINK_RETURN_RE = /^\/[a-z]{2}\/affiliate\/line\?intent=link$/

/** หน้า login ของ portal พร้อม `return_to` = หน้า LINE ของ portal `intent=link` */
export const affiliateLineLinkLoginHref = (countryCode: string) =>
  `/${country(countryCode)}/affiliate/login?${new URLSearchParams({ return_to: lineLinkHref(countryCode, "affiliate") })}`

/** `return_to` ของ login portal — หน้า LINE ของ portal `intent=link` ตรงตัวเท่านั้น ไม่งั้น null */
export const affiliateLineLinkReturnTo = (value: string | null | undefined): string | null =>
  typeof value === "string" && AFFILIATE_LINK_RETURN_RE.test(value) ? value : null

export type LineLinkFlash = { state: "linked" } | { state: "error"; reason: LineLinkFailure }

/** query ของโปรไฟล์ → ข้อความผลการเชื่อม (allow-list — ค่าอื่นไม่แสดง) */
export const readLineLinkFlash = (query: Record<string, string | string[] | undefined>): LineLinkFlash | null => {
  const error = query.line_error
  if (error === "failed") return { state: "error", reason: "failed" }
  const code = lineLinkCode(error)
  if (code) return { state: "error", reason: code }
  return query.line === "linked" ? { state: "linked" } : null
}
