import { HttpTypes } from "@medusajs/types"

export const isVariantInStock = (
  variant: HttpTypes.StoreProductVariant | undefined
) =>
  !!variant &&
  (!variant.manage_inventory ||
    !!variant.allow_backorder ||
    (variant.inventory_quantity ?? 0) > 0)

// CORE-14b (กฎ 26): variant ที่ค้างไว้ข้าม login ต้องมีอยู่, มีราคาใน region และ stock พอกับจำนวนที่เลือก
export const canPurchaseVariant = (
  variant: HttpTypes.StoreProductVariant | null | undefined,
  quantity: number
) =>
  !!variant &&
  variant.calculated_price?.calculated_amount != null &&
  (!variant.manage_inventory ||
    !!variant.allow_backorder ||
    (variant.inventory_quantity ?? 0) >= quantity)

/**
 * CORE-N22 (spec 01 กฎข้อ 202a): เพดานจำนวนตามสต็อก — managed และไม่ backorder → max(0, inventory_quantity); นอกนั้น null (ไม่จำกัด)
 */
export const stockCap = (
  variant:
    | Pick<HttpTypes.StoreProductVariant, "manage_inventory" | "allow_backorder" | "inventory_quantity">
    | null
    | undefined
): number | null =>
  variant?.manage_inventory && !variant.allow_backorder
    ? Math.max(0, variant.inventory_quantity ?? 0)
    : null

/** CORE-N22 (กฎข้อ 202d): ข้อความใต้ line ใน /cart ที่จำนวนเกินสต็อก — null = ไม่แสดง (cap null = ไม่จำกัด) */
export const stockNotice = (quantity: number, cap: number | null) =>
  cap === null || quantity <= cap
    ? null
    : cap === 0
    ? "สินค้าหมดแล้ว กรุณาลบออกจากตะกร้า"
    : `สินค้าเหลือ ${cap} ชิ้น กรุณาลดจำนวน`
