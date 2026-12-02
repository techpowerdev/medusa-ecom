import { describe, expect, it } from "vitest"
import * as z from "zod/mini"

import { REQUIRED_ADDRESS_FIELDS } from "@lib/util/address-required"
import { fieldErrorMessage } from "@lib/util/field-validation"

import { ADDRESS_LABELS, addressSchema } from "./address"
import { toFieldErrors } from "./form-data"

// SFUI-26d (spec 09 กฎ 94, 96–97; ADR-043 D3): schema ที่อยู่ตัวเดียว ใช้ทั้งฟอร์มบัญชี (client + server action) และ checkout (ซ้อนใต้ prefix)
// อักขระมองไม่เห็นเขียนเป็น escape `\uXXXX` (บทเรียน CORE-58)
const THAI = /[฀-๿]/
const VALUE_MISSING = { valid: false, valueMissing: true, typeMismatch: false, patternMismatch: false }

const VALID = {
  first_name: "สมชาย",
  last_name: "ใจดี",
  company: "",
  address_1: "99 ถนนสุขุมวิท",
  address_2: "คลองเตยเหนือ",
  city: "วัฒนา",
  province: "กรุงเทพมหานคร",
  postal_code: "10110",
  phone: "",
}

const errorsOf = (input: unknown) => {
  const result = addressSchema.safeParse(input)
  return result.success ? {} : toFieldErrors(result.error)
}

describe("addressSchema (กฎ 96c — ช่องบังคับเดิม CORE-52/CORE-63, ตำบล SFUI-18c, จังหวัด SFUI-20a)", () => {
  it("ค่าที่อยู่ครบผ่าน; ช่องไม่บังคับ (บริษัท, เบอร์โทร) ว่างหรือไม่มี key ก็ผ่าน", () => {
    expect(addressSchema.safeParse(VALID).success).toBe(true)
    const { company: _c, phone: _p, ...withoutOptional } = VALID
    expect(addressSchema.safeParse(withoutOptional).success).toBe(true)
  })

  it("ช่องบังคับของ schema = REQUIRED_ADDRESS_FIELDS ชุดเดียวกับ server เดิม (ไม่มีกฎใหม่)", () => {
    const empty = Object.fromEntries(Object.keys(VALID).map((key) => [key, ""]))
    expect(Object.keys(errorsOf(empty)).sort()).toEqual([...REQUIRED_ADDRESS_FIELDS].sort())
  })

  it.each(REQUIRED_ADDRESS_FIELDS)("%s = white space/zero-width ล้วน → กรุณากรอก<label> = fieldErrorMessage ของช่อง", (field) => {
    for (const blank of ["", "   ", "\u200B", " \u200B\u2060\uFEFF "]) {
      const message = errorsOf({ ...VALID, [field]: blank })[field]
      expect(message).toBe(fieldErrorMessage(VALUE_MISSING, { label: ADDRESS_LABELS[field], control: "input" }))
      expect(message).toMatch(THAI)
      expect(message).not.toContain("*")
    }
  })

  it("ไม่มี key ของช่องบังคับ (FormData ไม่ส่งช่องนั้น) → ข้อความเดียวกับช่องว่าง", () => {
    const { province: _p, ...withoutProvince } = VALID
    expect(errorsOf(withoutProvince)).toEqual({ province: "กรุณากรอกจังหวัด" })
  })

  it("อักขระมองไม่เห็นหัว/ท้ายของค่าจริงยังผ่าน (server ตัดก่อนบันทึกตามเดิม)", () => {
    expect(addressSchema.safeParse({ ...VALID, city: "\u200Bวัฒนา " }).success).toBe(true)
  })

  it("label ตรงกับ label ของช่องใน UI (ฟอร์มที่อยู่ทุกฟอร์มใช้ชุดเดียวกัน)", () => {
    expect(ADDRESS_LABELS).toEqual({
      first_name: "ชื่อ",
      last_name: "นามสกุล",
      company: "บริษัท",
      address_1: "บ้านเลขที่ หมู่ ซอย ถนน",
      address_2: "ตำบล/แขวง",
      city: "เขต/อำเภอ",
      province: "จังหวัด",
      postal_code: "รหัสไปรษณีย์",
      phone: "เบอร์โทรศัพท์",
    })
  })

  it("checkout: ซ้อนใต้ prefix (`shipping_address`) → key ของ fieldErrors = name ของช่องใน FormData", () => {
    const checkout = z.object({ shipping_address: addressSchema })
    const result = checkout.safeParse({ shipping_address: { ...VALID, address_2: " \u200B" } })
    expect(result.success).toBe(false)
    expect(toFieldErrors(result.error!)).toEqual({ "shipping_address.address_2": "กรุณากรอกตำบล/แขวง" })
  })
})
