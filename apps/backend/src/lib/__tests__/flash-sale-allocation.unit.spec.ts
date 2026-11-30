import { allocateFlashUnits, allocationStale, campaignRemaining } from "../flash-sale-allocation"

// FS-29 (spec 03 กฎข้อ 34, AC-36): แจกหน่วยราคา flash ให้ line ตามสิทธิ์ที่เหลือ — pure ไม่รู้จักเงิน
describe("campaignRemaining", () => {
  it("limit 2 used 2 → 0", () => {
    expect(campaignRemaining({ per_customer_limit: 2, total_cap: null, units_sold: 0 }, { units: 2 })).toBe(0)
  })

  it("limit 2 used 1 → 1; no usage row → limit", () => {
    expect(campaignRemaining({ per_customer_limit: 2, total_cap: null, units_sold: 0 }, { units: 1 })).toBe(1)
    expect(campaignRemaining({ per_customer_limit: 2, total_cap: null, units_sold: 0 }, null)).toBe(2)
  })

  it("cap left 1 + limit left 2 → 1", () => {
    expect(campaignRemaining({ per_customer_limit: 2, total_cap: 5, units_sold: 4 }, null)).toBe(1)
  })

  it("no limit and no cap → null (unlimited)", () => {
    expect(campaignRemaining({ per_customer_limit: null, total_cap: null, units_sold: 7 }, { units: 9 })).toBeNull()
  })

  it("never negative (cap lowered below units_sold, usage above limit)", () => {
    expect(campaignRemaining({ per_customer_limit: null, total_cap: 3, units_sold: 5 }, null)).toBe(0)
    expect(campaignRemaining({ per_customer_limit: 1, total_cap: null, units_sold: 0 }, { units: 3 })).toBe(0)
  })
})

