import { getI18n } from "react-i18next"

import { THAI } from "../../__tests__/i18n-check"
import { settingsBody, withdrawalSettingsSchema, type WithdrawalSettingsForm } from "../affiliate-settings"

type Current = { withdrawal_fee: string | null; withdrawal_wht_rate: string | null }

const BOTH_SET: Current = { withdrawal_fee: "15", withdrawal_wht_rate: "3" }
const NONE_SET: Current = { withdrawal_fee: null, withdrawal_wht_rate: null }

/** ข้อความ error ของแต่ละช่อง (ไม่มี = ผ่าน) */
const errorsOf = (values: WithdrawalSettingsForm, current: Current = BOTH_SET) => {
  const result = withdrawalSettingsSchema(current).safeParse(values)
  if (result.success) {
    return {}
  }
  return Object.fromEntries(result.error.issues.map((i) => [i.path.join("."), i.message]))
}

afterEach(async () => {
  await getI18n().changeLanguage("en")
})

// XP-8a (spec 12 กฎ 22, AC-385): ฟอร์มค่าธรรมเนียมถอนตรวจ string ทศนิยม ≤ 2 ตำแหน่ง ใน [0, 500) ก่อนส่ง — ตรงกับ validator ของ API (XP-3b)
describe("withdrawalSettingsSchema — withdrawal_fee", () => {
  const feeError = (withdrawal_fee: string) => errorsOf({ withdrawal_fee, withdrawal_wht_rate: "3" }).withdrawal_fee

  it.each([
    [" 15 ", "15"],
    ["0", "0"],
    ["499.99", "499.99"],
    ["12.5", "12.5"],
  ])("รับ %p → ค่า %p", (input, sent) => {
    expect(withdrawalSettingsSchema(BOTH_SET).parse({ withdrawal_fee: input, withdrawal_wht_rate: "3" })).toEqual({
      withdrawal_fee: sent,
      withdrawal_wht_rate: "3",
    })
  })

  it.each(["500", "500.00", "1000", "0500"])("นอกช่วง %p → error ช่วง", (input) => {
    expect(feeError(input)).toBe("Must be at least 0 and less than 500")
  })

  // XP-N6 (กฎ 27a, AC-396): ค่าติดลบ (CurrencyInput พิมพ์ "-" ได้) = นอกช่วง ไม่ใช่รูปแบบผิด
  it.each(["-1", "-0.5", "-500"])("ติดลบ %p → error ช่วง", (input) => {
    expect(feeError(input)).toBe("Must be at least 0 and less than 500")
  })

  it.each(["1.234", "-1.234"])("ทศนิยมเกิน 2 ตำแหน่ง %p → error รูปแบบทศนิยม", (input) => {
    expect(feeError(input)).toBe("Enter an amount with at most 2 decimal places")
  })

  // XP-N6 D2 (qa #870): ว่าง = ต้องกรอก (เมื่อค่าธรรมเนียมตั้งแล้ว — ล้างค่าไม่ได้), ไม่ใช่ตัวเลข = รูปแบบตัวเลข
  it.each(["", "  "])("ว่าง %p ขณะที่ตั้งค่าแล้ว → error ต้องกรอก", (input) => {
    expect(feeError(input)).toBe("Enter a withdrawal fee")
  })

  it.each(["-", "1.", "15.", ".5", "abc", "1e2", "--1", "0.1k"])("ไม่ใช่ตัวเลข %p → error รูปแบบตัวเลข", (input) => {
    expect(feeError(input)).toBe("Enter a number, e.g. 15 or 15.50")
  })
})

