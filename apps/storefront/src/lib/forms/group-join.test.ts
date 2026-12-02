import { describe, expect, it } from "vitest"

import { fieldErrorMessage } from "@lib/util/field-validation"
import { groupJoinActionMessage } from "@lib/util/group-join-error"

import { toFieldErrors } from "./form-data"
import { groupJoinSchema, unitsLimitMessage } from "./group-join"

// SFUI-26l (spec 09 กฎ 107a): schema ของชุดช่องเข้าร่วมกลุ่ม — selection, selection.<i>.quantity, address_id, shipping_option_id
const valid = {
  options: {},
  quantity: 1,
  selection: [{ variant_id: "variant_s", quantity: 2 }],
  address_id: "addr_1",
  shipping_option_id: "so_1",
}

const errorsOf = (max: number | null, values: unknown) => {
  const result = groupJoinSchema(max).safeParse(values)
  return result.success ? {} : toFieldErrors(result.error)
}

const missing = { valid: false, valueMissing: true, typeMismatch: false, patternMismatch: false }
const invalid = { valid: false, valueMissing: false, typeMismatch: false, patternMismatch: false }

describe("groupJoinSchema (กฎ 107a)", () => {
  it("ค่าครบ → ผ่าน", () => {
    expect(groupJoinSchema(3).safeParse(valid).success).toBe(true)
  })

  it("ที่อยู่/วิธีจัดส่งว่าง → ข้อความ กรุณาเลือก<label> ของกฎ 97", () => {
    expect(errorsOf(null, { ...valid, address_id: "", shipping_option_id: "" })).toEqual({
      address_id: fieldErrorMessage(missing, { label: "ที่อยู่จัดส่ง", control: "select" }),
      shipping_option_id: fieldErrorMessage(missing, { label: "วิธีจัดส่ง", control: "select" }),
    })
    expect(errorsOf(null, { ...valid, address_id: "" }).address_id).toBe("กรุณาเลือกที่อยู่จัดส่ง")
  })

  it.each([0, -1, 1.5, 101])("จำนวนต่อแถว %s → จำนวนไม่ถูกต้อง", (quantity) => {
    expect(errorsOf(null, { ...valid, selection: [{ variant_id: "v", quantity }] })).toEqual({
      "selection.0.quantity": fieldErrorMessage(invalid, { label: "จำนวน" }),
    })
  })

  it("จำนวนต่อแถวว่าง (NaN ของช่องตัวเลข) → กรุณากรอกจำนวน", () => {
    expect(errorsOf(null, { ...valid, selection: [{ variant_id: "v", quantity: Number.NaN }] })).toEqual({
      "selection.0.quantity": fieldErrorMessage(missing, { label: "จำนวน" }),
    })
  })

  it("ผลรวมเกินเพดานต่อคน → ข้อความเดิมของ group-units-limit ที่ key selection", () => {
    const selection = [
      { variant_id: "a", quantity: 2 },
      { variant_id: "b", quantity: 2 },
    ]
    expect(errorsOf(3, { ...valid, selection })).toEqual({ selection: unitsLimitMessage(3, 4) })
    expect(unitsLimitMessage(3, 4)).toBe("เลือกได้สูงสุด 3 ชิ้นต่อคน (เลือกแล้ว 4 ชิ้น)")
    expect(errorsOf(null, { ...valid, selection })).toEqual({})
    expect(errorsOf(4, { ...valid, selection })).toEqual({})
  })

  it("ไม่มีรายการ → ข้อความ cart ว่างเดิม", () => {
    expect(errorsOf(3, { ...valid, selection: [] })).toEqual({ selection: groupJoinActionMessage("empty_cart") })
  })

  it("ข้อความทุกตัวเป็นไทย ไม่มี *", () => {
    const messages = Object.values({
      ...errorsOf(3, { ...valid, address_id: "", shipping_option_id: "", selection: [{ variant_id: "v", quantity: 0 }] }),
      ...errorsOf(3, { ...valid, selection: [] }),
    })
    expect(messages.length).toBe(4)
    for (const m of messages) {
      expect(m).toMatch(/[฀-๿]/)
      expect(m).not.toContain("*")
    }
  })
})
