// GB-7a1 (spec 04 กฎข้อ 29b, AC-16a): logic ล้วนของหน้ากลุ่ม `/<cc>/g/<token>` — อ่านจาก response ของ GB-11 เท่านั้น ไม่มี I/O
import { HttpTypes } from "@medusajs/types"

import type { GroupBuyMembership } from "./group-buy-orders"
import { convertToLocale } from "./money"
import { MAX_LINE_ITEM_QUANTITY, PDP_QUANTITY_OPTIONS } from "./pending-add-to-cart"

type TargetType = "orders" | "units" | "people"

/** `Group & { kind }` ของ `GET /store/group-buy/groups/:token` (GB-11, กฎข้อ 28) */
export type PublicGroupBuyGroup = {
  id: string
  name: string | null
  join_token: string
  status: "open" | "succeeded" | "failed"
  kind: "pool" | "team"
  starts_at: string | null
  ends_at: string | null
  progress_orders: number
  progress_units: number
  progress_people: number
}

export type GroupBuyDiscount = { type: string; value: number; currency_code: string | null }

/** `Campaign` ของ GB-11 — ส่วนลด/สินค้าอ่านจาก promotion ของกลุ่ม (กฎข้อ 28e) */
export type PublicGroupBuyCampaign = {
  id: string
  name: string
  starts_at: string | null
  ends_at: string | null
  target_type: TargetType
  target_value: number
  group_mode: "pool" | "team" | "both"
  max_people_per_group: number | null
  max_units_per_person: number | null
  team_duration_hours: number | null
  pay_within_hours: number
  discount: GroupBuyDiscount | null
  product_id: string | null
  /** GB-N20 กฎ 73: ยอดเข้าร่วมทั้งแคมเปญถึง `max_total_orders` แล้ว — backend เก่าไม่ส่ง → ถือ `false` (กฎ 75) */
  sold_out: boolean
  /**
   * GB-N27 กฎ 81: แคมเปญยัง live ตามกฎข้อ 28c (รวม status ที่ admin ตั้ง) — มีเฉพาะ view ของ GB-11 (`/g/`);
   * ไม่มี (backend เก่า/`campaigns/active` ที่ live เสมอ) → ตัดสินจากวันที่อย่างเดียว
   */
  live?: boolean
}

/** GB-N21 กฎ 74: `closed_early` = ร้านปิดกลุ่มก่อน `ends_at` (มีเฉพาะใน view ของ `/g/` ที่หน้าใช้) */
export type PublicGroupBuyGroupView = {
  group: PublicGroupBuyGroup & { closed_early: boolean }
  campaign: PublicGroupBuyCampaign
}

/** GB-N26 กฎ 80e: ผลของ data function สินค้าของแคมเปญ — สำเร็จ (สินค้าหรือ null = ไม่ขายใน region) แยกจากโหลดล้ม */
export type GroupProductResult = { product: HttpTypes.StoreProduct | null } | { error: true }

/** หน่วยของเป้าหมายตาม `target_type` — ความคืบหน้าของกลุ่ม และบรรทัด "เมื่อครบ N <หน่วย>" บนการ์ดสินค้า (GB-N12 กฎข้อ 65c) */
export const GROUP_TARGET_UNIT: Record<TargetType, string> = {
  people: "คน",
  orders: "คำสั่งซื้อ",
  units: "ชิ้น",
}

const PROGRESS: Record<TargetType, { key: keyof PublicGroupBuyGroup; unit: string }> = {
  people: { key: "progress_people", unit: GROUP_TARGET_UNIT.people },
  orders: { key: "progress_orders", unit: GROUP_TARGET_UNIT.orders },
  units: { key: "progress_units", unit: GROUP_TARGET_UNIT.units },
}

/** ความคืบหน้าตาม `target_type` ของแคมเปญ; แถบเต็มที่ 100% เมื่อเกินเป้าหมาย */
export function groupProgress(group: PublicGroupBuyGroup, campaign: PublicGroupBuyCampaign) {
  const { key, unit } = PROGRESS[campaign.target_type]
  const current = Number(group[key]) || 0
  const target = campaign.target_value
  const percent = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 100
  return { current, target, percent, unit }
}

