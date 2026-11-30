// FS-3 (spec 03 กฎข้อ 9) + FS-30 (กฎข้อ 36, ADR-038): units ต่อ flash campaign ใน cart — pure, ไม่คำนวณส่วนลดเอง (ADR-003)

type QuantityLike = number | string | { numeric?: number } | null | undefined

export type CartLineLike = {
  id?: string
  quantity?: QuantityLike
  adjustments?: ({ promotion_id?: string | null } | null)[] | null
} | null

export type CampaignUnits = { campaign_id: string; units: number }

/** แถว `FlashSaleCartAllocation` ของ cart (FS-29) */
export type AllocationLike = { line_item_id: string; campaign_id: string; quantity: number; units: number }

const toNumber = (q: QuantityLike) =>
  typeof q === "object" && q !== null ? Number(q.numeric ?? 0) : Number(q ?? 0)

/**
 * units ต่อ campaign ของ line ที่มี adjustment จาก promotion ของ campaign (line เดียวนับครั้งเดียวต่อ campaign):
 * - มี allocation ของ (line, campaign) และ `allocation.quantity` = quantity ของ line → นับ `allocation.units` (หน่วยราคา flash — กฎข้อ 36)
 * - ไม่มี allocation ที่ตรง (cart ก่อน deploy / quantity เปลี่ยนนอกเส้นทาง refresh / units = 0 ทั้งที่ยังมี adjustment) → นับ quantity เต็มแบบเดิม
 *   (ADR-038 Decision ข้อ 5)
 * allocation ของ line ที่ไม่มี adjustment ของ campaign นั้นไม่ถูกนับ; ผลไม่รวม campaign ที่ได้ 0; เรียงตาม `campaign_id`
 */
export function campaignUnitsInCart(
  lines: CartLineLike[],
  campaignByPromotionId: Record<string, string | null | undefined>,
  allocations: AllocationLike[] = []
): CampaignUnits[] {
  const allocationOf = new Map(allocations.map((a) => [`${a.line_item_id}|${a.campaign_id}`, a]))
  const units = new Map<string, number>()

  for (const line of lines) {
    const campaigns = new Set(
      (line?.adjustments ?? [])
        .map((a) => (a?.promotion_id ? campaignByPromotionId[a.promotion_id] : undefined))
        .filter((c): c is string => !!c)
    )
    const quantity = toNumber(line?.quantity)
    for (const campaign of campaigns) {
      const allocation = line?.id ? allocationOf.get(`${line.id}|${campaign}`) : undefined
      // units = 0 ทั้งที่ line ยังมี adjustment ของ campaign = ไม่ตรงกับ invariant ของ hook (k = 0 → Medusa ไม่ลด) → quantity เต็ม (FS-39)
      const matched = allocation && Number(allocation.quantity) === quantity && Number(allocation.units) > 0
      const n = matched ? Number(allocation.units) : quantity
      units.set(campaign, (units.get(campaign) ?? 0) + n)
    }
  }

  return [...units.entries()]
    .filter(([, n]) => n > 0)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([campaign_id, n]) => ({ campaign_id, units: n }))
}

/** lock ต่อ (campaign_id, customer_id) ตาม spec 03 — namespace `flash_sale:*` */
export function flashSaleLockKey(campaignId: string, customerId: string): string {
  return `flash_sale:customer:${campaignId}:${customerId}`
}
