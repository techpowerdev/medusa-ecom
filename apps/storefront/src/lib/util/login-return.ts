// CORE-14 (spec 01 AC-41, กฎ 25): /buy/[items] สร้าง cart ได้เฉพาะ customer ที่ล็อกอินแล้ว
// ยังไม่ล็อกอิน → หน้า login พร้อม return URL; ล็อกอินสำเร็จแล้วกลับไป /buy/... (รับเฉพาะ path ของ /buy/ กัน open redirect)
// CORE-30 (กฎข้อ 87, AC-123): รับเพิ่มหน้ากลุ่ม `/<cc>/g/<token>` และหน้าแรก `/<cc>`
// CORE-103 (กฎข้อ 165): ขยายเป็นทุกหน้าในร้าน `/<cc>/...` (+ query) ยกเว้นหน้า auth (`AUTH_RETURN_EXCLUDED`) — ตรวจที่ `safeReturnTo` จุดเดียว
export const RETURN_TO_PARAM = "return_to"

const BUY_PATH_RE = /^\/buy\/[^/\\]+$/
// CORE-39 (กฎข้อ 97): token จำกัด 1..64 ตัว (join_token จริงยาว 12 ตัว — group_buy/utils/template-code.ts)
const GROUP_PAGE_RE = /^\/[a-z]{2}\/g\/[A-Za-z0-9_-]{1,64}$/
// PAY-12 (review/qa #481 D-1): session หมดอายุระหว่าง 3DS → login แล้วกลับขั้น review (placeOrder/poll ของ PAY-6b) — ไม่มี secret;
// D-2: มี cart_id (id ของ Medusa ไม่ใช่ secret) ให้หน้า checkout หา order เมื่อ cart ถูก complete ไปแล้วระหว่าง login ใหม่
export const CART_ID_RE = /^cart_[A-Za-z0-9]{1,64}$/

/** `<prefix>/checkout?step=review` + `cart_id` เมื่อเป็นรูปแบบ cart ของ Medusa (prefix = `/<cc>` หรือ `""`) */
export const checkoutReviewPath = (prefix: string, cartId: string) =>
  `${prefix}/checkout?step=review${CART_ID_RE.test(cartId) ? `&cart_id=${cartId}` : ""}`

export const loginPathForReturn = (countryCode: string, returnTo: string) =>
  `/${countryCode}/account?${new URLSearchParams({ [RETURN_TO_PARAM]: returnTo })}`

/** return path ของ /buy/ (สร้าง cart แล้วไป checkout) — path อื่นที่ผ่าน readReturnTo แค่ redirect กลับ */
export const isBuyReturnPath = (returnTo: string) => returnTo.startsWith("/buy/")

/**
 * CORE-103 (spec 01 กฎข้อ 165b): หน้า auth — ไม่ใช้เป็น `return_to` (login แล้วไป `/<cc>/account` ตามเดิม); path หลัง `/<cc>`
 * `/account` = หน้า login เอง (ตรงตัวเท่านั้น — หน้าย่อยของบัญชีกลับได้); ที่เหลือรวมหน้าย่อยของมัน (`/verify-account?token=…`,
 * `/affiliate/login` — portal ของ actor `affiliate` ที่ login แยก); สมัคร/รีเซ็ตรหัสผ่านยังไม่มีหน้าของตัวเอง (สลับในหน้า login) แต่กันไว้ล่วงหน้า;
 * route นอก `/<cc>` (เช่น `/api/session-expired`, `/api/payment-return`) ไม่ผ่านรูปแบบอยู่แล้ว
 */
export const AUTH_RETURN_EXCLUDED = [
  "/account",
  "/account/register",
  "/account/login",
  "/account/logout",
  "/account/reset-password",
  "/account/forgot-password",
  "/verify-account",
  "/affiliate",
  // LINE-6b (spec 11 กฎ 13c): หน้าสมัครด้วย LINE (`/account/line/complete`) — ใช้ได้เฉพาะระหว่างมี `_line_pending`
  "/account/line",
] as const

