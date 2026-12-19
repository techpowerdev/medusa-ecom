import { getI18n } from "react-i18next"

import { THAI } from "../../__tests__/i18n-check"
import { withdrawalFeeSchema } from "../affiliate-settings"

// XP-8a (spec 12 กฎ 22, AC-385): ฟอร์มค่าธรรมเนียมถอนตรวจ string ทศนิยม ≤ 2 ตำแหน่ง ใน [0, 500) ก่อนส่ง — ตรงกับ validator ของ API (XP-3b)
describe("withdrawalFeeSchema", () => {
  const errorOf = (withdrawal_fee: string) => {
    const result = withdrawalFeeSchema.safeParse({ withdrawal_fee })
    return result.success ? undefined : result.error.issues.map((i) => i.message)
  }

  afterEach(async () => {
    await getI18n().changeLanguage("en")
  })

  it.each([
    [" 15 ", "15"],
    ["0", "0"],
    ["499.99", "499.99"],
    ["12.5", "12.5"],
  ])("รับ %p → ส่ง %p", (input, sent) => {
    expect(withdrawalFeeSchema.parse({ withdrawal_fee: input })).toEqual({ withdrawal_fee: sent })
  })

  it.each(["500", "500.00", "1000", "0500"])("นอกช่วง %p → error ช่วง", (input) => {
    expect(errorOf(input)).toEqual(["Must be at least 0 and less than 500"])
  })

  // XP-N6 (กฎ 27a, AC-396): ค่าติดลบ (CurrencyInput พิมพ์ "-" ได้) = นอกช่วง ไม่ใช่รูปแบบผิด
  it.each(["-1", "-0.5", "-500"])("ติดลบ %p → error ช่วง", (input) => {
    expect(errorOf(input)).toEqual(["Must be at least 0 and less than 500"])
  })

  it.each(["", "1.234", "-1.234", "abc", "1e2", "15.", ".5", "--1"])("รูปแบบผิด %p → error รูปแบบ", (input) => {
    expect(errorOf(input)).toEqual(["Enter an amount with at most 2 decimal places"])
  })

  it("th: ข้อความ error เป็นไทย", async () => {
    await getI18n().changeLanguage("th")
    expect(errorOf("500")![0]).toMatch(THAI)
    expect(errorOf("1.234")![0]).toMatch(THAI)
  })
})
