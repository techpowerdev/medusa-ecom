import { ContainerRegistrationKeys, MathBN, Modules } from "@medusajs/framework/utils"
import type { BigNumberInput, MedusaContainer } from "@medusajs/framework/types"
import { allocateFlashUnits, campaignRemaining } from "../../lib/flash-sale-allocation"
import { FLASH_SALE_MODULE } from "../../modules/flash_sale"
import type FlashSaleModuleService from "../../modules/flash_sale/service"
import type { CartAllocationRow } from "../../modules/flash_sale/service"

// FS-31 (spec 03 กฎข้อ 35, ADR-038 ทาง A): "มุมมองหน่วยที่มีสิทธิ์" — เรียกจาก handler เดียวของ
// `updateCartPromotionsWorkflow.hooks.setPromotionContext` (promotion-exclusivity.ts, กฎข้อ 8)
//
// Medusa ยังเป็นผู้คำนวณจำนวนเงินส่วนลด (action `addItemAdjustment` ของ `computeActions`) — เราส่งเพียงฐานของหน่วยที่มีสิทธิ์
// (`subtotal ÷ quantity × k`, `original_total ÷ quantity × k`) เข้า context และไม่แก้ `amount` ของ adjustment (ADR-038 Decision ข้อ 2)

type Amount = BigNumberInput | { numeric?: number } | null | undefined

export type ContextItem = {
  id: string
  created_at?: string | Date | null
  quantity?: Amount
  subtotal?: Amount
  original_total?: Amount
  variant_id?: string | null
  [key: string]: unknown
}

export type FlashCartLike = {
  id: string
  customer_id?: string | null
  customer?: { id?: string | null } | null
  items?: (ContextItem | null)[] | null
}

export type ItemUnits = { line_item_id: string; units: number; max_quantity: number | null }

const num = (v: Amount) =>
  typeof v === "object" && v !== null && "numeric" in v ? Number(v.numeric ?? 0) : Number(v ?? 0)

const big = (v: Amount) => (typeof v === "object" && v !== null && "numeric" in v ? (v.numeric ?? 0) : (v ?? 0))

/**
 * กฎข้อ 35c/d2 (pure): line ที่ `k < min(quantity, max_quantity)` → item เดิมทั้งก้อน (คง id, adjustments, product, …) แต่ `quantity = k`
 * และ `subtotal`/`original_total` = (ค่าเดิม ÷ quantity) × k ด้วย `MathBN`; line อื่นคืนตัวเดิม
 * คืน**ทุก** line เมื่อมี line ที่ต้องปรับ (items ของ hook แทน items ของ context ทั้งชุด) — ไม่มี → undefined
 */
export function eligibleItemsView<T extends ContextItem>(items: T[], allocations: ItemUnits[]): T[] | undefined {
  const byLine = new Map(allocations.map((a) => [a.line_item_id, a]))
  let changed = false
  const view = items.map((item) => {
    const allocation = byLine.get(item.id)
    const quantity = num(item.quantity)
    if (!allocation || quantity <= 0) {
      return item
    }
    const ceiling = Math.min(quantity, allocation.max_quantity ?? quantity)
    const k = allocation.units
    if (k >= ceiling) {
      return item
    }
    changed = true
    return {
      ...item,
      quantity: k,
      subtotal: MathBN.mult(MathBN.div(big(item.subtotal) as BigNumberInput, quantity), k),
      original_total: MathBN.mult(MathBN.div(big(item.original_total) as BigNumberInput, quantity), k),
    }
  })
  return changed ? view : undefined
}

type PromotionLike = { code?: string | null; campaign_id?: string | null; application_method?: { max_quantity?: number | null } | null }

/**
 * กฎข้อ 35a–d: คืน `items` (มุมมอง) หรือ undefined และชุด allocation เดิมของ cart (input ของ compensation)
 * ทุกทางบันทึก allocation ของ cart ใหม่ด้วย `replaceCartAllocations` (ทางข้าม → ชุดว่าง)
 *
 * ข้อจำกัดที่ยอมรับ (Q-R52-3 = ก, กฎข้อ 35e):
 * - automatic promotion ที่ไม่ใช่ flash ซึ่ง target line เดียวกับ flash ถูกคำนวณบนมุมมองเดียวกัน (ลดตามจำนวนชิ้นที่มีสิทธิ์ flash)
 * - flash promotion แบบ allocation `once`/`across` หรือ target `order` อาจนับหน่วยมากกว่าที่ Medusa ลดจริง (ทิศที่ร้านไม่เสียเงิน —
 *   กฎข้อ 14 กำหนด flash เป็น target `items` อยู่แล้ว)
 * - พึ่งพฤติกรรมของ Medusa 2.22.1: hook merge context แบบ shallow, item `subtotal ≤ 0` ถูกข้าม, ฐาน `each` = `subtotal ÷ quantity`
 *   (เช็กลิสต์ bump ข้อ 25–27 ของ spec 07)
 */
