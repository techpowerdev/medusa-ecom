import { describe, expect, it } from "vitest"

import { REQUIRED_ADDRESS_FIELDS } from "@lib/util/address-required"
import { fieldErrorMessage } from "@lib/util/field-validation"

import { ADDRESS_LABELS } from "./address"
import { toFieldErrors } from "./form-data"
import { billingAddressSchema } from "./profile-billing-address"

// SFUI-26e (spec 09 กฎ 94, 96–97): ที่อยู่ใบเสร็จของโปรไฟล์ = addressSchema + เบอร์โทรบังคับ (ช่อง billing-phone-input มี `required` ตั้งแต่รอบ 48)
// อักขระมองไม่เห็นเขียนเป็น escape `\uXXXX` (บทเรียน CORE-58)
const VALUE_MISSING = { valid: false, valueMissing: true, typeMismatch: false, patternMismatch: false }

const VALID = {
  first_name: "สมหญิง",
  last_name: "รักดี",
  company: "",
  address_1: "99 ถนนสุขุมวิท",
  address_2: "คลองเตยเหนือ",
  city: "วัฒนา",
  province: "กรุงเทพมหานคร",
  postal_code: "10110",
  phone: "0812345678",
}

const errorsOf = (input: unknown) => {
  const result = billingAddressSchema.safeParse(input)
  return result.success ? {} : toFieldErrors(result.error)
}

describe("billingAddressSchema (SFUI-26e)", () => {
  it("ค่าครบผ่าน; บริษัทว่างได้", () => {
    expect(billingAddressSchema.safeParse(VALID).success).toBe(true)
  })

  it("ช่องบังคับ = REQUIRED_ADDRESS_FIELDS + phone (เท่า attribute required ของฟอร์มเดิม)", () => {
    const empty = Object.fromEntries(Object.keys(VALID).map((key) => [key, ""]))
    expect(Object.keys(errorsOf(empty)).sort()).toEqual([...REQUIRED_ADDRESS_FIELDS, "phone"].sort())
  })

  it.each(["", "   ", "\u200b", " \u200b\u2060\ufeff "])("phone = %j → กรุณากรอกเบอร์โทรศัพท์ = fieldErrorMessage ของช่อง", (blank) => {
    expect(errorsOf({ ...VALID, phone: blank })).toEqual({
      phone: fieldErrorMessage(VALUE_MISSING, { label: ADDRESS_LABELS.phone, control: "input" }),
    })
  })

  it("province ช่องว่างล้วน → กรุณากรอกจังหวัด (ข้อความเดียวกับ addressSchema)", () => {
    expect(errorsOf({ ...VALID, province: "  " })).toEqual({ province: "กรุณากรอกจังหวัด" })
  })
})
