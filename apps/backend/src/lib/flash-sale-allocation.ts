// FS-29 (spec 03 กฎข้อ 34, ADR-038): แจก "หน่วยราคา flash" ให้ line ตามสิทธิ์ที่เหลือ — pure, ไม่รู้จักเงิน
// จำนวนเงินส่วนลดยังมาจาก Medusa เสมอ (ADR-003; ADR-038 Decision ข้อ 2)
import { customerAllowance } from "../modules/flash_sale/utils/allowance"

type QuantityLike = number | string | { numeric?: number } | null | undefined

const toNumber = (q: QuantityLike) =>
  typeof q === "object" && q !== null ? Number(q.numeric ?? 0) : Number(q ?? 0)

export type FlashConfigLike = {
  per_customer_limit?: number | null
  total_cap?: number | null
  units_sold?: number | null
}

/**
 * กฎข้อ 34a: R(C, ลูกค้า) = min(limit − ใช้ไปแล้ว เมื่อมี limit, total_cap − units_sold เมื่อมี cap) ตัดที่ 0;
 * ไม่มีทั้งสอง → null (ไม่จำกัด). "ใช้ไปแล้ว" มาจาก `customerAllowance` (ตัวนับเดียวกับ `reserveForCart`)
 */
export function campaignRemaining(
  config: FlashConfigLike,
  usage: { units?: number | null } | null | undefined
): number | null {
  const bounds: number[] = []
  const { remaining_for_customer } = customerAllowance(config.per_customer_limit, usage)
  if (remaining_for_customer !== null) {
    bounds.push(remaining_for_customer)
  }
  if (config.total_cap !== null && config.total_cap !== undefined) {
    bounds.push(config.total_cap - Number(config.units_sold ?? 0))
  }
  return bounds.length ? Math.max(0, Math.min(...bounds)) : null
}

export type AllocatableLine = {
  id: string
  created_at?: string | Date | null
  quantity: QuantityLike
  /** flash campaign ที่ลด line นี้ (มี `FlashSaleConfig`) */
  campaign_ids: string[]
  /** `application_method.max_quantity` ของ flash promotion ที่ลด line (ค่าต่ำสุดเมื่อหลายตัว); null = ไม่ตั้ง */
  max_quantity?: number | null
}

export type LineAllocation = {
  line_item_id: string
  quantity: number
  /** หน่วยราคา flash (0..quantity) */
  units: number
  campaign_ids: string[]
}

/** ไม่มีค่า / parse ไม่ได้ → 0 (comparator ไม่ได้ NaN จึง transitive — FS-39) */
const time = (v: AllocatableLine["created_at"]) => {
  const t = v ? new Date(v).getTime() : 0
  return Number.isNaN(t) ? 0 : t
}

/**
 * กฎข้อ 34b–c: แจก R ให้ line ตามลำดับ `created_at` (เก่าก่อน; เท่ากัน → `id`) — Q-R52-1 (ก)
 * ต่อ line `k = min(quantity, max_quantity, R ที่เหลือของทุก campaign ของ line)` แล้วหัก k จากทุก campaign ของ line
 * `remaining`: R ต่อ campaign (null/ไม่มี key = ไม่จำกัด); ผลเรียงตาม input; units ไม่ติดลบ
 */
export function allocateFlashUnits(
  lines: AllocatableLine[],
  remaining: Record<string, number | null | undefined>
): LineAllocation[] {
  const left = new Map<string, number>()
  for (const [campaign, r] of Object.entries(remaining)) {
    if (r !== null && r !== undefined) {
      left.set(campaign, Math.max(0, r))
    }
  }

  const ordered = [...lines].sort(
    (a, b) => time(a.created_at) - time(b.created_at) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  )
  const units = new Map<string, number>()
  for (const line of ordered) {
    const bounds = [Math.max(0, toNumber(line.quantity))]
    if (line.max_quantity !== null && line.max_quantity !== undefined) {
      bounds.push(Math.max(0, line.max_quantity))
    }
    for (const campaign of line.campaign_ids) {
      const r = left.get(campaign)
      if (r !== undefined) {
        bounds.push(r)
      }
    }
    const k = Math.min(...bounds)
    for (const campaign of line.campaign_ids) {
      const r = left.get(campaign)
      if (r !== undefined) {
        left.set(campaign, r - k)
      }
    }
    units.set(line.id, k)
  }

  return lines.map((line) => ({
    line_item_id: line.id,
    quantity: Math.max(0, toNumber(line.quantity)),
    units: units.get(line.id) ?? 0,
    campaign_ids: line.campaign_ids,
  }))
}

/**
 * FS-32 (spec 03 กฎข้อ 37a/c): allocation ของ cart "stale" เมื่อมี campaign ที่ Σ `flash_units` > สิทธิ์ที่เหลือปัจจุบัน
 * (`campaignRemaining`) — เฉพาะทิศ "ส่วนลดเกินสิทธิ์" ที่ complete จะล้ม; ไม่จำกัด (null/ไม่มี key) ไม่ stale
 */
export function allocationStale(
  lines: { campaign_id: string; flash_units: number }[],
  remaining: Record<string, number | null | undefined>
): boolean {
  const sum = new Map<string, number>()
  for (const line of lines) {
    sum.set(line.campaign_id, (sum.get(line.campaign_id) ?? 0) + line.flash_units)
  }
  return [...sum.entries()].some(([campaign, units]) => {
    const r = remaining[campaign]
    return r !== null && r !== undefined && units > r
  })
}
