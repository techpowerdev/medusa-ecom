import { AdminCreateGroupBuyCampaign } from "../validators"
import { MAX_UNITS_MESSAGE } from "../../../../modules/group_buy/utils/max-units"

// GB-2c (spec 04 กฎข้อ 12, AC-20c): ต้นแบบ is_tax_inclusive ค่าเริ่มต้น true เพราะราคา THB รวม VAT
const body = (extra: Record<string, unknown> = {}) => ({
  name: "GB 11.11",
  target_type: "orders",
  target_value: 3,
  group_mode: "both",
  ends_at: "2026-11-11T00:00:00.000Z",
  application_method: {
    type: "fixed",
    target_type: "items",
    allocation: "each",
    max_quantity: 1,
    value: 100,
    currency_code: "thb",
    // GB-6e (กฎข้อ 30): 1 แคมเปญ = 1 สินค้า
    target_rules: [{ attribute: "items.product.id", operator: "in", values: ["prod_a"] }],
  },
  ...extra,
})

describe("AdminCreateGroupBuyCampaign — is_tax_inclusive", () => {
  it("defaults to true when not sent", () => {
    expect(AdminCreateGroupBuyCampaign.parse(body()).is_tax_inclusive).toBe(true)
  })

  it.each([true, false])("keeps an explicit %s", (value) => {
    expect(AdminCreateGroupBuyCampaign.parse(body({ is_tax_inclusive: value })).is_tax_inclusive).toBe(
      value
    )
  })

  it.each(["true", 1, null])("rejects a non-boolean (%p)", (value) => {
    expect(AdminCreateGroupBuyCampaign.safeParse(body({ is_tax_inclusive: value })).success).toBe(false)
  })
})

// GB-6e (spec 04 กฎข้อ 30a, AC-49): validator ปฏิเสธ scope ที่ไม่ใช่สินค้าเดียว ด้วยข้อความที่มี code
describe("AdminCreateGroupBuyCampaign — single product (GB-6e)", () => {
  const withRules = (target_rules?: unknown[]) => {
    const b = body()
    return { ...b, application_method: { ...b.application_method, target_rules } }
  }

  it.each([
    ["two products", [{ attribute: "items.product.id", operator: "in", values: ["prod_a", "prod_b"] }]],
    ["empty values", [{ attribute: "items.product.id", operator: "in", values: [] }]],
    ["no target rules", undefined],
    ["a variant scope", [{ attribute: "items.variant_id", operator: "in", values: ["variant_a"] }]],
  ])("rejects %s with GB_CAMPAIGN_SINGLE_PRODUCT_REQUIRED", (_, rules) => {
    const result = AdminCreateGroupBuyCampaign.safeParse(withRules(rules))
    expect(result.success).toBe(false)
    expect(JSON.stringify(result.error?.issues)).toContain("GB_CAMPAIGN_SINGLE_PRODUCT_REQUIRED")
  })
})

// GB-N9 (spec 04 กฎข้อ 62, AC-470): refine ช่วงวันที่เทียบเฉพาะเมื่อ starts_at และ ends_at เป็น Date ทั้งคู่
// (issue รูปแบบของ isoDateTime เป็น continue → refine ของ object ยังรันกับ string ดิบ)
describe("AdminCreateGroupBuyCampaign — date range refine (GB-N9)", () => {
  const RANGE_MESSAGE = "ends_at must be after starts_at"
  const STARTS = "2026-11-01T00:00:00.000Z"
  const issuesOf = (extra: Record<string, unknown>) => {
    const result = AdminCreateGroupBuyCampaign.safeParse(body(extra))
    expect(result.success).toBe(false)
    return result.error?.issues ?? []
  }

  it("starts_at \"abc\" + valid ends_at → only starts_at issues, no range issue", () => {
    const issues = issuesOf({ starts_at: "abc" })
    expect(issues.length).toBeGreaterThan(0)
    expect(issues.map((i) => i.path[0])).toEqual(issues.map(() => "starts_at"))
    expect(issues.map((i) => i.message)).not.toContain(RANGE_MESSAGE)
  })

  it("ends_at \"abc\" + valid starts_at → only the ends_at date-time format issue", () => {
    const issues = issuesOf({ starts_at: STARTS, ends_at: "abc" })
    expect(issues).toHaveLength(1)
    expect(issues[0]).toMatchObject({ path: ["ends_at"], code: "invalid_format", format: "datetime" })
  })

  it("starts_at null + ends_at \"abc\" → only the ends_at issue", () => {
    const issues = issuesOf({ starts_at: null, ends_at: "abc" })
    expect(issues).toHaveLength(1)
    expect(issues[0]).toMatchObject({ path: ["ends_at"], code: "invalid_format" })
  })

  it.each([
    ["equal", "2026-11-11T00:00:00.000Z"],
    ["earlier", "2026-11-10T00:00:00.000Z"],
  ])("valid dates with ends_at %s than starts_at → range issue at ends_at (unchanged)", (_, ends_at) => {
    const issues = issuesOf({ starts_at: "2026-11-11T00:00:00.000Z", ends_at })
    expect(issues).toEqual([expect.objectContaining({ path: ["ends_at"], message: RANGE_MESSAGE })])
  })

  it.each([
    ["valid and ordered", { starts_at: STARTS }],
    ["starts_at null", { starts_at: null }],
    ["starts_at omitted", {}],
  ])("%s → success", (_, extra) => {
    expect(AdminCreateGroupBuyCampaign.safeParse(body(extra)).success).toBe(true)
  })
})

