import type { PdpCustomerLimit } from "@lib/util/flash-allowance"
import { flashNoRightsText } from "@lib/util/flash-sale"

/**
 * FS-21 (spec 03 กฎข้อ 26a, AC-28 a/b): สิทธิ์ราคาแฟลชเซลต่อคนของ variant ที่เลือก
 * FS-33 (กฎข้อ 38a, b): ใช้สิทธิ์ครบแล้ว → ข้อความว่าสั่งซื้อได้ในราคาปกติ (ไม่ปิดปุ่มเพิ่มลงตะกร้า)
 * FS-23 (กฎข้อ 28b/c): ไม่รู้สิทธิ์ของลูกค้า (ไม่ login) → แสดงเฉพาะ limit; สิทธิ์ที่เหลือหักของในตะกร้าแล้ว
 * FS-37 (กฎข้อ 42a, d): สต็อกหมด → ไม่บอกว่าซื้อราคาปกติได้; ข้อความสถานะสี muted ไม่ใช่ error (ยังซื้อได้)
 */
export default function FlashCustomerLimit({
  limit,
  reason,
  inStock = true,
}: {
  limit: PdpCustomerLimit | null
  /** review #676: เหตุของ S = 0 จาก `pdpFlashRights` (ตัดสินที่เดียว) — used/in_cart เท่านั้นที่แสดงข้อความของบรรทัดนี้ */
  reason?: "sold_out" | "used" | "in_cart" | null
  /** FS-37: สถานะสต็อกของ variant ที่เลือก (ค่าเดียวกับปุ่มเพิ่มลงตะกร้า) */
  inStock?: boolean
}) {
  if (!limit) {
    return null
  }
  return (
    <>
      <p className="text-xs leading-5 font-normal" data-testid="flash-customer-limit">
        จำกัด {limit.limit} ชิ้นต่อคน
        {limit.remaining != null && ` (เหลือสิทธิ์ ${limit.remaining} ชิ้น)`}
      </p>
      {(reason === "used" || reason === "in_cart") && (
        <p className="text-xs leading-5 font-normal text-muted-foreground" data-testid="flash-customer-limit-reached">
          {flashNoRightsText(reason, inStock)}
        </p>
      )}
    </>
  )
}