export const RETURN_TO_MAX_LENGTH = 512
const STORE_PATH_RE = /^\/([a-z]{2})((?:\/[^/?#\\\s\x00-\x1f\x7f]+)*)(\?[^#\\\s\x00-\x1f\x7f]*)?$/
const ENCODED_SEPARATOR_RE = /%(2f|5c|2e)/i
const DOT_SEGMENT_RE = /\/\.{1,2}(\/|$)/
// query ที่ชื่อบอกว่าเป็นความลับ (เช่น `payment_intent_client_secret` — PAY-12 D-1) ไม่ส่งต่อใน URL ของหน้า login
const SECRET_QUERY_KEY_RE = /secret|password|token/i

const QUERY_RE = /^(\?[^#\\\s\x00-\x1f\x7f]*)?$/
/** query (รวม `?`) ไม่มี `#`/`\`/ช่องว่าง/อักขระควบคุม และไม่มีชื่อ param ที่เป็นความลับ */
const isSafeQuery = (query: string) =>
  QUERY_RE.test(query) && ![...new URLSearchParams(query.slice(1)).keys()].some((key) => SECRET_QUERY_KEY_RE.test(key))

const isAuthPath = (rest: string) =>
  AUTH_RETURN_EXCLUDED.some((p) => rest === p || (p !== "/account" && rest.startsWith(`${p}/`)))

/**
 * CORE-103 (กฎข้อ 165b–c): path ภายในร้านที่ใช้เป็น `return_to` ได้ — `/<cc>` หรือ `/<cc>/…` (+ query) ของ host เดิม ≤ `RETURN_TO_MAX_LENGTH`;
 * ไม่รับ `//`, `\`, scheme/host, ช่องว่าง/อักขระควบคุม, `#`, segment `.`/`..`, `%2F`/`%5C`/`%2E`, query ที่เป็นความลับ, หน้า auth
 * และหน้ากลุ่มที่ token ผิดรูป (CORE-39); `/buy/…` (CORE-14) รับ path ตามเดิม + query ตามกฎเดียวกัน — คืนค่าเดิม หรือ null
 * `%2F`/`%5C`/`%2E` ตรวจทั้งค่ารวม query (ค้นหาที่มีอักขระเหล่านี้ไม่ได้ `return_to` — เข้มเกินแต่ปลอดภัย, review #692 nit 5)
 */
export const safeReturnTo = (value: string | null | undefined): string | null => {
  if (!value || value.length > RETURN_TO_MAX_LENGTH || value.includes("//")) {
    return null
  }
  const pathname = value.split("?")[0]
  // review #692 nit 4: `/buy/…` ตรวจ query ด้วยกฎเดียวกับหน้าในร้าน (กฎข้อ 165c)
  if (BUY_PATH_RE.test(pathname) && !pathname.includes("..")) {
    return isSafeQuery(value.slice(pathname.length)) ? value : null
  }
  const match = STORE_PATH_RE.exec(value)
  if (!match || ENCODED_SEPARATOR_RE.test(value) || DOT_SEGMENT_RE.test(match[2])) {
    return null
  }
  if (/^\/[a-z]{2}\/g(\/|$)/.test(pathname) && !GROUP_PAGE_RE.test(pathname)) {
    return null
  }
  if (!isSafeQuery(match[3] ?? "") || isAuthPath(match[2])) {
    return null
  }
  return value
}

/** CORE-103 (กฎข้อ 165a): href ของลิงก์ไปหน้า login (ไม่มี country — ใช้กับ `LocalizedClientLink`) พร้อม `return_to` ของหน้าปัจจุบันเมื่อปลอดภัย */
export const accountHrefFor = (pathname: string, search: string) => {
  const returnTo = safeReturnTo(search ? `${pathname}?${search}` : pathname)
  return returnTo ? `/account?${new URLSearchParams({ [RETURN_TO_PARAM]: returnTo })}` : "/account"
}

/** CORE-103 (กฎข้อ 165a): header ที่ middleware ใส่ให้ server component รู้ path + query ของหน้า (หน้าย่อยของบัญชี/cart/checkout ไม่ได้รับ searchParams) */
export const CURRENT_PATH_HEADER = "x-storefront-path"

export const readReturnTo = (form: Pick<FormData, "get">): string | null =>
  safeReturnTo(form.get(RETURN_TO_PARAM)?.toString())
