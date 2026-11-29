import { describe, expect, it } from "vitest"

import {
  addToSelection,
  groupDiscountValue,
  groupJoinable,
  groupQuantityOptions,
  groupNotStarted,
  groupProgress,
  groupSharePath,
  groupShowCountdown,
  removeFromSelection,
  selectionUnits,
  selectionVariantInfo,
  setSelectionQuantity,
  type PublicGroupBuyCampaign,
  type PublicGroupBuyGroup,
} from "./group-page"

const group = (over: Partial<PublicGroupBuyGroup> = {}): PublicGroupBuyGroup => ({
  id: "grp_1",
  name: null,
  join_token: "tok_1",
  status: "open",
  kind: "team",
  starts_at: null,
  ends_at: null,
  progress_orders: 4,
  progress_units: 7,
  progress_people: 2,
  ...over,
})

const campaign = (over: Partial<PublicGroupBuyCampaign> = {}): PublicGroupBuyCampaign => ({
  id: "gbc_1",
  name: "แคมเปญ",
  starts_at: null,
  ends_at: null,
  target_type: "people",
  target_value: 3,
  group_mode: "team",
  max_people_per_group: null,
  max_units_per_person: null,
  team_duration_hours: 24,
  pay_within_hours: 24,
  discount: { type: "percentage", value: 10, currency_code: null },
  product_id: "prod_1",
  ...over,
})

describe("groupProgress (GB-7a1, AC-16a)", () => {
  it("target_type=people ใช้ progress_people เทียบ target_value", () => {
    expect(groupProgress(group(), campaign())).toEqual({ current: 2, target: 3, percent: 67, unit: "คน" })
  })

  it("orders/units ใช้ progress ของชนิดนั้น", () => {
    expect(groupProgress(group(), campaign({ target_type: "orders", target_value: 5 }))).toEqual({
      current: 4,
      target: 5,
      percent: 80,
      unit: "คำสั่งซื้อ",
    })
    expect(groupProgress(group(), campaign({ target_type: "units", target_value: 10 }))).toMatchObject({
      current: 7,
      percent: 70,
      unit: "ชิ้น",
    })
  })

  it("เกินเป้าหมาย → แถบเต็ม 100% แต่ตัวเลขจริงคงเดิม", () => {
    expect(groupProgress(group({ progress_people: 5 }), campaign())).toMatchObject({ current: 5, percent: 100 })
  })

  it("target_value ≤ 0 ไม่หารด้วยศูนย์", () => {
    expect(groupProgress(group(), campaign({ target_value: 0 })).percent).toBe(100)
  })
})

describe("groupDiscountValue", () => {
  it("percentage → N%", () => {
    expect(groupDiscountValue({ type: "percentage", value: 10, currency_code: null })).toBe("10%")
  })

  // GB-12 (กฎข้อ 32c, AC-51): ต้นแบบสร้างด้วย allocation "each" → ส่วนลด fixed เป็นต่อชิ้น
  it("fixed → จำนวนเงินตามสกุลเงิน ต่อท้าย ต่อชิ้น", () => {
    expect(groupDiscountValue({ type: "fixed", value: 50, currency_code: "thb" })).toBe("฿50 ต่อชิ้น")
    expect(groupDiscountValue({ type: "fixed", value: 100, currency_code: "thb" })).toBe("฿100 ต่อชิ้น")
  })

  it("ไม่มีส่วนลด → null", () => {
    expect(groupDiscountValue(null)).toBeNull()
  })
})

describe("groupSharePath", () => {
  // GB-24 (กฎข้อ 47, AC-66b): ลิงก์แชร์มี country code ของหน้าปัจจุบัน
  it("ลิงก์แชร์ /<cc>/g/<token>", () => {
    expect(groupSharePath("th", "tok_1")).toBe("/th/g/tok_1")
    expect(groupSharePath("th", "ab c")).toBe("/th/g/ab%20c")
  })
})

// GB-24 (กฎข้อ 49, AC-66a): แคมเปญที่ยังไม่ถึง starts_at ซ่อนฟอร์ม join
describe("groupNotStarted", () => {
  const now = Date.parse("2026-11-04T10:00:00Z")
  it("starts_at ในอนาคต → true", () => {
    expect(groupNotStarted(campaign({ starts_at: "2026-11-04T10:00:01Z" }), now)).toBe(true)
  })
  it("starts_at ถึงแล้ว/ผ่านแล้ว หรือไม่มี → false", () => {
    expect(groupNotStarted(campaign({ starts_at: "2026-11-04T10:00:00Z" }), now)).toBe(false)
    expect(groupNotStarted(campaign({ starts_at: "2026-11-03T10:00:00Z" }), now)).toBe(false)
    expect(groupNotStarted(campaign({ starts_at: null }), now)).toBe(false)
  })
})

