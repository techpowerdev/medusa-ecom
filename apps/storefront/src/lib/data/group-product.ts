"use server"

import type { GroupProductResult } from "@lib/util/group-page"
import { listProducts } from "./products"

/**
 * GB-N26 (spec 04 กฎ 80e): สินค้าเดียวของแคมเปญกลุ่มใน region ของหน้า — หน้า `/g/` และหน้ารายการ (กฎ 77c) ใช้ตัวเดียวกัน
 * สำเร็จแต่ไม่มีสินค้า (ไม่ขายใน region / แคมเปญไม่มีสินค้า) → `{ product: null }`; โหลดล้ม → `{ error: true }`
 */
export async function retrieveGroupProduct(countryCode: string, productId: string | null): Promise<GroupProductResult> {
  if (!productId) return { product: null }
  return listProducts({ countryCode, queryParams: { id: [productId], limit: 1 } }).then(
    ({ response }): GroupProductResult => ({ product: response.products[0] ?? null }),
    (): GroupProductResult => ({ error: true })
  )
}
