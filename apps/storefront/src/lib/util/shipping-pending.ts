import { isDigitalOnlyCart } from "./digital-checkout"
import { selectedShippingOptionId } from "./shipping-options"

// CORE-106 (spec 01 กฎข้อ 167): ข้อความแถว "ค่าจัดส่ง" ก่อนลูกค้าเลือกวิธีจัดส่ง (แทน ฿0)
export const SHIPPING_PENDING_TEXT = "คำนวณในขั้นถัดไป"

type PendingCart = Parameters<typeof isDigitalOnlyCart>[0] & {
  shipping_methods?: { shipping_option_id?: string | null }[] | null
}

/**
 * cart ที่ต้องจัดส่งแต่ยังไม่มีวิธีจัดส่ง (กฎข้อ 167a) — ส่งเฉพาะจากหน้าที่เป็น cart (`/cart`, checkout) ไม่ใช่ order
 * EV-29b (spec 02 กฎข้อ 45): ส่ง `options` (รายการที่ `shippingOptionsForCart` กรองแล้ว) → method ค้างที่ถูกกรองออก
 * (Digital บน cart ผสม) ถือว่ายังไม่เลือก; ไม่ส่ง = สูตรเดิม
 */
export const isShippingPending = (cart: PendingCart, options?: { id: string }[]) => {
  if (isDigitalOnlyCart(cart)) return false
  if (options) return selectedShippingOptionId(cart ?? {}, options) === null
  return !cart?.shipping_methods?.length
}
