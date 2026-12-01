import { RETURN_TO_PARAM, checkoutReviewPath, loginPathForReturn, readReturnTo } from "./login-return"
import {
  PENDING_ADD_PARAM,
  PENDING_QUANTITY_PARAM,
  clampLineItemQuantity,
} from "./pending-add-to-cart"

// CORE-95 (spec 01 กฎข้อ 151 — owner Q-C16 = ก): จ่ายบัตรแล้ว (PI succeeded/requires_capture) แต่ session หมดก่อน complete
// → หน้า login แจ้งว่าได้รับเงินแล้ว และ login สำเร็จไปหน้า orders (order มาจาก webhook ตาม ADR-015 — ข้อความไม่สัญญาว่ามี order แล้ว)
// param `notice` เป็น allow-list ค่าเดียว — ไม่ render ค่าจาก URL และปลายทางหลัง login เป็นค่าคงที่ (ไม่รับ path จาก URL)
export const LOGIN_NOTICE_PARAM = "notice"
export const PAYMENT_RECEIVED = "payment_received"
export const PAYMENT_RECEIVED_NOTICE =
  "ได้รับชำระเงินแล้ว กรุณาเข้าสู่ระบบเพื่อดูคำสั่งซื้อ"

// CORE-102 (spec 01 กฎข้อ 164): cookie `_medusa_jwt` ยังอยู่แต่ backend ตอบ 401 (หมดอายุ/เปลี่ยน secret/ถูกเพิกถอน)
// → ล้าง cookie แล้วไปหน้า login พร้อม notice นี้ (ค่าที่สองของ allow-list — login สำเร็จไม่เปลี่ยนปลายทาง)
export const SESSION_EXPIRED = "session_expired"
export const SESSION_EXPIRED_NOTICE = "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่"
// route handler ที่ล้าง cookie ให้ server component (ตั้ง cookie ระหว่าง render ไม่ได้) — `app/api/session-expired/route.ts`
export const SESSION_EXPIRED_ROUTE = "/api/session-expired"
// review #691 B1: gate ของ `/account` อ่านสดทุก request → เฉพาะ field ที่ layout ใช้ (`AccountNav` ใช้ `first_name`) ไม่ join orders
// (หน้า overview/orders ดึง order แบบแบ่งหน้าเอง — CORE-68) — route ตรวจซ้ำด้วย field ชุดเดียวกัน
export const ACCOUNT_CUSTOMER_FIELDS = "id,first_name,last_name,email"
// review #691 nit 2: route ตรวจซ้ำแล้วไม่ใช่ 401 (backend ตอบไม่สม่ำเสมอ) → cookie อายุสั้นนี้บอก gate ไม่ให้ redirect ซ้ำ (กันวน)
// ใช้ cookie แทน query เพราะ layout ไม่ได้รับ searchParams
export const SESSION_CHECK_COOKIE = "_medusa_session_check"

const COUNTRY_CODE_RE = /^[a-z]{2}$/

// CORE-104 (spec 01 กฎข้อ 165d — owner 2026-12-01): login แล้วเพิ่มสินค้าที่ค้างไว้ลง cart สำเร็จ → กลับหน้าที่กด (`return_to`)
// พร้อม `notice=cart_added` ให้ `CartAddedNotice` (layout ของร้าน) แจ้ง — allow-list ค่าเดียว ไม่ render ค่าจาก URL; คนละชุดกับ notice ของหน้า login
export const CART_ADDED = "cart_added"
export const CART_ADDED_NOTICE = "เพิ่มสินค้าลงตะกร้าแล้ว"

/** ต่อ (หรือแทน) `notice=cart_added` ท้าย `return_to` ที่ผ่าน safeReturnTo แล้ว — คง query อื่นตามลำดับเดิม */
export const withCartAddedNotice = (returnTo: string) => {
  const i = returnTo.indexOf("?")
  const path = i === -1 ? returnTo : returnTo.slice(0, i)
  const params = new URLSearchParams(i === -1 ? "" : returnTo.slice(i + 1))
  params.set(LOGIN_NOTICE_PARAM, CART_ADDED)
  return `${path}?${params}`
}

export type LoginNotice = typeof PAYMENT_RECEIVED | typeof SESSION_EXPIRED

export const readLoginNotice = (value: unknown): LoginNotice | null =>
  value === PAYMENT_RECEIVED || value === SESSION_EXPIRED ? value : null

