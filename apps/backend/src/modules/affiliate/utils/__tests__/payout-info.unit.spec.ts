import {
  isThaiNationalId,
  isXenditPayoutReady,
  maskPayoutDestination,
  PAYOUT_ACCOUNT_NAME_MAX,
} from "../payout-info"

const bank = { bank_name: "กสิกรไทย", account_name: "Ann A.", account_number: "1234567890", bank_code: "TH_KBANK" }

// spec 12 กฎ 7 (Q-XP-5 = ก): payout_info พร้อมโอนผ่าน Xendit — AC-376 unit ครบทุกแขนง
describe("isThaiNationalId", () => {
  it.each(["1101700230708", "3101500123459", "1234567890121"])("accepts a valid check digit (#%#)", (id) => {
    expect(isThaiNationalId(id)).toBe(true)
  })

  it.each([
    ["check digit ผิด", "1234567890122"],
    ["12 หลัก", "123456789012"],
    ["14 หลัก", "12345678901210"],
    ["มีตัวอักษร", "12345678901a1"],
    ["ว่าง", ""],
  ])("rejects %s", (_, id) => {
    expect(isThaiNationalId(id)).toBe(false)
  })
})

describe("isXenditPayoutReady", () => {
  it.each([
    ["bank ไม่ระบุ account_type + bank_code ในรายการ", bank],
    ["bank ระบุ BANK_ACCOUNT", { ...bank, account_type: "BANK_ACCOUNT" }],
    ["bank 12 หลัก", { ...bank, account_number: "123456789012" }],
    ["MOBILE_NO 0 + 9 หลัก", { bank_name: "PromptPay", account_name: "Ann", account_type: "MOBILE_NO", account_number: "0812345678" }],
    ["NATIONAL_ID check digit ถูก", { bank_name: "PromptPay", account_name: "Ann", account_type: "NATIONAL_ID", account_number: "1101700230708" }],
    ["account_name ยาว 255", { ...bank, account_name: "ก".repeat(PAYOUT_ACCOUNT_NAME_MAX) }],
  ])("true: %s", (_, info) => {
    expect(isXenditPayoutReady(info)).toBe(true)
  })

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["ไม่ใช่ object", "x"],
    ["แถวเดิมไม่มี bank_code", { bank_name: "K", account_name: "Ann", account_number: "1234567890" }],
    ["bank_code นอกรายการ", { ...bank, bank_code: "TH_NOPE" }],
    ["bank 9 หลัก", { ...bank, account_number: "123456789" }],
    ["bank 13 หลัก", { ...bank, account_number: "1234567890123" }],
    ["account_name ว่าง", { ...bank, account_name: "  " }],
    ["account_name ไม่มี", { ...bank, account_name: undefined }],
    ["account_name ยาวเกิน 255", { ...bank, account_name: "ก".repeat(PAYOUT_ACCOUNT_NAME_MAX + 1) }],
    ["account_type ไม่รู้จัก", { ...bank, account_type: "EWALLET" }],
    ["MOBILE_NO ไม่ขึ้นต้น 0", { account_name: "Ann", account_type: "MOBILE_NO", account_number: "812345678" }],
    ["MOBILE_NO 11 หลัก", { account_name: "Ann", account_type: "MOBILE_NO", account_number: "08123456789" }],
    ["MOBILE_NO มี bank_code", { account_name: "Ann", account_type: "MOBILE_NO", account_number: "0812345678", bank_code: "TH_KBANK" }],
    ["NATIONAL_ID check digit ผิด", { account_name: "Ann", account_type: "NATIONAL_ID", account_number: "1234567890122" }],
    ["NATIONAL_ID 12 หลัก", { account_name: "Ann", account_type: "NATIONAL_ID", account_number: "123456789012" }],
    ["NATIONAL_ID มี bank_code", { account_name: "Ann", account_type: "NATIONAL_ID", account_number: "1101700230708", bank_code: "TH_KBANK" }],
    ["account_number ไม่ใช่ string", { ...bank, account_number: 1234567890 }],
  ])("false: %s", (_, info) => {
    expect(isXenditPayoutReady(info)).toBe(false)
  })
})

// spec 12 กฎ 17 + หัวข้อ API: admin เห็น destination แบบ mask เท่านั้น
describe("maskPayoutDestination", () => {
  it("keeps only the last 4 digits", () => {
    expect(
      maskPayoutDestination({
        account_type: "BANK_ACCOUNT",
        bank_code: "TH_KBANK",
        account_number: "1234567890",
        account_name: "Ann A.",
      })
    ).toEqual({ account_type: "BANK_ACCOUNT", bank_code: "TH_KBANK", account_last4: "7890", account_name: "Ann A." })
  })

  it("omits bank_code for PromptPay and never returns the full number", () => {
    const masked = maskPayoutDestination({
      account_type: "MOBILE_NO",
      account_number: "0812345678",
      account_name: "Ann",
    })
    expect(masked).toEqual({ account_type: "MOBILE_NO", account_last4: "5678", account_name: "Ann" })
    expect(JSON.stringify(masked)).not.toContain("0812345678")
  })

  it("returns null for an empty destination", () => {
    expect(maskPayoutDestination(null)).toBeNull()
    expect(maskPayoutDestination(undefined)).toBeNull()
  })
})
