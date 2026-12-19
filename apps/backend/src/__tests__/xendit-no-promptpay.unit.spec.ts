import { readFileSync } from "fs"
import path from "path"

// AC-427 (spec 12 กฎ 41 — XP-N17): ปลายทางถอนของ affiliate เหลือบัญชีธนาคารอย่างเดียว
// static เฉพาะไฟล์ของปลายทางถอน — PromptPay ของ checkout ลูกค้า (Stripe — spec 06, ADR-007) ไม่อยู่ในรายการและห้ามแตะ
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

describe("AC-427 ไฟล์ปลายทางถอนไม่มีชนิดปลายทาง PromptPay (กฎ 41)", () => {
  it.each(FILES)("%s ไม่มี token \"MOBILE_NO\"/\"NATIONAL_ID\"", (file) => {
    const source = readFileSync(path.join(REPO, file), "utf8")
    expect(source).not.toContain('"MOBILE_NO"')
    expect(source).not.toContain('"NATIONAL_ID"')
  })
})
