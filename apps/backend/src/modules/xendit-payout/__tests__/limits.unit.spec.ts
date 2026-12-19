import fs from "fs"
import path from "path"
import { MathBN } from "@medusajs/framework/utils"
import { XENDIT_TH_BANK_CODES } from "../banks"
import { maximumNetFor } from "../limits"
import channels from "./fixtures/th-payout-channels.json"

// XP-N14 (docs/spec/12-affiliate-xendit-payout.md AC-412, กฎ 37a): เพดานยอดสุทธิต่อรายการตามชนิดปลายทาง
// ผูกกับ amount_limits.maximum ของ fixture payouts_channels (AC-411) — ใช้เฉพาะ channel_code + maximum
const CHANNELS = channels as { channel_code: string; amount_limits: { maximum: number } }[]
const maximumOf = (code: string) => CHANNELS.find((c) => c.channel_code === code)?.amount_limits.maximum

describe("maximumNetFor (AC-412, กฎ 37a)", () => {
  it("BANK_ACCOUNT / ไม่มี account_type / ไม่รู้จัก = \"700000\"; MOBILE_NO / NATIONAL_ID = \"2000000\"", () => {
    expect(maximumNetFor("BANK_ACCOUNT")).toBe("700000")
    expect(maximumNetFor(undefined)).toBe("700000")
    expect(maximumNetFor("SOMETHING_ELSE")).toBe("700000")
    expect(maximumNetFor("MOBILE_NO")).toBe("2000000")
    expect(maximumNetFor("NATIONAL_ID")).toBe("2000000")
  })

  it("เท่ากับ amount_limits.maximum ใน fixture: ทุกธนาคารของเรา และ TH_PROMPTPAY", () => {
    for (const bank of XENDIT_TH_BANK_CODES) {
      const max = maximumOf(bank.code)
      expect(max).toBeDefined()
      expect(MathBN.eq(maximumNetFor("BANK_ACCOUNT"), max!)).toBe(true)
    }
    const promptpay = maximumOf("TH_PROMPTPAY")
    expect(promptpay).toBeDefined()
    expect(MathBN.eq(maximumNetFor("MOBILE_NO"), promptpay!)).toBe(true)
    expect(MathBN.eq(maximumNetFor("NATIONAL_ID"), promptpay!)).toBe(true)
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
