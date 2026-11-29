import { MedusaError, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"

// FS-27 (spec 03 กฎข้อ 32, Q-R51-4 = ก): completeCartWorkflow ใช้ adjustment ที่บันทึกไว้โดยไม่คำนวณใหม่ —
// ด่านอ่านอย่างเดียว: ทุก promotion ของ adjustment ต้องยัง active ตามนิยามของ Medusa (listActivePromotions) ณ ตอน complete
export const PROMOTION_ENDED = "PROMOTION_ENDED"

// method สาธารณะของ PromotionModuleService 2.22.1 (promotion-module.js:43) ที่ IPromotionModuleService ไม่ได้ประกาศ type ไว้
type ActivePromotionLister = { listActivePromotions: (filters: { id: string[] }) => Promise<{ id: string }[]> }

type WithAdjustments = { adjustments?: ({ promotion_id?: string | null } | null)[] | null } | null
export type PromotionActiveCartLike = {
  items?: WithAdjustments[] | null
  shipping_methods?: WithAdjustments[] | null
}

const adjustmentPromotionIds = (cart: PromotionActiveCartLike) => [
  ...new Set(
    [...(cart.items ?? []), ...(cart.shipping_methods ?? [])].flatMap((line) =>
      (line?.adjustments ?? []).flatMap((a) => (a?.promotion_id ? [a.promotion_id] : []))
    )
  ),
]

export const assertPromotionsActive = async (container: MedusaContainer, cart: PromotionActiveCartLike) => {
  const ids = adjustmentPromotionIds(cart)
  if (!ids.length) {
    return
  }
  const promotionModule = container.resolve<ActivePromotionLister>(Modules.PROMOTION)
  const active = new Set((await promotionModule.listActivePromotions({ id: ids })).map((p) => p.id))
  if (ids.some((id) => !active.has(id))) {
    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      "A promotion on this cart has ended. Refresh the cart to get the current price",
      PROMOTION_ENDED
    )
  }
}
