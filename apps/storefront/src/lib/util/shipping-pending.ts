import { isDigitalOnlyCart } from "./digital-checkout"

// CORE-106 (spec 01 กฎข้อ 167): ข้อความแถว "ค่าจัดส่ง" ก่อนลูกค้าเลือกวิธีจัดส่ง (แทน ฿0)
export const SHIPPING_PENDING_TEXT = "คำนวณในขั้นถัดไป"

/** cart ที่ต้องจัดส่งแต่ยังไม่มีวิธีจัดส่ง (กฎข้อ 167a) — ส่งเฉพาะจากหน้าที่เป็น cart (`/cart`, checkout) ไม่ใช่ order */
export const isShippingPending = (cart: Parameters<typeof isDigitalOnlyCart>[0] & { shipping_methods?: unknown[] | null }) =>
  !isDigitalOnlyCart(cart) && !cart?.shipping_methods?.length
