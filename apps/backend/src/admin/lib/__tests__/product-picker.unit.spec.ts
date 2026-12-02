// AF-30 (spec 05 กฎ 55a, AC-276): product picker กลาง — selection ตามโหมด + ข้อความย้ายไป `ecom-common` `productPicker.*` (ค่าเท่าเดิม)
import resources from "../../i18n"
import { flatten, type Json } from "../../__tests__/i18n-check"
import { pickerSelection, selectedPage, selectedRows, selectSingleProduct, SELECTED_PAGE_SIZE } from "../product-picker"

describe("pickerSelection (กฎ 55a)", () => {
  it.each([
    // single: พฤติกรรม GB-6e เดิม (selectSingleProduct) — id ใหม่แทนตัวเดิม, ยกเลิก = ว่าง
    ["single", [], { a: true }, ["a"]],
    ["single", ["a"], { a: true, b: true }, ["b"]],
    ["single", ["a"], {}, []],
    ["single", ["a"], { a: false }, []],
    // multiple: ทุก id ที่ติ๊ก (รวมที่ติ๊กไว้จากหน้า/การค้นหาอื่น — state ของ DataTable คง key ไว้)
    ["multiple", [], { a: true, b: true }, ["a", "b"]],
    ["multiple", ["a", "b"], { a: true, b: false, c: true }, ["a", "c"]],
    ["multiple", ["a"], {}, []],
    // AF-31 (กฎ 55b): "เลือกทั้งหน้า" ของ DataTable เพิ่ม key ของหน้าปัจจุบันลงใน state เดิม — id ที่เลือกจากหน้าอื่นคงอยู่ (ลำดับเดิมก่อน)
    ["multiple", ["x", "y"], { x: true, y: true, a: true, b: true }, ["x", "y", "a", "b"]],
    // ยกเลิก "เลือกทั้งหน้า" ลบเฉพาะแถวของหน้านั้น
    ["multiple", ["x", "a", "b"], { x: true, a: false, b: false }, ["x"]],
  ] as const)("%s %p + %p → %p", (mode, value, next, expected) => {
    expect(pickerSelection(mode, [...value], { ...next })).toEqual(expected)
  })
})

// GB-6e (AC-50): picker เลือกได้สินค้าเดียว — เลือกตัวใหม่แทนตัวเดิม, ยกเลิกตัวที่เลือก = ไม่มีสินค้า
// AF-31 (nit #733): ย้ายจาก lib/group-buy-form มาอยู่กับ picker กลาง
describe("selectSingleProduct", () => {
  it.each<[string, string | null, Record<string, boolean>, string | null]>([
    ["first pick", null, { prod_a: true }, "prod_a"],
    ["A then B keeps only B", "prod_a", { prod_a: true, prod_b: true }, "prod_b"],
    ["unselect the current one", "prod_a", {}, null],
    ["unselect via false flag", "prod_a", { prod_a: false }, null],
    ["state unchanged keeps the current one", "prod_a", { prod_a: true }, "prod_a"],
  ])("%s", (_, current, next, expected) => {
    expect(selectSingleProduct(current, next)).toBe(expected)
  })
})

// AF-31 (กฎ 55b): รายการ "Selected products" แบ่งหน้าฝั่ง client หน้าละ 10 — ดึงชื่อเฉพาะ id ของหน้าที่แสดง
describe("selectedPage (กฎ 55b)", () => {
  const ids = Array.from({ length: 120 }, (_, i) => `prod_${i + 1}`)

  it("หน้าละ 10", () => {
    expect(SELECTED_PAGE_SIZE).toBe(10)
  })

  it("หน้าแรก / หน้าสุดท้าย (12) ของ 120 id", () => {
    expect(selectedPage(ids, 0)).toEqual({ pageIndex: 0, ids: ids.slice(0, 10) })
    expect(selectedPage(ids, 11)).toEqual({ pageIndex: 11, ids: ids.slice(110, 120) })
  })

  it("ลบแถวสุดท้ายของหน้าสุดท้ายจนหน้าว่าง → ถอยไปหน้าที่ยังมีแถว", () => {
    expect(selectedPage(ids.slice(0, 20), 2)).toEqual({ pageIndex: 1, ids: ids.slice(10, 20) })
  })

  it("ไม่มี id = หน้า 0 ว่าง", () => {
    expect(selectedPage([], 3)).toEqual({ pageIndex: 0, ids: [] })
  })
})

