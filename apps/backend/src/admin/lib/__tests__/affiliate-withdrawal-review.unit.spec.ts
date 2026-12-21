// XP-8b (spec 12 กฎ 1, 9, 17; AC-386): ตาราง Payouts — action ตาม method/สถานะ, body ของ reject, ปลายทางแบบ mask และข้อความ error ตามรหัส
import { readdirSync, readFileSync } from "fs"
import { join } from "path"

import { castNumber, getLocaleAmount } from "@medusajs/dashboard/lib"
import { getI18n } from "react-i18next"

import { AdminRejectPayout } from "../../../api/admin/affiliate/validators"
import {
  AFFILIATE_PAYOUT_INFO_MISSING_MESSAGE_PREFIX,
  PAYOUT_ABOVE_MAXIMUM_MESSAGE_PREFIX,
  PAYOUT_ACTION_ERROR_MESSAGES,
} from "../../../modules/affiliate/errors"
import { THAI } from "../../__tests__/i18n-check"
import {
  approveDestinationOf,
  canCancelPayout,
  canMarkPaid,
  canReviewWithdrawal,
  destinationLabel,
  payoutActionErrorMessage,
  payoutStatusColor,
  rejectBody,
} from "../affiliate-payout"
import type { AdminPayoutDetail, PayoutStatus } from "../affiliate"

const STATUSES: PayoutStatus[] = ["draft", "requested", "processing", "paid", "failed", "rejected", "reversed"]

afterEach(async () => {
  await getI18n().changeLanguage("en")
})

describe("action ต่อแถวตาม method + สถานะ (กฎ 1, 9)", () => {
  it("Mark paid/Cancel เฉพาะ manual draft — payout xendit ทุกสถานะไม่มี", () => {
    for (const status of STATUSES) {
      expect(canMarkPaid({ status, method: "manual" })).toBe(status === "draft")
      expect(canCancelPayout({ status, method: "manual" })).toBe(status === "draft")
      expect(canMarkPaid({ status, method: "xendit" })).toBe(false)
      expect(canCancelPayout({ status, method: "xendit" })).toBe(false)
    }
  })

  it("Approve/Reject เฉพาะ xendit requested", () => {
    for (const status of STATUSES) {
      expect(canReviewWithdrawal({ status, method: "xendit" })).toBe(status === "requested")
      expect(canReviewWithdrawal({ status, method: "manual" })).toBe(false)
    }
  })
})

describe("rejectBody (validator `reason` trim 1–500 ไม่บังคับ)", () => {
  it("ส่งเหตุผลที่ trim แล้ว และผ่าน validator", () => {
    const result = rejectBody("  บัญชีปิด ")
    expect(result).toEqual({ body: { reason: "บัญชีปิด" } })
    expect(AdminRejectPayout.safeParse("body" in result && result.body).success).toBe(true)
  })

  it("ว่าง/ช่องว่างล้วน → ไม่ส่ง key", () => {
    for (const value of ["", "   "]) {
      const result = rejectBody(value)
      expect(result).toEqual({ body: {} })
      expect(AdminRejectPayout.safeParse({}).success).toBe(true)
    }
  })

  it("500 ตัวผ่าน, 501 ตัว → error (ตรงกับ validator) โดยไม่ส่ง", () => {
    expect(rejectBody("ก".repeat(500))).toEqual({ body: { reason: "ก".repeat(500) } })
    expect(rejectBody("ก".repeat(501))).toEqual({ error: "At most 500 characters" })
    expect(AdminRejectPayout.safeParse({ reason: "ก".repeat(501) }).success).toBe(false)
  })

  it("error เป็นไทยเมื่อ lng=th", async () => {
    await getI18n().changeLanguage("th")
    const result = rejectBody("x".repeat(501))
    expect("error" in result && result.error).toMatch(THAI)
  })
})