/**
 * มูลค่าส่วนลดของ promotion ของกลุ่ม: `10%` หรือจำนวนเงินตามสกุลเงินต่อชิ้น (fixed)
 * GB-12 (กฎข้อ 32c): ต้นแบบสร้างด้วย `allocation: "each"` เสมอ จึงต่อท้าย "ต่อชิ้น" — ต้นแบบที่ถูกแก้เป็น `across` ยอมรับใน v1
 */
export function groupDiscountValue(discount: GroupBuyDiscount | null): string | null {
  if (!discount) return null
  if (discount.type === "percentage") return `${discount.value}%`
  return `${convertToLocale({ amount: discount.value, currency_code: discount.currency_code ?? "" })} ต่อชิ้น`
}

export const GROUP_STATUS_LABEL: Record<PublicGroupBuyGroup["status"], string> = {
  open: "กำลังรวมกลุ่ม",
  succeeded: "กลุ่มครบเป้าหมายแล้ว",
  failed: "กลุ่มไม่ครบเป้าหมาย",
}

/** GB-N26 กฎ 80a: กลุ่มที่ร้านปิดก่อนกำหนด (`closed_early`) — failed อื่นคง `GROUP_STATUS_LABEL.failed` */
export const GROUP_CLOSED_EARLY_LABEL = "ร้านปิดกลุ่มนี้ก่อนกำหนด"

/**
 * GB-N26 กฎ 80c: แคมเปญยัง live (เงื่อนไขเดียวกับ `campaigns/active` กฎข้อ 28c) — หน้ารายการไม่ `notFound`
 * GB-N27 กฎ 81: `live: false` จาก backend (admin ตั้ง ended ก่อน `ends_at`) → ไม่ live แม้วันที่ยังไม่ถึง
 */
export const groupCampaignLive = (campaign: Pick<PublicGroupBuyCampaign, "starts_at" | "ends_at" | "live">, now: number) =>
  campaign.live !== false && !!campaign.ends_at && Date.parse(campaign.ends_at) > now && !groupNotStarted(campaign, now)

/**
 * GB-N39 กฎ 89: แคมเปญเริ่มแล้วแต่ไม่ live (admin ปิด/หมดเวลา) → หน้า `/g/` แสดงแค่สินค้า + "สิ้นสุดแล้ว" + ลิงก์หน้าสินค้า
 * GB-N40 กฎ 93d: หน้า `/g/` ใช้ตัดสินว่าไม่ต้องอ่านลูกค้า/membership ด้วย
 */
export const groupCampaignEnded = (campaign: Pick<PublicGroupBuyCampaign, "starts_at" | "ends_at" | "live">, now: number) =>
  !groupCampaignLive(campaign, now) && !groupNotStarted(campaign, now)

/** GB-N39 กฎ 89 (แทนกฎ 81b): ข้อความของหน้าสิ้นสุด `group-campaign-ended` (`group-join-unavailable[data-reason="campaign_ended"]` เลิกใช้แล้ว) */
export const GROUP_CAMPAIGN_ENDED_LABEL = "แคมเปญนี้สิ้นสุดแล้ว"

/**
 * GB-N23/GB-N26 (กฎ 77a, 80b): กลุ่มของลูกค้าในแคมเปญนี้จาก membership ของ GB-8 ที่ไม่ใช่ `cancelled`
 * อ่านไม่ได้/ยังไม่ login (null) หรือไม่มี → null = ไม่รู้ (ไม่ซ่อนอะไรเพิ่ม — backend ตัดสินตอน join)
 */
export function campaignGroupOf(
  memberships: GroupBuyMembership[] | null | undefined,
  campaignId: string
): { id: string; token: string } | null {
  const mine = memberships?.find((m) => m.campaign?.id === campaignId && m.status !== "cancelled" && m.group)
  return mine?.group ? { id: mine.group.id, token: mine.group.join_token } : null
}

