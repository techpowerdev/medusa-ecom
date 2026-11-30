import { PAYMENT_ALREADY_COMPLETED } from "./payment-session"

// FS-28 (spec 03 กฎข้อ 33a): FS-27 ปฏิเสธ complete เมื่อ promotion ของ adjustment ไม่ active แล้ว (เช่น flash หมดเวลา)
export const PROMOTION_ENDED = "PROMOTION_ENDED"
export const PROMOTION_ENDED_MESSAGE =
  "โปรโมชันหรือแฟลชเซลสิ้นสุดแล้ว ระบบปรับราคาเป็นราคาปัจจุบัน กรุณาตรวจสอบยอดแล้วชำระเงินอีกครั้ง"
// review #658: คำนวณ cart ใหม่ (applyPromotions) ล้ม → ไม่อ้างว่าปรับราคาแล้ว; กดยืนยันอีกครั้ง = complete ได้ PROMOTION_ENDED แล้วคำนวณใหม่อีกครั้ง
export const PROMOTION_ENDED_RECALC_FAILED_MESSAGE =
  "โปรโมชันหรือแฟลชเซลสิ้นสุดแล้ว แต่ระบบปรับราคาไม่สำเร็จ กรุณากดยืนยันคำสั่งซื้ออีกครั้ง"

// FS-35 (spec 03 กฎข้อ 40a — ADR-038 R1): FLASH_* ตอน complete เกิดเฉพาะเมื่อสิทธิ์/cap ลดลงหลังคำนวณราคา cart (race)
// ส่วนที่เกินคิดราคาปกติได้ (กฎข้อ 35) → บอกว่าระบบปรับราคาแล้วให้ตรวจยอด (ทาง manual คำนวณ cart ใหม่แบบ PROMOTION_ENDED); ยังต่างกันระหว่างสอง code (AC-22)
export const FLASH_LIMIT_EXCEEDED_MESSAGE =
  "สิทธิ์ราคาแฟลชเซลของคุณถูกใช้กับคำสั่งซื้ออื่นแล้ว ระบบปรับราคาส่วนที่เกินเป็นราคาปกติ กรุณาตรวจสอบยอดแล้วยืนยันอีกครั้ง"
export const FLASH_SOLD_OUT_MESSAGE =
  "สิทธิ์ราคาแฟลชเซลหมดระหว่างสั่งซื้อ ระบบปรับราคาส่วนที่เกินเป็นราคาปกติ กรุณาตรวจสอบยอดแล้วยืนยันอีกครั้ง"

// FS-15 (spec 03 กฎข้อ 20c, AC-22): 409 ของ `POST /store/carts/:id/complete` → ข้อความไทยเฉพาะของแต่ละ code ในขั้น review
// CORE-82 (spec 01 กฎข้อ 140, ADR-028): ตัดสินจาก `code` ของ `MedusaApiError` (`medusaFetch`) เท่านั้น — ไม่เทียบข้อความของ backend
// contract test `src/checkout-conflict-contract.test.ts` อ่าน code จาก source ของ backend และล้มเมื่อ code เปลี่ยนโดยไม่แก้ map นี้
export const CHECKOUT_CONFLICTS: { code: string; text: string }[] = [
  { code: "FLASH_SOLD_OUT", text: FLASH_SOLD_OUT_MESSAGE },
  { code: "FLASH_LIMIT_EXCEEDED", text: FLASH_LIMIT_EXCEEDED_MESSAGE },
  {
    code: "PROMOTION_NOT_COMBINABLE",
    text: "โปรโมชันในตะกร้าใช้ร่วมกันไม่ได้ กรุณาลบโค้ดส่วนลดออกแล้วลองใหม่",
  },
  { code: PROMOTION_ENDED, text: PROMOTION_ENDED_MESSAGE },
]

/**
 * FS-28 (กฎข้อ 33a) + FS-35 (กฎข้อ 40a): code ที่ทางยังไม่ตัดเงิน (manual) ให้ Medusa คำนวณ cart ใหม่ด้วยโค้ดของลูกค้าแล้วแสดง `text`;
 * คำนวณใหม่ล้ม → `failedText` (ไม่อ้างว่าปรับราคาแล้ว); code อื่น → null
 */
const RECALCULATED: Record<string, string> = {
  [PROMOTION_ENDED]: PROMOTION_ENDED_RECALC_FAILED_MESSAGE,
  FLASH_LIMIT_EXCEEDED: "สิทธิ์ราคาแฟลชเซลของคุณถูกใช้กับคำสั่งซื้ออื่นแล้ว แต่ระบบปรับราคาไม่สำเร็จ กรุณากดยืนยันคำสั่งซื้ออีกครั้ง",
  FLASH_SOLD_OUT: "สิทธิ์ราคาแฟลชเซลหมดระหว่างสั่งซื้อ แต่ระบบปรับราคาไม่สำเร็จ กรุณากดยืนยันคำสั่งซื้ออีกครั้ง",
}
export const recalculatedConflict = (code: string): { text: string; failedText: string } | null => {
  const failedText = RECALCULATED[code]
  const text = CHECKOUT_CONFLICTS.find((c) => c.code === code)?.text
  return failedText && text ? { text, failedText } : null
}

