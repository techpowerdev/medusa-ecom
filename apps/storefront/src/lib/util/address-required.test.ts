import { describe, expect, it } from "vitest"

import { ADDRESS_COUNTRY_CODE, REQUIRED_ADDRESS_FIELDS } from "./address-required"

// SFUI-18c (spec 09 กฎ 55, AC-53; Q-R49-4 owner: ตำบลบังคับกรอก): ตำบล/แขวง (address_2) เป็นช่องบังคับของที่อยู่ทั้ง checkout และหน้าบัญชี
// SFUI-20a (spec 09 กฎ 69, AC-62; owner: จังหวัดบังคับกรอก): province บังคับด้วย; ADDRESS_COUNTRY_CODE สำหรับ SFUI-20b (กฎ 70)
// SFUI-26k (spec 09 กฎ 102a, 106): ช่องว่าง/zero-width → error ใต้ช่องจาก schema (test ที่ lib/forms/address.test.ts) — MISSING_ADDRESS_MESSAGE ถูกลบ
describe("address-required", () => {
  it("REQUIRED_ADDRESS_FIELDS ตรงตามกฎ 69 (มี address_2 และ province)", () => {
    expect(REQUIRED_ADDRESS_FIELDS).toEqual(["first_name", "last_name", "address_1", "address_2", "city", "province", "postal_code"])
  })

  it("ADDRESS_COUNTRY_CODE = th (กฎ 70 — ค่าเดียวของร้าน)", () => {
    expect(ADDRESS_COUNTRY_CODE).toBe("th")
  })
})
