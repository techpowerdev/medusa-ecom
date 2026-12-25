// GB-N12 (spec 04 กฎข้อ 65 a–c): ราคาซื้อแบบกลุ่มบนการ์ดสินค้า — **แสดงผลเท่านั้น** (ยอดจริงคิดโดย Promotion module ตอน join) ไม่มี I/O
import { GROUP_TARGET_UNIT, groupJoinable } from "./group-page"
import { type ActiveGroupBuyCampaign, groupDiscountedAmount } from "./home-campaigns"
import { convertToLocale } from "./money"

export type CardGroupPrice = {
  campaignId: string
  /** "ซื้อแบบกลุ่ม -10%" / "ซื้อแบบกลุ่ม -฿50" */
  badge: string
  /** ราคาหลังส่วนลดกลุ่ม */
  amount: number
  /** ราคาที่การ์ดแสดงอยู่เดิม (ขีดฆ่า) */
  original: number
  currencyCode: string
  /** "เมื่อครบ 5 คน" */
  target: string
}

/** แคมเปญต่อสินค้า (คงลำดับของ API = `ends_at` เร็วสุดก่อน); แคมเปญที่ไม่มีสินค้าถูกข้าม */
export function groupCampaignsByProduct(campaigns: ActiveGroupBuyCampaign[]): Map<string, ActiveGroupBuyCampaign[]> {
  const map = new Map<string, ActiveGroupBuyCampaign[]>()
  for (const c of campaigns) {
    if (!c.product_id) continue
    map.set(c.product_id, [...(map.get(c.product_id) ?? []), c])
  }
  return map
}

/** โหมดที่ลูกค้าเข้าร่วมได้จากการ์ด: team/both เสมอ, pool เมื่อมีกลุ่มเปิดที่ยังไม่หมดเวลา (Q3) */
const joinableMode = (c: ActiveGroupBuyCampaign, now: number) =>
  c.group_mode === "team" ||
  c.group_mode === "both" ||
  (c.group_mode === "pool" && c.pool_groups.some((g) => groupJoinable(g, now)))

const badgeText = (discount: NonNullable<ActiveGroupBuyCampaign["discount"]>) =>
  discount.type === "percentage"
    ? `ซื้อแบบกลุ่ม -${discount.value}%`
    : `ซื้อแบบกลุ่ม -${convertToLocale({ amount: discount.value, currency_code: discount.currency_code ?? "" })}`

/**
 * กฎข้อ 65b: `flashAbsent` = ผลของ `flashPriceAbsent` (spec 03 กฎ 55b/55f) ที่ผู้เรียกตัดสินแล้ว — helper นี้ไม่ตรวจข้อมูลแฟลชเอง
 * ไล่ `campaigns` ตามลำดับ API แล้วใช้ตัวแรกที่ผ่านทุกข้อ (ไม่ `sold_out` — กฎ 75, ยังไม่เลย `ends_at`, โหมดเข้าร่วมได้,
 * `0 < ราคากลุ่ม < ราคาเดิม`); ไม่มี → null
 */
export function cardGroupPrice({
  campaigns,
  amount,
  currencyCode,
  flashAbsent,
  now,
}: {
  campaigns: ActiveGroupBuyCampaign[] | undefined
  amount: number
  currencyCode: string
  flashAbsent: boolean
  now: number
}): CardGroupPrice | null {
  if (!flashAbsent) return null
  for (const c of campaigns ?? []) {
    if (c.sold_out === true || !c.ends_at || !(Date.parse(c.ends_at) > now) || !joinableMode(c, now)) continue
    const after = groupDiscountedAmount(amount, currencyCode, c.discount)
    if (after === null || !(after > 0 && after < amount)) continue
    return {
      campaignId: c.id,
      badge: badgeText(c.discount!),
      amount: after,
      original: amount,
      currencyCode,
      target: `เมื่อครบ ${c.target_value} ${GROUP_TARGET_UNIT[c.target_type]}`,
    }
  }
  return null
}
