// CORE-82 (spec 01 กฎข้อ 140, ADR-028): error ที่ `medusaFetch` (`lib/data/medusa-fetch.ts`) throw เมื่อ Store API ตอบ non-2xx —
// เก็บ `code`/`type` ที่ `FetchError` ของ js-sdk 2.22.1 ทิ้ง; แยกไฟล์จาก medusa-fetch.ts (server-only) ให้ helper ที่ client import ใช้ได้
export class MedusaApiError extends Error {
  readonly status: number
  readonly type: string | null
  readonly code: string | null

  constructor({
    status,
    type = null,
    code = null,
    message,
  }: {
    status: number
    type?: string | null
    code?: string | null
    message: string
  }) {
    super(message)
    this.name = "MedusaApiError"
    this.status = status
    this.type = type
    this.code = code
  }
}

// ข้อยกเว้นของ ADR-028: error ของ Medusa core 2.22.1 ที่**ไม่มี** code → เทียบ status + type + ข้อความ (ไม่มีทางอื่น)
// ข้อความเปลี่ยนตอน bump → spec 07 checklist ข้อ 13; CORE-83/84 เพิ่มรายการของกลุ่มตัวเองที่นี่
const UNCODED_MEDUSA_ERRORS = {
  // `reserveInventoryStep` ของ completeCartWorkflow (`ensureInventoryAvailability` ของ @medusajs/inventory) — ต่อท้ายด้วย id จึงเทียบ prefix
  OUT_OF_STOCK_AT_RESERVE: { status: 400, type: "not_allowed", prefix: "Not enough stock available for item " },
  // `validateCartItemsStep` (core-flows/dist/cart/steps/validate-cart-items.js)
  EMPTY_CART_COMPLETION: { status: 400, type: "invalid_data", prefix: "Cannot complete a cart with no items" },
  // CORE-83: register ด้วยอีเมลที่มี identity แล้ว (`@medusajs/auth-emailpass` services/emailpass.js → route register throw UNAUTHORIZED)
  // ข้อความคงที่ จึงเทียบเท่ากัน (`message`) แทน prefix
  IDENTITY_EXISTS: { status: 401, type: "unauthorized", message: "Identity with email already exists" },
  // LINE-6b (spec 11 กฎ 8, 14): สมัคร customer จาก identity LINE ที่อีเมลตรง customer ที่มีบัญชีแล้ว
  // (`validateCustomerAccountCreation` ของ core-flows 2.23.1 — DUPLICATE_ERROR → 422; AC-329 integration ยืนยัน type)
  CUSTOMER_EMAIL_HAS_ACCOUNT: {
    status: 422,
    type: "duplicate_error",
    message: "Customer with this email already has an account",
  },
  // LINE-N1: provider `line` ถือ lock `auth-link:<identity>` ไม่ได้ → route `POST /auth/customer/line` ของ Medusa ตอบ 401 พร้อม `error`
  // ของ provider (ข้อความของเรา — `apps/backend/src/modules/line-auth/errors.ts` LINE_AUTH_BUSY) → storefront บอกให้ลองใหม่
  LINE_AUTH_BUSY: { status: 401, type: "unauthorized", message: "LINE authentication is busy, please try again" },
  // LINE-8a (spec 11 กฎ 8, 14; review #816): `POST /affiliate/register` ที่อีเมลชน unique `email` ของ model Affiliate (สายที่แพ้ race
  // หรือ emailpass ชน affiliate ที่สมัครด้วย LINE) — `dbErrorMapper` ของ Medusa: "Affiliate with email: <อีเมล>, already exists."
  // (unique `code` ได้ "Affiliate with code: …" — ไม่ใช่เคสนี้)
  AFFILIATE_EMAIL_EXISTS: { status: 400, type: "invalid_data", prefix: "Affiliate with email: " },
} as const

/** error ของ Medusa core ที่ไม่มี code ตามรายการข้อยกเว้น; อื่นๆ (ไม่ใช่ object, status/type ต่าง) → false */
export const isUncodedMedusaError = (error: unknown, name: keyof typeof UNCODED_MEDUSA_ERRORS): boolean => {
  const { status, type, message } = (typeof error === "object" && error !== null ? error : {}) as {
    status?: unknown
    type?: unknown
    message?: unknown
  }
  const expected = UNCODED_MEDUSA_ERRORS[name]
  return (
    status === expected.status &&
    type === expected.type &&
    typeof message === "string" &&
    ("message" in expected ? message === expected.message : message.startsWith(expected.prefix))
  )
}

// LINE-6b (spec 11 "API routes", ADR-028): code ของ route LINE ของเรา (400 `invalid_data` + `code`) ที่ storefront แปลงเป็นข้อความไทย
export const LINE_ERROR_CODES = [
  "LINE_EMAIL_NOT_VERIFIED",
  "LINE_EMAIL_INVALID",
  "LINE_EMAIL_VERIFICATION_INVALID",
  "LINE_EMAIL_VERIFICATION_LOCKED",
  "LINE_EMAIL_VERIFICATION_EXPIRED",
  "LINE_EMAIL_VERIFICATION_LIMIT",
  "LINE_EMAIL_NOT_ALLOWED",
  "LINE_LINK_BUSY",
] as const

export type LineErrorCode = (typeof LINE_ERROR_CODES)[number]

/** code ของ LINE จาก `MedusaApiError` (400 invalid_data) — อื่นๆ → null */
export const lineErrorCode = (error: unknown): LineErrorCode | null =>
  error instanceof MedusaApiError &&
  error.status === 400 &&
  error.type === "invalid_data" &&
  (LINE_ERROR_CODES as readonly string[]).includes(error.code ?? "")
    ? (error.code as LineErrorCode)
    : null
