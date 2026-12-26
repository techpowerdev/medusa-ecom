import { describe, expect, it } from "vitest"

import { sortOptionValues } from "@lib/util/option-value-order"

// SFUI-N26 (spec 09 กฎ 138a, AC-752 — review #1169): ค่าที่ไม่มี rank ซึ่งขึ้นต้นด้วยตัวเลขทุกค่า เรียงตาม "ค่าตัวเลขจริง" ของส่วนตัวเลขนำหน้า
// (เลขอารบิก/เลขไทย ๐–๙ และทศนิยม) แล้วจึงใช้ collator natural ตัดสินรอง — เดิม `Intl.Collator({ numeric: true })` เทียบทีละช่วงตัวเลข
// จึงได้ 1, 1.5, 1.25 (ส่วนหลังจุด 5 < 25)
type V = { id: string; value: string; rank?: number | null }
const v = (value: string, rank?: number | null): V => ({ id: `v_${value}`, value, rank })
const values = (list: V[]) => list.map((x) => x.value)

describe("SFUI-N26 sortOptionValues ทศนิยม/เลขไทย (AC-752)", () => {
  it("ทศนิยม → ตามค่าตัวเลข (1, 1.25, 1.5 ไม่ใช่ 1, 1.5, 1.25)", () => {
    expect(values(sortOptionValues([v("1.5"), v("1"), v("1.25")]))).toEqual(["1", "1.25", "1.5"])
    expect(values(sortOptionValues([v("10"), v("2.75"), v("0.5")]))).toEqual(["0.5", "2.75", "10"])
  })

  it("ทศนิยมตามด้วยหน่วย → ตามค่าตัวเลขของส่วนนำหน้า", () => {
    expect(values(sortOptionValues([v("1.5 ลิตร"), v("1.25 ลิตร"), v("10 ลิตร"), v("2 ลิตร")]))).toEqual([
      "1.25 ลิตร",
      "1.5 ลิตร",
      "2 ลิตร",
      "10 ลิตร",
    ])
  })

  it("เลขไทย (รวมทศนิยม) และปนกับเลขอารบิก → ตามค่าตัวเลข", () => {
    expect(values(sortOptionValues([v("๑๐"), v("๑.๕"), v("๒"), v("๑.๒๕")]))).toEqual(["๑.๒๕", "๑.๕", "๒", "๑๐"])
    expect(values(sortOptionValues([v("10 ชิ้น"), v("๒ ชิ้น"), v("1.5 ชิ้น")]))).toEqual(["1.5 ชิ้น", "๒ ชิ้น", "10 ชิ้น"])
  })

  it("ค่าตัวเลขเท่ากัน → collator natural ตัดสินรอง", () => {
    expect(values(sortOptionValues([v("2 แพ็ก"), v("2 กล่อง"), v("1 แพ็ก")]))).toEqual(["1 แพ็ก", "2 กล่อง", "2 แพ็ก"])
  })

  it("กติกาอื่นของกฎ 136b คงเดิม: rank ก่อน, ข้อความไม่มี rank คงลำดับ API", () => {
    expect(values(sortOptionValues([v("1.5"), v("1.25"), v("9", 0)]))).toEqual(["9", "1.25", "1.5"])
    expect(values(sortOptionValues([v("1.5"), v("ฟรีไซซ์"), v("1.25")]))).toEqual(["1.5", "ฟรีไซซ์", "1.25"])
  })
})