/** ลิงก์แชร์ `/<cc>/g/<token>` — cc ของหน้าปัจจุบัน (กฎข้อ 29b, 47) */
export const groupSharePath = (countryCode: string, token: string) =>
  `/${countryCode}/g/${encodeURIComponent(token)}`

/** GB-24 (กฎข้อ 49): แคมเปญยังไม่ถึง `starts_at` — ซ่อนฟอร์ม join (backend ปฏิเสธอยู่แล้วตามกฎข้อ 10) */
export const groupNotStarted = (campaign: Pick<PublicGroupBuyCampaign, "starts_at">, now: number) =>
  !!campaign.starts_at && Date.parse(campaign.starts_at) > now

/** GB-27 (กฎข้อ 52): นับถอยหลังแสดงเฉพาะกลุ่ม `open` ของแคมเปญที่เริ่มแล้ว — ก่อนเริ่มแสดงเฉพาะ `group-starts-at` */
export const groupShowCountdown = (
  group: Pick<PublicGroupBuyGroup, "status">,
  campaign: Pick<PublicGroupBuyCampaign, "starts_at">,
  now: number
) => group.status === "open" && !groupNotStarted(campaign, now)

/** GB-7a2 (กฎข้อ 29e): ปุ่ม join และลิงก์แชร์ — กลุ่ม `open` และยังไม่เลย `ends_at` (job อาจยังไม่ตัดสินกลุ่มที่หมดเวลา) */
export const groupJoinable = (group: Pick<PublicGroupBuyGroup, "status" | "ends_at">, now: number) =>
  group.status === "open" && !!group.ends_at && Date.parse(group.ends_at) > now

/** GB-7a2 (กฎข้อ 31): รายการ `group-selection` — state ในหน้า (Q20ก) แต่ละรายการคือ 1 line ของ cart ใหม่ */
export type GroupSelectionItem = { variant_id: string; quantity: number }

/** variant เดิมซ้ำ = รวมจำนวน (ไม่เกินจำนวนสูงสุดต่อ line) */
export const addToSelection = (list: GroupSelectionItem[], variantId: string, quantity: number): GroupSelectionItem[] =>
  list.some((i) => i.variant_id === variantId)
    ? list.map((i) =>
        i.variant_id === variantId ? { ...i, quantity: Math.min(i.quantity + quantity, MAX_LINE_ITEM_QUANTITY) } : i
      )
    : [...list, { variant_id: variantId, quantity }]

/** จำนวนชิ้นรวมทุก variant (`max_units_per_person` นับรวม — Q20ค) */
export const selectionUnits = (list: GroupSelectionItem[]) => list.reduce((sum, i) => sum + i.quantity, 0)

/**
 * SFUI-25a (spec 09 กฎ 90): ตัวเลือก `group-quantity` = 1..min(ค่าสูงสุดของ PDP_QUANTITY_OPTIONS, max_units_per_person − ที่เลือกแล้ว)
 * ไม่มี limit → ตัวเลือกของ PDP เดิม; เหลือ 0 → [] (ช่องจำนวน + ปุ่มเพิ่ม disabled)
 */
export function groupQuantityOptions(maxUnitsPerPerson: number | null, units: number): number[] {
  if (!maxUnitsPerPerson) return PDP_QUANTITY_OPTIONS
  const remaining = Math.max(0, maxUnitsPerPerson - units)
  return PDP_QUANTITY_OPTIONS.filter((q) => q <= remaining)
}

/** GB-12 (กฎข้อ 32b): ชื่อสินค้า + variant และราคาต่อชิ้นใน region (ก่อนส่วนลดกลุ่ม) ของแถวในรายการ — จาก product ที่หน้าโหลดแล้ว */
export function selectionVariantInfo(product: HttpTypes.StoreProduct, variantId: string) {
  const variant = product.variants?.find((v) => v.id === variantId)
  const calculated = variant?.calculated_price
  const amount = calculated?.calculated_amount ?? null
  const price =
    amount != null && calculated?.currency_code ? convertToLocale({ amount, currency_code: calculated.currency_code }) : null
  return { title: `${product.title} — ${variant?.title ?? variantId}`, amount, price }
}
