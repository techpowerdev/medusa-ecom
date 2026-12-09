import { isUncodedMedusaError } from "./medusa-api-error"

// CORE-48 (spec 01 กฎข้อ 106): แก้จำนวนเกิน stock → Medusa 2.22.1 ตอบ 400 `not_allowed` code `insufficient_inventory`
// (`MedusaError.Codes.INSUFFICIENT_INVENTORY` ของ `core-flows/dist/cart/steps/confirm-inventory.js`)
// CORE-82 (กฎข้อ 140, ADR-028): ตัดสินจาก `code` ของ `MedusaApiError` (`medusaFetch`) — ไม่เทียบข้อความ
// ไม่อยู่ใน `CHECKOUT_CONFLICTS` — map นั้นคือ 409 ตอน complete ที่ contract test นับให้เท่ากับ backend

export const INSUFFICIENT_INVENTORY = "INSUFFICIENT_INVENTORY"

export const INSUFFICIENT_INVENTORY_MESSAGE =
  "สินค้ามีไม่พอตามจำนวนที่เลือก กรุณาลดจำนวนแล้วลองใหม่อีกครั้ง"

const CODE = "insufficient_inventory"

/** 400 ของ Medusa ที่ stock ไม่พอ (code `insufficient_inventory`); อื่นๆ (status อื่น, ไม่ใช่ object) → false */
export const isInsufficientInventory = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null) {
    return false
  }
  const { status, code } = error as { status?: unknown; code?: unknown }
  return status === 400 && code === CODE
}

/**
 * FS-22 (spec 03 กฎข้อ 27): 400 ของ Medusa ที่สต็อกไม่พอตอน complete cart — confirmInventory (มี code) หรือ
 * `reserveInventoryStep` ที่ไม่มี code (ข้อยกเว้นของ ADR-028 ใน `medusa-api-error.ts`); อื่นๆ → false
 */
export const isOutOfStockAtCompletion = (error: unknown): boolean =>
  isInsufficientInventory(error) || isUncodedMedusaError(error, "OUT_OF_STOCK_AT_RESERVE")

// PAY-38 (spec 06 กฎข้อ 38c, ADR-047): ตรวจสต็อกของ cart ก่อนตัดเงิน — ไม่พอ/ตรวจไม่ได้ = ไม่เรียก Stripe
export const STOCK_CHECK_INSUFFICIENT_MESSAGE =
  "สินค้าบางรายการในตะกร้ามีไม่พอแล้ว ระบบยังไม่ได้ตัดเงิน กรุณาแก้ไขตะกร้าแล้วชำระเงินใหม่"

export const STOCK_CHECK_FAILED_MESSAGE =
  "ตรวจสอบสินค้าคงเหลือไม่สำเร็จ ระบบยังไม่ได้ตัดเงิน กรุณาลองใหม่อีกครั้ง"

// PAY-38c (spec 06 กฎข้อ 38i(4)/(6)): ตรวจซ้ำระหว่างแสดง QR พร้อมเพย์ไม่ผ่าน แล้วยกเลิก PaymentIntent สำเร็จ (ยกเลิกไม่ยืนยัน → ข้อความข้างบน)
export const STOCK_CHECK_QR_CANCELED_MESSAGE =
  "สินค้าบางรายการในตะกร้ามีไม่พอแล้ว ระบบยกเลิกคิวอาร์โค้ดนี้และยังไม่ได้ตัดเงิน กรุณาแก้ไขตะกร้าแล้วชำระเงินใหม่"

export const STOCK_CHECK_QR_FAILED_MESSAGE =
  "ตรวจสอบสินค้าคงเหลือไม่สำเร็จ ระบบยกเลิกคิวอาร์โค้ดนี้และยังไม่ได้ตัดเงิน กรุณาลองใหม่อีกครั้ง"

/** code ของ `GET /store/carts/:id/inventory-availability` (กฎข้อ 38a/a2) — ด่านแรกที่ล้มตามลำดับเดียวกับตอน complete */
export const STOCK_CHECK_CODES = ["PROMOTION_ENDED", "FLASH_SOLD_OUT", "FLASH_LIMIT_EXCEEDED", INSUFFICIENT_INVENTORY] as const
export type StockCheckCode = (typeof STOCK_CHECK_CODES)[number]

/** ผลของ server action `checkCartInventory` (กฎข้อ 38b) */
export type CartInventoryCheck =
  | { kind: "available" }
  | { kind: "blocked"; code: StockCheckCode }
  | { kind: "unauthorized" }
  | { kind: "failed" }

/** body 200 ของ route → ผล; code ที่ไม่รู้จัก/รูปแบบผิด → `failed` (ตรวจไม่ได้ = ไม่ตัดเงิน) */
export const cartInventoryCheck = (body: unknown): CartInventoryCheck => {
  const { available, code } = (typeof body === "object" && body !== null ? body : {}) as { available?: unknown; code?: unknown }
  if (available === true) return { kind: "available" }
  if (available === false && STOCK_CHECK_CODES.includes(code as StockCheckCode)) {
    return { kind: "blocked", code: code as StockCheckCode }
  }
  return { kind: "failed" }
}

/**
 * กฎข้อ 38c2 (ใช้ร่วมบัตร/พร้อมเพย์): `available` → จ่ายต่อ; 401 → login (กฎข้อ 31b ทางไม่จ่าย);
 * FLASH_* / PROMOTION_ENDED → ให้ Medusa คำนวณราคาใหม่ทางเดิมของ manual (`onRecalculate`); อื่นๆ → ข้อความไทยที่ error ของปุ่ม
 */
export type StockCheckAction =
  | { kind: "proceed" }
  | { kind: "login" }
  | { kind: "recalculate"; code: StockCheckCode }
  | { kind: "message"; text: string }

export const stockCheckAction = (check: CartInventoryCheck): StockCheckAction => {
  if (check.kind === "available") return { kind: "proceed" }
  if (check.kind === "unauthorized") return { kind: "login" }
  if (check.kind === "blocked" && check.code !== INSUFFICIENT_INVENTORY) return { kind: "recalculate", code: check.code }
  return {
    kind: "message",
    text: check.kind === "blocked" ? STOCK_CHECK_INSUFFICIENT_MESSAGE : STOCK_CHECK_FAILED_MESSAGE,
  }
}