/** 401 จาก Store API (`FetchError` ของ SDK หรือ `MedusaApiError` ของ medusaFetch) = token ที่ส่งไปใช้ไม่ได้ — 403 ไม่นับ */
export const isSessionExpiredError = (error: unknown) =>
  (error as { status?: unknown } | null)?.status === 401

/** ต่อ `notice=session_expired` ท้าย path ของหน้า login (เช่น `loginPathForAddToCart` ที่มี query อยู่แล้ว) */
export const withSessionExpiredNotice = (path: string) =>
  `${path}${path.includes("?") ? "&" : "?"}${LOGIN_NOTICE_PARAM}=${SESSION_EXPIRED}`

/**
 * หน้า login เมื่อ placeOrder ได้ `unauthorized`: `paid` = ตัดเงินแล้ว (ทางบัตร) → พร้อม notice;
 * ยังไม่จ่าย → CORE-103 (กฎข้อ 165a): `return_to` = ขั้น review ของ checkout (login แล้วกลับไปกดสั่งซื้อต่อ — แทน `/<cc>/account` เฉยๆ ของกฎข้อ 134 a2)
 */
export const unauthorizedLoginPath = (countryCode: string, paid: boolean) =>
  paid
    ? `/${countryCode}/account?${LOGIN_NOTICE_PARAM}=${PAYMENT_RECEIVED}`
    : loginPathForReturn(countryCode, checkoutReviewPath(`/${countryCode}`, ""))

/** ปลายทางหลัง login สำเร็จของฟอร์มที่มี notice ใน allow-list; country ผิดรูป → path ไม่มี country ให้ middleware เลือก */
export const loginNoticeRedirect = (
  form: Pick<FormData, "get">
): string | null => {
  // CORE-102: `session_expired` ไม่เปลี่ยนปลายทาง — เฉพาะ `payment_received` ไปหน้า orders
  if (readLoginNotice(form.get(LOGIN_NOTICE_PARAM)) !== PAYMENT_RECEIVED) return null
  const countryCode = form.get("country_code")?.toString() ?? ""
  return `${
    COUNTRY_CODE_RE.test(countryCode) ? `/${countryCode}` : ""
  }/account/orders`
}

const MAX_VARIANT_PARAM_LENGTH = 100

/**
 * CORE-102 (spec 01 กฎข้อ 164g — qa #691 O2): query ของหน้า login ที่ส่งต่อผ่าน `SESSION_EXPIRED_ROUTE` ได้ — allow-list เดิมเท่านั้น:
 * `return_to` ที่ผ่าน `readReturnTo` (กัน open redirect), `add_variant` (+ `add_quantity` ที่ clamp แล้ว — CORE-6/14b) และ
 * `notice=payment_received` (กฎข้อ 151c) — ค่าอื่น/ค่าที่ไม่ผ่านถูกทิ้ง
 */
export const safeLoginQuery = (source: { get(name: string): string | null }): URLSearchParams => {
  const query = new URLSearchParams()
  const returnTo = readReturnTo({ get: (name) => source.get(name) })
  if (returnTo) {
    query.set(RETURN_TO_PARAM, returnTo)
  }
  const variantId = source.get(PENDING_ADD_PARAM)
  if (variantId && variantId.length <= MAX_VARIANT_PARAM_LENGTH) {
    query.set(PENDING_ADD_PARAM, variantId)
    const quantity = source.get(PENDING_QUANTITY_PARAM)
    if (quantity) {
      query.set(PENDING_QUANTITY_PARAM, String(clampLineItemQuantity(quantity)))
    }
  }
  if (readLoginNotice(source.get(LOGIN_NOTICE_PARAM)) === PAYMENT_RECEIVED) {
    query.set(LOGIN_NOTICE_PARAM, PAYMENT_RECEIVED)
  }
  return query
}

/** หน้า login ปลายทาง: query ที่ปลอดภัย + `notice=session_expired` — ยกเว้นมี `payment_received` อยู่แล้ว (ข้อความนั้นบอกให้ login และพาไปหน้า orders ตามกฎข้อ 151c) */
export const sessionExpiredLoginPath = (accountPath: string, query: URLSearchParams) =>
  query.has(LOGIN_NOTICE_PARAM)
    ? `${accountPath}?${query}`
    : withSessionExpiredNotice(query.size ? `${accountPath}?${query}` : accountPath)

export const sessionExpiredRoutePath = (countryCode: string, query: URLSearchParams = new URLSearchParams()) =>
  `${SESSION_EXPIRED_ROUTE}?${new URLSearchParams([["country_code", countryCode], ...query])}`
