import "server-only"

import { getActiveFlashSalesForCards } from "@lib/data/flash-sales"
import { type CardFlashState, cardFlashPrices, flashSalesById } from "@lib/util/flash-sale"
import type { HttpTypes } from "@medusajs/types"

/**
 * FS-13 (กฎข้อ 18): ราคา flash ต่อสินค้าสำหรับการ์ด PLP (key = product id; ไม่มี key = แสดงราคาปกติ)
 * ไม่อยู่ในไฟล์ "use server" เพื่อไม่ให้ถูก expose เป็น server action (เรียกจาก server component ของ PLP เท่านั้น)
 * เทียบ `ends_at` กับเวลาที่ได้ response; แคมเปญ sold out → ไม่มีราคา flash บนการ์ด แสดงป้าย sold out (FS-16)
 * FS-N3 (กฎข้อ 55c): คืน `CardFlashState` — `ready` = ทุกชุดของ FS-4 สำเร็จ; FS-N6 (กฎข้อ 58a): `sales` จาก response เดียวกัน
 */
export async function getCardFlashPrices(
  regionId: string,
  products: HttpTypes.StoreProduct[]
): Promise<CardFlashState> {
  const variantIdsByProduct = Object.fromEntries(
    products.map((p) => [p.id, (p.variants ?? []).map((v) => v.id)])
  )
  const { data, complete } = await getActiveFlashSalesForCards(
    regionId,
    Object.values(variantIdsByProduct).flat()
  )
  return {
    ready: complete,
    prices: cardFlashPrices(data, variantIdsByProduct, Date.now()),
    sales: flashSalesById(data),
  }
}
