import { describe, expect, it, vi } from "vitest"

import { groupItems } from "@modules/store/components/store-refinements/option-refinements"

// SFUI-N25 (spec 09 กฎ 139, AC-756–757) — owner 2026-12-27 "เรียงตัวเลขอย่างเดียว": ค่าใน facet ของ /store ต่อกลุ่ม
// ขึ้นต้นด้วยตัวเลขทุกค่า → เรียงเลข; ไม่งั้นคงลำดับฐาน (name:asc จาก useRefinementList) — ไม่ใช้ rank
vi.mock("@lib/config", () => ({ sdk: {} }))

const facet = (label: string, count = 1, isRefined = false) => ({
  label,
  value: label,
  count,
  isRefined,
  highlighted: label,
})

// ลำดับฐานแบบ name:asc (string) ที่ useRefinementList ส่งมา
const labelsOf = (labels: string[]) =>
  groupItems(labels.map((label) => facet(label))).map((group) => ({
    title: group.title,
    labels: group.values.map((v) => v.label),
  }))

describe("SFUI-N25: groupItems เรียงค่าตัวเลขของ facet ตามเลข", () => {
  it("AC-756 1000, 2000, 500 → 500, 1000, 2000", () => {
    expect(labelsOf(["ความจุ:1000", "ความจุ:2000", "ความจุ:500"])).toEqual([
      { title: "ความจุ", labels: ["500", "1000", "2000"] },
    ])
  })

  it("AC-756 ค่าตัวเลขตามด้วยหน่วย (10 ชิ้น, 2 ชิ้น) → 2 ชิ้น, 10 ชิ้น", () => {
    expect(labelsOf(["แพ็ก:10 ชิ้น", "แพ็ก:2 ชิ้น"])).toEqual([
      { title: "แพ็ก", labels: ["2 ชิ้น", "10 ชิ้น"] },
    ])
  })

  it("AC-756 ค่าข้อความ L, M, S คงลำดับฐาน", () => {
    expect(labelsOf(["ขนาด:L", "ขนาด:M", "ขนาด:S"])).toEqual([
      { title: "ขนาด", labels: ["L", "M", "S"] },
    ])
  })

  it("AC-756 ค่าผสมตัวเลขกับข้อความ คงลำดับฐาน", () => {
    expect(labelsOf(["ขนาด:1000", "ขนาด:500", "ขนาด:Free"])).toEqual([
      { title: "ขนาด", labels: ["1000", "500", "Free"] },
    ])
  })

  it("AC-757 หลายกลุ่มเรียงแยกกัน และลำดับกลุ่มคงเดิม", () => {
    expect(
      labelsOf([
        "ขนาด:L",
        "ขนาด:S",
        "ความจุ:1000",
        "ความจุ:250",
        "สี:แดง",
        "สี:ฟ้า",
      ])
    ).toEqual([
      { title: "ขนาด", labels: ["L", "S"] },
      { title: "ความจุ", labels: ["250", "1000"] },
      { title: "สี", labels: ["แดง", "ฟ้า"] },
    ])
  })

  it("AC-757 count / isRefined / value ติดไปกับค่าของตัวเองหลังเรียง", () => {
    const groups = groupItems([
      facet("ความจุ:1000", 7, true),
      facet("ความจุ:2000", 3, false),
      facet("ความจุ:500", 1, true),
    ])
    expect(groups[0].values).toEqual([
      { label: "500", value: "ความจุ:500", count: 1, isRefined: true },
      { label: "1000", value: "ความจุ:1000", count: 7, isRefined: true },
      { label: "2000", value: "ความจุ:2000", count: 3, isRefined: false },
    ])
  })
})
