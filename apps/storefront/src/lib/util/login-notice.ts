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

export type LoginNotice = typeof PAYMENT_RECEIVED | typeof SESSION_EXPIRED

export const readLoginNotice = (value: unknown): LoginNotice | null =>
  value === PAYMENT_RECEIVED || value === SESSION_EXPIRED ? value : null

/** 401 จาก Store API (`FetchError` ของ SDK หรือ `MedusaApiError` ของ medusaFetch) = token ที่ส่งไปใช้ไม่ได้ — 403 ไม่นับ */
export const isSessionExpiredError = (error: unknown) =>
  (error as { status?: unknown } | null)?.status === 401

/** ต่อ `notice=session_expired` ท้าย path ของหน้า login (เช่น `loginPathForAddToCart` ที่มี query อยู่แล้ว) */
export const withSessionExpiredNotice = (path: string) =>
  `${path}${path.includes("?") ? "&" : "?"}${LOGIN_NOTICE_PARAM}=${SESSION_EXPIRED}`

/** หน้า login เมื่อ placeOrder ได้ `unauthorized`: `paid` = ตัดเงินแล้ว (ทางบัตร) → พร้อม notice; ยังไม่จ่าย → `/<cc>/account` เดิม */
export const unauthorizedLoginPath = (countryCode: string, paid: boolean) =>
  `/${countryCode}/account${
    paid ? `?${LOGIN_NOTICE_PARAM}=${PAYMENT_RECEIVED}` : ""
  }`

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

export const sessionExpiredRoutePath = (countryCode: string) =>
  `${SESSION_EXPIRED_ROUTE}?${new URLSearchParams({ country_code: countryCode })}`
