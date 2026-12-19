import * as payoutInfo from "../payout-info"
import {
  isThaiNationalId,
  isXenditPayoutReady,
  maskPayoutDestination,
  PAYOUT_ACCOUNT_NAME_MAX,
} from "../payout-info"

const bank = { bank_name: "กสิกรไทย", account_name: "Ann A.", account_number: "1234567890", bank_code: "TH_KKB" }

// spec 12 กฎ 7 + กฎ 41 (XP-N17): payout_info พร้อมโอนผ่าน Xendit = บัญชีธนาคารเท่านั้น — AC-376 (ตัดข้อ PromptPay), AC-427
// isThaiNationalId คงไว้ (spec 13 ใช้)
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
    // AC-427 (กฎ 41a): PromptPay ที่ใส่ใน DB ตรง (ข้อมูลก่อน XP-N17) = ไม่พร้อมโอน แม้เลขถูกรูปแบบเดิม
    ["PromptPay MOBILE_NO ใน DB ตรง", { bank_name: "PromptPay", account_name: "Ann", account_type: "MOBILE_NO", account_number: "0812345678" }],
    ["PromptPay NATIONAL_ID ใน DB ตรง", { bank_name: "PromptPay", account_name: "Ann", account_type: "NATIONAL_ID", account_number: "1101700230708" }],
    ["PromptPay MOBILE_NO + bank_code ในรายการ", { ...bank, account_type: "MOBILE_NO", account_number: "0812345678" }],
    ["account_number ไม่ใช่ string", { ...bank, account_number: 1234567890 }],
  ])("false: %s", (_, info) => {
    expect(isXenditPayoutReady(info)).toBe(false)
  })
})

// AC-427 (กฎ 41a): ชนิดปลายทางเหลือธนาคารอย่างเดียว — ไม่มีตัวตรวจเบอร์ PromptPay
describe("PAYOUT_ACCOUNT_TYPES (กฎ 41a)", () => {
  it("= [\"BANK_ACCOUNT\"] และไม่มี isPromptPayMobile", () => {
    expect(payoutInfo.PAYOUT_ACCOUNT_TYPES).toEqual(["BANK_ACCOUNT"])
    expect("isPromptPayMobile" in payoutInfo).toBe(false)
  })
})

// spec 12 กฎ 17 + หัวข้อ API: admin เห็น destination แบบ mask เท่านั้น
describe("maskPayoutDestination", () => {
  it("keeps only the last 4 digits", () => {
    expect(
      maskPayoutDestination({
        account_type: "BANK_ACCOUNT",
        bank_code: "TH_KKB",
        account_number: "1234567890",
        account_name: "Ann A.",
      })
    ).toEqual({ account_type: "BANK_ACCOUNT", bank_code: "TH_KKB", account_last4: "7890", account_name: "Ann A." })
  })

  it("omits bank_code when the snapshot has none and never returns the full number", () => {
    const masked = maskPayoutDestination({
      account_type: "BANK_ACCOUNT",
      account_number: "0812345678",
      account_name: "Ann",
    })
    expect(masked).toEqual({ account_type: "BANK_ACCOUNT", account_last4: "5678", account_name: "Ann" })
    expect(JSON.stringify(masked)).not.toContain("0812345678")
  })

  it("returns null for an empty destination", () => {
    expect(maskPayoutDestination(null)).toBeNull()
    expect(maskPayoutDestination(undefined)).toBeNull()
  })
})
