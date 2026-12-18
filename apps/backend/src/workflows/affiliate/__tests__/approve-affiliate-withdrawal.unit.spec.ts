import { payoutPaidLockKey, toPayoutDestination } from "../approve-affiliate-withdrawal"

// spec 12 XP-5a กฎ 8: snapshot ปลายทางจาก payout_info — เฉพาะ key ที่ request ของ Xendit ใช้
describe("toPayoutDestination", () => {
  it("ไม่มี account_type = BANK_ACCOUNT, เก็บ bank_code และไม่เก็บ bank_name", () => {
    expect(
      toPayoutDestination({
        bank_name: "Kasikornbank",
        bank_code: "TH_KBANK",
        account_number: "1234567890",
        account_name: "Somchai Test",
      })
    ).toEqual({ account_type: "BANK_ACCOUNT", bank_code: "TH_KBANK", account_number: "1234567890", account_name: "Somchai Test" })
  })

  it("PromptPay ไม่มี bank_code", () => {
    expect(
      toPayoutDestination({
        bank_name: "PromptPay",
        account_type: "MOBILE_NO",
        account_number: "0812345678",
        account_name: "Somchai Test",
      })
    ).toEqual({ account_type: "MOBILE_NO", account_number: "0812345678", account_name: "Somchai Test" })
  })
})

describe("payoutPaidLockKey", () => {
  it("key เดียวกับ mark-paid/cancel (spec 05 กฎ 25)", () => {
    expect(payoutPaidLockKey("affpay_1")).toBe("affiliate-payout-paid:affpay_1")
  })
})
