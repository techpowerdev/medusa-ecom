import { readFileSync } from "fs"
import path from "path"

// AC-427 (spec 12 กฎ 41 — XP-N17/N18): ปลายทางถอนของ affiliate เหลือบัญชีธนาคารอย่างเดียว
// static เฉพาะไฟล์ของปลายทางถอน — PromptPay ของ checkout ลูกค้า (Stripe — spec 06, ADR-007) ไม่อยู่ในรายการและห้ามแตะ;
// fixture `th-payout-channels.json` (ข้อมูลจริงของ Xendit มี TH_PROMPTPAY) ไม่อยู่ในรายการ (กฎ 41f)
const REPO = path.resolve(__dirname, "../../../..")
const FILES = [
  "apps/backend/src/modules/affiliate/utils/payout-info.ts",
  "apps/backend/src/modules/xendit-payout/request.ts",
  "apps/backend/src/modules/xendit-payout/limits.ts",
  "apps/backend/src/modules/xendit-payout/banks.ts",
  "apps/backend/src/api/admin/affiliate/validators.ts",
  "apps/backend/src/workflows/affiliate/affiliate-withdrawal.ts",
  // XP-N18 (กฎ 41d): admin drawer/lib/i18n + portal
  "apps/backend/src/admin/lib/affiliate-account.ts",
  "apps/backend/src/admin/lib/affiliate-payout.ts",
  "apps/backend/src/admin/components/affiliate/payout-info-drawer.tsx",
  "apps/backend/src/admin/i18n/json/en/ecom-affiliate.json",
  "apps/backend/src/admin/i18n/json/th/ecom-affiliate.json",
  "apps/storefront/src/modules/affiliate/components/withdraw-card/messages.ts",
]
const I18N_FILES = FILES.filter((file) => file.endsWith(".json"))

// pattern ตาม AC-427: token ในเครื่องหมายคำพูดเดี่ยว/คู่, TH_PROMPTPAY เป็นคำ, เพดาน PromptPay, ป้ายไทย
// เพดานเขียนเป็น 0{6} — static ของ limits.unit.spec.ts ห้าม literal นี้ทั้ง apps/backend/src
const FORBIDDEN: [string, RegExp][] = [
  ["MOBILE_NO", /["']MOBILE_NO["']/],
  ["NATIONAL_ID", /["']NATIONAL_ID["']/],
  ["TH_PROMPTPAY", /\bTH_PROMPTPAY\b/],
  ["เพดาน PromptPay 2,000,000", /"20{6}"/],
  ["พร้อมเพย์", /พร้อมเพย์/],
]

/** key ทุกระดับของ JSON แบบ path (เช่น `payoutInfo.fields.bank_code`) */
const keysOf = (value: unknown, prefix = ""): string[] =>
  value && typeof value === "object"
    ? Object.entries(value).flatMap(([key, child]) => [`${prefix}${key}`, ...keysOf(child, `${prefix}${key}.`)])
    : []

const hitsOf = (source: string) => FORBIDDEN.filter(([, pattern]) => pattern.test(source)).map(([name]) => name)

describe("AC-427 ไฟล์ปลายทางถอนไม่มีปลายทาง PromptPay (กฎ 41)", () => {
  it.each(FILES)("%s ไม่มี \"MOBILE_NO\"/'NATIONAL_ID'/TH_PROMPTPAY/เพดาน PromptPay/พร้อมเพย์", (file) => {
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
    [`const max = "${"2".padEnd(7, "0")}"`, ["เพดาน PromptPay 2,000,000"]],
    ['label = "พร้อมเพย์"', ["พร้อมเพย์"]],
    [`{ a: "TH_PROMPTPAY", b: "พร้อมเพย์", c: 'MOBILE_NO' }`, ["MOBILE_NO", "TH_PROMPTPAY", "พร้อมเพย์"]],
  ] as [string, string[]][])("positive control: %s → จับได้", (source, expected) => {
    expect(hitsOf(source)).toEqual(expected)
  })

  it.each(["MOBILE_NO_X", "TH_PROMPTPAY_V2", "PromptPay ของ checkout"])("ไม่จับคำที่ไม่ใช่ token: %s", (source) => {
    expect(hitsOf(source)).toEqual([])
  })

  it.each(I18N_FILES)("%s ไม่มี key i18n ที่มี promptpay", (file) => {
    const keys = keysOf(JSON.parse(readFileSync(path.join(REPO, file), "utf8")))
    expect(keys.length).toBeGreaterThan(10)
    expect(keys.filter((key) => /promptpay/i.test(key))).toEqual([])
    // positive control: key ซ้อนที่มี PromptPay ถูกจับ
    expect(keysOf({ payoutInfo: { PromptPayLabel: "x" } }).filter((key) => /promptpay/i.test(key))).toEqual(["payoutInfo.PromptPayLabel"])
  })
})
