import { flashTargetProductFilter, type FlashPromotionLike } from "../flash-sale-products"

// FS-42 (spec 03 กฎข้อ 48b–c, AC-215): แปลง target rule ของ flash promotion → ตัวกรอง product ของ query.graph (nested object)

const rule = (attribute: string, operator: string, values: string[]) => ({
  attribute,
  operator,
  values: values.map((value) => ({ value })),
})

const promotion = (
  target_rules: ReturnType<typeof rule>[] | null,
  overrides: Partial<Pick<FlashPromotionLike, "type">> & { target_type?: string } = {}
): FlashPromotionLike => ({
  id: "promo_1",
  type: overrides.type ?? "standard",
  application_method: { target_type: overrides.target_type ?? "items", target_rules },
})

describe("flashTargetProductFilter", () => {
  const attributes: [string, string, Record<string, unknown>, Record<string, unknown>][] = [
    ["items.product.id", "prod_1", { id: ["prod_1", "other_2"] }, { id: ["prod_1"] }],
    ["items.product_id", "prod_1", { id: ["prod_1", "other_2"] }, { id: ["prod_1"] }],
    ["items.variant_id", "variant_1", { variants: { id: ["variant_1", "other_2"] } }, { variants: { id: ["variant_1"] } }],
    ["items.product.collection_id", "pcol_1", { collection_id: ["pcol_1", "other_2"] }, { collection_id: ["pcol_1"] }],
    ["items.product.categories.id", "pcat_1", { categories: { id: ["pcat_1", "other_2"] } }, { categories: { id: ["pcat_1"] } }],
    ["items.product.tags.id", "ptag_1", { tags: { id: ["ptag_1", "other_2"] } }, { tags: { id: ["ptag_1"] } }],
    ["items.product.type_id", "ptyp_1", { type_id: ["ptyp_1", "other_2"] }, { type_id: ["ptyp_1"] }],
  ]

  it.each(attributes)("maps %s with operator `in` (values = OR)", (attribute, value, expectedIn) => {
    expect(flashTargetProductFilter(promotion([rule(attribute, "in", [value, "other_2"])]))).toEqual(expectedIn)
  })

  it.each(attributes)("maps %s with operator `eq`", (attribute, value, _in, expectedEq) => {
    expect(flashTargetProductFilter(promotion([rule(attribute, "eq", [value])]))).toEqual(expectedEq)
  })

  it("ANDs two rules on different keys", () => {
    expect(
      flashTargetProductFilter(
        promotion([
          rule("items.product.collection_id", "in", ["pcol_1"]),
          rule("items.product.tags.id", "eq", ["ptag_1"]),
        ])
      )
    ).toEqual({ collection_id: ["pcol_1"], tags: { id: ["ptag_1"] } })
  })

  it("ANDs two rules that map to the same key with $and (no overwrite)", () => {
    expect(
      flashTargetProductFilter(
        promotion([rule("items.product.id", "in", ["prod_1", "other_2"]), rule("items.product_id", "in", ["other_2"])])
      )
    ).toEqual({ $and: [{ id: ["prod_1", "other_2"] }, { id: ["other_2"] }] })
  })

  it("returns {} (every product) when there is no target rule", () => {
    expect(flashTargetProductFilter(promotion([]))).toEqual({})
    expect(flashTargetProductFilter(promotion(null))).toEqual({})
  })

  it.each([
    ["ne", rule("items.product.collection_id", "ne", ["pcol_1"])],
    ["gt", rule("items.product.id", "gt", ["prod_1"])],
    ["unknown attribute items.quantity", rule("items.quantity", "in", ["1"])],
    ["empty values", rule("items.product.id", "in", [])],
  ])("returns null (not convertible) for %s", (_label, r) => {
    expect(flashTargetProductFilter(promotion([r]))).toBeNull()
  })

  it("returns null when any one rule is not convertible (no partial filter)", () => {
    expect(
      flashTargetProductFilter(
        promotion([rule("items.product.id", "in", ["prod_1"]), rule("items.product.tags.id", "ne", ["ptag_1"])])
      )
    ).toBeNull()
  })

  it('returns null for target_type "order" and type "buyget"', () => {
    const rules = [rule("items.product.id", "in", ["prod_1"])]
    expect(flashTargetProductFilter(promotion(rules, { target_type: "order" }))).toBeNull()
    expect(flashTargetProductFilter(promotion(rules, { type: "buyget" }))).toBeNull()
  })
})
