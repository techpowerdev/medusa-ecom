// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import type { HttpTypes } from "@medusajs/types"
import { sortOptionValues } from "@lib/util/option-value-order"
import OptionSelect from "@modules/products/components/product-actions/option-select"

// SFUI-N23 (spec 09 กฎ 136 — owner 2026-12-27 "ตามที่แอดมินตั้ง แล้วตามตัวเลข"): ค่าของ option เรียงตาม `rank` ของ product option value
// (admin ลากเรียงได้) ค่าที่ไม่มี rank อยู่หลัง — ถ้าขึ้นต้นด้วยตัวเลขทุกค่าเรียงแบบ natural (500 < 1000 < 2000)
// ตัดสินตาม review #1169: natural เฉพาะเมื่อค่าที่ไม่มี rank ขึ้นต้นด้วยตัวเลขทุกค่า ไม่งั้นคงลำดับที่ API คืน
// เดิม `option.values.map` ตามลำดับที่ Postgres คืน (ไม่การันตี — qa #1166 เห็น 1000, 2000, 500)
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

type V = { id: string; value: string; rank?: number | null }
const v = (value: string, rank?: number | null): V => ({ id: `v_${value}`, value, rank })
const values = (list: V[]) => list.map((x) => x.value)

describe("SFUI-N23 sortOptionValues (AC-744)", () => {
  it("ไม่มี rank → เรียงแบบ natural (ตัวเลขตามค่า ไม่ใช่ string)", () => {
    expect(values(sortOptionValues([v("1000"), v("2000"), v("500")]))).toEqual(["500", "1000", "2000"])
    expect(values(sortOptionValues([v("10 ชิ้น"), v("2 ชิ้น"), v("1 ชิ้น")]))).toEqual(["1 ชิ้น", "2 ชิ้น", "10 ชิ้น"])
  })

  it("มี rank → ตาม rank ก่อน (ชนะตัวเลข) และ rank 0 นับเป็น rank", () => {
    expect(values(sortOptionValues([v("500", 2), v("1000", 0), v("2000", 1)]))).toEqual(["1000", "2000", "500"])
  })

  it("rank null/undefined อยู่หลังค่าที่มี rank แล้วเรียงกันเองแบบ natural", () => {
    expect(values(sortOptionValues([v("1000"), v("500", null), v("3000", 5), v("2000", 0), v("700")]))).toEqual([
      "2000",
      "3000",
      "500",
      "700",
      "1000",
    ])
  })

  it("rank เท่ากัน → คงลำดับที่ API คืน (stable)", () => {
    expect(values(sortOptionValues([v("1000", 1), v("500", 1)]))).toEqual(["1000", "500"])
  })

  // review #1169 (ทาง ก): natural ใช้เฉพาะเมื่อค่าที่ไม่มี rank ขึ้นต้นด้วยตัวเลข "ทุกค่า" — ไม่งั้นคงลำดับที่ API คืน (ไม่เรียงตามตัวอักษร)
  it("ข้อความไม่มี rank (S/M/L/XL) → คงลำดับที่ API คืน ไม่เรียงตามตัวอักษร", () => {
    expect(values(sortOptionValues([v("S"), v("M"), v("L"), v("XL")]))).toEqual(["S", "M", "L", "XL"])
  })

  it("ค่าไทยไม่มี rank → คงลำดับที่ API คืน", () => {
    expect(values(sortOptionValues([v("ขนาดใหญ่"), v("ขนาดเล็ก"), v("ขนาดกลาง")]))).toEqual(["ขนาดใหญ่", "ขนาดเล็ก", "ขนาดกลาง"])
  })

  it("ตัวเลขผสมข้อความ (ไม่ขึ้นต้นด้วยตัวเลขทุกค่า) → คงลำดับที่ API คืน", () => {
    expect(values(sortOptionValues([v("1000"), v("ฟรีไซซ์"), v("500")]))).toEqual(["1000", "ฟรีไซซ์", "500"])
  })

  it("rank บางค่า + ค่าที่เหลือเป็นตัวเลขทุกค่า → rank ก่อน แล้ว natural", () => {
    expect(values(sortOptionValues([v("1000"), v("L", 0), v("500"), v("2000")]))).toEqual(["L", "500", "1000", "2000"])
  })

  it("rank บางค่า + ค่าที่เหลือเป็นข้อความ → rank ก่อน แล้วคงลำดับที่ API คืน", () => {
    expect(values(sortOptionValues([v("S"), v("XL", 0), v("M"), v("L")]))).toEqual(["XL", "S", "M", "L"])
  })

  it("ไม่ mutate array เดิม และรับ null/undefined ได้", () => {
    const input = [v("1000"), v("500")]
    const out = sortOptionValues(input)
    expect(out).not.toBe(input)
    expect(values(input)).toEqual(["1000", "500"])
    expect(sortOptionValues(undefined)).toEqual([])
    expect(sortOptionValues(null)).toEqual([])
  })
})

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const option = (list: V[]) =>
  ({ id: "opt_size", title: "ขนาด", values: list }) as unknown as HttpTypes.StoreProductOption

describe("SFUI-N23 ลำดับปุ่มใน OptionSelect (AC-745)", () => {
  it("OptionSelect (PDP + ฟอร์มซื้อกลุ่ม): ปุ่ม option-button เรียงตามกฎ และไม่ mutate prop", () => {
    const list = [v("1000"), v("2000"), v("500")]
    act(() =>
      root.render(
        <OptionSelect option={option(list)} current="500" updateOption={() => {}} title="ขนาด" name="size" disabled={false} />
      )
    )
    const labels = () => [...container.querySelectorAll("[data-testid='option-button']")].map((el) => el.textContent)
    expect(labels()).toEqual(["500", "1000", "2000"])
    expect(values(list)).toEqual(["1000", "2000", "500"])

    act(() =>
      root.render(
        <OptionSelect
          option={option([v("500", 1), v("1000"), v("2000", 0)])}
          current={undefined}
          updateOption={() => {}}
          title="ขนาด"
          name="size"
          disabled={false}
        />
      )
    )
    expect(labels()).toEqual(["2000", "500", "1000"])
  })

  it("OptionSelect: ข้อความไม่มี rank (S/M/L) → คงลำดับที่ API คืน (review #1169)", () => {
    act(() =>
      root.render(
        <OptionSelect option={option([v("S"), v("M"), v("L")])} current={undefined} updateOption={() => {}} title="ขนาด" name="size" disabled={false} />
      )
    )
    expect([...container.querySelectorAll("[data-testid='option-button']")].map((el) => el.textContent)).toEqual(["S", "M", "L"])
  })
})
