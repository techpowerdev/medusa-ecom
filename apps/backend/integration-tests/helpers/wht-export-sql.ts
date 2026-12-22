// XP-N31 (spec 12 AC-461): แปลง filter/order ของ export (`whtExportFilters`/`WHT_EXPORT_ORDER`) เป็น SQL ของ EXPLAIN ใน integration AC-454
// รับเฉพาะรูปที่ route ใช้ (status เท่ากับ, paid_at $gte/$lt) — key/operator อื่น throw ให้ test ล้มแทนการผ่านเงียบ
// pure (ไม่ใช้ DB) — unit ที่ `src/__tests__/wht-export-sql.unit.spec.ts`

const PAID_AT_OPS: Record<string, string> = { $gte: ">=", $lt: "<" }
const ORDER_COLUMNS = new Set(["paid_at", "id"])
const DIRECTIONS = new Set(["ASC", "DESC"])

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof Date)

export const whtExportSelectSql = (filters: Record<string, unknown>, order: Readonly<Record<string, string>>) => {
  const where: string[] = []
  const bindings: unknown[] = []
  for (const [key, value] of Object.entries(filters)) {
    if (key === "status" && typeof value === "string") {
      where.push("status = ?")
      bindings.push(value)
    } else if (key === "paid_at" && isPlainObject(value)) {
      for (const [op, operand] of Object.entries(value)) {
        if (!(op in PAID_AT_OPS)) {
          throw new Error(`unsupported operator paid_at.${op}`)
        }
        where.push(`paid_at ${PAID_AT_OPS[op]} ?`)
        bindings.push(operand)
      }
    } else {
      throw new Error(`unsupported filter ${key}`)
    }
  }
  const orderBy = Object.entries(order).map(([column, direction]) => {
    if (!ORDER_COLUMNS.has(column) || !DIRECTIONS.has(direction)) {
      throw new Error(`unsupported order ${column} ${direction}`)
    }
    return `${column} ${direction}`
  })
  where.push("deleted_at IS NULL")
  return {
    sql: `SELECT id FROM affiliate_payout WHERE ${where.join(" AND ")} ORDER BY ${orderBy.join(", ")}`,
    bindings,
  }
}
