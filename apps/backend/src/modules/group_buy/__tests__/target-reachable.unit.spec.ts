import { readFileSync } from "fs"
import path from "path"
import { MedusaError } from "@medusajs/framework/utils"
import { targetReachConflicts, type TargetReachConfig } from "../utils/target-reachable"
import { assertTargetReachable, targetUnreachableMessages } from "../utils/target-reachable-error"
import { GB_CAMPAIGN_TARGET_UNREACHABLE, GB_CONFLICT_CODES } from "../errors"

const INT4_MAX = 2147483647
const config = (c: Partial<TargetReachConfig>): TargetReachConfig => ({
  target_type: "orders",
  target_value: 1,
  max_total_orders: null,
  max_units_per_person: null,
  max_people_per_group: null,
  ...c,
})
const fieldsOf = (c: Partial<TargetReachConfig>) => targetReachConflicts(config(c)).map((x) => x.fields)

// GB-N18 (spec 04 กฎข้อ 71a, AC-610): ค่าคอนฟิกที่ไม่มีทางครบเป้า — ขอบ (= ผ่าน, +1 ขัด)
describe("targetReachConflicts", () => {
  describe("ข้อ 1: people > max_people_per_group", () => {
    it.each([
      [5, 5, []],
      [6, 5, [["target_value", "max_people_per_group"]]],
    ])("people %p, max_people_per_group %p → %j", (target, maxPeople, expected) => {
      expect(fieldsOf({ target_type: "people", target_value: target, max_people_per_group: maxPeople })).toEqual(expected)
    })

    it.each(["orders", "units"] as const)("%s ไม่ใช้ข้อ 1", (target_type) => {
      expect(fieldsOf({ target_type, target_value: 6, max_people_per_group: 5 })).toEqual([])
    })
  })

  describe("ข้อ 2: people/orders > max_total_orders", () => {
    it.each(["people", "orders"] as const)("%s: เท่ากันผ่าน, +1 ขัด", (target_type) => {
      expect(fieldsOf({ target_type, target_value: 10, max_total_orders: 10 })).toEqual([])
      expect(fieldsOf({ target_type, target_value: 11, max_total_orders: 10 })).toEqual([
        ["target_value", "max_total_orders"],
      ])
    })

    it("units ไม่ใช้ข้อ 2", () => {
      expect(fieldsOf({ target_type: "units", target_value: 11, max_total_orders: 10 })).toEqual([])
    })
  })

  describe("ข้อ 3: units > max_units_per_person × P", () => {
    it("P = max_people_per_group: เท่ากันผ่าน, +1 ขัด", () => {
      expect(fieldsOf({ target_type: "units", target_value: 6, max_units_per_person: 2, max_people_per_group: 3 })).toEqual([])
      expect(fieldsOf({ target_type: "units", target_value: 7, max_units_per_person: 2, max_people_per_group: 3 })).toEqual([
        ["target_value", "max_units_per_person", "max_people_per_group"],
      ])
    })

    it("P = max_total_orders เมื่อน้อยกว่า max_people_per_group", () => {
      expect(
        fieldsOf({ target_type: "units", target_value: 5, max_units_per_person: 2, max_people_per_group: 3, max_total_orders: 2 })
      ).toEqual([["target_value", "max_units_per_person", "max_total_orders"]])
    })

    it("P = max_total_orders เมื่อตั้งค่าเดียว", () => {
      expect(fieldsOf({ target_type: "units", target_value: 5, max_units_per_person: 2, max_total_orders: 2 })).toEqual([
        ["target_value", "max_units_per_person", "max_total_orders"],
      ])
    })

    it("P เท่ากัน → เลือก max_people_per_group", () => {
      expect(
        fieldsOf({ target_type: "units", target_value: 5, max_units_per_person: 2, max_people_per_group: 2, max_total_orders: 2 })
      ).toEqual([["target_value", "max_units_per_person", "max_people_per_group"]])
    })

    it("ไม่ตั้ง max_units_per_person หรือไม่มี P → ไม่จำกัด", () => {
      expect(fieldsOf({ target_type: "units", target_value: 1000, max_people_per_group: 1, max_total_orders: 1 })).toEqual([])
      expect(fieldsOf({ target_type: "units", target_value: 1000, max_units_per_person: 1 })).toEqual([])
    })
  })

  describe("ข้อ 4: orders > max_people_per_group × max_units_per_person", () => {
    it("เท่ากันผ่าน, +1 ขัด", () => {
      expect(fieldsOf({ target_type: "orders", target_value: 6, max_people_per_group: 3, max_units_per_person: 2 })).toEqual([])
      expect(fieldsOf({ target_type: "orders", target_value: 7, max_people_per_group: 3, max_units_per_person: 2 })).toEqual([
        ["target_value", "max_people_per_group", "max_units_per_person"],
      ])
    })

    it("ตั้งค่าเดียว → ไม่ใช้ข้อ 4", () => {
      expect(fieldsOf({ target_type: "orders", target_value: 100, max_people_per_group: 3 })).toEqual([])
      expect(fieldsOf({ target_type: "orders", target_value: 100, max_units_per_person: 2 })).toEqual([])
    })

    it("people ไม่ใช้ข้อ 4 (มีแค่ข้อ 1)", () => {
      expect(fieldsOf({ target_type: "people", target_value: 3, max_people_per_group: 3, max_units_per_person: 1 })).toEqual([])
    })
  })

  it("ขัดหลายข้อ → คืนทุกรายการ", () => {
    expect(fieldsOf({ target_type: "orders", target_value: 100, max_total_orders: 5, max_people_per_group: 3, max_units_per_person: 2 })).toEqual([
      ["target_value", "max_total_orders"],
      ["target_value", "max_people_per_group", "max_units_per_person"],
    ])
  })

  it("null/undefined = ไม่จำกัด", () => {
    expect(fieldsOf({ target_type: "people", target_value: INT4_MAX })).toEqual([])
    expect(
      targetReachConflicts({ target_type: "orders", target_value: INT4_MAX, max_total_orders: undefined })
    ).toEqual([])
  })

  it("ค่า int4 สูงสุดคูณกันไม่ overflow (BigInt)", () => {
    // INT4_MAX² เกิน MAX_SAFE_INTEGER — Number ปัดจน INT4_MAX² + 1 ดูเท่ากัน
    expect(
      fieldsOf({ target_type: "units", target_value: INT4_MAX, max_units_per_person: INT4_MAX, max_people_per_group: INT4_MAX })
    ).toEqual([])
    expect(
      fieldsOf({ target_type: "orders", target_value: INT4_MAX, max_units_per_person: INT4_MAX, max_people_per_group: INT4_MAX })
    ).toEqual([])
    expect(fieldsOf({ target_type: "units", target_value: INT4_MAX, max_units_per_person: 1, max_people_per_group: INT4_MAX - 1 })).toEqual([
      ["target_value", "max_units_per_person", "max_people_per_group"],
    ])
  })

  it.each([
    ["target_value ไม่ใช่จำนวนเต็ม", { target_value: 1.5, max_total_orders: 1 }],
    ["target_value เป็น string", { target_value: "9" as unknown as number, max_total_orders: 1 }],
    ["limit ไม่ใช่จำนวนเต็ม", { target_value: 9, max_people_per_group: 1.5, max_units_per_person: 1 }],
  ])("%s → ไม่ throw (validator ของ field เป็นตัวบอก)", (_, c) => {
    expect(() => targetReachConflicts(config(c))).not.toThrow()
    expect(targetReachConflicts(config(c))).toEqual([])
  })

  it("ไฟล์ helper ไม่ import อะไรเลย (admin import ได้)", () => {
    const source = readFileSync(path.join(__dirname, "../utils/target-reachable.ts"), "utf8")
    expect(source).not.toMatch(/^\s*import\s/m)
    expect(source).not.toMatch(/\brequire\s*\(/)
    expect(source).not.toMatch(/\bimport\s*\(/)
  })
})

// กฎข้อ 71b–c, e: ข้อความเดียวกันทั้ง validator และ workflow
describe("targetUnreachableMessages / assertTargetReachable", () => {
  it("ข้อความขึ้นต้นด้วย code และระบุค่าของทุก field", () => {
    expect(
      targetUnreachableMessages(config({ target_type: "units", target_value: 7, max_units_per_person: 2, max_people_per_group: 3 }))
    ).toEqual([
      `${GB_CAMPAIGN_TARGET_UNREACHABLE}: target_value 7 can never be reached with max_units_per_person=2, max_people_per_group=3`,
    ])
  })

  it("ไม่ขัด → ไม่ throw", () => {
    expect(() => assertTargetReachable(config({ target_type: "people", target_value: 5, max_people_per_group: 5 }))).not.toThrow()
  })

  it("ขัด → MedusaError INVALID_DATA ข้อความรวมทุกรายการ", () => {
    expect(() =>
      assertTargetReachable(config({ target_type: "orders", target_value: 100, max_total_orders: 5, max_people_per_group: 3, max_units_per_person: 2 }))
    ).toThrow(
      expect.objectContaining({
        type: MedusaError.Types.INVALID_DATA,
        message:
          `${GB_CAMPAIGN_TARGET_UNREACHABLE}: target_value 100 can never be reached with max_total_orders=5; ` +
          `${GB_CAMPAIGN_TARGET_UNREACHABLE}: target_value 100 can never be reached with max_people_per_group=3, max_units_per_person=2`,
      })
    )
  })

  it("code ไม่อยู่ใน GB_CONFLICT_CODES (400 ไม่ใช่ 409)", () => {
    expect(GB_CAMPAIGN_TARGET_UNREACHABLE).toBe("GB_CAMPAIGN_TARGET_UNREACHABLE")
    expect(GB_CONFLICT_CODES as readonly string[]).not.toContain(GB_CAMPAIGN_TARGET_UNREACHABLE)
  })
})
