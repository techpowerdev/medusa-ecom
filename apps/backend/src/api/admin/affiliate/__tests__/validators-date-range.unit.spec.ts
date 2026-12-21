import { AdminCreateAffiliateProgram, AdminCreatePayout, AdminWhtExportParams } from "../validators"

// spec 12 AC-456 (XP-N27): zod 4 รัน `.refine` ของ object แม้ช่องข้างในไม่ผ่าน (ค่ายังเป็น string)
// → validator ที่เทียบวันที่ต้องเทียบเฉพาะเมื่อทั้งสองช่องแปลงเป็น Date ได้แล้ว — ไม่งั้นได้ issue ช่วงวันที่ปลอมปนกับ error รูปแบบ

const FROM = "2027-01-01T00:00:00+07:00"
const TO = "2027-02-01T00:00:00+07:00"

const program = {
  name: "Program",
  commission_value: 10,
  scope: { all: true },
}

type Issue = { path: PropertyKey[]; message: string; code?: string; format?: string }
const issuesOf = (result: { success: boolean; error?: { issues: Issue[] } }): Issue[] => result.error?.issues ?? []

const expectOnlyFieldIssues = (result: { success: boolean; error?: { issues: Issue[] } }, field: string, rangeMessage: string) => {
  expect(result.success).toBe(false)
  const issues = issuesOf(result)
  expect(issues.length).toBeGreaterThan(0)
  expect(issues.every((issue) => issue.path[0] === field)).toBe(true)
  // error รูปแบบวันเวลาของ isoDateTime (z.iso.datetime) เท่านั้น
  expect(issues.every((issue) => issue.code === "invalid_format" && issue.format === "datetime")).toBe(true)
  expect(issues.some((issue) => issue.message === rangeMessage)).toBe(false)
}

describe("AdminCreatePayout — ช่วงวันที่ (AC-456)", () => {
  const RANGE = "period_to must be after period_from"

  it("period_from ผิดรูปแบบ → issue เฉพาะ period_from ไม่มี issue ช่วงวันที่", () => {
    expectOnlyFieldIssues(AdminCreatePayout.safeParse({ affiliate_id: "aff_1", period_from: "abc", period_to: TO }), "period_from", RANGE)
  })

  it("period_to ผิดรูปแบบ → issue เฉพาะ period_to ที่เป็น error รูปแบบวันเวลา", () => {
    expectOnlyFieldIssues(AdminCreatePayout.safeParse({ affiliate_id: "aff_1", period_from: FROM, period_to: "abc" }), "period_to", RANGE)
  })

  it("ปลาย ≤ ต้น → issue ช่วงวันที่ที่ period_to ข้อความเดิม", () => {
    for (const period_to of [FROM, "2026-12-01T00:00:00+07:00"]) {
      const result = AdminCreatePayout.safeParse({ affiliate_id: "aff_1", period_from: FROM, period_to })
      expect(result.success).toBe(false)
      expect(issuesOf(result)).toEqual([expect.objectContaining({ path: ["period_to"], message: RANGE })])
    }
  })

  it("ค่าถูกและเรียงถูก → success", () => {
    expect(AdminCreatePayout.safeParse({ affiliate_id: "aff_1", period_from: FROM, period_to: TO }).success).toBe(true)
  })
})

describe("AdminCreateAffiliateProgram — ช่วงวันที่ (AC-456)", () => {
  const RANGE = "ends_at must be after starts_at"

  it("starts_at ผิดรูปแบบ → issue เฉพาะ starts_at ไม่มี issue ช่วงวันที่", () => {
    expectOnlyFieldIssues(AdminCreateAffiliateProgram.safeParse({ ...program, starts_at: "abc", ends_at: TO }), "starts_at", RANGE)
  })

  it("ends_at ผิดรูปแบบ → issue เฉพาะ ends_at ไม่มี issue ช่วงวันที่", () => {
    expectOnlyFieldIssues(AdminCreateAffiliateProgram.safeParse({ ...program, starts_at: FROM, ends_at: "abc" }), "ends_at", RANGE)
  })

  it("ปลาย ≤ ต้น → issue ช่วงวันที่ที่ ends_at ข้อความเดิม", () => {
    for (const ends_at of [FROM, "2026-12-01T00:00:00+07:00"]) {
      const result = AdminCreateAffiliateProgram.safeParse({ ...program, starts_at: FROM, ends_at })
      expect(result.success).toBe(false)
      expect(issuesOf(result)).toEqual([expect.objectContaining({ path: ["ends_at"], message: RANGE })])
    }
  })

  it("ค่าถูกและเรียงถูก → success", () => {
    expect(AdminCreateAffiliateProgram.safeParse({ ...program, starts_at: FROM, ends_at: TO }).success).toBe(true)
  })
})

describe("AdminWhtExportParams — ล็อกพฤติกรรมเดิม (XP-N21, AC-456)", () => {
  const RANGE = "paid_to must be after paid_from and at most 366 days later"

  it("paid_from ผิดรูปแบบ → ไม่มี issue ช่วงวันที่", () => {
    expectOnlyFieldIssues(AdminWhtExportParams.safeParse({ paid_from: "abc", paid_to: TO }), "paid_from", RANGE)
  })

  it("paid_to ผิดรูปแบบ → ไม่มี issue ช่วงวันที่", () => {
    expectOnlyFieldIssues(AdminWhtExportParams.safeParse({ paid_from: FROM, paid_to: "abc" }), "paid_to", RANGE)
  })

  it("ปลาย ≤ ต้น → issue ช่วงวันที่ที่ paid_to ข้อความเดิม", () => {
    const result = AdminWhtExportParams.safeParse({ paid_from: FROM, paid_to: FROM })
    expect(result.success).toBe(false)
    expect(issuesOf(result)).toEqual([expect.objectContaining({ path: ["paid_to"], message: RANGE })])
  })

  it("ค่าถูกและเรียงถูก → success", () => {
    expect(AdminWhtExportParams.safeParse({ paid_from: FROM, paid_to: TO }).success).toBe(true)
  })
})
