import { HttpTypes } from "@medusajs/types"

/** cart ของ nav: `undefined` = ยังไม่รู้ (ยังโหลดไม่เสร็จ/อ่านไม่ได้/หน้า static), `null` = ไม่มี cart จริง (CORE-72, CORE-91, CORE-97) */
export type NavCart = HttpTypes.StoreCart | null | undefined

/**
 * CORE-97 (spec 01 กฎข้อ 153d): สถานะ cart ที่ dropdown แสดง — client ยังไม่อ่าน → ค่าจาก server (CORE-91 กฎข้อ 147b);
 * server ส่ง cart → ของ server; server ไม่รู้ (`undefined`) หรือไม่มี cart (`null`) → ค่าที่ client อ่านหลังจากนั้น
 * (เช่นหลังแก้ cart) — client cart ที่อ่านก่อน server ส่ง `null` ต้องถูกล้างโดยผู้เรียก (กฎข้อ 153b)
 */
export function navCartState(serverCart: NavCart, clientCart: NavCart): NavCart {
  return clientCart === undefined ? serverCart : (serverCart ?? clientCart)
}
