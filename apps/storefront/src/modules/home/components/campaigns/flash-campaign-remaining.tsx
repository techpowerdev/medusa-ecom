"use client"

import { type FlashSale, flashRemainingText } from "@lib/util/flash-sale"
import { useCardFlashSale } from "@modules/products/components/flash-sale"

/**
 * FS-N6 (spec 03 กฎข้อ 58d): "เหลือ N ชิ้น" บนหัวการ์ดแคมเปญแฟลชหน้าแรก — อ่านข้อมูลสดจาก response เดียวกับชิ้นสินค้า
 * (`CardFlashPricesProvider`); ยังไม่ได้ข้อมูล/ล้ม/ไม่มีแคมเปญนี้ใน response → ค่าจาก server (`sale`)
 */
export default function FlashCampaignRemaining({ sale }: { sale: FlashSale }) {
  const live = useCardFlashSale(sale.id)
  const text = flashRemainingText(live ?? sale)
  if (!text) {
    return null
  }
  return (
    <p className="text-xs leading-5 font-normal" data-testid="flash-campaign-remaining">
      {text}
    </p>
  )
}
