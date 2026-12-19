import { readFileSync } from "fs"
import path from "path"

// AC-427 (spec 12 กฎ 41 — XP-N17): ปลายทางถอนของ affiliate เหลือบัญชีธนาคารอย่างเดียว
// static เฉพาะไฟล์ของปลายทางถอน — PromptPay ของ checkout ลูกค้า (Stripe — spec 06, ADR-007) ไม่อยู่ในรายการและห้ามแตะ;
// fixture `th-payout-channels.json` (ข้อมูลจริงของ Xendit มี TH_PROMPTPAY) ไม่อยู่ในรายการ (กฎ 41f)
// XP-N18 เพิ่มไฟล์ admin/storefront ในรายการนี้
const REPO = path.resolve(__dirname, "../../../..")
const FILES = [
  "apps/backend/src/modules/affiliate/utils/payout-info.ts",
  "apps/backend/src/modules/xendit-payout/request.ts",
  "apps/backend/src/modules/xendit-payout/limits.ts",
  "apps/backend/src/modules/xendit-payout/banks.ts",
  "apps/backend/src/api/admin/affiliate/validators.ts",
  "apps/backend/src/workflows/affiliate/affiliate-withdrawal.ts",
]

// pattern ตาม AC-427: token ในเครื่องหมายคำพูดเดี่ยว/คู่, TH_PROMPTPAY เป็นคำ, ป้ายไทย
const FORBIDDEN: [string, RegExp][] = [
  ["MOBILE_NO", /["']MOBILE_NO["']/],
  ["NATIONAL_ID", /["']NATIONAL_ID["']/],
  ["TH_PROMPTPAY", /\bTH_PROMPTPAY\b/],
  ["พร้อมเพย์", /พร้อมเพย์/],
]

const hitsOf = (source: string) => FORBIDDEN.filter(([, pattern]) => pattern.test(source)).map(([name]) => name)

describe("AC-427 ไฟล์ปลายทางถอนไม่มีปลายทาง PromptPay (กฎ 41)", () => {
  it.each(FILES)("%s ไม่มี \"MOBILE_NO\"/'NATIONAL_ID'/TH_PROMPTPAY/พร้อมเพย์", (file) => {
    expect(hitsOf(readFileSync(path.join(REPO, file), "utf8"))).toEqual([])
  })

  // positive control: แต่ละ pattern จับรูปแบบที่ review #899 ใช้หลุดได้จริง (กัน test ผ่านเพราะ pattern ไม่ทำงาน)
  it.each([
    ['const a = "MOBILE_NO"', ["MOBILE_NO"]],
    ["const c = 'MOBILE_NO'", ["MOBILE_NO"]],
    ['type T = "NATIONAL_ID"', ["NATIONAL_ID"]],
    ["case 'NATIONAL_ID':", ["NATIONAL_ID"]],
    ['const b = "TH_PROMPTPAY"', ["TH_PROMPTPAY"]],
    ["// routing TH_PROMPTPAY", ["TH_PROMPTPAY"]],
    ['label = "พร้อมเพย์"', ["พร้อมเพย์"]],
    [`{ a: "TH_PROMPTPAY", b: "พร้อมเพย์", c: 'MOBILE_NO' }`, ["MOBILE_NO", "TH_PROMPTPAY", "พร้อมเพย์"]],
  ] as [string, string[]][])("positive control: %s → จับได้", (source, expected) => {
    expect(hitsOf(source)).toEqual(expected)
  })

  it.each(["MOBILE_NO_X", "TH_PROMPTPAY_V2", "PromptPay ของ checkout"])("ไม่จับคำที่ไม่ใช่ token: %s", (source) => {
    expect(hitsOf(source)).toEqual([])
  })
})
