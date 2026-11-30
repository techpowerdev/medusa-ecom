import { FieldError } from "@/components/ui/field"
import type { PdpCustomerLimit } from "@lib/util/flash-allowance"
import { FLASH_LIMIT_IN_CART_TEXT, FLASH_LIMIT_USED_TEXT } from "@lib/util/flash-sale"

/**
 * FS-21 (spec 03 กฎข้อ 26a, AC-28 a/b): สิทธิ์ราคาแฟลชเซลต่อคนของ variant ที่เลือก
 * FS-33 (กฎข้อ 38a, b): ใช้สิทธิ์ครบแล้ว → ข้อความว่าสั่งซื้อได้ในราคาปกติ (ไม่ปิดปุ่มเพิ่มลงตะกร้า)
 * FS-23 (กฎข้อ 28b/c): ไม่รู้สิทธิ์ของลูกค้า (ไม่ login) → แสดงเฉพาะ limit; สิทธิ์ที่เหลือหักของในตะกร้าแล้ว
 */
export default function FlashCustomerLimit({
  limit,
  reason,
}: {
  limit: PdpCustomerLimit | null
  /** review #676: เหตุของ S = 0 จาก `pdpFlashRights` (ตัดสินที่เดียว) — used/in_cart เท่านั้นที่แสดงข้อความของบรรทัดนี้ */
  reason?: "sold_out" | "used" | "in_cart" | null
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
        // SFUI-21e (spec 09 กฎ 74 (b)): ข้อความผูกตัวเลือกจำนวน = FieldError (inline)
        <FieldError data-testid="flash-customer-limit-reached">
          {reason === "in_cart" ? FLASH_LIMIT_IN_CART_TEXT : FLASH_LIMIT_USED_TEXT}
        </FieldError>
      )}
    </>
  )
}
