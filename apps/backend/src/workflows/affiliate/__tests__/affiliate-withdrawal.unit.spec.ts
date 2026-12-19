import { readFileSync } from "fs"
import path from "path"
import * as withdrawal from "../affiliate-withdrawal"
import { toDestinationHint, withdrawalLockKey } from "../affiliate-withdrawal"

// spec 12 XP-4: ตัวช่วย pure ของทางขอถอน + static check เงิน (AC-376 ข้อย่อย, AC-378 กฎ 3)
describe("affiliate-withdrawal (spec 12 XP-4)", () => {
  // AC-376 ข้อย่อย / กฎ 3: ทางถอนใช้ MathBN/BigNumber ตลอด — ห้ามแปลงเงินเป็น number
  it.each([
    "../affiliate-withdrawal.ts",
    "../../../api/affiliate/me/withdrawable/route.ts",
    "../../../api/affiliate/me/withdrawals/route.ts",
  ])("%s ไม่เรียก toNumber()/Number()/parseFloat/unary +", (file) => {
    const source = readFileSync(path.resolve(__dirname, file), "utf8")
    expect(source).not.toMatch(/\.toNumber\s*\(/)
    expect(source).not.toMatch(/\bNumber\s*\(/)
    expect(source).not.toMatch(/\bparseFloat\s*\(/)
    // unary plus แปลงเป็น number (เช่น `+x`, `(+a)`, `s + +e.amount`, `return +a`) — review #848; ไม่จับ `a + b`/`+=`
    expect(source).not.toMatch(/(?:[=(,:?[!&|{+\-*/]|\breturn)\s*\+(?!\+)\s*[\w$("'`]/)
  })

  it("lock key = affiliate-payout:<affiliate_id> (เดียวกับ payout manual — AC-379)", () => {
    expect(withdrawalLockKey("aff_1")).toBe("affiliate-payout:aff_1")
  })

  describe("toDestinationHint (กฎ 6)", () => {
    const bank = { bank_name: "x", bank_code: "TH_SCB", account_number: "1234567890", account_name: "Somchai" }

    it("บัญชีธนาคาร → ชื่อไทยของธนาคาร + 4 ตัวท้าย ไม่มีเลขเต็ม/ชื่อบัญชี", () => {
      const hint = toDestinationHint(bank)
      expect(hint).toEqual({ label: "ไทยพาณิชย์", account_last4: "7890" })
      expect(JSON.stringify(hint)).not.toContain("1234567890")
      expect(JSON.stringify(hint)).not.toContain("Somchai")
    })

    // AC-427 (กฎ 41d, 41g): ป้าย = ชื่อธนาคารเท่านั้น — payout_info PromptPay เดิมไม่พร้อม → null; ไม่มีป้าย "พร้อมเพย์" แล้ว
    it("PromptPay เบอร์มือถือ / เลขบัตรประชาชน (ข้อมูลเดิม) → null และไม่มี PROMPTPAY_LABEL", () => {
      expect(toDestinationHint({ account_type: "MOBILE_NO", account_number: "0812345678", account_name: "Somchai" })).toBeNull()
      expect(toDestinationHint({ account_type: "NATIONAL_ID", account_number: "1101700230708", account_name: "Somchai" })).toBeNull()
      expect("PROMPTPAY_LABEL" in withdrawal).toBe(false)
    })

    it.each([
      ["ไม่มี bank_code (แถวเดิม)", { ...bank, bank_code: undefined }],
      ["bank_code นอกรายการ", { ...bank, bank_code: "TH_NOPE" }],
      ["ไม่มีชื่อบัญชี", { ...bank, account_name: "" }],
      ["null", null],
    ])("%s → null", (_label, info) => {
      expect(toDestinationHint(info)).toBeNull()
    })
  })
})
