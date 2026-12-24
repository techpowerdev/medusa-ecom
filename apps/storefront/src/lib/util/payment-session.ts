// PAY-2 (spec 06): logic ล้วนของขั้นตอนชำระเงิน (บัตร / PromptPay) — ไม่มี I/O

import {
  CartInventoryCheck,
  INSUFFICIENT_INVENTORY,
  STOCK_CHECK_FAILED_MESSAGE,
  STOCK_CHECK_INSUFFICIENT_MESSAGE,
  STOCK_CHECK_QR_CANCELED_MESSAGE,
  STOCK_CHECK_QR_FAILED_MESSAGE,
  StockCheckCode,
} from "./insufficient-inventory"

const CARD_PROVIDER = "pp_stripe_stripe"
const PROMPTPAY_PROVIDER = "pp_stripe-promptpay_stripe"

/** PromptPay QR หมดอายุหลัง 10 นาที (spec 06 Storefront) */
export const PROMPTPAY_TIMEOUT_MS = 10 * 60 * 1000

/** ช่วง poll สถานะ cart ระหว่างรอ webhook ของ PromptPay */
export const PROMPTPAY_POLL_MS = 3_000

export const isPromptPay = (providerId?: string) => providerId === PROMPTPAY_PROVIDER

/**
 * session ที่ยังไม่ชำระและใช้ต่อได้: `pending` หรือ `requires_more` ของพร้อมเพย์ (PAY-28/ADR-036 — QR แสดงอยู่แล้ว guard แก้ cart
 * ยอดไม่เปลี่ยน; spec 06 กฎข้อ 30f) — `requires_more` ของบัตร (PI ค้าง 3DS) ไม่นับ: PaymentWrapper ไม่ให้ Elements (review #656)
 */
export const sessionUnpaidUsable = (session: { status: string; provider_id?: string }) =>
  session.status === "pending" || (session.status === "requires_more" && isPromptPay(session.provider_id))

/**
 * `data` ที่ส่งตอนสร้าง payment session — Stripe provider ของ Medusa อ่าน `data.payment_method_types`
 * (กฎข้อ 5): provider บัตรต้องเป็น card เท่านั้น; PromptPay provider กำหนด ["promptpay"] เอง
 */
export function paymentSessionData(providerId: string): Record<string, unknown> | undefined {
  if (providerId === CARD_PROVIDER) {
    return { payment_method_types: ["card"] }
  }
  return undefined
}

/**
 * PAY-14 (spec 06 กฎข้อ 16 a): PaymentIntent ที่จบแล้ว (ชำระแล้ว/ถูกยกเลิก — เช่น session ชั่วคราวระหว่าง compensation) → ห้าม mount
 * Elements กับ PI นั้น ใช้ตัดสินแค่ "ห้าม mount" ไม่ตัดสินเรื่องเงิน (PI ที่ถูกคืนเงินยังเป็น `succeeded`) — backend ตัดสินตอนสร้าง session ใหม่
 */
export const intentIsTerminal = (status?: string) => status === "succeeded" || status === "canceled"

/** PAY-16 (spec 06 กฎข้อ 18 a): notice "เลือกวิธีชำระอีกครั้ง" ของขั้น payment — วิธีที่เลือกและ client secret ตอน notice ขึ้น */
export type SessionResetNotice = { method: string; secret: string | null }

/**
 * notice แสดงจนกว่าลูกค้าเปลี่ยนวิธี หรือ session ใหม่มาแล้ว (cart ชี้ secret อื่นที่ไม่ใช่ null) — cart ไม่มี session pending
 * (เช่น session เดิมถูก cancel ระหว่างทาง — review #541) ไม่ใช่ session ใหม่ จึงยังแสดงให้ลองใหม่ได้
 */
export const sessionResetShown = (notice: SessionResetNotice | null, method: string, secret: string | null) =>
  notice !== null && notice.method === method && (secret === null || secret === notice.secret)

/** หมดอายุ 10 นาทีนับจากเวลาสร้าง PaymentIntent (`created` เป็นวินาที) — reload หน้าไม่ยืดเวลา */
export const promptPayDeadline = (intentCreatedSec: number) =>
  intentCreatedSec * 1000 + PROMPTPAY_TIMEOUT_MS

