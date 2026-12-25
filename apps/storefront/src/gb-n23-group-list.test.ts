import { describe, expect, it } from "vitest"

import { FLASH_ITEM_QUOTA_FULL_TEXT } from "@lib/util/flash-sale"
import {
  GROUP_JOIN_STATE_LABEL,
  featuredPool,
  otherJoinableCount,
  poolJoinState,
  rankPools,
  type PoolJoinState,
} from "@lib/util/group-list"
import type { ActiveGroupBuyCampaign, PublicPoolGroup } from "@lib/util/home-campaigns"

// GB-N23 (spec 04 กฎ 76, AC-618): helper pure ของรายการกลุ่ม — สถานะเข้าร่วมของ pool, ลำดับ (ใกล้ครบก่อน), pool เด่นของการ์ด
const NOW = Date.parse("2026-12-26T00:00:00Z")
const at = (hours: number) => new Date(NOW + hours * 3600_000).toISOString()

const pool = (id: string, over: Partial<PublicPoolGroup> = {}): PublicPoolGroup => ({
  id,
  name: null,
  join_token: `tok_${id}`,
  status: "open",
  starts_at: null,
  ends_at: at(10),
  progress_orders: 0,
  progress_units: 0,
  progress_people: 0,
  ...over,
})

const campaign = (pools: PublicPoolGroup[], over: Partial<ActiveGroupBuyCampaign> = {}): ActiveGroupBuyCampaign => ({
  id: "gbc_1",
  name: "แคมเปญ",
  starts_at: null,
  ends_at: at(48),
  target_type: "people",
  target_value: 5,
  group_mode: "pool",
  max_people_per_group: 5,
  max_units_per_person: null,
  team_duration_hours: null,
  pay_within_hours: 24,
  discount: null,
  product_id: "prod_1",
  sold_out: false,
  pool_groups: pools,
  ...over,
})

const ctx = (over: { myGroupId?: string | null; inOtherGroup?: boolean } = {}) => ({
  now: NOW,
  myGroupId: null,
  inOtherGroup: false,
  ...over,
})

describe("poolJoinState — ตรวจตามลำดับของกฎ 76a", () => {
  // แต่ละแถว: เงื่อนไขของแถวนั้นเป็นจริงพร้อมเงื่อนไขของทุกแถวถัดไป → ต้องได้สถานะของแถวนั้น (ลำดับถูก)
  const full = { progress_people: 5 } // = max_people_per_group และ = เป้า (people 5)
  const rows: [string, PublicPoolGroup, Partial<ActiveGroupBuyCampaign>, ReturnType<typeof ctx>, PoolJoinState][] = [
    ["หมดเวลา → closed (ก่อน sold_out)", pool("a", { ...full, ends_at: at(-1) }), { sold_out: true }, ctx({ inOtherGroup: true }), "closed"],
    ["ไม่ open → closed", pool("a", { status: "succeeded" }), { sold_out: true }, ctx(), "closed"],
    ["ends_at null → closed", pool("a", { ends_at: null }), {}, ctx(), "closed"],
    ["sold_out (ก่อน other_group)", pool("a", full), { sold_out: true }, ctx({ inOtherGroup: true, myGroupId: "x" }), "sold_out"],
    ["อยู่กลุ่มอื่น (ก่อน target_reached)", pool("a", full), {}, ctx({ inOtherGroup: true, myGroupId: "x" }), "other_group"],
    ["ครบเป้า (ก่อน mine)", pool("a", full), {}, ctx({ inOtherGroup: true, myGroupId: "a" }), "target_reached"],
    ["กลุ่มของฉัน (ก่อน full)", pool("a", { progress_people: 5 }), { target_value: 6, max_people_per_group: 5 }, ctx({ inOtherGroup: true, myGroupId: "a" }), "mine"],
    ["เต็ม max_people_per_group", pool("a", { progress_people: 5 }), { target_type: "orders", target_value: 6 }, ctx(), "full"],
    ["max_people_per_group ไม่ตั้ง → ไม่เต็ม", pool("a", { progress_people: 50 }), { target_type: "orders", max_people_per_group: null }, ctx(), "joinable"],
    ["ต่ำกว่าเป้า 1 และไม่เต็ม → joinable", pool("a", { progress_people: 4 }), {}, ctx(), "joinable"],
  ]
  it.each(rows)("%s", (_, p, over, c, expected) => {
    expect(poolJoinState(p, campaign([p], over), c)).toBe(expected)
  })

  it("target ตาม target_type: units ใช้ progress_units", () => {
    const p = pool("a", { progress_units: 5, progress_people: 1 })
    expect(poolJoinState(p, campaign([p], { target_type: "units" }), ctx())).toBe("target_reached")
    expect(poolJoinState(p, campaign([p], { target_type: "orders" }), ctx())).toBe("joinable")
  })

  it("inOtherGroup false แต่มี myGroupId ของกลุ่มอื่น → ไม่ใช่ other_group", () => {
    const p = pool("a")
    expect(poolJoinState(p, campaign([p]), ctx({ myGroupId: "x" }))).toBe("joinable")
  })
})