// XP-N20 (spec 12 กฎ 43a, AC-440): อัตราหักภาษี ณ ที่จ่าย string ทศนิยม ≤ 2 ตำแหน่ง ใน [0, 35] — ตรงกับ validator ของ API (XP-N19)
describe("withdrawalSettingsSchema — withdrawal_wht_rate", () => {
  const rateError = (withdrawal_wht_rate: string) => errorsOf({ withdrawal_fee: "15", withdrawal_wht_rate }).withdrawal_wht_rate

  it.each([
    ["3", "3"],
    [" 0 ", "0"],
    ["35", "35"],
    ["35.00", "35.00"],
    ["1.5", "1.5"],
    ["34.99", "34.99"],
  ])("รับ %p → ค่า %p", (input, sent) => {
    expect(withdrawalSettingsSchema(BOTH_SET).parse({ withdrawal_fee: "15", withdrawal_wht_rate: input })).toEqual({
      withdrawal_fee: "15",
      withdrawal_wht_rate: sent,
    })
  })

  it.each(["40", "35.01", "36", "100", "-1", "-0.5"])("นอกช่วง %p → error ช่วง", (input) => {
    expect(rateError(input)).toBe("Must be from 0 to 35")
  })

  it("3.001 → error รูปแบบทศนิยม", () => {
    expect(rateError("3.001")).toBe("Enter a rate with at most 2 decimal places")
  })

  it.each(["abc", "-", "3.", ".5", "1e2", "3%"])("ไม่ใช่ตัวเลข %p → error รูปแบบตัวเลข", (input) => {
    expect(rateError(input)).toBe("Enter a number, e.g. 3 or 1.5")
  })

  it("ว่างขณะที่ตั้งอัตราแล้ว → error ต้องกรอก (ล้างค่าไม่ได้)", () => {
    expect(rateError("")).toBe("Enter a withholding tax rate")
  })
})

// กฎ 43a: สองช่องไม่บังคับ — ช่องที่ยังไม่ตั้งเว้นว่างได้ แต่ต้องกรอกอย่างน้อยหนึ่งช่อง
describe("withdrawalSettingsSchema — ช่องว่าง", () => {
  it("ยังไม่ตั้งทั้งคู่: กรอกเฉพาะค่าธรรมเนียม → ผ่าน (อัตราว่างได้)", () => {
    expect(errorsOf({ withdrawal_fee: "15", withdrawal_wht_rate: "" }, NONE_SET)).toEqual({})
  })

  it("ยังไม่ตั้งทั้งคู่: กรอกเฉพาะอัตรา → ผ่าน (ค่าธรรมเนียมว่างได้)", () => {
    expect(errorsOf({ withdrawal_fee: "", withdrawal_wht_rate: "3" }, NONE_SET)).toEqual({})
  })

  it("ว่างทั้งคู่ → error ต้องกรอกทั้งสองช่อง", () => {
    expect(errorsOf({ withdrawal_fee: "", withdrawal_wht_rate: "" }, NONE_SET)).toEqual({
      withdrawal_fee: "Enter a withdrawal fee",
      withdrawal_wht_rate: "Enter a withholding tax rate",
    })
  })
})

describe("settingsBody", () => {
  it("ส่งเฉพาะช่องที่กรอกและต่างจากค่าปัจจุบัน (ช่องที่ไม่ส่ง = คงค่าเดิม — กฎ 43a)", () => {
    expect(settingsBody({ withdrawal_fee: "20", withdrawal_wht_rate: "3" }, BOTH_SET)).toEqual({ withdrawal_fee: "20" })
    expect(settingsBody({ withdrawal_fee: "15", withdrawal_wht_rate: "5" }, BOTH_SET)).toEqual({ withdrawal_wht_rate: "5" })
    expect(settingsBody({ withdrawal_fee: "15", withdrawal_wht_rate: "" }, { ...NONE_SET, withdrawal_fee: "1" })).toEqual({
      withdrawal_fee: "15",
    })
    expect(settingsBody({ withdrawal_fee: "", withdrawal_wht_rate: "0" }, NONE_SET)).toEqual({ withdrawal_wht_rate: "0" })
  })

  it("ไม่มีช่องที่เปลี่ยน → null (ไม่ส่ง request)", () => {
    expect(settingsBody({ withdrawal_fee: "15", withdrawal_wht_rate: "3" }, BOTH_SET)).toBeNull()
  })
})

describe("th", () => {
  it("ข้อความ error เป็นไทย", async () => {
    await getI18n().changeLanguage("th")
    for (const values of [
      { withdrawal_fee: "500", withdrawal_wht_rate: "40" },
      { withdrawal_fee: "1.234", withdrawal_wht_rate: "3.001" },
      { withdrawal_fee: "-", withdrawal_wht_rate: "abc" },
      { withdrawal_fee: "", withdrawal_wht_rate: "" },
    ]) {
      const errors = errorsOf(values)
      expect(Object.keys(errors)).toEqual(["withdrawal_fee", "withdrawal_wht_rate"])
      for (const message of Object.values(errors)) expect(message).toMatch(THAI)
    }
  })
})
