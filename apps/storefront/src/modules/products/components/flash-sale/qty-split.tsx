import { FieldError } from "@/components/ui/field"
import { flashQtySplitText } from "@lib/util/flash-sale"

/**
 * FS-33 (spec 03 กฎข้อ 38c — แทนคำเตือนเกินโควตาของกฎข้อ 20a): จำนวนที่เลือกเกินสิทธิ์ราคา flash ที่เหลือ (0 < S < n)
 * → บอกว่ากี่ชิ้นได้ราคาแฟลชเซล ส่วนที่เกินคิดราคาปกติ — ไม่ปิดปุ่มเพิ่มลงตะกร้า; `split` มาจาก `flashQtySplit` (null = ไม่แสดง)
 */
export default function FlashQtySplit({ split }: { split: { flash: number; regular: number } | null }) {
  if (!split) {
    return null
  }
  // SFUI-21e (spec 09 กฎ 74 (b)): ข้อความผูกตัวเลือกจำนวน = FieldError (inline)
  return <FieldError data-testid="flash-qty-split">{flashQtySplitText(split)}</FieldError>
}
