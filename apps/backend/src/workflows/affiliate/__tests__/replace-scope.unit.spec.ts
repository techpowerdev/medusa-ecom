import { replaceScope } from "../affiliate-program"

// AF-N4 (spec 05 กฎ 56): key เดิมที่ไม่อยู่ใน scope ใหม่ถูกส่งเป็น undefined (MikroORM assign merge JSON)
describe("replaceScope", () => {
  it("marks keys of the stored scope that are absent from the new scope as undefined", () => {
    const result = replaceScope({ all: true, category_ids: ["pcat_1"] }, { product_ids: ["prod_1"] })
    expect(result).toEqual({ all: undefined, category_ids: undefined, product_ids: ["prod_1"] })
    expect(Object.keys(result).sort()).toEqual(["all", "category_ids", "product_ids"])
  })

  it("keeps keys present in the new scope with their new value", () => {
    expect(replaceScope({ product_ids: ["prod_1"] }, { product_ids: ["prod_2"] })).toEqual({ product_ids: ["prod_2"] })
  })

  it.each([null, undefined, [], "x"])("returns the new scope as is when the stored scope is %p", (current) => {
    expect(replaceScope(current, { all: true })).toEqual({ all: true })
  })
})