/**
 * เมื่อครบเวลา: ถ้า PaymentIntent ชำระแล้ว/กำลังดำเนินการ ห้ามลบ session (provider ไม่ cancel PI ที่ succeeded
 * → เงินถูกตัดแต่ไม่มี order) ให้ poll ต่อจน webhook complete cart; นอกนั้นยกเลิก session แล้วให้ลองใหม่
 */
export function promptPayExpiryAction(intentStatus: string | undefined): "keep-polling" | "reset" {
  return intentStatus === "succeeded" || intentStatus === "processing" ? "keep-polling" : "reset"
}

/** PAY-27 (spec 06 กฎข้อ 29e/f): สร้าง QR ใหม่อัตโนมัติจากยอดเปลี่ยนได้ไม่เกินเท่านี้ต่อ mount (กันวนเมื่อยอดเปลี่ยนต่อเนื่อง) */
export const PROMPTPAY_AUTO_RENEW_MAX = 5

export type PromptPayAmountChange = {
  /** props ไม่มี session พร้อมเพย์แล้ว (Medusa ลบเพราะยอด cart เปลี่ยน) */
  sessionGone: boolean
  /** QR แสดงอยู่ตอน session หาย */
  qrShown: boolean
  awaitingOrder: boolean
  finishing: boolean
  delayed: boolean
  /** ผลคืนเงินของ finish/poll (รวม PROMOTION_ENDED ของกฎข้อ 17) — เงินอยู่ในเส้นทางคืนเงิน ไม่ renew */
  refunded: boolean
  total: number
  renewCount: number
  /** ปุ่มชำระยังไม่พร้อม (ที่อยู่/จัดส่งไม่ครบ หรือ blocked ของ FS-21) — ไม่ renew/เปิด QR อัตโนมัติ (review #657) */
  notReady: boolean
}

/**
 * PAY-27 (กฎข้อ 29b/e/f): session หายระหว่างขั้น review → `renew` (QR แสดงอยู่ — ตรวจ PI เดิมแล้วสร้าง QR ใหม่);
 * ไม่ renew อัตโนมัติ (ยังไม่แสดง QR, ยอด 0, ครบเพดาน) → `notice` ให้เลือกวิธีชำระใหม่; session ยังอยู่หรือรอ order/คืนเงิน → `none`
 */
export function promptPayAmountChangedAction(s: PromptPayAmountChange): "none" | "renew" | "notice" {
  if (!s.sessionGone || s.awaitingOrder || s.finishing || s.delayed || s.refunded) return "none"
  if (s.notReady || !s.qrShown || s.total <= 0 || s.renewCount >= PROMPTPAY_AUTO_RENEW_MAX) return "notice"
  return "renew"
}

/**
 * PAY-27 (กฎข้อ 29c ด่านสำรอง/d): สถานะ PI เดิมก่อนสร้าง session ใหม่ — จ่ายแล้ว/กำลังจ่าย → `delayed` (ไม่สร้างใหม่ ลูกค้าอาจจ่ายซ้ำ),
 * retrieve ล้ม (`null`) → `retry` (ไม่รู้สถานะ ไม่สร้างใหม่), นอกนั้น → `renew`
 */
export function promptPayOldIntentAction(status: string | null): "delayed" | "retry" | "renew" {
  if (status === null) return "retry"
  return promptPayExpiryAction(status) === "keep-polling" ? "delayed" : "renew"
}

export const secondsLeft =(deadlineMs: number, nowMs: number) =>
  Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000))

