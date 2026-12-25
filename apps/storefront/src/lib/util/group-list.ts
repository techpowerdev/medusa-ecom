// GB-N23 (spec 04 กฎ 76, AC-618): logic ล้วนของรายการกลุ่ม pool — หน้ารายการ, การ์ดหน้าแรก (GB-N24), `/g/` (GB-N26); ไม่มี I/O
import { FLASH_ITEM_QUOTA_FULL_TEXT } from "./flash-sale"
import { groupJoinable, type PublicGroupBuyCampaign } from "./group-page"
import { poolProgress, type ActiveGroupBuyCampaign, type PublicPoolGroup } from "./home-campaigns"

export type PoolJoinState = "closed" | "sold_out" | "other_group" | "target_reached" | "mine" | "full" | "joinable"

/** สิ่งที่รู้เกี่ยวกับลูกค้า — ยังไม่ login/อ่านไม่ได้ → `myGroupId: null`, `inOtherGroup: false` (ไม่ซ่อนอะไรเพิ่ม — backend ตัดสินตอน join) */
export type PoolJoinContext = { now: number; myGroupId: string | null; inOtherGroup: boolean }

/** กฎ 76a: ตรวจตามลำดับ closed → sold_out → other_group → target_reached → mine → full → joinable */
export function poolJoinState(pool: PublicPoolGroup, campaign: PublicGroupBuyCampaign, { now, myGroupId, inOtherGroup }: PoolJoinContext): PoolJoinState {
  if (!groupJoinable(pool, now)) return "closed"
  if (campaign.sold_out) return "sold_out"
  if (inOtherGroup && pool.id !== myGroupId) return "other_group"
  const { current, target } = poolProgress(pool, campaign)
  if (current >= target) return "target_reached"
  if (pool.id === myGroupId) return "mine"
  if (campaign.max_people_per_group != null && pool.progress_people >= campaign.max_people_per_group) return "full"
  return "joinable"
}

const ANONYMOUS = { myGroupId: null, inOtherGroup: false }
const endsAtMs = (p: PublicPoolGroup) => (p.ends_at ? Date.parse(p.ends_at) : Infinity)

/**
 * กฎ 76b: `joinable` (ไม่ระบุลูกค้า) ก่อน เรียงความคืบหน้ามากไป (ทุก pool ใช้เป้าเดียวกัน) → `ends_at` เร็วไป → `join_token`;
 * ที่เหลือเรียงแบบเดียวกันต่อท้าย — คืน array ใหม่
 */
export function rankPools(campaign: ActiveGroupBuyCampaign, now: number): PublicPoolGroup[] {
  const rows = campaign.pool_groups.map((pool) => ({
    pool,
    joinable: poolJoinState(pool, campaign, { now, ...ANONYMOUS }) === "joinable",
    current: poolProgress(pool, campaign).current,
  }))
  rows.sort(
    (a, b) =>
      Number(b.joinable) - Number(a.joinable) ||
      b.current - a.current ||
      endsAtMs(a.pool) - endsAtMs(b.pool) ||
      a.pool.join_token.localeCompare(b.pool.join_token)
  )
  return rows.map((r) => r.pool)
}

const joinablePools = (campaign: ActiveGroupBuyCampaign, now: number) =>
  rankPools(campaign, now).filter((p) => poolJoinState(p, campaign, { now, ...ANONYMOUS }) === "joinable")

/** pool เด่นของการ์ด = ตัวแรกที่ `joinable` ตาม `rankPools` หรือ null */
export const featuredPool = (campaign: ActiveGroupBuyCampaign, now: number): PublicPoolGroup | null =>
  joinablePools(campaign, now)[0] ?? null

/** จำนวน pool ที่ `joinable` นอกจาก `featuredPool` (ต่ำสุด 0) */
export const otherJoinableCount = (campaign: ActiveGroupBuyCampaign, now: number) =>
  Math.max(0, joinablePools(campaign, now).length - 1)

/** กฎ 76c: ข้อความของสถานะที่เข้าร่วมไม่ได้ (หรือเป็นกลุ่มของลูกค้าเอง) */
export const GROUP_JOIN_STATE_LABEL: Record<Exclude<PoolJoinState, "joinable">, string> = {
  full: "กลุ่มนี้เต็มแล้ว",
  target_reached: "กลุ่มนี้ครบเป้าหมายแล้ว",
  other_group: "คุณอยู่ในกลุ่มอื่นของแคมเปญนี้แล้ว",
  sold_out: FLASH_ITEM_QUOTA_FULL_TEXT,
  mine: "กลุ่มของคุณ",
  closed: "ปิดรับแล้ว",
}