describe("ปลายทางแบบ mask (กฎ 17)", () => {
  const bank = { account_type: "BANK_ACCOUNT", bank_code: "TH_KKB", account_last4: "1234", account_name: "Ann" } as const

  describe("AC-401 approveDestinationOf (XP-N8 กฎ 30): ปลายทางของ prompt อนุมัติจาก API แบบ mask", () => {
    const detail = (payout: Partial<AdminPayoutDetail["payout"]>) => async () => ({ payout }) as AdminPayoutDetail
    const preview = { ...bank, account_last4: "5678" }

    it("payout มี destination แล้ว → ใช้เลย ไม่ GET", async () => {
      const fetchPayout = jest.fn()
      expect(await approveDestinationOf({ id: "affpay_1", destination: bank }, fetchPayout)).toEqual(bank)
      expect(fetchPayout).not.toHaveBeenCalled()
    })

    it("ไม่มี → GET /admin/affiliate/payouts/:id สด ใช้ destination ?? destination_preview; null → null", async () => {
      const fetchPayout = jest.fn(detail({ destination: null, destination_preview: preview }))
      expect(await approveDestinationOf({ id: "affpay_1", destination: null }, fetchPayout)).toEqual(preview)
      expect(fetchPayout).toHaveBeenCalledWith("affpay_1")
      // อนุมัติไปแล้วระหว่างนั้น (มี snapshot) → snapshot ก่อน
      expect(await approveDestinationOf({ id: "affpay_1" }, detail({ destination: bank, destination_preview: null }))).toEqual(bank)
      expect(await approveDestinationOf({ id: "affpay_1" }, detail({ destination: null, destination_preview: null }))).toBeNull()
    })

    it("static: src/admin/** ไม่ดึง payout_info เต็ม (ไม่มี getAffiliatePayoutInfo)", () => {
      const root = join(__dirname, "../..")
      const files = (readdirSync(root, { recursive: true }) as string[]).filter(
        (f) => /\.(ts|tsx)$/.test(f) && !f.includes("__tests__")
      )
      expect(files.length).toBeGreaterThan(10)
      for (const file of files) {
        expect(`${file}: ${readFileSync(join(root, file), "utf8").includes("getAffiliatePayoutInfo")}`).toBe(`${file}: false`)
      }
    })
  })

  // XP-N10 กฎ 34 (qa #879 N1): "••••" กับ 4 ตัวท้ายคั่นด้วย U+00A0 — prompt ภาษา en ชื่อธนาคารยาวไม่ตัดแยกบรรทัด
  // XP-N18 (กฎ 41d, 41g): ไม่มีแขนง PromptPay — snapshot เก่าที่ไม่ใช่บัญชีธนาคาร/ไม่รู้จักธนาคาร = ไม่มีข้อมูลที่โอนได้
  it("AC-408/AC-427: destinationLabel: ธนาคารตามภาษา + ••••NBSP 4 ตัวท้าย, ไม่ใช่ธนาคาร/null → ไม่มีข้อมูล", async () => {
    const NBSP = String.fromCharCode(0xa0)
    const labels = [destinationLabel(bank), destinationLabel({ ...bank, bank_code: "TH_SCB", account_last4: "5678" })]
    expect(labels).toEqual([`Kasikornbank ••••${NBSP}1234`, `Siam Commercial Bank ••••${NBSP}5678`])
    for (const legacy of [
      { account_type: "MOBILE_NO", account_last4: "5678", account_name: "Ann" },
      { account_type: "NATIONAL_ID", account_last4: "9012", account_name: "Ann" },
      { ...bank, bank_code: "TH_XXX" },
    ]) {
      expect(destinationLabel(legacy)).toBe("No payout info ready for transfer")
    }
    expect(destinationLabel(null)).toBe("No payout info ready for transfer")
    await getI18n().changeLanguage("th")
    labels.push(destinationLabel(bank))
    expect(labels[2]).toBe(`กสิกรไทย ••••${NBSP}1234`)
    for (const label of labels) expect(label).not.toMatch(/•••• \d/)
    expect(destinationLabel({ account_type: "MOBILE_NO", account_last4: "5678", account_name: "Ann" })).toBe(
      destinationLabel(null)
    )
    expect(destinationLabel(null)).toMatch(THAI)
  })
})

describe("สีของสถานะ", () => {
  it("ทุกสถานะมีสี (paid เขียว, failed/reversed แดง)", () => {
    for (const status of STATUSES) {
      expect(payoutStatusColor(status)).toBeTruthy()
    }
    expect(payoutStatusColor("paid")).toBe("green")
    expect(payoutStatusColor("failed")).toBe("red")
    expect(payoutStatusColor("reversed")).toBe("red")
  })
})

