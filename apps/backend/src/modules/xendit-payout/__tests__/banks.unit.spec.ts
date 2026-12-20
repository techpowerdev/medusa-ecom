import fs from "fs"
import path from "path"
import { findXenditThBank, XENDIT_TH_BANK_CODES } from "../banks"
import { toXenditPayoutRequest } from "../request"
import { isXenditPayoutReady } from "../../affiliate/utils/payout-info"
import channels from "./fixtures/th-payout-channels.json"

// XP-N13 (docs/spec/12-affiliate-xendit-payout.md AC-411, กฎ 36, 7): รหัสธนาคารของเรา = channel_code ของ Xendit
// fixture = ผล GET /payouts_channels?currency=THB ของ Xendit test mode 2026-12-20 (เฉพาะ channel_code + amount_limits) — XP-11 เรียกซ้ำแล้วแทนไฟล์ถ้าต่าง

type PayoutChannel = {
  channel_code: string
  amount_limits: { minimum: number; maximum: number; minimum_increment: number }
}

const CHANNELS = channels as PayoutChannel[]
const OLD_CODES = ["TH_KBANK", "TH_BAAC", "TH_KKP", "TH_IBANK"]
const ACCOUNT_NAME = "สมหญิง ทดสอบบัญชี"
const ACCOUNT_NUMBER = "9081726354"

describe("XENDIT_TH_BANK_CODES ตรง channel_code ของ Xendit (AC-411)", () => {
  it("(1) ทุก code อยู่ใน fixture payouts_channels และเป็น 16 รหัสที่ยืนยันแล้ว", () => {
    const channelCodes = new Set(CHANNELS.map((c) => c.channel_code))
    const codes = XENDIT_TH_BANK_CODES.map((bank) => bank.code)

    expect(codes.filter((code) => !channelCodes.has(code))).toEqual([])
    expect([...codes].sort()).toEqual([
      "TH_BAA",
      "TH_BAY",
      "TH_BBL",
      "TH_CIMB",
      "TH_GHB",
      "TH_GSB",
      "TH_IBT",
      "TH_ICBC",
      "TH_KKB",
      "TH_KNB",
      "TH_KTB",
      "TH_LHB",
      "TH_SCB",
      "TH_TISCO",
      "TH_TTB",
      "TH_UOB",
    ])
  })

  it("(2) findXenditThBank ใช้รหัสใหม่ และรหัสเดิมไม่มี alias", () => {
    expect(findXenditThBank("TH_KKB")).toEqual(
      expect.objectContaining({ name_th: "กสิกรไทย", swift: "KASITHBK" })
    )
    for (const code of OLD_CODES) {
      expect(findXenditThBank(code)).toBeUndefined()
    }
  })

  it("(3) request ไป Xendit ส่ง SWIFT ไม่ส่ง code ภายใน", () => {
    const body = toXenditPayoutRequest({
      id: "affpay_01XPN13",
      net_amount: "485.50",
      currency_code: "thb",
      destination: {
        account_type: "BANK_ACCOUNT",
        bank_code: "TH_KKB",
        account_number: ACCOUNT_NUMBER,
        account_name: ACCOUNT_NAME,
        // spec 13 กฎ 10 (KYC-5a): snapshot ต้องมีผู้รับ + ที่อยู่ (Xendit บังคับ city + street_line_1)
        recipient: {
          type: "INDIVIDUAL",
          given_name: "สมหญิง",
          surname: "ทดสอบบัญชี",
          address: { street_line_1: "1 ถนนทดสอบ", city: "พระนคร", province_state: "กรุงเทพมหานคร", postal_code: "10200", country: "TH" },
        },
      },
    })

    expect(body.recipient.account_details).toEqual(
      expect.objectContaining({ routing_type_1: "SWIFT", routing_value_1: "KASITHBK" })
    )
    expect(JSON.stringify(body)).not.toContain('"TH_KKB"')
  })

  it("(4) isXenditPayoutReady: รหัสเดิมไม่พร้อม รหัสใหม่พร้อม", () => {
    const info = (bank_code: string) => ({
      account_type: "BANK_ACCOUNT",
      bank_code,
      account_number: ACCOUNT_NUMBER,
      account_name: ACCOUNT_NAME,
    })

    expect(isXenditPayoutReady(info("TH_KBANK"))).toBe(false)
    expect(isXenditPayoutReady(info("TH_KKB"))).toBe(true)
  })

  it("(5) static: ไม่มีรหัสเดิมในโค้ด/test/e2e/tools", () => {
    const repoRoot = path.resolve(__dirname, "../../../../../..")
    const roots = [
      "apps/backend/src",
      "apps/backend/integration-tests",
      "apps/storefront/src",
      "apps/storefront/e2e",
      "tools",
    ].map((dir) => path.join(repoRoot, dir))
    const skipDirs = new Set(["node_modules", ".next", ".medusa"])
    const self = path.resolve(__filename)
    const offenders: string[] = []

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) {
          if (!skipDirs.has(entry.name)) {
            walk(full)
          }
        } else if (entry.isFile() && full !== self) {
          const content = fs.readFileSync(full, "utf8")
          const found = OLD_CODES.filter((code) => content.includes(code))
          if (found.length) {
            offenders.push(`${path.relative(repoRoot, full)}: ${found.join(", ")}`)
          }
        }
      }
    }

    for (const root of roots) {
      expect(fs.existsSync(root)).toBe(true)
      walk(root)
    }
    expect(offenders).toEqual([])
  })
})
