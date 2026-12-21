import { AdminWhtExportParams } from "../../../api/admin/affiliate/validators"
import { defaultWhtExportRange, filenameFromDisposition, toWhtExportQuery } from "../affiliate-wht-export"

// spec 12 กฎ 44 (XP-N21, AC-441): ฟอร์มเลือกช่วงของปุ่ม Export WHT — test สร้าง Date แบบ local จึงไม่ขึ้นกับ TZ ของ CI
describe("defaultWhtExportRange", () => {
  it("is the previous month in device time [1st 00:00, 1st of this month 00:00)", () => {
    expect(defaultWhtExportRange(new Date(2026, 0, 15, 9))).toEqual({
      paid_from: new Date(2025, 11, 1),
      paid_to: new Date(2026, 0, 1),
    })
  })
})

describe("toWhtExportQuery", () => {
  const paid_from = new Date("2026-10-31T17:00:00.000Z")
  const paid_to = new Date("2026-11-30T17:00:00.000Z")

  it("sends ISO strings that pass the API validator", () => {
    const result = toWhtExportQuery({ paid_from, paid_to })
    expect(result).toEqual({ query: { paid_from: "2026-10-31T17:00:00.000Z", paid_to: "2026-11-30T17:00:00.000Z" } })
    expect(AdminWhtExportParams.safeParse("query" in result && result.query).success).toBe(true)
  })

  it("requires both dates", () => {
    expect(toWhtExportQuery({ paid_from: null, paid_to })).toEqual({ error: "From is required", field: "paid_from" })
    expect(toWhtExportQuery({ paid_from, paid_to: null })).toEqual({ error: "To is required", field: "paid_to" })
  })

  it("requires To after From and at most 366 days", () => {
    expect(toWhtExportQuery({ paid_from, paid_to: paid_from })).toEqual({
      error: "To must be after From",
      field: "paid_to",
    })
    const tooLong = new Date(paid_from.getTime() + 367 * 24 * 60 * 60 * 1000)
    expect(toWhtExportQuery({ paid_from, paid_to: tooLong })).toEqual({
      error: "The range can be at most 366 days",
      field: "paid_to",
    })
  })
})

describe("filenameFromDisposition", () => {
  it("reads the filename from Content-Disposition", () => {
    expect(filenameFromDisposition('attachment; filename="affiliate-wht-20261101-20261201.csv"')).toBe(
      "affiliate-wht-20261101-20261201.csv",
    )
  })

  it("falls back when the header is missing (cross-origin without expose)", () => {
    expect(filenameFromDisposition(null)).toBe("affiliate-wht.csv")
  })
})