export const formatCountdown = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`

type PollableCart = {
  completed_at?: string | Date | null
  payment_collection?: {
    captured_amount?: number | null
    refunded_amount?: number | null
    payment_sessions?: { status: string }[] | null
  } | null
} | null

type IntentWithNextAction = {
  status: string
  next_action?: {
    type?: string
    promptpay_display_qr_code?: { image_url_svg?: string; image_url_png?: string }
  } | null
}

/** URL รูป QR ของ PromptPay จาก PaymentIntent (stripe-js ยังไม่มี type ของ promptpay_display_qr_code) */
export function promptPayQrImage(intent: IntentWithNextAction | undefined): string | null {
  if (intent?.status !== "requires_action") return null
  const qr = intent.next_action?.promptpay_display_qr_code
  return qr?.image_url_svg ?? qr?.image_url_png ?? null
}

// PAY-29 (กฎข้อ 31d): `unauthorized` = `getPromptPayState` ได้ 401 (ล้าง JWT แล้ว) — `promptPayPollState` ไม่คืนค่านี้
export type PromptPayPollState = "paid" | "refunded" | "failed" | "pending" | "unauthorized"

/**
 * webhook เป็น source of truth (กฎข้อ 3): cart ถูก complete โดย webhook = ชำระแล้ว
 * PAY-6c (กฎข้อ 8): cart ยังไม่ complete แต่ยอดที่ refund ครอบยอดที่ capture = เงินถูกคืนแล้ว (Medusa `compensatePaymentIfNeededStep`
 * refund เมื่อ complete ล้มหลัง capture) — อ่านจาก `payment_collection` ของ Store API (refund ไม่ลบ capture ออกจาก captured_amount)
 */
export function promptPayPollState(cart: PollableCart): PromptPayPollState {
  if (cart?.completed_at) return "paid"
  const captured = cart?.payment_collection?.captured_amount ?? 0
  const refunded = cart?.payment_collection?.refunded_amount ?? 0
  if (captured > 0 && refunded >= captured) return "refunded"
  const sessions = cart?.payment_collection?.payment_sessions ?? []
  if (sessions.some((s) => s.status === "canceled" || s.status === "error")) return "failed"
  return "pending"
}

/**
 * PAY-19 (spec 06 กฎข้อ 21 — owner Q-P13 = ก): Medusa คืนเงินแล้วสร้าง session ใหม่ด้วย data เดิมไม่สำเร็จ (Stripe ตอบ Invalid string)
 * collection จึงเหลือแต่ยอดที่คืนครบและไม่มี session → ขั้น review แสดง notice คืนเงิน + ลิงก์ตะกร้าแทนปุ่ม "กรุณาเลือกวิธีชำระเงิน"
 * ยังมี session = component ของ provider ตัดสินเอง; สัญญาณหายเองเมื่อเลือกวิธีชำระใหม่ (PAY-9 สร้าง collection ใหม่)
 */
export const refundedWithoutSession = (cart: PollableCart): boolean =>
  !cart?.payment_collection?.payment_sessions?.length && promptPayPollState(cart) === "refunded"

/** code ของ guard ฝั่ง backend (spec 06 กฎข้อ 7A): session เดิมชำระแล้ว ไม่ถูกลบ */
export const PAYMENT_ALREADY_COMPLETED = "PAYMENT_ALREADY_COMPLETED"
/** PAY-9 (spec 06 กฎข้อ 11, ADR-025): collection ของ cart ถูกคืนเงินครบ backend ถอด link แล้ว → สร้าง collection ใหม่แล้วลองซ้ำ 1 ครั้ง */
export const PAYMENT_COLLECTION_RESET = "PAYMENT_COLLECTION_RESET"

/**
 * ผลของการสร้าง session ใหม่ตอน QR หมดอายุที่ไม่สำเร็จ: 409 + code `PAYMENT_ALREADY_COMPLETED` = ชำระแล้ว → poll ต่อและ complete cart
 * เป็นทางสำรอง (AC-12, AC-12b); error อื่น → พฤติกรรมเดิม
 */
export function promptPayRenewalOutcome(status: number, body: unknown): "already-paid" | "error" {
  const code = typeof body === "object" && body !== null ? (body as { code?: unknown }).code : undefined
  return status === 409 && code === PAYMENT_ALREADY_COMPLETED ? "already-paid" : "error"
}

/**
 * session PromptPay ที่ใช้ในขั้น review: `pending` (ยังไม่ชำระ) หรือ `authorized` (guard/webhook authorize แล้วแต่ cart ยังไม่ complete
 * — กดชำระอีกครั้งเพื่อ complete cart ตาม runbook ADR-015)
 */
export function promptPaySession<T extends { status: string; provider_id: string }>(
  sessions: T[] | null | undefined
): T | undefined {
  // review #98: เฉพาะ session ของ PromptPay — ไม่ไป complete cart ด้วย payment ของ provider อื่น
  const own = sessions?.filter((s) => isPromptPay(s.provider_id))
  // PAY-28 (ADR-036): guard แก้ cart เรียก authorizePaymentSession กับ PI ที่ยังไม่จ่าย → payment module บันทึก status ของ PI
  // (QR แสดงอยู่ = requires_action → `requires_more`) แล้วตอบ NOT_ALLOWED; ยอดไม่เปลี่ยน = session เดิมอยู่ต่อ ยังเป็น session ที่ยังไม่ชำระ
  return own?.find((s) => s.status === "pending" || s.status === "requires_more") ?? own?.find((s) => s.status === "authorized")
}

/**
 * ทุกรอบ poll ระหว่างรอ order: cart complete แล้ว → complete (ได้ order เดิม); ยัง pending และอยู่ในโหมดทางสำรองหลัง 409
 * (`completeFallback`) → ลอง complete cart ซ้ำ (AC-12b: complete รอบก่อนล้ม/webhook ไม่มา); session ล้ม → fail
 * PAY-6c: เงินถูกคืนระหว่างทางสำรอง → refunded (หยุดและให้เริ่มชำระใหม่) — นอกโหมดทางสำรองไม่ใช้สัญญาณนี้ (QR รอบใหม่หลังคืนเงิน)
 */
export function promptPayPollAction(
  state: Exclude<PromptPayPollState, "unauthorized">,
  completeFallback: boolean
): "complete" | "refunded" | "fail" | "wait" {
  if (state === "failed") return "fail"
  if (state === "paid") return "complete"
  if (!completeFallback) return "wait"
  return state === "refunded" ? "refunded" : "complete"
}

/** PAY-6c (กฎข้อ 8): ทางสำรองเรียก complete cart + poll รวมได้ไม่เกินเท่านี้ แล้วแสดง `promptpay-order-delayed` */
export const PROMPTPAY_FALLBACK_MAX_REQUESTS = 10

/** ยิง request ของทางสำรองได้อีกไหม (`used` = จำนวนที่ยิงไปแล้วตั้งแต่ได้ 409) */
export const promptPayFallbackAllowed = (used: number) => used < PROMPTPAY_FALLBACK_MAX_REQUESTS

/**
 * poll ของทางสำรองได้เฉพาะเมื่อเหลือ ≥ 2 slot — เว้น slot สุดท้ายให้ complete cart เสมอ (review #136): poll ครั้งสุดท้ายเห็น `paid`
 * (webhook complete แล้ว) ต้องยัง complete ได้ order เดิมแล้วไปหน้า confirmed ไม่ค้างที่ `promptpay-order-delayed`
 */
export const promptPayFallbackCanPoll = (used: number) => promptPayFallbackAllowed(used + 1)

/** PAY-38c (spec 06 กฎข้อ 38i(1)): ตรวจสต็อก/flash ซ้ำทุกเท่านี้ tick ของ poll ระหว่างแสดง QR (= 15 วินาที) */
export const PROMPTPAY_STOCK_RECHECK_EVERY = 5

/** PAY-38c (กฎข้อ 38i(6), Q-R59-6 = ก): ตรวจไม่ได้ติดกันครบเท่านี้ → ซ่อน QR + ยกเลิก PI */
export const PROMPTPAY_STOCK_CHECK_MAX_FAILURES = 3

export type PromptPayRecheckGate = {
  /** จำนวน tick ของ poll นับจาก QR ค่าใหม่ */
  tick: number
  qrShown: boolean
  /** ผล `promptPayPollAction` ของ tick นี้ */
  poll: "complete" | "refunded" | "fail" | "wait"
  completeFallback: boolean
  finishing: boolean
  awaitingOrder: boolean
  sessionLost: boolean
  submitting: boolean
  /** PAY-27 กำลัง renew จากยอดเปลี่ยน */
  renewing: boolean
  /** มีการตรวจซ้ำค้างอยู่ (single-flight) */
  inFlight: boolean
}

/** กฎข้อ 38i(1): ถึงรอบตรวจซ้ำไหม — ทุก `PROMPTPAY_STOCK_RECHECK_EVERY` tick เฉพาะเมื่อ QR แสดงและไม่มีทางอื่นกำลังตัดสิน */
export const promptPayRecheckDue = (g: PromptPayRecheckGate) =>
  g.tick > 0 &&
  g.tick % PROMPTPAY_STOCK_RECHECK_EVERY === 0 &&
  g.qrShown &&
  g.poll === "wait" &&
  !g.completeFallback &&
  !g.finishing &&
  !g.awaitingOrder &&
  !g.sessionLost &&
  !g.submitting &&
  !g.renewing &&
  !g.inFlight

/**
 * PAY-N11 (กฎข้อ 50a): tick ที่ไม่ใช่รอบตรวจซ้ำ อ่านสถานะ PI ไหม — เงื่อนไขเดียวกับ `promptPayRecheckDue` แต่ทุก tick
 * (ผู้เรียกเช็ก `promptPayRecheckDue` ก่อน — tick ตรวจซ้ำอ่าน PI ในขั้น ① ของ 38i แทน); `reading` = การอ่านของกฎนี้ค้างอยู่ (single-flight)
 */
export const promptPayIntentReadDue = (g: PromptPayRecheckGate & { reading: boolean }) =>
  g.qrShown &&
  g.poll === "wait" &&
  !g.completeFallback &&
  !g.finishing &&
  !g.awaitingOrder &&
  !g.sessionLost &&
  !g.submitting &&
  !g.renewing &&
  !g.inFlight &&
  !g.reading

/** กฎข้อ 38i(2) ①: PI จ่ายแล้ว/กำลังประมวลผล → รอ order ไม่ตรวจ (เหตุผลเดียวกับข้อ 38d0); อ่านไม่ได้/สถานะอื่น → ตรวจ */
export const promptPayRecheckIntentAction = (intentStatus: string | undefined): "await-order" | "check" =>
  promptPayExpiryAction(intentStatus) === "keep-polling" ? "await-order" : "check"

/** เหตุที่ยกเลิก QR: code ที่ตรวจไม่ผ่าน หรือ `failed` (ตรวจไม่ได้ติดกันครบเพดาน) */
export type PromptPayRecheckReason = StockCheckCode | "failed"

export type PromptPayRecheckCheckAction = { failures: number } & (
  | { kind: "none" }
  | { kind: "login" }
  | { kind: "keep" }
  | { kind: "cancel"; reason: PromptPayRecheckReason }
)

/**
 * กฎข้อ 38i(2) ②/(6): ผลตรวจ + จำนวน `failed` ติดกันก่อนหน้า → การกระทำและตัวนับใหม่
 * `available` → ไม่ทำอะไร; `unauthorized` → login (กฎข้อ 31d); `blocked` → ยกเลิก; `failed` → นับ ครบเพดานจึงยกเลิก
 */
export function promptPayRecheckCheckAction(check: CartInventoryCheck, failures: number): PromptPayRecheckCheckAction {
  if (check.kind === "available") return { kind: "none", failures: 0 }
  if (check.kind === "unauthorized") return { kind: "login", failures }
  if (check.kind === "blocked") return { kind: "cancel", reason: check.code, failures: 0 }
  const next = failures + 1
  if (next < PROMPTPAY_STOCK_CHECK_MAX_FAILURES) return { kind: "keep", failures: next }
  return { kind: "cancel", reason: "failed", failures: 0 }
}

export type PromptPayRecheckOutcome =
  | { kind: "await-order" }
  | { kind: "recalculate"; code: StockCheckCode }
  | { kind: "message"; text: string }

/**
 * กฎข้อ 38i(3)–(4): ผลยกเลิก PI (`renewPromptPayQr`) → สิ่งที่แสดง
 * `already-paid` (409 PAYMENT_ALREADY_COMPLETED) หรือ `error` ที่ PI อ่านซ้ำแล้วจ่ายแล้ว → รอ order;
 * FLASH_* / PROMOTION_ENDED → คำนวณราคาใหม่ (ข้อ 38c2); สต็อก/ตรวจไม่ได้ → ข้อความ "ยกเลิก QR" เมื่อยกเลิกสำเร็จ หรือข้อความเดิมเมื่อยกเลิกไม่ยืนยัน
 */
export function promptPayRecheckCancelOutcome(
  reason: PromptPayRecheckReason,
  renew: "renewed" | "already-paid" | "error",
  intentStatusAfterError: string | undefined
): PromptPayRecheckOutcome {
  if (renew === "already-paid") return { kind: "await-order" }
  if (renew === "error" && promptPayExpiryAction(intentStatusAfterError) === "keep-polling") return { kind: "await-order" }
  if (reason !== "failed" && reason !== INSUFFICIENT_INVENTORY) return { kind: "recalculate", code: reason }
  const canceled = renew === "renewed"
  if (reason === "failed") return { kind: "message", text: canceled ? STOCK_CHECK_QR_FAILED_MESSAGE : STOCK_CHECK_FAILED_MESSAGE }
  return { kind: "message", text: canceled ? STOCK_CHECK_QR_CANCELED_MESSAGE : STOCK_CHECK_INSUFFICIENT_MESSAGE }
}
