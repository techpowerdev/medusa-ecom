import { describe, expect, it } from "vitest"

import { checkoutAddressSchema } from "./checkout-address"
import { toFieldErrors } from "./form-data"

// SFUI-30 (spec 09 กฎ 114b, AC-301 (2)): checkout — shipping_address เบอร์บังคับ (addressSchema), billing_address ของ cart เบอร์ไม่บังคับ
const ADDRESS = {
  first_name: "สมชาย",
  last_name: "ใจดี",
  company: "",
  address_1: "99 ถนนสุขุมวิท",
  address_2: "คลองเตยเหนือ",
  city: "วัฒนา",
  province: "กรุงเทพมหานคร",
  postal_code: "10110",
  phone: "0812345678",
}
const EMAIL = "a@example.com"

const errorsOf = (input: unknown) => {
  const result = checkoutAddressSchema.safeParse(input)
  return result.success ? {} : toFieldErrors(result.error)
}

describe("checkoutAddressSchema: เบอร์โทร (SFUI-30 กฎ 114b)", () => {
  it("shipping_address ครบแต่ phone ว่าง → error ที่ shipping_address.phone", () => {
    expect(errorsOf({ shipping_address: { ...ADDRESS, phone: " " }, same_as_billing: true, email: EMAIL })).toEqual({
      "shipping_address.phone": "กรุณากรอกเบอร์โทรศัพท์",
    })
  })

  it("ไม่ติ๊ก same_as_billing + billing_address ครบแต่ phone ว่าง → ผ่าน", () => {
    expect(
      errorsOf({ shipping_address: ADDRESS, billing_address: { ...ADDRESS, phone: "" }, email: EMAIL })
    ).toEqual({})
  })

  it("digital-only (ไม่มี shipping_address) billing_address.phone ว่าง → ผ่าน", () => {
    expect(errorsOf({ billing_address: { ...ADDRESS, phone: "" }, email: EMAIL })).toEqual({})
    const { phone: _p, ...withoutPhone } = ADDRESS
    expect(errorsOf({ billing_address: withoutPhone, email: EMAIL })).toEqual({})
  })

  it("billing ยังตรวจช่องบังคับอื่นตามเดิม", () => {
    expect(errorsOf({ billing_address: { ...ADDRESS, province: " ", phone: "" }, email: EMAIL })).toEqual({
      "billing_address.province": "กรุณากรอกจังหวัด",
    })
  })
})
