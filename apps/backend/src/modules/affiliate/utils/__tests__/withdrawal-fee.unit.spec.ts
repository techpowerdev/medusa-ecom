import {
  isValidWithdrawalFeeInput,
  readWithdrawalFee,
  WITHDRAWAL_FEE_INVALID_LOG,
} from "../withdrawal-fee"

// spec 12 กฎ 22 (XP-3b): ค่าธรรมเนียมถอนเป็น string ทศนิยม ≤ 2 ตำแหน่ง ใน [0, 500) — เทียบด้วย MathBN
describe("isValidWithdrawalFeeInput (กฎ 22)", () => {
  it.each(["0", "15", "20", "499.99", "0.5", "10.10", "0.00"])("%j → valid", (value) => {
    expect(isValidWithdrawalFeeInput(value)).toBe(true)
  })

  it.each([
    ["500"],
    ["500.00"],
    ["-1"],
    ["1.234"],
    ["abc"],
    [""],
    [" 15"],
    ["1e2"],
    ["15."],
    [".5"],
    ["Infinity"],
    ["NaN"],
    [15],
    [null],
    [undefined],
  ])("%j → invalid", (value) => {
    expect(isValidWithdrawalFeeInput(value)).toBe(false)
  })
})

describe("readWithdrawalFee (กฎ 22)", () => {
  const logger = () => ({ warn: jest.fn() })

  it("ไม่มีแถว / withdrawal_fee = null → null (ยังไม่ตั้ง) ไม่ log", () => {
    const log = logger()
    expect(readWithdrawalFee(undefined, log)).toBeNull()
    expect(readWithdrawalFee(null, log)).toBeNull()
    expect(readWithdrawalFee({ withdrawal_fee: null, raw_withdrawal_fee: null }, log)).toBeNull()
    expect(log.warn).not.toHaveBeenCalled()
  })

  it("ค่าในช่วง → string จาก raw (ไม่ผ่าน float)", () => {
    expect(readWithdrawalFee({ withdrawal_fee: 15, raw_withdrawal_fee: { value: "15", precision: 20 } })).toBe("15")
    expect(readWithdrawalFee({ withdrawal_fee: 499.99, raw_withdrawal_fee: { value: "499.99", precision: 20 } })).toBe(
      "499.99"
    )
    expect(readWithdrawalFee({ withdrawal_fee: 0 })).toBe("0")
  })

  it.each([[900], [500], [-1], [1.234]])("ค่านอกช่วง %p (แก้ DB ตรง) → null + log warn", (value) => {
    const log = logger()
    expect(readWithdrawalFee({ withdrawal_fee: value, raw_withdrawal_fee: { value: String(value), precision: 20 } }, log)).toBeNull()
    expect(log.warn).toHaveBeenCalledTimes(1)
    expect(log.warn.mock.calls[0][0]).toContain(WITHDRAWAL_FEE_INVALID_LOG)
  })
})
