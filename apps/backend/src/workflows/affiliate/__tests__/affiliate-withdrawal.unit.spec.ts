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

  // spec 13 AC-421 (KYC-5a; spec 12 กฎ 6, 42b): ป้าย = ชื่อธนาคาร + 4 ตัวท้ายของ bank_account_number ใน profile
  describe("toDestinationHint (กฎ 6, 42b — บัญชีจาก profile)", () => {
    const profile = { bank_code: "TH_SCB", bank_account_number: "1234567890", bank_account_name: "สมชาย ใจดี" }

    it("บัญชีธนาคารใน profile → ชื่อไทยของธนาคาร + 4 ตัวท้าย ไม่มีเลขเต็ม/ชื่อบัญชี", () => {
      const hint = toDestinationHint(profile)
      expect(hint).toEqual({ label: "ไทยพาณิชย์", account_last4: "7890" })
      expect(JSON.stringify(hint)).not.toContain("1234567890")
      expect(JSON.stringify(hint)).not.toContain("สมชาย")
    })

    // AC-427 (กฎ 41d): ไม่มีป้าย "พร้อมเพย์" แล้ว
    it("ไม่มี PROMPTPAY_LABEL", () => {
      expect("PROMPTPAY_LABEL" in withdrawal).toBe(false)
    })

    it.each([
      ["bank_code นอกรายการ (แก้ DB ตรง)", { ...profile, bank_code: "TH_NOPE" }],
      ["เลขบัญชี 9 หลัก", { ...profile, bank_account_number: "123456789" }],
      ["ไม่มีชื่อบัญชี", { ...profile, bank_account_name: "" }],
      ["ไม่มีแถว profile", null],
    ])("%s → null", (_label, row) => {
      expect(toDestinationHint(row)).toBeNull()
    })
  })
})
