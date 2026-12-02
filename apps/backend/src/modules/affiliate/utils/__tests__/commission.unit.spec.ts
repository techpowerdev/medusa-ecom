import {
  calculateCommission,
  CommissionLineItem,
  CommissionProgram,
  isLineItemInScope,
  isProgramActiveAt,
} from "../commission"
import { readFileSync } from "fs"
import { join } from "path"
import { countSetsBuiltFrom } from "./count-sets"

const program = (overrides: Partial<CommissionProgram> = {}): CommissionProgram => ({
  commission_type: "percentage",
  commission_value: 10,
  scope: { all: true },
  cap_per_order: null,
  ...overrides,
})

const item = (overrides: Partial<CommissionLineItem> = {}): CommissionLineItem => ({
  id: "li_1",
  variant_id: "variant_1",
  product_collection_id: null,
  product_category_ids: [],
  subtotal: 1000,
  discount_subtotal: 0,
  ...overrides,
})

describe("calculateCommission", () => {
  it("pays the percentage of every line when the scope is all products (AC-1 base)", () => {
    expect(calculateCommission(program(), [item()])).toEqual([
      { line_item_id: "li_1", amount: 100 },
    ])
  })

  it("uses the paid amount after discount, excluding tax and shipping (rule 3)", () => {
    // subtotal is already excluding tax; shipping is never a line item
    const result = calculateCommission(program(), [
      item({ subtotal: 1000, discount_subtotal: 200 }),
    ])

    expect(result).toEqual([{ line_item_id: "li_1", amount: 80 }])
  })

  it("only pays lines inside the collection scope (AC-4)", () => {
    const result = calculateCommission(program({ scope: { collection_ids: ["pcol_c"] } }), [
      item({ id: "li_in", product_collection_id: "pcol_c", subtotal: 500 }),
      item({ id: "li_out", product_collection_id: "pcol_other", subtotal: 700 }),
    ])

    expect(result).toEqual([{ line_item_id: "li_in", amount: 50 }])
  })

  it("matches lines by variant or category scope", () => {
    const result = calculateCommission(
      program({ scope: { variant_ids: ["variant_a"], category_ids: ["pcat_x"] } }),
      [
        item({ id: "li_variant", variant_id: "variant_a", subtotal: 100 }),
        item({ id: "li_category", variant_id: "variant_b", product_category_ids: ["pcat_x"], subtotal: 200 }),
        item({ id: "li_none", variant_id: "variant_c", product_category_ids: ["pcat_y"], subtotal: 300 }),
      ]
    )

    expect(result).toEqual([
      { line_item_id: "li_variant", amount: 10 },
      { line_item_id: "li_category", amount: 20 },
    ])
  })

  it("pays nothing when the scope is empty", () => {
    expect(calculateCommission(program({ scope: {} }), [item()])).toEqual([])
  })

  it("enforces the cap per order across lines (rule 4)", () => {
    const result = calculateCommission(program({ cap_per_order: 150 }), [
      item({ id: "li_1", subtotal: 1000 }),
      item({ id: "li_2", subtotal: 1000 }),
      item({ id: "li_3", subtotal: 1000 }),
    ])

    expect(result).toEqual([
      { line_item_id: "li_1", amount: 100 },
      { line_item_id: "li_2", amount: 50 },
    ])
  })

  it("rounds each line to 2 decimals, half up", () => {
    const result = calculateCommission(program({ commission_value: 7.5 }), [
      item({ subtotal: 333.3 }),
    ])

    // 333.3 * 7.5% = 24.9975
    expect(result).toEqual([{ line_item_id: "li_1", amount: 25 }])
  })

  it("skips lines whose paid amount is zero", () => {
    expect(
      calculateCommission(program(), [item({ subtotal: 100, discount_subtotal: 100 })])
    ).toEqual([])
  })
})

describe("isProgramActiveAt", () => {
  const window = {
    status: "published" as const,
    starts_at: new Date("2026-11-01T00:00:00Z"),
    ends_at: new Date("2026-11-08T00:00:00Z"),
  }

  it("is active inside the window of a published program", () => {
    expect(isProgramActiveAt(window, new Date("2026-11-01T00:00:00Z"))).toBe(true)
    expect(isProgramActiveAt(window, new Date("2026-11-07T23:59:59Z"))).toBe(true)
  })

  it("is not active before start or from the end", () => {
    expect(isProgramActiveAt(window, new Date("2026-10-31T23:59:59Z"))).toBe(false)
    expect(isProgramActiveAt(window, new Date("2026-11-08T00:00:00Z"))).toBe(false)
  })

  it("is never active for draft or ended programs (rule 9)", () => {
    const at = new Date("2026-11-03T00:00:00Z")
    expect(isProgramActiveAt({ ...window, status: "draft" }, at)).toBe(false)
    expect(isProgramActiveAt({ ...window, status: "ended" }, at)).toBe(false)
  })
})

// AF-29 (spec 05 กฎ 53, AC-273): product_ids — variant ใหม่ของสินค้าอยู่ในขอบเขตทันที
describe("isLineItemInScope with product_ids", () => {
  it("covers any variant of a listed product, including one created later", () => {
    expect(isLineItemInScope({ product_ids: ["prod_a"] }, item({ product_id: "prod_a", variant_id: "variant_new" }))).toBe(true)
  })

  it("does not cover other products", () => {
    expect(isLineItemInScope({ product_ids: ["prod_a"] }, item({ product_id: "prod_b" }))).toBe(false)
  })

  it("covers nothing for an empty list", () => {
    expect(isLineItemInScope({ product_ids: [] }, item({ product_id: "prod_a" }))).toBe(false)
  })

  it("is a union with the other scope keys", () => {
    const scope = { product_ids: ["prod_a"], variant_ids: ["variant_x"] }
    expect(isLineItemInScope(scope, item({ product_id: "prod_z", variant_id: "variant_x" }))).toBe(true)
    expect(isLineItemInScope(scope, item({ product_id: "prod_a", variant_id: "variant_y" }))).toBe(true)
  })
})

describe("calculateCommission with many products (rule 53a)", () => {
  const productIds = Array.from({ length: 50_000 }, (_, i) => `prod_${i}`)
  const lines = Array.from({ length: 100 }, (_, i) =>
    // ครึ่งหนึ่งอยู่ในขอบเขต (prod_<คู่ × 400>) อีกครึ่งเป็นสินค้านอกขอบเขต
    item({ id: `li_${i}`, product_id: i % 2 ? `prod_out_${i}` : `prod_${i * 400}`, variant_id: `variant_${i}`, subtotal: 100 })
  )

  it("builds the product lookup once per program, not once per line, and pays the right lines", () => {
    let result: ReturnType<typeof calculateCommission> = []
    const built = countSetsBuiltFrom(productIds, () => {
      result = calculateCommission(program({ scope: { product_ids: productIds } }), lines)
    })

    expect(built).toBe(1)
    expect(result).toHaveLength(50)
    expect(result.every((r) => Number(r.line_item_id.slice(3)) % 2 === 0 && r.amount === 10)).toBe(true)
  })

  it("has no Array.includes over product_ids/variant_ids in the scope utils (static)", () => {
    for (const file of ["commission.ts", "attribution.ts", "portal.ts"]) {
      const source = readFileSync(join(__dirname, "..", file), "utf-8")
      expect(source).not.toMatch(/(product_ids|variant_ids)\??\.includes/)
    }
  })
})
