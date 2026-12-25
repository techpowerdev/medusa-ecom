"use server"

import { sdk } from "@lib/config"
import { stockCap } from "@lib/util/inventory"
import { HttpTypes } from "@medusajs/types"

/**
 * CORE-N22 (spec 01 กฎข้อ 202c, e): เพดานจำนวนตามสต็อกของ variant ใน /cart — request เดียวต่อหน้า ไม่ cache (สต็อกเปลี่ยนบ่อย)
 * คืน variant id → cap (null = ไม่จำกัด); อ่านล้ม → {} (cap null ทุก line = พฤติกรรมเดิม — backend ตรวจซ้ำ)
 */
export async function listVariantStockCaps(variantIds: string[]): Promise<Record<string, number | null>> {
  const ids = [...new Set(variantIds)]
  if (!ids.length) {
    return {}
  }
  try {
    const { variants } = await sdk.client.fetch<{
      variants: Pick<HttpTypes.StoreProductVariant, "id" | "manage_inventory" | "allow_backorder" | "inventory_quantity">[]
    }>("/store/product-variants", {
      query: { id: ids, fields: "id,manage_inventory,allow_backorder,+inventory_quantity", limit: ids.length },
      cache: "no-store",
    })
    return Object.fromEntries(variants.map((variant) => [variant.id, stockCap(variant)]))
  } catch {
    return {}
  }
}
