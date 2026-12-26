import { computeAdjustmentsForPreviewWorkflow, updateCartPromotionsWorkflow } from "@medusajs/medusa/core-flows"
import { StepResponse } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import {
  PROMOTION_NOT_COMBINABLE,
  type PromoCodeAction,
  type PromotionLike,
  exclusivityPromotionContext,
  hasCompletionConflict,
  introducesGroupBuyConflict,
  isExclusiveAutomatic,
  isGroupBuyCode,
  resolvePromoCodes,
} from "../../lib/promotion-exclusivity"
import { GB_CART_NOT_COMPLETABLE } from "../../modules/group_buy/errors"
import type { CartAllocationRow } from "../../modules/flash_sale/service"
import type { PromotionServiceWithActive } from "../flash-sale/get-active-flash-sales"
import { type FlashCartLike, flashEligibleItemsContext, restoreFlashAllocations } from "./flash-sale-allocation"

// PROMO-1 (spec 03 กฎข้อ 6, spec 04 กฎข้อ 7, ADR-009)
// validate ไม่เขียนข้อมูล (ปฏิเสธเท่านั้น) จึงไม่มี compensation; setPromotionContext บันทึก allocation ของ FS-31 → มี compensation

type WithAdjustments = { adjustments?: ({ code?: string | null } | null)[] | null } | null
export type CartLike = {
  items?: WithAdjustments[] | null
  shipping_methods?: WithAdjustments[] | null
  promotions?: ({ code?: string | null } | null)[] | null
}

const present = (codes: (string | null | undefined)[]) =>
  [...new Set(codes.filter((c): c is string => !!c))]

// ตรงกับที่ Medusa ใช้เป็น "code เดิม" ใน getPromotionCodesToApply
const adjustmentCodes = (cart: CartLike) =>
  present(
    [...(cart.items ?? []), ...(cart.shipping_methods ?? [])].flatMap((line) =>
      (line?.adjustments ?? []).map((a) => a?.code)
    )
  )

const cartCodes = (cart: CartLike) =>
  present([...adjustmentCodes(cart), ...(cart.promotions ?? []).map((p) => p?.code)])

const listPromotions = async (
  container: MedusaContainer,
  codes: string[],
  fields: string[]
): Promise<PromotionLike[]> => {
  if (!codes.length) {
    return []
  }
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "promotion", fields, filters: { code: codes } })
  return data as PromotionLike[]
}

// CORE-N38 (ภาคผนวก ADR-009 2026-12-26, Q-CORE-N38 = ก): นับเฉพาะโค้ดที่ Medusa จะใช้ได้ — นิยาม active เดียวกับ
// computeActions (`listActivePromotions`: status active + ช่วง starts_at/ends_at ของ campaign) ไม่งั้นโค้ด draft/inactive/
// หมดเวลาทำให้ context เป็น "true" แฟลชหลุดทั้งที่ Medusa ไม่ใส่โค้ดนั้น
const manualCodes = async (container: MedusaContainer, codes: string[]) => {
  if (!codes.length) {
    return []
  }
  const promotionModule = container.resolve<PromotionServiceWithActive>(Modules.PROMOTION)
  const active = await promotionModule.listActivePromotions({ code: codes, is_automatic: false }, { select: ["code"] })
  return active.map((p) => p.code as string)
}

/** CORE-N39: dry run ของ context exclusivity — เป็น object เพื่อให้ integration test นับจำนวนครั้งได้ (AC-667) */
export const exclusivityDryRun = {
  computeActions: (promotionModule: PromotionServiceWithActive, codes: string[], context: unknown) =>
    promotionModule.computeActions(codes, context as never),
}

const DISCOUNT_ACTIONS = new Set(["addItemAdjustment", "addShippingMethodAdjustment"])

// CORE-N39 (กฎ 221, ภาคผนวก ADR-009 CORE-N39 — ทาง ข ของ Q-CORE-N38): โค้ด active ที่ Medusa ไม่ใส่ (ไม่ผ่าน rule/currency/limit/
// งบ campaign/ไม่มี target) ต้องไม่ทำให้แฟลชหลุด → dry run `computeActions` ด้วย context เดียวกับ step ของ Medusa (cart + `"true"`)
// นับเฉพาะโค้ด manual ที่ได้ action เพิ่มส่วนลด — dry run ทุกครั้งที่มีโค้ด manual active (ไม่ดูว่ามีแฟลช active: ADR-009 ข้อ 2)
// CORE-N47 (กฎ 222): `listActivePromotions_` และ `computeActions` ของ Medusa 2.23.1 สร้าง `now = new Date()` เองทุก call (API ไม่รับ `now`)
// → `manualCodes`, dry run และ call จริงของ step ห่างกันระดับ ms; โค้ดที่เปลี่ยนสถานะพอดีในช่วงนั้นได้ผลผิดเฉพาะ call นั้น (แฟลชหลุดหนึ่ง call
// หรือแฟลชซ้อนโค้ดจนด่านสำรองตอน complete ปฏิเสธ) และ refresh ครั้งถัดไปถูก — ยอมรับ ไม่ทำ lock/แคช promotion เพิ่ม (เช็กลิสต์ bump spec 07 ข้อ 21)
const discountedManualCodes = async (
  container: MedusaContainer,
  cart: Record<string, unknown>,
  resulting: string[],
  active: string[]
) => {
  if (!active.length) {
    return []
  }
  const promotionModule = container.resolve<PromotionServiceWithActive>(Modules.PROMOTION)
  const actions = (await exclusivityDryRun.computeActions(promotionModule, resulting, {
    ...cart,
    ...exclusivityPromotionContext(true),
  })) as { action: string; code?: string }[]
  const discounted = new Set(actions.filter((a) => DISCOUNT_ACTIONS.has(a.action)).map((a) => a.code))
  return active.filter((code) => discounted.has(code))
}

