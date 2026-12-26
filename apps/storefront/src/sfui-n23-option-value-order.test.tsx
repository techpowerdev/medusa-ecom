// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { HttpTypes } from "@medusajs/types"
import { sortOptionValues } from "@lib/util/option-value-order"
import OptionSelect from "@modules/products/components/product-actions/option-select"
import OptionsPicker from "@modules/store/components/refinement-list/options-picker"

// SFUI-N23 (spec 09 กฎ 136 — owner 2026-12-27 "ตามที่แอดมินตั้ง แล้วตามตัวเลข"): ค่าของ option เรียงตาม `rank` ของ product option value
// (admin ลากเรียงได้ — dashboard เรียงด้วย `rank ?? MAX` เหมือนกัน) ค่าที่ไม่มี rank อยู่หลังและเรียงกันเองแบบ natural (500 < 1000 < 2000)
// เดิม `option.values.map` ตามลำดับที่ Postgres คืน (ไม่การันตี — qa #1166 เห็น 1000, 2000, 500)
const fetchMock = vi.hoisted(() => vi.fn())
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: fetchMock } } }))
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

  it("rank เท่ากัน → natural", () => {
    expect(values(sortOptionValues([v("1000", 1), v("500", 1)]))).toEqual(["500", "1000"])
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
  fetchMock.mockReset()
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const option = (list: V[]) =>
  ({ id: "opt_size", title: "ขนาด", values: list }) as unknown as HttpTypes.StoreProductOption

describe("SFUI-N23 ลำดับปุ่มใน OptionSelect / OptionsPicker (AC-745)", () => {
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

  it("OptionsPicker (ตัวกรองหน้า /store): ค่าในแต่ละ option เรียงตามกฎเดียวกัน", async () => {
    fetchMock.mockResolvedValue({ product_options: [option([v("1000"), v("2000"), v("500", 0), v("700")])] })
    await act(async () => {
      root.render(<OptionsPicker selectedValueIds={[]} setOptionValueIds={() => {}} />)
    })
    const items = [...container.querySelectorAll("[data-slot='toggle-group-item']")].map((el) => el.textContent?.trim())
    expect(items).toEqual(["500", "700", "1000", "2000"])
  })
})
