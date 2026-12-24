import { REFUNDED_NOTICE } from "./checkout-error"

// PAY-12 (spec 06 กฎข้อ 14): ค่า `?error=` ที่ `/api/payment-return` ส่งมาหน้า cart → ข้อความไทย (allow-list — ไม่ render ค่าจาก URL ตรง)
const CART_ERRORS: Record<string, string> = {
  refunded: REFUNDED_NOTICE,
  order_failed: "สร้างคำสั่งซื้อไม่สำเร็จ หากมีการตัดเงิน ระบบจะคืนเงินให้อัตโนมัติ กรุณาตรวจสอบตะกร้าแล้วสั่งใหม่",
  payment_failed: "ชำระเงินไม่สำเร็จ กรุณาเลือกวิธีชำระเงินอีกครั้ง",
  // CORE-N21 (spec 01 กฎข้อ 201a): `/buy/[items]` ที่ใช้ไม่ได้ — ไม่มีรหัสภายใน (variant id/รูปแบบลิงก์)
  buy_invalid_link: "ลิงก์สั่งซื้อนี้ไม่ถูกต้อง",
  buy_region: "ร้านยังไม่จัดส่งไปยังประเทศที่ระบุ",
  buy_not_found: "ไม่พบสินค้าในลิงก์นี้ หรือสินค้าเลิกขายแล้ว",
  buy_unavailable: "มีสินค้าบางรายการในลิงก์นี้ที่ซื้อไม่ได้ในขณะนี้",
}

/** PAY-32 (spec 06 กฎข้อ 34c): หน้า `/cart` เมื่อ cookie ชี้ cart ที่ complete แล้ว */
export const CART_COMPLETED_NOTICE = "ตะกร้าก่อนหน้าสั่งซื้อเรียบร้อยแล้ว ตรวจสอบได้ที่คำสั่งซื้อของคุณ"

/** ค่า `error` ของ search params → ข้อความไทย; ค่าอื่น (ไม่มี, ไม่รู้จัก, array) → null */
export const cartErrorNotice = (value: unknown): string | null =>
  typeof value === "string" && Object.hasOwn(CART_ERRORS, value) ? CART_ERRORS[value] : null
