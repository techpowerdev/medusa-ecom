// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { HttpTypes } from "@medusajs/types"
import OptionSelect from "@modules/products/components/product-actions/option-select"

// SFUI-N24 (spec 09 กฎ 137, AC-748–749 — qa #1169 D2): id ของ radio ในปุ่มค่า option ต้องไม่ซ้ำกันเสมอ
// เดิมสร้าง id จากข้อความของค่าแล้วแทนอักขระที่ไม่ใช่ A-Za-z0-9_- ด้วย "-" → ค่าไทยล้วนที่ยาวเท่ากัน ("แดง"/"ฟ้า")
// ได้ id เดียวกัน label (htmlFor) ทุกปุ่มชี้ radio ตัวแรก → กด "ฟ้า" แล้วได้ "แดง"
// render OptionSelect ของจริง (native radio + label — ไม่ mock) แล้วคลิก label แบบที่ผู้ใช้กด
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const option = (values: string[]) =>
  ({
    id: "opt_color",
    title: "สี",
    values: values.map((value, i) => ({ id: `optval_${i}`, value })),
  }) as unknown as HttpTypes.StoreProductOption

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

const radios = () => [...container.querySelectorAll<HTMLInputElement>("input[type='radio']")]
const labels = () => [...container.querySelectorAll<HTMLLabelElement>("[data-testid='option-button']")]

describe("SFUI-N24 id ของปุ่มค่า option ไม่ซ้ำ (AC-748–749)", () => {
  it("AC-748 ค่าไทยยาวเท่ากัน (แดง/ฟ้า) → id ไม่ซ้ำ, label ชี้ radio ของตัวเอง และคลิกฟ้าได้ฟ้า", () => {
    const updateOption = vi.fn()
    act(() =>
      root.render(
        <OptionSelect
          option={option(["แดง", "ฟ้า"])}
          current="แดง"
          updateOption={updateOption}
          title="สี"
          name="options[opt_color]"
          disabled={false}
        />
      )
    )
    const ids = radios().map((r) => r.id)
    expect(ids.every(Boolean), "radio ทุกตัวมี id").toBe(true)
    expect(new Set(ids).size, `id ไม่ซ้ำ: ${ids.join(", ")}`).toBe(2)
    expect(labels().map((l) => (l.control as HTMLInputElement | null)?.value)).toEqual(["แดง", "ฟ้า"])

    act(() => labels()[1].click())
    expect(updateOption).toHaveBeenCalledTimes(1)
    expect(updateOption).toHaveBeenCalledWith("opt_color", "ฟ้า")
  })

  it("AC-749 OptionSelect สองชุดชื่อเดียวกันในหน้าเดียว (เช่น PDP + แถบมือถือ) → id ไม่ชนกันข้ามชุด", () => {
    act(() =>
      root.render(
        <>
          <OptionSelect option={option(["แดง", "ฟ้า"])} current={undefined} updateOption={() => {}} title="สี" name="x" disabled={false} />
          <OptionSelect option={option(["แดง", "ฟ้า"])} current={undefined} updateOption={() => {}} title="สี" name="x" disabled={false} />
        </>
      )
    )
    const ids = radios().map((r) => r.id)
    expect(new Set(ids).size, `id ไม่ซ้ำ: ${ids.join(", ")}`).toBe(4)
    labels().forEach((l, i) => expect(l.control, `label ${i} ชี้ radio ในปุ่มเดียวกัน`).toBe(radios()[i]))
  })
})
