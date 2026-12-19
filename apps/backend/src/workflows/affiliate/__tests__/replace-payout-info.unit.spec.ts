import { replacePayoutInfo } from "../update-affiliate"

// XP-N1 (spec 12 กฎ 23): key เดิมที่ไม่อยู่ในค่าใหม่ → undefined (ให้ merge ของ MikroORM ลบออก)
describe("replacePayoutInfo", () => {
  it("marks keys missing from the new value as undefined", () => {
    // ค่าเดิมเป็น PromptPay ใน DB (ก่อน XP-N17 — กฎ 41g) → แทนด้วยบัญชีธนาคารแล้ว account_type เดิมไม่ค้าง
    expect(replacePayoutInfo({ account_type: "MOBILE_NO", bank_code: "X", account_number: "a" }, { account_number: "b" })).toEqual({
      account_type: undefined,
      bank_code: undefined,
      account_number: "b",
    })
    expect(Object.keys(replacePayoutInfo({ bank_code: "X" }, { account_number: "b" }) ?? {})).toEqual(["bank_code", "account_number"])
  })

  it("returns the new value as is when there is nothing to merge with, or when clearing", () => {
    expect(replacePayoutInfo(null, { account_number: "b" })).toEqual({ account_number: "b" })
    expect(replacePayoutInfo("legacy", { account_number: "b" })).toEqual({ account_number: "b" })
    expect(replacePayoutInfo({ bank_code: "X" }, null)).toBeNull()
  })
})
