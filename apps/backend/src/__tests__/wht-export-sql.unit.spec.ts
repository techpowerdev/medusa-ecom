import { whtExportSelectSql } from "../../integration-tests/helpers/wht-export-sql"
import { WHT_EXPORT_ORDER, whtExportFilters } from "../modules/affiliate/utils/wht-export"

// XP-N31 (spec 12 AC-461): ตัวแปลง filter/order ของ export → SQL ของ EXPLAIN ใน integration AC-454
// รับเฉพาะรูปที่ route ใช้ — route เปลี่ยน filter แล้ว integration ล้มแทนการผ่านเงียบ

const FROM = new Date("2026-01-01T00:00:00+07:00")
const TO = new Date("2026-02-01T00:00:00+07:00")

describe("whtExportSelectSql (AC-461)", () => {
  it("filter/order ของ route → WHERE … AND deleted_at IS NULL ORDER BY … ตามลำดับ key", () => {
    expect(whtExportSelectSql(whtExportFilters(FROM, TO), WHT_EXPORT_ORDER)).toEqual({
      sql:
        "SELECT id FROM affiliate_payout WHERE status = ? AND paid_at >= ? AND paid_at < ? AND deleted_at IS NULL " +
        "ORDER BY paid_at ASC, id ASC",
      bindings: ["paid", FROM, TO],
    })
  })

  it("ลำดับ key ของ order กำหนดลำดับใน ORDER BY", () => {
    expect(whtExportSelectSql(whtExportFilters(FROM, TO), { id: "DESC", paid_at: "ASC" }).sql).toMatch(
      / ORDER BY id DESC, paid_at ASC$/
    )
  })

  it.each([
    ["key อื่น (method)", { ...whtExportFilters(FROM, TO), method: "xendit" }],
    ["operator อื่นของ paid_at ($lte)", { status: "paid", paid_at: { $gte: FROM, $lte: TO } }],
    ["status ไม่ใช่ string", { status: ["paid"], paid_at: { $gte: FROM, $lt: TO } }],
    ["paid_at ไม่ใช่ object", { status: "paid", paid_at: FROM }],
  ])("%s → throw", (_label, filters) => {
    expect(() => whtExportSelectSql(filters as Record<string, unknown>, WHT_EXPORT_ORDER)).toThrow()
  })

  it.each([
    ["key อื่นของ order", { created_at: "ASC" }],
    ["ทิศทางอื่น", { paid_at: "sideways" }],
  ])("%s → throw", (_label, order) => {
    expect(() => whtExportSelectSql(whtExportFilters(FROM, TO), order as Record<string, string>)).toThrow()
  })
})

describe("whtExportFilters / WHT_EXPORT_ORDER (AC-461)", () => {
  it("ค่าตามกฎ 44", () => {
    expect(whtExportFilters(FROM, TO)).toEqual({ status: "paid", paid_at: { $gte: FROM, $lt: TO } })
    expect(WHT_EXPORT_ORDER).toEqual({ paid_at: "ASC", id: "ASC" })
  })
})