const notCombinable = () =>
  new MedusaError(
    MedusaError.Types.CONFLICT,
    "This promotion can't be combined with the promotions already on the cart",
    PROMOTION_NOT_COMBINABLE
  )

type PromotionContextCompensation = { cart_id: string; previous: CartAllocationRow[] }

// ชุด code ผลลัพธ์มี code (is_automatic=false) ที่ active และ Medusa จะใส่ส่วนลด (CORE-N39) → "true" ให้ Medusa ข้าม exclusive automatic promotion เอง
// FS-31 (spec 03 กฎข้อ 35): หลังตัดสิน exclusivity → มุมมองหน่วยที่มีสิทธิ์ flash (`items`) + บันทึก allocation
// compensation: step หลัง hook ล้ม → คืนชุด allocation เดิมของ cart
updateCartPromotionsWorkflow.hooks.setPromotionContext(
  async ({ cart, action, promo_codes }, { container }) => {
    const resulting = resolvePromoCodes({
      existing: adjustmentCodes(cart as CartLike),
      input: promo_codes ?? [],
      action: action as PromoCodeAction,
    })
    const codes = await discountedManualCodes(container, cart, resulting, await manualCodes(container, resulting))
    const exclusivity = exclusivityPromotionContext(codes.length > 0)
    const { items, previous } = await flashEligibleItemsContext(container, {
      cart: cart as unknown as FlashCartLike,
      codes: resulting,
      context: exclusivity,
    })
    return new StepResponse<Record<string, unknown>, PromotionContextCompensation>(
      items ? { ...exclusivity, items } : exclusivity,
      { cart_id: cart.id, previous }
    )
  },
  async (data: PromotionContextCompensation | undefined, { container }) => {
    if (!data) {
      return
    }
    await restoreFlashAllocations(container, data)
  }
)

// ภาคผนวก ADR-009 ข้อ 3 (owner 2026-12-01 ข้อ a, OPS-47): rule เป็น `eq "false"` → flow ที่ไม่ส่ง context ตัด flash ทิ้ง
// order edit/exchange ที่ carry over promotion (`computeAdjustmentsForPreviewWorkflow`) ส่ง code จาก `order.promotions` ตรง
// บน 2.22.7 flash ที่ order มีอยู่แล้วยังได้ต่อ ส่วน flash ที่ค้นหาอัตโนมัติไม่ได้ → `"false"` เฉพาะเมื่อ order มี exclusive automatic อยู่แล้ว
// ไม่งั้น `"true"` — ผลเท่า 2.22.7 ทุกเคสที่วัด ยกเว้น order ที่มี flash A แล้วเพิ่มสินค้าของ flash B (ได้ flash B — owner ยอมรับ;
// context เดียวแยก flash เดิมกับ flash แคมเปญอื่นไม่ได้) ไม่บังคับ per_customer_limit เหมือน 2.22.7 (allocation ของ FS-31 อยู่ที่ cart)
// — `ops-47-exclusivity-orders.spec.ts`; ไม่เขียนข้อมูลจึงไม่มี compensation
computeAdjustmentsForPreviewWorkflow.hooks.setPromotionContext(async ({ order }, { container }) => {
  const codes = present(((order as CartLike).promotions ?? []).map((p) => p?.code))
  const promotions = await listPromotions(container, codes, [
    "code",
    "is_automatic",
    "rules.attribute",
    "rules.operator",
    "rules.values.value",
  ])
  return new StepResponse(exclusivityPromotionContext(!promotions.some(isExclusiveAutomatic)))
})

// `GB-*` ห้ามอยู่กับ code อื่น — ไม่ปฏิเสธ flash + code (code ชนะผ่าน context ข้างบน)
updateCartPromotionsWorkflow.hooks.validate(async ({ input, cart }, { container }) => {
  const resulting = resolvePromoCodes({
    existing: adjustmentCodes(cart as CartLike),
    input: input.promo_codes ?? [],
    action: input.action as PromoCodeAction,
  })
  const resultingManualCodes = await manualCodes(container, resulting)

  if (introducesGroupBuyConflict({ existing: cartCodes(cart as CartLike), resultingManualCodes })) {
    throw notCombinable()
  }
})

// spec 04 กฎข้อ 14a (AC-26): ส่วนลดกลุ่มใช้ผ่าน draft order ของ joinGroupWorkflow เท่านั้น — cart ที่มี GB-* complete ไม่ได้ (400)
export function assertNoGroupBuyCode(cart: CartLike) {
  if (cartCodes(cart).some(isGroupBuyCode)) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "A cart with a group buy code can't be checked out — the group discount is paid through the group's order",
      GB_CART_NOT_COMPLETABLE
    )
  }
}

// ด่านสำรอง: cart ที่หลุดมาถึง checkout พร้อมชุด promotion ที่ห้ามซ้อน
// ลงทะเบียนใน handler รวม `complete-cart-validate.ts` (spec 03 กฎข้อ 8 — hook หนึ่งตัวมี handler ได้ตัวเดียว)
export async function assertCompletionCombinable(container: MedusaContainer, cart: CartLike) {
  const promotions = await listPromotions(container, cartCodes(cart), [
    "code",
    "is_automatic",
    "rules.attribute",
    "rules.operator",
    "rules.values.value",
  ])

  if (hasCompletionConflict(promotions)) {
    throw notCombinable()
  }
}
