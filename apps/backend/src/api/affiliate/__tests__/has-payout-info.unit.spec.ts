import { hasPayoutInfo } from "../helpers"

// AF-13 กฎ 34 → spec 13 KYC-10b (AC-433, กฎ 22): true เมื่อ profile มีก้อน bank ที่ผ่านกฎ 5 (รหัสธนาคารในรายการ, เลข 10–12 หลัก, มีชื่อบัญชี)
// ไม่มีแถว profile = false — ข้อมูลปลอมทั้งหมด
describe("hasPayoutInfo (AF-13 กฎ 34, spec 13 กฎ 22)", () => {
  const bank = { bank_code: "TH_KKB", bank_account_number: "1234567890", bank_account_name: "ทดสอบ ระบบ" }

  it.each([
    ["ก้อน bank ผ่านกฎ 5", bank, true],
    ["เลข 12 หลัก", { ...bank, bank_account_number: "123456789012" }, true],
    ["รหัสธนาคารนอกรายการ (แก้ DB ตรง)", { ...bank, bank_code: "TH_NOT_A_BANK" }, false],
    ["ไม่มีรหัสธนาคาร", { ...bank, bank_code: null }, false],
    ["เลขบัญชี 9 หลัก", { ...bank, bank_account_number: "123456789" }, false],
    ["ชื่อบัญชีว่าง", { ...bank, bank_account_name: "" }, false],
    ["ไม่มีแถว profile (null)", null, false],
    ["ไม่มีแถว profile (undefined)", undefined, false],
    // title มีแค่ชื่อเคส — ไม่พิมพ์ก้อนบัญชี (แม้ปลอม) ลงชื่อ test/evidence
  ])("%s", (_, profile, expected) => {
    expect(hasPayoutInfo(profile)).toBe(expected)
  })
})
