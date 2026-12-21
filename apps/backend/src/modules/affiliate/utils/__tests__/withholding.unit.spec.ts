import { readFileSync } from "fs"
import path from "path"
import {
  computeWithholding,
  isValidWhtRateInput,
  readWhtRate,
  toWhtPayee,
  WHT_RATE_INVALID_LOG,
} from "../withholding"

// spec 12 กฎ 43 (XP-N19, AC-439): ภาษีหัก ณ ที่จ่าย = ปัดลงเป็นสตางค์(amount × rate ÷ 100) ด้วย MathBN
describe("computeWithholding (กฎ 43b)", () => {
  it.each([
    ["1000", "3", "30"],
    ["333.33", "3", "9.99"], // 9.9999 → ปัดลง
    ["100.10", "3", "3"], // 3.003 → ปัดลง
    ["1000", "0", "0"],
    ["500", "35", "175"],
    ["0.01", "35", "0"],
    ["1000", "1.5", "15"],
    ["999.99", "2.75", "27.49"], // 27.4997…
  ])("amount %j × rate %j → %j", (amount, rate, expected) => {
    expect(computeWithholding(amount, rate)).toBe(expected)
  })

  it("ไม่มี Number/parseFloat ในไฟล์ (เงินคำนวณด้วย MathBN เท่านั้น)", () => {
    const source = readFileSync(path.resolve(__dirname, "../withholding.ts"), "utf8")
    expect(source).not.toMatch(/\bNumber\b/)
    expect(source).not.toMatch(/\bparseFloat\b/)
  })
})

describe("isValidWhtRateInput (กฎ 43a)", () => {
  it.each(["0", "3", "35", "35.00", "1.5", "0.01"])("%j → valid", (value) => {
    expect(isValidWhtRateInput(value)).toBe(true)
  })

  it.each([["35.01"], ["-1"], ["3.001"], ["abc"], [""], ["1e1"], [" 3"], ["3."], [3], [null], [undefined]])(
    "%j → invalid",
    (value) => {
      expect(isValidWhtRateInput(value)).toBe(false)
    }
  )
})

describe("readWhtRate (กฎ 43a)", () => {
  const logger = () => ({ warn: jest.fn() })

  it("ไม่มีแถว / null → null (ยังไม่ตั้ง) ไม่ log", () => {
    const log = logger()
    expect(readWhtRate(undefined, log)).toBeNull()
    expect(readWhtRate({ withdrawal_wht_rate: null, raw_withdrawal_wht_rate: null }, log)).toBeNull()
    expect(log.warn).not.toHaveBeenCalled()
  })

  it("ค่าในช่วง → string จาก raw", () => {
    expect(readWhtRate({ withdrawal_wht_rate: 3, raw_withdrawal_wht_rate: { value: "3", precision: 20 } })).toBe("3")
    expect(readWhtRate({ withdrawal_wht_rate: 0 })).toBe("0")
  })

  it.each([["40"], ["-1"], ["1.234"]])("ค่านอกช่วง %j (แก้ DB ตรง) → null + log warn", (value) => {
    const log = logger()
    expect(readWhtRate({ raw_withdrawal_wht_rate: { value, precision: 20 } }, log)).toBeNull()
    expect(log.warn).toHaveBeenCalledTimes(1)
    expect(log.warn.mock.calls[0][0]).toContain(WHT_RATE_INVALID_LOG)
  })
})

describe("toWhtPayee (กฎ 43e)", () => {
  it("เลือกเฉพาะชื่อ เลขผู้เสียภาษี และที่อยู่ — ไม่มีบัญชี/เบอร์/อีเมล", () => {
    const profile = {
      first_name: "ทดสอบ",
      last_name: "ระบบ",
      tax_id: "1101700230708",
      address_line: "1 ถนน",
      subdistrict: "แขวง",
      district: "เขต",
      province: "จังหวัด",
      postal_code: "10200",
      phone: "0812345678",
      contact_email: "a@example.com",
      bank_account_number: "1234567890",
    }
    expect(toWhtPayee(profile)).toEqual({
      first_name: "ทดสอบ",
      last_name: "ระบบ",
      tax_id: "1101700230708",
      address_line: "1 ถนน",
      subdistrict: "แขวง",
      district: "เขต",
      province: "จังหวัด",
      postal_code: "10200",
    })
  })
})