// PAY-28 (spec 06 กฎข้อ 30d, ADR-036): 409 ของ route แก้ cart เมื่อชำระแล้วรอ webhook — ไม่อยู่ใน CHECKOUT_CONFLICTS
// (map นั้นคือ 409 ตอน complete ที่ contract test นับให้เท่ากับ backend); ผู้ที่ตรวจ code นี้ก่อนเรียกข้อความ (renew ของ PAY-6b/PAY-14) คงเดิม
export const CART_EDIT_PAID_MESSAGE = "ได้รับชำระเงินของตะกร้านี้แล้ว ระบบกำลังสร้างคำสั่งซื้อ จึงแก้ไขตะกร้าไม่ได้ในขณะนี้"
const CART_EDIT_CONFLICTS = [{ code: PAYMENT_ALREADY_COMPLETED, text: CART_EDIT_PAID_MESSAGE }]

const knownConflict = (error: unknown) => {
  const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined
  return [...CHECKOUT_CONFLICTS, ...CART_EDIT_CONFLICTS].find((c) => c.code === code)
}

/** ข้อความไทยของ 409 ที่รู้จักตอน complete cart; error อื่น → null (ผู้เรียกใช้ข้อความเดิมของตัวเอง) */
export const checkoutConflictMessage = (error: unknown): string | null =>
  knownConflict(error)?.text ?? null

/** CORE-4i (กฎข้อ 72): code ของ 409 ที่รู้จัก (จาก `code` ของ error); error อื่น → null */
export const checkoutConflictCode = (error: unknown): string | null =>
  knownConflict(error)?.code ?? null

// FS-22 (spec 03 กฎข้อ 27): complete ล้มเพราะสต็อก inventory ไม่พอ (ผู้แพ้ race ของ e-voucher ใบสุดท้าย/สินค้าชิ้นสุดท้าย)
// `placeOrderOutcome` คืน code นี้จาก `isOutOfStockAtCompletion` (ไม่อยู่ใน CHECKOUT_CONFLICTS — error ของ Medusa ไม่ใช่ 409 ของเรา)
export const OUT_OF_STOCK = "OUT_OF_STOCK"

/**
 * PAY-19 (spec 06 กฎข้อ 21a — owner Q-P16 2026-11-24): notice ขั้น review เมื่อ collection คืนเงินครบและไม่มี session (reload/Back)
 * ไม่รู้ว่าจ่ายด้วยบัตรหรือพร้อมเพย์ (Store API ไม่มี payment ของ collection) → บอกทั้งสองทาง
 */
export const REVIEW_REFUNDED_NOTICE =
  "การชำระเงินของตะกร้านี้ไม่สำเร็จ เราเริ่มคืนเงินเต็มจำนวนแล้ว — ชำระด้วยบัตร เงินจะเข้าบัญชีตามรอบของธนาคาร; " +
  "ชำระด้วยพร้อมเพย์ ผู้ให้บริการชำระเงินจะส่งอีเมลให้คุณกรอกบัญชีรับเงินคืน กรุณาตรวจอีเมล — กรุณาปรับตะกร้าแล้วสั่งใหม่"

export const REFUNDED_NOTICE =
  "สินค้า/สิทธิ์ราคาพิเศษหมดระหว่างชำระเงิน ระบบคืนเงินเต็มจำนวนให้อัตโนมัติแล้ว (เข้าบัญชีตามรอบของธนาคาร) กรุณาปรับตะกร้าแล้วสั่งใหม่"
/** FS-35 (spec 03 กฎข้อ 40c): ประโยคท้ายของ notice คืนเงินเมื่อเหตุคือ FLASH_* — FS-37 (กฎข้อ 42b): ใช้ร่วมกับพร้อมเพย์ */
export const FLASH_REFUND_RECALC_TAIL = "ราคาในตะกร้าจะปรับตามสิทธิ์ที่เหลือ กรุณาตรวจสอบยอดแล้วสั่งใหม่"
/** FS-35 (spec 03 กฎข้อ 40c): เหตุคือ FLASH_* → ส่วนที่เกินคิดราคาปกติ ไม่ต้องปรับตะกร้าเอง (สต็อกไม่พอ/e-voucher คง REFUNDED_NOTICE) */
export const FLASH_REFUNDED_NOTICE = `สินค้า/สิทธิ์ราคาพิเศษหมดระหว่างชำระเงิน ระบบคืนเงินเต็มจำนวนให้อัตโนมัติแล้ว (เข้าบัญชีตามรอบของธนาคาร) ${FLASH_REFUND_RECALC_TAIL}`
