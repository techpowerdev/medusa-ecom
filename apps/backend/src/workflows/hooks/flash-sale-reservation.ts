import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { type CampaignUnits, type CartLineLike, campaignUnitsInCart, flashSaleLockKey } from "../../lib/flash-sale-units"
import { FLASH_SALE_MODULE } from "../../modules/flash_sale"
import type FlashSaleModuleService from "../../modules/flash_sale/service"

// FS-3 (spec 03 "Workflows / hooks" ข้อ 3): check + จองสิทธิ์ flash ตอน complete cart
// ลงทะเบียนใน handler รวม `complete-cart-validate.ts` (กฎข้อ 8)

export type FlashSaleCartLike = {
  id: string
  customer_id?: string | null
  customer?: { id?: string | null } | null
  items?: CartLineLike[] | null
}

export type FlashSaleReservationRef = { cart_id: string }

/** OPS-18: prefix ของบรรทัด log เวลา lock — `tools/load/lock-timing.js` อ่านบรรทัดนี้ */
export const LOCK_TIMING_MARKER = "flash_sale_lock_timing"

export type FlashCampaignsOfCart = { customer_id: string; campaigns: CampaignUnits[] }

/**
 * campaign flash + units + customer ของ cart (ใช้ร่วมกัน: reserve ตอน complete และ dry-run ของ PAY-38a2)
 * ไม่มี flash campaign → undefined; มี flash แต่ไม่มี customer → NOT_ALLOWED
 */
export async function flashCampaignsForCart(
  container: MedusaContainer,
  cart: FlashSaleCartLike
): Promise<FlashCampaignsOfCart | undefined> {
  const items = cart.items ?? []
  const promotionIds = [
    ...new Set(
      items.flatMap((i) => (i?.adjustments ?? []).map((a) => a?.promotion_id)).filter((id): id is string => !!id)
    ),
  ]
  if (!promotionIds.length) {
    return
  }

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: promotions } = await query.graph({
    entity: "promotion",
    fields: ["id", "campaign_id"],
    filters: { id: promotionIds },
  })
  // FS-30 (กฎข้อ 36): นับหน่วยราคา flash จาก allocation ที่ hook setPromotionContext บันทึก (ไม่ตรง → quantity เต็ม)
  const flashSale: FlashSaleModuleService = container.resolve(FLASH_SALE_MODULE)
  const allocations = await flashSale.listFlashSaleCartAllocations(
    { cart_id: cart.id },
    { select: ["line_item_id", "campaign_id", "quantity", "units"] }
  )
  const units = campaignUnitsInCart(
    items,
    Object.fromEntries(promotions.map((p) => [p.id, p.campaign_id])),
    allocations
  )
  if (!units.length) {
    return
  }

  // campaign ที่ไม่มี FlashSaleConfig ไม่ใช่ flash sale → ไม่ตรวจไม่จอง (กฎข้อ 9)
  const configs = await flashSale.listFlashSaleConfigs(
    { campaign_id: units.map((u) => u.campaign_id) },
    { select: ["campaign_id"] }
  )
  const flashCampaigns = new Set(configs.map((c) => c.campaign_id))
  const campaigns = units.filter((u) => flashCampaigns.has(u.campaign_id))
  if (!campaigns.length) {
    return
  }

  const customerId = cart.customer?.id ?? cart.customer_id
  if (!customerId) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Flash sale checkout requires a signed-in customer"
    )
  }

  return { customer_id: customerId, campaigns }
}

/** จองสิทธิ์ flash ของ cart; คืน ref สำหรับ compensation เมื่อมีการจอง (ไม่มี flash campaign → undefined) */
export async function reserveFlashSaleForCart(
  container: MedusaContainer,
  cart: FlashSaleCartLike
): Promise<FlashSaleReservationRef | undefined> {
  const found = await flashCampaignsForCart(container, cart)
  if (!found) {
    return
  }
  const { customer_id: customerId, campaigns } = found
  const flashSale: FlashSaleModuleService = container.resolve(FLASH_SALE_MODULE)

  // lock ทุก campaign เรียงตาม campaign_id (campaignUnitsInCart เรียงให้แล้ว) กัน deadlock
  const locking = container.resolve(Modules.LOCKING)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  // OPS-18 (spec 07 AC-29): วัดเวลารอ lock และเวลาภายใน locking.execute — log เฉพาะเมื่อเปิด LOG_LEVEL=debug (load run)
  const requestedAt = Date.now()
  let acquiredAt: number | null = null
  let releasedAt: number | null = null
  let outcome = "ok"
  try {
    await locking.execute(
      campaigns.map((c) => flashSaleLockKey(c.campaign_id, customerId)),
      async () => {
        acquiredAt = Date.now()
        try {
          return await flashSale.reserveForCart({ cart_id: cart.id, customer_id: customerId, campaigns })
        } finally {
          releasedAt = Date.now()
        }
      }
    )
  } catch (e) {
    outcome = (e as { code?: string })?.code || (acquiredAt === null ? "LOCK_ERROR" : "ERROR")
    throw e
  } finally {
    if (logger.shouldLog("debug")) {
      logger.debug(
        `${LOCK_TIMING_MARKER} ${JSON.stringify({
          cart_id: cart.id,
          requested_at: requestedAt,
          acquired_at: acquiredAt,
          released_at: releasedAt,
          wait_ms: (acquiredAt ?? Date.now()) - requestedAt,
          hold_ms: acquiredAt === null || releasedAt === null ? null : releasedAt - acquiredAt,
          outcome,
        })}`
      )
    }
  }

  return { cart_id: cart.id }
}

/**
 * PAY-38a2 (spec 06 กฎข้อ 38a2, ADR-047 F1): ตรวจ cap/สิทธิ์ต่อคนแบบ dry-run — throw FLASH_SOLD_OUT/FLASH_LIMIT_EXCEEDED เหมือนตอน complete
 * ไม่ถือ lock ของ `flashSaleLockKey` (ไม่มีอะไรถูกบันทึก — transaction ของ preview rollback เสมอ)
 * เรียกจาก route เท่านั้น ห้ามเรียกใน workflow/step (preview เปิด transaction ใหม่ของตัวเอง)
 * PAY-N1 (spec 06 กฎข้อ 39a): cart ที่มี reservation อยู่ (`released_at` null) = กำลัง complete → ข้าม (ทาง complete ตัดสินเอง)
 * — preview จะนับ usage/units_sold ซ้ำกับที่จองแล้ว หรือชน unique `(cart_id, campaign_id)`
 */
export async function checkFlashSaleForCart(container: MedusaContainer, cart: FlashSaleCartLike): Promise<void> {
  const flashSale: FlashSaleModuleService = container.resolve(FLASH_SALE_MODULE)
  const reserved = await flashSale.listFlashSaleReservations(
    { cart_id: cart.id, released_at: null },
    { select: ["id"], take: 1 }
  )
  if (reserved.length) {
    return
  }
  const found = await flashCampaignsForCart(container, cart)
  if (!found) {
    return
  }
  await flashSale.previewReserveForCart({ cart_id: cart.id, ...found })
}

/** compensation: คืนสิทธิ์ที่จองไว้ของ cart (idempotent) */
export async function releaseFlashSaleForCart(
  container: MedusaContainer,
  ref: FlashSaleReservationRef
): Promise<void> {
  const flashSale: FlashSaleModuleService = container.resolve(FLASH_SALE_MODULE)
  await flashSale.releaseCartReservations(ref.cart_id)
}