describe("payoutActionErrorMessage — ข้อความตามรหัส error (ADR-028)", () => {
  // FetchError ของ JS SDK 2.23.1 เก็บเฉพาะ message (ไม่มี `code` ของ body) จึงจับคู่ด้วยข้อความคงที่ของ backend
  // → workflow ต้อง throw ด้วย constant เดียวกับตาราง (ไม่ใช่ literal ซ้ำ) และ constant อยู่คู่กับรหัสที่ถูกต้อง
  const workflow = (f: string) => readFileSync(join(__dirname, "../../../workflows/affiliate", f), "utf8")

  it("workflow throw ด้วย constant ข้อความคู่กับรหัสเดียวกับตาราง (ไม่มี literal ซ้ำ)", () => {
    const approve = workflow("approve-affiliate-withdrawal.ts")
    const reject = workflow("affiliate-withdrawal.ts")
    const pairs: [string, string, string][] = [
      [approve, "AFFILIATE_WITHDRAWAL_UNAVAILABLE", "AFFILIATE_WITHDRAWAL_UNAVAILABLE_MESSAGE"],
      [approve, "AFFILIATE_NOT_ACTIVE", "AFFILIATE_NOT_ACTIVE_MESSAGE"],
      [approve, "AFFILIATE_PAYOUT_INFO_REQUIRED", "AFFILIATE_PAYOUT_INFO_REQUIRED_MESSAGE"],
      [approve, "XENDIT_PAYOUT_REJECTED", "XENDIT_PAYOUT_REJECTED_MESSAGE_PREFIX"],
      [approve, "AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM", "PAYOUT_ABOVE_MAXIMUM_MESSAGE_PREFIX"],
      [reject, "AFFILIATE_PAYOUT_INFO_REQUIRED", "AFFILIATE_PAYOUT_INFO_REQUIRED_MESSAGE"],
    ]
    for (const [src, code, constant] of pairs) {
      expect(src).toMatch(new RegExp(`invalid\\(${code}, \`?\\$?\\{?${constant}`))
    }
    expect(approve).toMatch(/PAYOUT_NOT_APPROVABLE_MESSAGE,\s*AFFILIATE_PAYOUT_NOT_REQUESTED/)
    expect(reject).toMatch(/PAYOUT_NOT_REJECTABLE_MESSAGE,\s*AFFILIATE_PAYOUT_NOT_REQUESTED/)
    for (const { message } of PAYOUT_ACTION_ERROR_MESSAGES) {
      expect(approve + reject).not.toContain(message.trim())
    }
  })

  it("ตารางข้อความครอบคลุมรหัสที่ map ไว้ทั้งหมด", () => {
    expect([...new Set(PAYOUT_ACTION_ERROR_MESSAGES.map((m) => m.code))].sort()).toEqual([
      "AFFILIATE_NOT_ACTIVE",
      "AFFILIATE_PAYOUT_INFO_REQUIRED",
      "AFFILIATE_PAYOUT_NOT_REQUESTED",
      "AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM",
      "AFFILIATE_WITHDRAWAL_UNAVAILABLE",
      "XENDIT_PAYOUT_REJECTED",
    ])
  })

  it("รหัสที่รู้จัก → ข้อความ i18n; อื่น → message เดิม", async () => {
    const msg = (m: string) => payoutActionErrorMessage(new Error(m))
    expect(msg("Xendit rejected the payout: API_VALIDATION_ERROR")).toBe(
      "Xendit rejected the transfer (API_VALIDATION_ERROR). The withdrawal is back to requested."
    )
    expect(msg("Only requested withdrawals can be approved")).toBe(
      "This withdrawal is no longer awaiting approval. The list has been refreshed."
    )
    expect(msg("Only requested withdrawals can be rejected")).toBe(msg("Only requested withdrawals can be approved"))
    expect(msg("Affiliate is not active")).toBe("The affiliate is not active — reject this withdrawal instead.")
    expect(msg("Something else")).toBe("Something else")

    await getI18n().changeLanguage("th")
    for (const m of [
      "Xendit rejected the payout: API_VALIDATION_ERROR",
      "Only requested withdrawals can be approved",
      "Affiliate is not active",
      "Payout information is not ready for transfer",
      "Withdrawals are not available",
      `${PAYOUT_ABOVE_MAXIMUM_MESSAGE_PREFIX}700000`,
    ]) {
      expect(msg(m)).toMatch(THAI)
    }
    expect(msg("Xendit rejected the payout: API_VALIDATION_ERROR")).toContain("API_VALIDATION_ERROR")
  })
})

