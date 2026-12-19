import { readFileSync } from "fs"
import path from "path"

// AC-427 (spec 12 กฎ 41 — XP-N17/N18): ปลายทางถอนของ affiliate เหลือบัญชีธนาคารอย่างเดียว
// static เฉพาะไฟล์ของปลายทางถอน — PromptPay ของ checkout ลูกค้า (Stripe — spec 06, ADR-007 เช่น storefront `lib/constants.tsx`)
// และ fixture `th-payout-channels.json` (ข้อมูลจริงของ Xendit) ไม่อยู่ในรายการและห้ามแตะ
const REPO = path.resolve(__dirname, "../../../..")
const FILES = [
  "apps/backend/src/modules/affiliate/utils/payout-info.ts",
  "apps/backend/src/modules/xendit-payout/request.ts",
  "apps/backend/src/modules/xendit-payout/limits.ts",
  "apps/backend/src/modules/xendit-payout/banks.ts",
  "apps/backend/src/api/admin/affiliate/validators.ts",
  "apps/backend/src/workflows/affiliate/affiliate-withdrawal.ts",
  // XP-N18 (กฎ 41d): admin + portal
  "apps/backend/src/admin/lib/affiliate-account.ts",
  "apps/backend/src/admin/lib/affiliate-payout.ts",
  "apps/backend/src/admin/components/affiliate/payout-info-drawer.tsx",
  "apps/backend/src/admin/i18n/json/en/ecom-affiliate.json",
  "apps/backend/src/admin/i18n/json/th/ecom-affiliate.json",
  "apps/storefront/src/modules/affiliate/components/withdraw-card/messages.ts",
]
const I18N_FILES = FILES.filter((file) => file.endsWith(".json"))

const FORBIDDEN: [string, RegExp][] = [
  ["MOBILE_NO", /["']MOBILE_NO["']/],
  ["NATIONAL_ID", /["']NATIONAL_ID["']/],
  ["TH_PROMPTPAY", /\bTH_PROMPTPAY\b/],
  // เขียนเป็น 0{6} — static ของ limits.unit.spec.ts ห้าม literal นี้ทั้ง apps/backend/src
  ["เพดาน PromptPay 2,000,000", /"20{6}"/],
  ["พร้อมเพย์", /พร้อมเพย์/],
]

/** key ทุกระดับของ JSON แบบ path (เช่น `payoutInfo.accountTypes.BANK_ACCOUNT`) */
const keysOf = (value: unknown, prefix = ""): string[] =>
  value && typeof value === "object"
    ? Object.entries(value).flatMap(([key, child]) => [`${prefix}${key}`, ...keysOf(child, `${prefix}${key}.`)])
    : []

describe("AC-427 ไฟล์ปลายทางถอนไม่มีชนิดปลายทาง PromptPay (กฎ 41)", () => {
  it.each(FILES)("%s ไม่มี token ของ PromptPay", (file) => {
    const source = readFileSync(path.join(REPO, file), "utf8")
    const found = FORBIDDEN.filter(([, pattern]) => pattern.test(source)).map(([name]) => name)
    expect(found).toEqual([])
  })

  it.each(I18N_FILES)("%s ไม่มี key i18n ที่มี promptpay", (file) => {
    const keys = keysOf(JSON.parse(readFileSync(path.join(REPO, file), "utf8")))
    expect(keys.length).toBeGreaterThan(10)
    expect(keys.filter((key) => /promptpay/i.test(key))).toEqual([])
  })
})
