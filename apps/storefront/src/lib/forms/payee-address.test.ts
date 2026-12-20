import { describe, expect, it } from "vitest"

import { toFieldErrors } from "@lib/forms/form-data"

import { EMPTY_PAYEE_ADDRESS, PAYEE_ADDRESS_AREA_ERROR, payeeAddressSchema } from "./payee-address"

// KYC-6a (spec 13 กฎ 4, 15f, 24; AC-432): schema zod/mini ของชุดที่อยู่ — ใช้ทั้ง client (zodResolver) และ server action (ค่าจาก FormData เป็น string)

const picked = {
  address_line: " 99/1 ซอยสุขุมวิท 1 ",
  subdistrict: "พระบรมมหาราชวัง",
  district: "พระนคร",
  province: "กรุงเทพมหานคร",
  postal_code: "10200",
  manual: false,
}

describe("payeeAddressSchema", () => {
  it("เลือกจากรายการครบ → ผ่าน, trim ที่อยู่, manual = false", () => {
    const r = payeeAddressSchema.safeParse(picked)
    expect(r.success).toBe(true)
    expect(r.data).toEqual({ ...picked, address_line: "99/1 ซอยสุขุมวิท 1", manual: false })
  })

  it('ค่าจาก FormData ("true"/"false") แปลงเป็น boolean', () => {
    expect(payeeAddressSchema.safeParse({ ...picked, manual: "false" }).data?.manual).toBe(false)
    expect(payeeAddressSchema.safeParse({ ...picked, manual: "true" }).data?.manual).toBe(true)
  })

  it("ยังไม่ได้เลือก (4 ช่องว่าง) → error เดียวที่ subdistrict (แสดงใต้ช่องค้นหา ไม่ใช่ทีละช่อง)", () => {
    const r = payeeAddressSchema.safeParse({ ...EMPTY_PAYEE_ADDRESS, address_line: "1" })
    expect(r.success).toBe(false)
    expect(toFieldErrors(r.error!)).toEqual({ subdistrict: PAYEE_ADDRESS_AREA_ERROR })
  })

  it("เลือกไม่ครบ (ขาดรหัส) → error เดียวที่ subdistrict", () => {
    const r = payeeAddressSchema.safeParse({ ...picked, postal_code: "" })
    expect(toFieldErrors(r.error!)).toEqual({ subdistrict: PAYEE_ADDRESS_AREA_ERROR })
  })

  it("ที่อยู่ว่าง/เกิน 255 code point → error ที่ address_line", () => {
    expect(toFieldErrors(payeeAddressSchema.safeParse({ ...picked, address_line: "  " }).error!)).toEqual({
      address_line: "กรุณากรอกที่อยู่",
    })
    expect(payeeAddressSchema.safeParse({ ...picked, address_line: "ก".repeat(255) }).success).toBe(true)
    expect(Object.keys(toFieldErrors(payeeAddressSchema.safeParse({ ...picked, address_line: "ก".repeat(256) }).error!))).toEqual([
      "address_line",
    ])
  })

  it("โหมดกรอกเอง: ทุกช่องบังคับแยกช่อง + รหัส 5 หลัก, ผ่านแล้ว manual = true (trim + NFC)", () => {
    const empty = payeeAddressSchema.safeParse({ ...EMPTY_PAYEE_ADDRESS, address_line: "1", manual: true })
    expect(Object.keys(toFieldErrors(empty.error!)).sort()).toEqual(["district", "postal_code", "province", "subdistrict"])
    const badZip = payeeAddressSchema.safeParse({ ...picked, manual: true, postal_code: "1020" })
    expect(Object.keys(toFieldErrors(badZip.error!))).toEqual(["postal_code"])
    const long = payeeAddressSchema.safeParse({ ...picked, manual: true, subdistrict: "ก".repeat(101) })
    expect(Object.keys(toFieldErrors(long.error!))).toEqual(["subdistrict"])
    const ok = payeeAddressSchema.safeParse({ ...picked, manual: "true", subdistrict: " บ้านใหม่ " })
    expect(ok.data).toMatchObject({ subdistrict: "บ้านใหม่", manual: true })
  })
})