// spec 13 กฎ 25 (KYC-12a): ทาง manual ตอบ AFFILIATE_PAYOUT_INFO_REQUIRED ด้วยข้อความ prefix + รหัสใน missing
// → map เป็น payouts.errors.payoutInfoRequired เดียวกับทางถอน (ไม่ใช่ข้อความดิบ)
describe("payoutActionErrorMessage — manual ไม่ verified (KYC-12a)", () => {
  it("affiliate-payout.ts throw ด้วย constant prefix คู่กับรหัส; prefix + รหัส → ข้อความเดียวกับ payoutInfoRequired", async () => {
    await getI18n().changeLanguage("en")
    const src = readFileSync(join(__dirname, "../../../workflows/affiliate/affiliate-payout.ts"), "utf8")
    expect(src).toMatch(/\$\{AFFILIATE_PAYOUT_INFO_MISSING_MESSAGE_PREFIX\}\$\{missing\.join\(", "\)\}`,\s*AFFILIATE_PAYOUT_INFO_REQUIRED/)
    const raw = `${AFFILIATE_PAYOUT_INFO_MISSING_MESSAGE_PREFIX}phone, verification`
    const msg = payoutActionErrorMessage(new Error(raw))
    expect(msg).not.toBe(raw)
    expect(msg).toBe(payoutActionErrorMessage(new Error("Payout information is not ready for transfer")))
  })
})

// spec 13 กฎ 25 + AC-437 (KYC-12b): ฟอร์มสร้าง payout และกล่อง mark paid (ทาง manual) แสดง error ผ่าน payoutActionErrorMessage
// (รหัส → ข้อความ i18n) ไม่ใช่ e.message ดิบ — และข้อความ payoutInfoRequired ใช้ได้ทั้งสร้าง/mark paid/อนุมัติ
describe("payout manual — toast error เป็นข้อความ i18n (KYC-12b)", () => {
  const component = (f: string) => readFileSync(join(__dirname, "../../components/affiliate", f), "utf8")
  const en = JSON.parse(readFileSync(join(__dirname, "../../i18n/json/en/ecom-affiliate.json"), "utf8"))
  const th = JSON.parse(readFileSync(join(__dirname, "../../i18n/json/th/ecom-affiliate.json"), "utf8"))

  it.each(["payout-form.tsx", "mark-paid-prompt.tsx"])("%s: onError ใช้ payoutActionErrorMessage ไม่ใช่ e.message", (f) => {
    const src = component(f)
    expect(src).toContain("toast.error(payoutActionErrorMessage(e))")
    expect(src).not.toContain("toast.error(e.message)")
  })

  it("payoutInfoRequired (en/th) ไม่ผูกกับการอนุมัติ และไม่บอกให้แอดมินแก้ข้อมูลเอง (แอดมินแก้ profile ไม่ได้ — spec 13 คำตัดสินข้อ 11)", () => {
    const [enMsg, thMsg]: string[] = [en.payouts.errors.payoutInfoRequired, th.payouts.errors.payoutInfoRequired]
    expect(enMsg).not.toMatch(/approv|update it/i)
    expect(thMsg).toMatch(THAI)
    expect(thMsg).not.toMatch(/อนุมัติ|แก้ไข/)
    // ระบุว่าต้อง verified (ทาง manual ตรวจ verification ด้วย — กฎ 25)
    expect(enMsg).toMatch(/verif/i)
    expect(thMsg).toContain("ตรวจ")
  })
})

// XP-N14 (AC-414, กฎ 37e) + XP-N15 (AC-415, กฎ 38): approve เกินเพดานของปลายทาง → ข้อความ i18n ที่แทรกเพดานแบบเงินของตาราง Payouts
// (`getLocaleAmount(castNumber(...), "thb")` ของ dashboard) ไม่ใช่เลขดิบของ backend และไม่ซ้ำหน่วย
describe("payoutActionErrorMessage — เกินเพดานของปลายทาง (AC-414, AC-415)", () => {
  const en = JSON.parse(readFileSync(join(__dirname, "../../i18n/json/en/ecom-affiliate.json"), "utf8"))
  const th = JSON.parse(readFileSync(join(__dirname, "../../i18n/json/th/ecom-affiliate.json"), "utf8"))
  const raw = `${PAYOUT_ABOVE_MAXIMUM_MESSAGE_PREFIX}700000`

  it("en = payouts.errors.aboveMaximum แทนเพดานที่จัดรูปแบบ และไม่เท่าข้อความดิบ; th เป็นไทยและมีเพดาน", async () => {
    const formatted = getLocaleAmount(castNumber("700000"), "thb")
    const template: string = en.payouts.errors.aboveMaximum
    expect(template).toContain("{{amount}}")
    const msg = payoutActionErrorMessage(new Error(raw))
    expect(msg).toBe(template.replace("{{amount}}", formatted))
    expect(msg).not.toBe(raw)

    expect(th.payouts.errors.aboveMaximum).toContain("{{amount}}")
    await getI18n().changeLanguage("th")
    const thMsg = payoutActionErrorMessage(new Error(raw))
    expect(thMsg).toMatch(THAI)
    expect(thMsg).toContain(formatted)
  })

  it.each(["en", "th"])("AC-415 (%s): ไม่มีเลขดิบ 700000 และไม่ซ้ำหน่วย (THB/บาท) เมื่อ formatter มีสัญลักษณ์แล้ว", async (lng) => {
    await getI18n().changeLanguage(lng)
    const formatted = getLocaleAmount(castNumber("700000"), "thb")
    expect(formatted).not.toContain("700000")
    const msg = payoutActionErrorMessage(new Error(raw))
    expect(msg).toContain(formatted)
    expect(msg).not.toContain("700000")
    expect(msg).not.toMatch(/THB|บาท/)
  })
})