export async function flashEligibleItemsContext(
  container: MedusaContainer,
  { cart, codes, context }: { cart: FlashCartLike; codes: string[]; context: { exclusivity: { code_applied: string } } }
): Promise<{ items?: ContextItem[]; previous: CartAllocationRow[] }> {
  const flashSale: FlashSaleModuleService = container.resolve(FLASH_SALE_MODULE)
  const items = (cart.items ?? []).filter((i): i is ContextItem => !!i)
  const customerId = cart.customer?.id ?? cart.customer_id
  const clear = async () => ({ items: undefined, previous: await flashSale.replaceCartAllocations(cart.id, []) })

  // (a) โค้ดชนะ flash (ADR-009) / ไม่มีลูกค้า / ไม่มี line / ระบบไม่มี flash sale เลย → ไม่ dry run
  if (context.exclusivity.code_applied === "true" || !customerId || !items.length) {
    return clear()
  }
  const [anyConfig] = await flashSale.listFlashSaleConfigs({}, { take: 1, select: ["id"] })
  if (!anyConfig) {
    return clear()
  }

  // (b) dry run ครั้งเดียวแบบอ่านอย่างเดียว — line สมาชิก = item ของ addItemAdjustment จาก promotion ของ flash campaign
  const promotionModule = container.resolve(Modules.PROMOTION)
  const actions = (await promotionModule.computeActions(codes, { ...cart, ...context } as never)) as {
    action: string
    item_id?: string
    code?: string
  }[]
  const adds = actions.filter((a) => a.action === "addItemAdjustment" && a.item_id && a.code)
  if (!adds.length) {
    return clear()
  }
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "promotion",
    fields: ["code", "campaign_id", "application_method.max_quantity"],
    filters: { code: [...new Set(adds.map((a) => a.code!))] },
  })
  const promotions = data as PromotionLike[]
  const campaignIds = [...new Set(promotions.map((p) => p.campaign_id).filter((c): c is string => !!c))]
  const configs = campaignIds.length ? await flashSale.listFlashSaleConfigs({ campaign_id: campaignIds }) : []
  const configOf = new Map(configs.map((c) => [c.campaign_id, c]))
  const flashPromotionOf = new Map(
    promotions.filter((p) => p.code && p.campaign_id && configOf.has(p.campaign_id)).map((p) => [p.code!, p])
  )

  const members = new Map<string, { campaign_ids: Set<string>; max_quantity: number | null }>()
  for (const add of adds) {
    const promotion = flashPromotionOf.get(add.code!)
    if (!promotion) {
      continue
    }
    const member = members.get(add.item_id!) ?? { campaign_ids: new Set<string>(), max_quantity: null }
    member.campaign_ids.add(promotion.campaign_id!)
    const max = promotion.application_method?.max_quantity
    if (max !== null && max !== undefined) {
      member.max_quantity = member.max_quantity === null ? max : Math.min(member.max_quantity, max)
    }
    members.set(add.item_id!, member)
  }
  if (!members.size) {
    return clear()
  }

  const memberCampaigns = [...new Set([...members.values()].flatMap((m) => [...m.campaign_ids]))]
  const usages = await flashSale.listFlashSaleUsages({ campaign_id: memberCampaigns, customer_id: customerId })
  const usageOf = new Map(usages.map((u) => [u.campaign_id, u]))
  const remaining = Object.fromEntries(
    memberCampaigns.map((c) => [c, campaignRemaining(configOf.get(c)!, usageOf.get(c))])
  )

  const memberItems = items.filter((i) => members.has(i.id))
  const allocations = allocateFlashUnits(
    memberItems.map((i) => ({
      id: i.id,
      created_at: i.created_at,
      quantity: num(i.quantity),
      campaign_ids: [...members.get(i.id)!.campaign_ids].sort(),
      max_quantity: members.get(i.id)!.max_quantity,
    })),
    remaining
  )

  // (d) บันทึก allocation ของทุก line สมาชิก (line หลาย campaign → แถวละ campaign)
  const variantOf = new Map(memberItems.map((i) => [i.id, i.variant_id ?? null]))
  const previous = await flashSale.replaceCartAllocations(
    cart.id,
    allocations.flatMap((a) =>
      a.campaign_ids.map((campaign_id) => ({
        line_item_id: a.line_item_id,
        variant_id: variantOf.get(a.line_item_id) ?? null,
        campaign_id,
        quantity: a.quantity,
        units: a.units,
      }))
    )
  )

  const items_ = eligibleItemsView(
    items,
    allocations.map((a) => ({
      line_item_id: a.line_item_id,
      units: a.units,
      max_quantity: members.get(a.line_item_id)!.max_quantity,
    }))
  )
  return { items: items_, previous }
}

/** compensation: คืนชุด allocation เดิมของ cart (idempotent) */
export async function restoreFlashAllocations(
  container: MedusaContainer,
  { cart_id, previous }: { cart_id: string; previous: CartAllocationRow[] }
): Promise<void> {
  const flashSale: FlashSaleModuleService = container.resolve(FLASH_SALE_MODULE)
  await flashSale.restoreCartAllocations(cart_id, previous)
}