// GB-27 (กฎข้อ 52, AC-70): นับถอยหลังแสดงเฉพาะกลุ่ม open ของแคมเปญที่เริ่มแล้ว
describe("groupShowCountdown", () => {
  const now = Date.parse("2026-11-04T10:00:00Z")
  it("แคมเปญยังไม่เริ่ม → false แม้กลุ่ม open", () => {
    expect(groupShowCountdown(group(), campaign({ starts_at: "2026-11-04T10:00:01Z" }), now)).toBe(false)
  })
  it("แคมเปญเริ่มแล้วหรือไม่มี starts_at และกลุ่ม open → true", () => {
    expect(groupShowCountdown(group(), campaign({ starts_at: "2026-11-04T10:00:00Z" }), now)).toBe(true)
    expect(groupShowCountdown(group(), campaign({ starts_at: null }), now)).toBe(true)
  })
  it("กลุ่มไม่ open → false", () => {
    expect(groupShowCountdown(group({ status: "succeeded" }), campaign({ starts_at: null }), now)).toBe(false)
    expect(groupShowCountdown(group({ status: "failed" }), campaign({ starts_at: null }), now)).toBe(false)
  })
})

// GB-7a2 (กฎข้อ 29e): ปุ่ม join และลิงก์แชร์ใช้เงื่อนไขเดียวกัน — status open และยังไม่เลย ends_at
describe("groupJoinable", () => {
  const now = Date.parse("2026-11-04T10:00:00Z")
  it("open + ends_at ในอนาคต → true", () => {
    expect(groupJoinable(group({ ends_at: "2026-11-04T10:00:01Z" }), now)).toBe(true)
  })
  it("ends_at <= now แม้ status ยัง open → false", () => {
    expect(groupJoinable(group({ ends_at: "2026-11-04T10:00:00Z" }), now)).toBe(false)
    expect(groupJoinable(group({ ends_at: "2026-11-04T09:00:00Z" }), now)).toBe(false)
  })
  it("ไม่ open หรือไม่มี ends_at → false", () => {
    expect(groupJoinable(group({ status: "succeeded", ends_at: "2026-11-05T00:00:00Z" }), now)).toBe(false)
    expect(groupJoinable(group({ ends_at: null }), now)).toBe(false)
  })
})

// GB-7a2 (กฎข้อ 31a–c): รายการ group-selection เป็น state ในหน้า
describe("รายการ group-selection", () => {
  it("variant เดิมซ้ำ = รวมจำนวน; variant ใหม่ต่อท้าย", () => {
    let list = addToSelection([], "v1", 2)
    list = addToSelection(list, "v2", 1)
    list = addToSelection(list, "v1", 1)
    expect(list).toEqual([
      { variant_id: "v1", quantity: 3 },
      { variant_id: "v2", quantity: 1 },
    ])
    expect(selectionUnits(list)).toBe(4)
  })

  it("แก้จำนวน (clamp 1..100) และลบรายการ", () => {
    const list = [
      { variant_id: "v1", quantity: 2 },
      { variant_id: "v2", quantity: 1 },
    ]
    expect(setSelectionQuantity(list, "v1", "5")).toEqual([
      { variant_id: "v1", quantity: 5 },
      { variant_id: "v2", quantity: 1 },
    ])
    expect(setSelectionQuantity(list, "v2", "0")[1].quantity).toBe(1)
    expect(setSelectionQuantity(list, "v2", "500")[1].quantity).toBe(100)
    expect(removeFromSelection(list, "v1")).toEqual([{ variant_id: "v2", quantity: 1 }])
    expect(addToSelection([{ variant_id: "v1", quantity: 99 }], "v1", 5)).toEqual([{ variant_id: "v1", quantity: 100 }])
  })
})

// GB-12 (กฎข้อ 32b, AC-51): ชื่อสินค้า + variant และราคาต่อชิ้นของแถวใน group-selection จาก product ที่หน้าโหลดแล้ว
describe("selectionVariantInfo", () => {
  const product = {
    id: "prod_1",
    title: "เสื้อยืด",
    variants: [
      { id: "v_s", title: "S", calculated_price: { calculated_amount: 1250.5, currency_code: "thb" } },
      { id: "v_m", title: "M", calculated_price: null },
    ],
  } as never

  it("ชื่อสินค้า + ชื่อ variant และราคา calculated_amount แสดงด้วย convertToLocale", () => {
    expect(selectionVariantInfo(product, "v_s")).toEqual({ title: "เสื้อยืด — S", amount: 1250.5, price: "฿1,250.50" })
  })

  it("variant ไม่มีราคาใน region → ไม่มีราคา", () => {
    expect(selectionVariantInfo(product, "v_m")).toEqual({ title: "เสื้อยืด — M", amount: null, price: null })
  })

  it("ไม่พบ variant → ชื่อสินค้าตามด้วย id", () => {
    expect(selectionVariantInfo(product, "v_x")).toEqual({ title: "เสื้อยืด — v_x", amount: null, price: null })
  })
})

// SFUI-25a (spec 09 กฎ 90, AC-80): ตัวเลือกจำนวนของ /g ตาม max_units_per_person − จำนวนที่เลือกแล้ว (เพดาน 1..10 ของ PDP)
describe("groupQuantityOptions", () => {
  const TEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  it.each([
    ["limit null → 1..10", null, 0, TEN],
    ["limit 2 เลือกแล้ว 0 → [1, 2]", 2, 0, [1, 2]],
    ["limit 2 เลือกแล้ว 1 → [1]", 2, 1, [1]],
    ["limit 2 เลือกแล้ว 2 → []", 2, 2, []],
    ["limit 2 เลือกเกินแล้ว 3 → []", 2, 3, []],
    ["limit 15 → 1..10", 15, 0, TEN],
  ])("%s", (_, limit, units, expected) => {
    expect(groupQuantityOptions(limit, units)).toEqual(expected)
  })
})
