import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { Logger } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { confirmVariantInventoryWorkflow } from "@medusajs/medusa/core-flows"
import { FLASH_LIMIT_EXCEEDED, FLASH_SOLD_OUT } from "../../../../../modules/flash_sale/errors"
import { type FlashSaleCartLike, checkFlashSaleForCart } from "../../../../../workflows/hooks/flash-sale-reservation"
import { PROMOTION_ENDED, type PromotionActiveCartLike, assertPromotionsActive } from "../../../../../workflows/hooks/promotion-active"

// คัดลอกจาก `requiredVariantFieldsForInventoryConfirmation` ของ Medusa 2.23.1
// (`@medusajs/core-flows/dist/cart/utils/prepare-confirm-inventory-input.js:35-48` — ไม่ได้ export จาก `@medusajs/medusa/core-flows`)
// + `id` — ไม่ใช้ตัวอย่างใน JSDoc ของ workflow (ขาด `allow_backorder` และ `location_levels.location_id`)
// ตรวจซ้ำกับไฟล์นั้นทุกครั้งที่ bump Medusa (ADR-047)
const VARIANT_FIELDS = [
  "id",
  "manage_inventory",
  "allow_backorder",
  "inventory_items.inventory_item_id",
  "inventory_items.required_quantity",
  "inventory_items.inventory.location_levels.stocked_quantity",
  "inventory_items.inventory.location_levels.reserved_quantity",
  "inventory_items.inventory.location_levels.raw_stocked_quantity",
  "inventory_items.inventory.location_levels.raw_reserved_quantity",
  "inventory_items.inventory.location_levels.location_id",
  "inventory_items.inventory.location_levels.stock_locations.id",
  "inventory_items.inventory.location_levels.stock_locations.name",
  "inventory_items.inventory.location_levels.stock_locations.sales_channels.id",
  "inventory_items.inventory.location_levels.stock_locations.sales_channels.name",
]

// `workflow.run` throw `errors[0].error` ซึ่งอาจถูก serialize มาแล้ว (`workflow-export.js:66-69`) → ดู `type`/`code` ไม่ใช้ `instanceof`
// - not_allowed + insufficient_inventory: `confirmInventoryStep` (สต็อกไม่พอ)
// - invalid_data: `prepareConfirmInventoryInput` (variant ไม่มี inventory item / sales channel ไม่มี stock location) — ตอน complete ล้มแบบเดียวกัน
//   PAY-N1 (กฎข้อ 39b): นับเฉพาะจากด่าน inventory — `invalid_data` ของด่านอื่นไม่ใช่เรื่องสต็อก
function isInsufficientInventory(error: unknown): boolean {
  const { type, code } = (error ?? {}) as { type?: unknown; code?: unknown }
  return (
    (type === MedusaError.Types.NOT_ALLOWED && code === MedusaError.Codes.INSUFFICIENT_INVENTORY) ||
    type === MedusaError.Types.INVALID_DATA
  )
}

// PAY-38a2 (กฎข้อ 38a2): code ของด่าน validate hook ที่ route ตอบเป็น `available: false` — ดูจาก `code` ไม่ใช้ `instanceof`
const VALIDATE_CODES = new Set([PROMOTION_ENDED, FLASH_SOLD_OUT, FLASH_LIMIT_EXCEEDED])

export type AvailabilityStage = "promotion" | "flash" | "inventory"

// code ของ response จาก error ของด่านที่ล้ม; error อื่น → undefined (ส่งต่อ error handler)
export function unavailableCode(error: unknown, stage: AvailabilityStage): string | undefined {
  const { code } = (error ?? {}) as { code?: unknown }
  if (typeof code === "string" && VALIDATE_CODES.has(code)) {
    return code
  }
  return stage === "inventory" && isInsufficientInventory(error) ? "INSUFFICIENT_INVENTORY" : undefined
}

/**
 * PAY-38a1 (spec 06 กฎข้อ 38a, ADR-047): ตรวจสต็อกของทุก line ใน cart ก่อนตัดเงิน — อ่านอย่างเดียว
 * (ไม่สร้าง reservation ไม่แก้ cart ไม่คำนวณยอดเอง) ด้วย `confirmVariantInventoryWorkflow` ของ Medusa
 * auth `customer` (CORE-6) + เจ้าของ cart (`cartFromPath` — ADR-013) มาจาก middleware เดิมของ `/store/carts/:id`
 * PAY-38a2 (กฎข้อ 38a2): ก่อน inventory ตรวจด่าน flash ของ `completeCartWorkflow.hooks.validate` ด้วยโค้ดเดิม ลำดับเดียวกับตอน complete —
 * `assertPromotionsActive` (อ่านอย่างเดียว) → `checkFlashSaleForCart` (dry-run ที่ rollback เสมอ) → `confirmVariantInventoryWorkflow`
 * PAY-N1 (กฎข้อ 39): `checkFlashSaleForCart` ข้ามเมื่อ cart มี reservation อยู่ (กำลัง complete); `invalid_data` = สต็อกเฉพาะจากด่าน inventory
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [cart],
  } = await query.graph({
    entity: "cart",
    // customer_id + adjustments: `flashCampaignsForCart`/`assertPromotionsActive` (ขาดแล้วได้ adjustments ว่าง → ข้ามด่าน flash)
    fields: [
      "id",
      "sales_channel_id",
      "completed_at",
      "customer_id",
      "items.id",
      "items.variant_id",
      "items.quantity",
      "items.adjustments.promotion_id",
      "shipping_methods.adjustments.promotion_id",
    ],
    filters: { id: req.params.id },
  })
  if (!cart) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Cart id not found: ${req.params.id}`)
  }

  const items = (cart.items ?? []).flatMap((item) =>
    item?.variant_id ? [{ id: item.id, variant_id: item.variant_id, quantity: item.quantity }] : []
  )
  // cart ที่ complete แล้วหรือไม่มี line → ทาง complete เดิมจัดการ
  if (cart.completed_at || !items.length) {
    res.json({ available: true })
    return
  }

  const { data: variants } = await query.graph({
    entity: "product_variant",
    fields: VARIANT_FIELDS,
    filters: { id: [...new Set(items.map((item) => item.variant_id))] },
  })

  let stage: AvailabilityStage = "promotion"
  try {
    await assertPromotionsActive(req.scope, cart as PromotionActiveCartLike)
    stage = "flash"
    await checkFlashSaleForCart(req.scope, cart as FlashSaleCartLike)
    stage = "inventory"
    await confirmVariantInventoryWorkflow(req.scope).run({
      input: { sales_channel_id: cart.sales_channel_id as string, variants, items },
    })
  } catch (error) {
    const unavailable = unavailableCode(error, stage)
    if (!unavailable) {
      throw error
    }
    // spec 06 "Non-functional (รอบ 59)": log ระดับ info เพื่อดูความถี่ — มีแค่ cart_id + type/code ของ error (ไม่มี PII)
    const { type, code } = error as { type?: string; code?: string }
    req.scope
      .resolve<Logger>(ContainerRegistrationKeys.LOGGER)
      .info(`inventory-availability: unavailable ${JSON.stringify({ cart_id: cart.id, type, code })}`)
    res.json({ available: false, code: unavailable })
    return
  }
  res.json({ available: true })
}