// GB-N9 (spec 04 กฎข้อ 46, AC-471): refine max_units_per_person ไม่ throw เมื่อ application_method ผิด
describe("AdminCreateGroupBuyCampaign — max units refine with a bad application_method (GB-N9)", () => {
  const am = body().application_method

  it.each([
    ["omitted", undefined],
    ["null", null],
    ["a string", "x"],
    ["an empty object", {}],
    ["max_quantity as a string", { ...am, max_quantity: "2" }],
  ])("application_method %s → issue at application_method, no max units issue", (_, application_method) => {
    const input = { ...body({ max_units_per_person: 5 }), application_method }
    let result: ReturnType<typeof AdminCreateGroupBuyCampaign.safeParse> | undefined
    expect(() => {
      result = AdminCreateGroupBuyCampaign.safeParse(input)
    }).not.toThrow()
    expect(result?.success).toBe(false)
    const issues = result?.error?.issues ?? []
    expect(issues.some((i) => i.path[0] === "application_method")).toBe(true)
    expect(issues.map((i) => i.message)).not.toContain(MAX_UNITS_MESSAGE)
  })

  it("target_type order (child refine fails, continue) → both the target_type and the max units issues", () => {
    const input = body({
      max_units_per_person: 5,
      application_method: { ...am, target_type: "order", max_quantity: 2 },
    })
    let result: ReturnType<typeof AdminCreateGroupBuyCampaign.safeParse> | undefined
    expect(() => {
      result = AdminCreateGroupBuyCampaign.safeParse(input)
    }).not.toThrow()
    expect(result?.success).toBe(false)
    const issues = result?.error?.issues ?? []
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: ["application_method", "target_type"] }),
        expect.objectContaining({ path: ["max_units_per_person"], message: MAX_UNITS_MESSAGE }),
      ])
    )
  })
})

// GB-N18 (spec 04 กฎข้อ 71b): ค่าที่ไม่มีทางครบเป้า → issue ต่อรายการที่ target_value; ค่าผิดรูปไม่ throw
describe("AdminCreateGroupBuyCampaign — unreachable target (GB-N18)", () => {
  it("people 6 + max_people_per_group 5 → issue ที่ target_value มี code และชื่อ field", () => {
    const result = AdminCreateGroupBuyCampaign.safeParse(
      body({ target_type: "people", target_value: 6, max_people_per_group: 5 })
    )
    expect(result.success).toBe(false)
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ["target_value"],
        message: "GB_CAMPAIGN_TARGET_UNREACHABLE: target_value 6 can never be reached with max_people_per_group=5",
      }),
    ])
  })

  it("ขัดสองข้อ → สอง issue", () => {
    const result = AdminCreateGroupBuyCampaign.safeParse(
      body({ target_value: 100, max_total_orders: 5, max_people_per_group: 3, max_units_per_person: 1 })
    )
    const issues = (result.error?.issues ?? []).filter((i) => i.message.startsWith("GB_CAMPAIGN_TARGET_UNREACHABLE"))
    expect(issues).toHaveLength(2)
    expect(issues.every((i) => i.path.join(".") === "target_value")).toBe(true)
  })

  it("ค่าเท่ากัน → success", () => {
    expect(
      AdminCreateGroupBuyCampaign.safeParse(body({ target_type: "people", target_value: 5, max_people_per_group: 5 })).success
    ).toBe(true)
  })

  it.each([
    ["target_value 1.5", { target_value: 1.5, max_total_orders: 1 }],
    ["target_value -3", { target_value: -3, max_total_orders: 1 }],
    ["max_people_per_group 1.5", { target_type: "people", target_value: 9, max_people_per_group: 1.5 }],
  ])("%s → ไม่ throw, ไม่มี issue ของ GB_CAMPAIGN_TARGET_UNREACHABLE", (_, extra) => {
    let result: ReturnType<typeof AdminCreateGroupBuyCampaign.safeParse> | undefined
    expect(() => {
      result = AdminCreateGroupBuyCampaign.safeParse(body(extra))
    }).not.toThrow()
    expect(result?.success).toBe(false)
    expect(JSON.stringify(result?.error?.issues)).not.toContain("GB_CAMPAIGN_TARGET_UNREACHABLE")
  })
})
