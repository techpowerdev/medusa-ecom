import fs from "fs"
import path from "path"
import { MathBN } from "@medusajs/framework/utils"
import { XENDIT_TH_BANK_CODES } from "../banks"
import { XENDIT_TH_MAXIMUM_NET } from "../limits"
import channels from "./fixtures/th-payout-channels.json"

// XP-N14 (AC-412, กฎ 37a) → XP-N17 (AC-427, กฎ 41c): ปลายทางเหลือบัญชีธนาคารอย่างเดียว → เพดานยอดสุทธิต่อรายการค่าเดียว
// ผูกกับ amount_limits.maximum ของ fixture payouts_channels (AC-411) — ใช้เฉพาะ channel_code + maximum
const CHANNELS = channels as { channel_code: string; amount_limits: { maximum: number } }[]
const maximumOf = (code: string) => CHANNELS.find((c) => c.channel_code === code)?.amount_limits.maximum

describe("XENDIT_TH_MAXIMUM_NET (AC-427, กฎ 41c)", () => {
  it("= \"700000\" (string ค่าเดียว ไม่แยกตามชนิดปลายทาง)", () => {
    expect(XENDIT_TH_MAXIMUM_NET).toBe("700000")
  })

  it("เท่ากับ amount_limits.maximum ใน fixture ของทุกธนาคารของเรา", () => {
    for (const bank of XENDIT_TH_BANK_CODES) {
      const max = maximumOf(bank.code)
      expect(max).toBeDefined()
      expect(MathBN.eq(XENDIT_TH_MAXIMUM_NET, max!)).toBe(true)
    }
  })

  it("static: ไม่มีเพดาน PromptPay \"2000000\" ใน apps/backend/src", () => {
    const root = path.resolve(__dirname, "../../..")
    const self = path.resolve(__filename)
    const hits: string[] = []
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === "node_modules") continue
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) walk(full)
        else if (/\.(ts|tsx)$/.test(entry.name) && full !== self && fs.readFileSync(full, "utf8").includes('"2000000"')) {
          hits.push(path.relative(root, full))
        }
      }
    }
    walk(root)
    expect(hits).toEqual([])
  })

  it("static: ไม่มี WITHDRAWAL_MAXIMUM_NET (เพดานค่าเดียวเดิม) ใน apps/backend/src", () => {
    const root = path.resolve(__dirname, "../../..")
    const self = path.resolve(__filename)
    const hits: string[] = []
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === "node_modules") continue
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) walk(full)
        else if (/\.(ts|tsx)$/.test(entry.name) && full !== self && fs.readFileSync(full, "utf8").includes("WITHDRAWAL_MAXIMUM_NET")) {
          hits.push(path.relative(root, full))
        }
      }
    }
    walk(root)
    expect(hits).toEqual([])
  })
})