describe("allocateFlashUnits", () => {
  const t0 = "2026-11-30T00:00:00.000Z"
  const t1 = "2026-11-30T00:00:01.000Z"
  const line = (over: Partial<Parameters<typeof allocateFlashUnits>[0][number]> = {}) => ({
    id: "item_a",
    created_at: t0,
    quantity: 1,
    campaign_ids: ["camp_a"],
    max_quantity: null,
    ...over,
  })
  const unitsOf = (result: ReturnType<typeof allocateFlashUnits>) =>
    Object.fromEntries(result.map((r) => [r.line_item_id, r.units]))

  it("remaining 0 → k = 0", () => {
    expect(unitsOf(allocateFlashUnits([line({ quantity: 1 })], { camp_a: 0 }))).toEqual({ item_a: 0 })
  })

  it("remaining 1 qty 3 → k = 1", () => {
    expect(allocateFlashUnits([line({ quantity: 3 })], { camp_a: 1 })).toEqual([
      { line_item_id: "item_a", quantity: 3, units: 1, campaign_ids: ["camp_a"] },
    ])
  })

  it("unlimited (null) → k = quantity", () => {
    expect(unitsOf(allocateFlashUnits([line({ quantity: 4 })], { camp_a: null }))).toEqual({ item_a: 4 })
  })

  it("a campaign missing from the remaining map is unlimited", () => {
    expect(unitsOf(allocateFlashUnits([line({ quantity: 2 })], {}))).toEqual({ item_a: 2 })
  })

  it("max_quantity 1 qty 3 R 2 → k = 1 and the leftover 1 goes to the next line", () => {
    const result = allocateFlashUnits(
      [
        line({ id: "item_a", created_at: t0, quantity: 3, max_quantity: 1 }),
        line({ id: "item_b", created_at: t1, quantity: 2, max_quantity: 1 }),
      ],
      { camp_a: 2 }
    )
    expect(unitsOf(result)).toEqual({ item_a: 1, item_b: 1 })
  })

  it("lines of one campaign are served by created_at (oldest first), ties by id", () => {
    expect(
      unitsOf(
        allocateFlashUnits(
          [
            line({ id: "item_b", created_at: t1, quantity: 2 }),
            line({ id: "item_a", created_at: t0, quantity: 1 }),
          ],
          { camp_a: 2 }
        )
      )
    ).toEqual({ item_a: 1, item_b: 1 })

    expect(
      unitsOf(
        allocateFlashUnits(
          [
            line({ id: "item_z", created_at: t0, quantity: 2 }),
            line({ id: "item_y", created_at: new Date(t0), quantity: 2 }),
          ],
          { camp_a: 2 }
        )
      )
    ).toEqual({ item_y: 2, item_z: 0 })
  })

  // FS-39 (review #668/#671): created_at ที่ parse ไม่ได้ถือเป็น 0 แบบเดียวกับไม่มีค่า — comparator ไม่ได้ NaN (ลำดับ transitive)
  it("an unparsable created_at sorts like a missing one (0), not by id", () => {
    expect(
      unitsOf(
        allocateFlashUnits(
          [line({ id: "item_z", created_at: "not-a-date" }), line({ id: "item_a", created_at: t0 })],
          { camp_a: 1 }
        )
      )
    ).toEqual({ item_z: 1, item_a: 0 })
  })

  it("keeps the input order in the result", () => {
    const result = allocateFlashUnits(
      [line({ id: "item_b", created_at: t1 }), line({ id: "item_a", created_at: t0 })],
      { camp_a: 1 }
    )
    expect(result.map((r) => r.line_item_id)).toEqual(["item_b", "item_a"])
  })

  it("a line in two campaigns gets the minimum and is deducted from both", () => {
    const result = allocateFlashUnits(
      [
        line({ id: "item_a", created_at: t0, quantity: 3, campaign_ids: ["camp_a", "camp_b"] }),
        line({ id: "item_b", created_at: t1, quantity: 3, campaign_ids: ["camp_a"] }),
      ],
      { camp_a: 3, camp_b: 1 }
    )
    expect(unitsOf(result)).toEqual({ item_a: 1, item_b: 2 })
  })

  it("never returns negative units (negative remaining, zero quantity)", () => {
    expect(
      unitsOf(
        allocateFlashUnits([line({ id: "item_a", quantity: 2 }), line({ id: "item_b", quantity: 0, created_at: t1 })], {
          camp_a: -3,
        })
      )
    ).toEqual({ item_a: 0, item_b: 0 })
  })

  it("accepts BigNumber-like quantities", () => {
    expect(
      unitsOf(allocateFlashUnits([line({ quantity: { numeric: 3 } })], { camp_a: 2 }))
    ).toEqual({ item_a: 2 })
  })
})

// FS-32 (spec 03 กฎข้อ 37a/c): stale = มี campaign ที่ Σ flash_units > สิทธิ์ที่เหลือปัจจุบัน (ทิศ "ส่วนลดเกินสิทธิ์" เท่านั้น)
describe("allocationStale", () => {
  const line = (campaign_id: string, flash_units: number) => ({ campaign_id, flash_units })

  it("no lines → false", () => {
    expect(allocationStale([], { camp_a: 0 })).toBe(false)
  })

  it("sum within the remaining allowance → false (equal is not stale)", () => {
    expect(allocationStale([line("camp_a", 1), line("camp_a", 1)], { camp_a: 2 })).toBe(false)
  })

  it("sum above the remaining allowance of any campaign → true", () => {
    expect(allocationStale([line("camp_a", 1), line("camp_b", 2)], { camp_a: 5, camp_b: 1 })).toBe(true)
    expect(allocationStale([line("camp_a", 1)], { camp_a: 0 })).toBe(true)
  })

  it("allowance grew (flash units below remaining) is not stale; unlimited (null/missing) never stale", () => {
    expect(allocationStale([line("camp_a", 0)], { camp_a: 3 })).toBe(false)
    expect(allocationStale([line("camp_a", 9)], { camp_a: null })).toBe(false)
    expect(allocationStale([line("camp_b", 9)], {})).toBe(false)
  })
})
