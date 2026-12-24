import { fixedMethodCurrency, fixedShippingCurrency } from "../promotion-fixed-tax-inclusive"

// CORE-N18 (spec 01 กฎข้อ 198a): ค่าผลของ application_method = field ต่อ field (body ก่อน ค่าเดิมของ promotion รอง)
describe("fixedMethodCurrency", () => {
  const existing = { type: "fixed", target_type: "items", currency_code: "thb" }

  it("create: fixed items/order ที่มีสกุล → คืนสกุล", () => {
    expect(fixedMethodCurrency({ type: "fixed", target_type: "items", currency_code: "thb" })).toBe("thb")
    expect(fixedMethodCurrency({ type: "fixed", target_type: "order", currency_code: "thb" })).toBe("thb")
  })

  it("percentage, shipping_methods, ไม่มีสกุล → undefined", () => {
    expect(fixedMethodCurrency({ type: "percentage", target_type: "items", currency_code: "thb" })).toBeUndefined()
    expect(fixedMethodCurrency({ type: "fixed", target_type: "shipping_methods", currency_code: "thb" })).toBeUndefined()
    expect(fixedMethodCurrency({ type: "fixed", target_type: "items" })).toBeUndefined()
    expect(fixedMethodCurrency({ type: "fixed", target_type: "items", currency_code: null })).toBeUndefined()
    expect(fixedMethodCurrency(undefined)).toBeUndefined()
  })

  it("update: key ที่ body ไม่ส่งใช้ค่าเดิม (รูปฟอร์มแก้ของ dashboard)", () => {
    expect(fixedMethodCurrency(undefined, existing)).toBe("thb")
    const editForm = { value: 100, type: "fixed", allocation: "each", max_quantity: 1 }
    expect(fixedMethodCurrency(editForm, existing)).toBe("thb")
    expect(fixedMethodCurrency({ type: "fixed" }, { type: "percentage", target_type: "items", currency_code: null })).toBeUndefined()
  })

  it("update: key ที่ body ส่งชนะค่าเดิม (รวม null)", () => {
    expect(fixedMethodCurrency({ type: "percentage" }, existing)).toBeUndefined()
    expect(fixedMethodCurrency({ target_type: "shipping_methods" }, existing)).toBeUndefined()
    expect(fixedMethodCurrency({ currency_code: null }, existing)).toBeUndefined()
    expect(fixedMethodCurrency({ currency_code: "usd" }, existing)).toBe("usd")
  })
})

// CORE-N25 (spec 01 กฎข้อ 205b): ส่วนลดค่าส่ง fixed — ค่าผล field ต่อ field แบบเดียวกับกฎข้อ 198a
describe("fixedShippingCurrency", () => {
  const existing = { type: "fixed", target_type: "shipping_methods", currency_code: "thb" }

  it("create: fixed shipping_methods ที่มีสกุล → คืนสกุล (ตัวเล็ก)", () => {
    expect(fixedShippingCurrency({ type: "fixed", target_type: "shipping_methods", currency_code: "THB" })).toBe("thb")
  })

  it("percentage, items/order, ไม่มีสกุล → undefined", () => {
    expect(fixedShippingCurrency({ type: "percentage", target_type: "shipping_methods", currency_code: "thb" })).toBeUndefined()
    expect(fixedShippingCurrency({ type: "fixed", target_type: "items", currency_code: "thb" })).toBeUndefined()
    expect(fixedShippingCurrency({ type: "fixed", target_type: "order", currency_code: "thb" })).toBeUndefined()
    expect(fixedShippingCurrency({ type: "fixed", target_type: "shipping_methods" })).toBeUndefined()
    expect(fixedShippingCurrency(undefined)).toBeUndefined()
  })

  it("update: รูปฟอร์มแก้ของ dashboard (ไม่มี target_type/currency_code) ใช้ค่าเดิม", () => {
    const editForm = { value: 5, type: "fixed", allocation: "each", max_quantity: 1 }
    expect(fixedShippingCurrency(editForm, existing)).toBe("thb")
    expect(fixedShippingCurrency(undefined, existing)).toBe("thb")
    expect(fixedShippingCurrency({ type: "percentage" }, existing)).toBeUndefined()
    expect(fixedShippingCurrency({ target_type: "items" }, existing)).toBeUndefined()
  })
})