describe("selectedRows (กฎ 55b)", () => {
  const p1 = { id: "prod_1", title: "P1", thumbnail: null }

  it("เรียงตาม id ที่เลือก (ไม่ใช่ลำดับของ response); id ที่ response ไม่มี = deleted", () => {
    expect(selectedRows(["prod_x", "prod_1"], [p1], false)).toEqual([
      { id: "prod_x", state: "deleted" },
      { id: "prod_1", state: "loaded", product: p1 },
    ])
  })

  it("ระหว่างโหลด (ไม่มี data หรือเป็นข้อมูลของหน้าก่อน) ไม่ตัดสินว่าถูกลบ", () => {
    expect(selectedRows(["prod_x"], undefined, false)).toEqual([{ id: "prod_x", state: "pending" }])
    expect(selectedRows(["prod_x", "prod_1"], [p1], true)).toEqual([
      { id: "prod_x", state: "pending" },
      { id: "prod_1", state: "loaded", product: p1 },
    ])
  })
})

describe("i18n ของ picker ย้ายไป ecom-common (AC-276, ADR-031)", () => {
  const common = (lng: "en" | "th") => flatten(resources[lng]["ecom-common"] as Json)
  const groupBuy = (lng: "en" | "th") => flatten(resources[lng]["ecom-group-buy"] as Json)

  // ค่าเดิมของ `ecom-group-buy` `picker.*` ก่อน AF-30 (develop 759da22b) — ต้องเท่าทุกตัวอักษร
  const ORIGINAL: Record<"en" | "th", Record<string, string>> = {
    en: {
      product: "Product *",
      summarySelected: "1 selected. A group buy campaign covers exactly one product (any of its variants).",
      summaryNone: "None selected. A group buy campaign covers exactly one product (any of its variants).",
      search: "Search products by name",
      "columns.product": "Product",
      "columns.status": "Status",
    },
    th: {
      product: "สินค้า *",
      summarySelected: "เลือกแล้ว 1 รายการ แคมเปญซื้อกลุ่มหนึ่งครอบคลุมสินค้าเดียวเท่านั้น (ตัวเลือกใดก็ได้ของสินค้านั้น)",
      summaryNone: "ยังไม่ได้เลือก แคมเปญซื้อกลุ่มหนึ่งครอบคลุมสินค้าเดียวเท่านั้น (ตัวเลือกใดก็ได้ของสินค้านั้น)",
      search: "ค้นหาสินค้าตามชื่อ",
      "columns.product": "สินค้า",
      "columns.status": "สถานะ",
    },
  }

  it.each(["en", "th"] as const)("%s: productPicker.* = ค่าเดิมของ picker.*", (lng) => {
    const values = common(lng)
    for (const [key, value] of Object.entries(ORIGINAL[lng])) {
      expect(values[`productPicker.${key}`]).toBe(value)
    }
  })

  it.each(["en", "th"] as const)("%s: ecom-group-buy ไม่มี picker.* และ productStatus.* แล้ว (ไม่มีผู้ใช้)", (lng) => {
    const keys = Object.keys(groupBuy(lng))
    expect(keys.filter((k) => k.startsWith("picker.") || k.startsWith("productStatus."))).toEqual([])
  })
})

// AF-31 (กฎ 55b, ADR-031): ข้อความใหม่ของโหมด multiple — en ตาม spec ทุกตัวอักษร, th มีครบ
describe("i18n โหมด multiple (AF-31)", () => {
  const common = (lng: "en" | "th") => flatten(resources[lng]["ecom-common"] as Json)
  const THAI = /[\u0E00-\u0E7F]/

  it("en", () => {
    const en = common("en")
    expect(en["productPicker.deleted"]).toBe("Deleted product")
    expect(en["productPicker.multipleCount"]).toBe("{{n}} selected")
    expect(en["productPicker.selectedTitle"]).toBe("Selected products")
    expect(en["productPicker.remove"]).toBe("Remove {{title}}")
  })

  it("th", () => {
    const th = common("th")
    expect(th["productPicker.deleted"]).toBe("สินค้าถูกลบแล้ว")
    for (const key of ["multipleCount", "selectedTitle", "remove"]) {
      expect(th[`productPicker.${key}`]).toMatch(THAI)
    }
    expect(th["productPicker.multipleCount"]).toContain("{{n}}")
    expect(th["productPicker.remove"]).toContain("{{title}}")
  })
})
