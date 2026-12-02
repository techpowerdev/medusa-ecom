import { describe, expect, it, vi } from "vitest"

import {
  DEFAULT_OPTION_CHIP_LABEL,
  refinementLabel,
} from "@modules/store/components/store-refinements/current-refinements"

// CORE-108 (spec 01 กฎข้อ 169a, AC-239): chip ของ deep link `Default option:Default option value`
// (option ที่ Medusa admin สร้างให้สินค้าที่ไม่มี variant) แสดงข้อความไทยแทนชื่อภายในของ Medusa
vi.mock("@lib/config", () => ({ sdk: {} }))

const THAI = /[฀-๿]/

const optionRefinement = (value: string) => ({
  attribute: "option_values",
  // refinementList ของ option ตั้ง operator "and" (conjunctive) → InstantSearch ให้ type "facet"
  type: "facet" as const,
  value,
  label: value,
})

describe("CORE-108: refinementLabel ของ option_values", () => {
  it("Default option:Default option value → DEFAULT_OPTION_CHIP_LABEL (ไทย ไม่มี Default option)", () => {
    const label = refinementLabel(
      optionRefinement("Default option:Default option value"),
      "thb"
    )
    expect(label).toBe(DEFAULT_OPTION_CHIP_LABEL)
    expect(DEFAULT_OPTION_CHIP_LABEL).toBe("สินค้าที่ไม่มีตัวเลือก")
    expect(label).toMatch(THAI)
    expect(label).not.toContain("Default option")
  })

  it("Default option:แดง → คงรูป <option>: <ค่า>", () => {
    expect(refinementLabel(optionRefinement("Default option:แดง"), "thb")).toBe(
      "Default option: แดง"
    )
  })

  it("ขนาด:M → ขนาด: M", () => {
    expect(refinementLabel(optionRefinement("ขนาด:M"), "thb")).toBe("ขนาด: M")
  })
})