describe("rankPools / featuredPool / otherJoinableCount (กฎ 76b)", () => {
  const near = pool("near", { progress_people: 3, ends_at: at(20) })
  const tieEarly = pool("tie_b", { progress_people: 1, ends_at: at(5) })
  const tieLateA = pool("tie_a", { progress_people: 1, ends_at: at(8), join_token: "tok_a" })
  const tieLateZ = pool("tie_z", { progress_people: 1, ends_at: at(8), join_token: "tok_z" })
  const fullOne = pool("full", { progress_people: 5, ends_at: at(1) }) // max 5 → full (เป้า 6)
  const closed = pool("closed", { progress_people: 4, ends_at: at(-1) })

  it("joinable ใกล้ครบก่อน → ends_at เร็วไป → join_token; ไม่ joinable ต่อท้ายด้วยลำดับเดียวกัน", () => {
    const c = campaign([closed, tieLateZ, fullOne, tieLateA, near, tieEarly], { target_value: 6 })
    expect(rankPools(c, NOW).map((p) => p.id)).toEqual(["near", "tie_b", "tie_a", "tie_z", "full", "closed"])
  })

  it("ไม่แก้ array เดิมของ campaign", () => {
    const c = campaign([tieEarly, near], { target_value: 6 })
    rankPools(c, NOW)
    expect(c.pool_groups.map((p) => p.id)).toEqual(["tie_b", "near"])
  })

  it("featuredPool ข้ามเต็ม/ครบเป้าที่ใกล้ครบกว่า", () => {
    const reached = pool("reached", { progress_people: 6, ends_at: at(1) })
    const c = campaign([reached, fullOne, tieEarly], { target_value: 6 })
    expect(featuredPool(c, NOW)?.id).toBe("tie_b")
    expect(otherJoinableCount(c, NOW)).toBe(0)
  })

  it("featuredPool null เมื่อไม่มี joinable; otherJoinableCount ต่ำสุด 0", () => {
    const c = campaign([fullOne, closed], { target_value: 6 })
    expect(featuredPool(c, NOW)).toBeNull()
    expect(otherJoinableCount(c, NOW)).toBe(0)
    expect(otherJoinableCount(campaign([]), NOW)).toBe(0)
  })

  it("otherJoinableCount = จำนวน joinable − 1", () => {
    const c = campaign([near, tieEarly, tieLateA, fullOne], { target_value: 6 })
    expect(otherJoinableCount(c, NOW)).toBe(2)
  })

  it("sold_out → ไม่มี joinable", () => {
    const c = campaign([near, tieEarly], { sold_out: true, target_value: 6 })
    expect(featuredPool(c, NOW)).toBeNull()
    expect(rankPools(c, NOW).map((p) => p.id)).toEqual(["near", "tie_b"])
  })
})

describe("GROUP_JOIN_STATE_LABEL (กฎ 76c)", () => {
  it("ข้อความต่อสถานะ; sold_out ใช้ constant ของ spec 03", () => {
    expect(GROUP_JOIN_STATE_LABEL).toEqual({
      full: "กลุ่มนี้เต็มแล้ว",
      target_reached: "กลุ่มนี้ครบเป้าหมายแล้ว",
      other_group: "คุณอยู่ในกลุ่มอื่นของแคมเปญนี้แล้ว",
      sold_out: FLASH_ITEM_QUOTA_FULL_TEXT,
      mine: "กลุ่มของคุณ",
      closed: "ปิดรับแล้ว",
    })
  })
})
