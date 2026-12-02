// AF-30 (spec 05 กฎ 55a, AC-276): product picker กลาง — selection ตามโหมด + ข้อความย้ายไป `ecom-common` `productPicker.*` (ค่าเท่าเดิม)
import resources from "../../i18n"
import { flatten, type Json } from "../../__tests__/i18n-check"
import { pickerSelection } from "../product-picker"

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
  ] as const)("%s %p + %p → %p", (mode, value, next, expected) => {
    expect(pickerSelection(mode, [...value], { ...next })).toEqual(expected)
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
