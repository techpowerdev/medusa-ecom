import { getI18n } from "react-i18next"
import { z } from "zod"
import { maskPayoutDestination, type MaskedPayoutDestination } from "../../modules/affiliate/utils/payout-info"
import { findXenditThBank } from "../../modules/xendit-payout/banks"
import type { XenditPayoutDestination } from "../../modules/xendit-payout/request"
import { t } from "../i18n/t"
import type { Affiliate, Payout, PayoutStatus } from "./affiliate"
import { fieldErrorMap } from "./form-validation"

type PayoutAction = Pick<Payout, "status" | "method">

// spec 12 กฎ 1 (XP-8b): mark paid/cancel เป็นทาง manual เท่านั้น — payout xendit ทุกสถานะไม่มีปุ่ม (backend ตอบ 400 AFFILIATE_PAYOUT_NOT_MANUAL)
const isManualDraft = (payout: PayoutAction) => payout.method !== "xendit" && payout.status === "draft"

// AF-6 (AC-26): payout `paid` ยกเลิกไม่ได้ (backend ตอบ 400) จึงไม่แสดงปุ่ม
export const canCancelPayout = (payout: PayoutAction) => isManualDraft(payout)

// AF-12c (spec 05 กฎ 37c): mark paid ได้เฉพาะ `draft`; แถว `paid` ไม่มีทั้งปุ่ม mark paid และ cancel
export const canMarkPaid = (payout: PayoutAction) => isManualDraft(payout)

// spec 12 กฎ 9 (XP-8b): Approve & transfer / Reject เฉพาะคำขอถอน xendit ที่ `requested`
export const canReviewWithdrawal = (payout: PayoutAction) => payout.method === "xendit" && payout.status === "requested"

/** XP-8b: สีของ StatusBadge ตามสถานะ (ค่าที่ไม่รู้จัก = grey) */
export const payoutStatusColor = (status: PayoutStatus): "green" | "red" | "blue" | "orange" | "grey" =>
  (
    ({
      draft: "orange",
      requested: "orange",
      processing: "blue",
      paid: "green",
      failed: "red",
      rejected: "grey",
      reversed: "red",
    }) as const
  )[status] ?? "grey"

// validator ของ reject = `reason` trim 1–500 ไม่บังคับ (XP-5b) — ว่างไม่ส่ง key, เกินตรวจก่อนส่ง (ไม่มี request)
export const REJECT_REASON_MAX = 500

export const rejectBody = (reason: string): { body: { reason?: string } } | { error: string } => {
  const trimmed = reason.trim()
  if (trimmed.length > REJECT_REASON_MAX) {
    return { error: t("ecom-affiliate", "rejectPrompt.errors.tooLong", { max: REJECT_REASON_MAX }) }
  }
  return { body: trimmed ? { reason: trimmed } : {} }
}

/**
 * กฎ 8, 17: ปลายทางที่จะส่ง Xendit ของ payout ที่ยังไม่มี snapshot = payout_info ปัจจุบันของ affiliate — UI ได้เฉพาะแบบ mask
 * (ไม่มี account_type = BANK_ACCOUNT ตามกฎ 7); ไม่มีเลขบัญชี = null
 */
export const maskPayoutInfo = (info: Record<string, unknown> | null | undefined): MaskedPayoutDestination | null => {
  if (!info || typeof info.account_number !== "string" || !info.account_number) {
    return null
  }
  return maskPayoutDestination({
    account_type: (info.account_type ?? "BANK_ACCOUNT") as XenditPayoutDestination["account_type"],
    ...(typeof info.bank_code === "string" ? { bank_code: info.bank_code } : {}),
    account_number: info.account_number,
    account_name: String(info.account_name ?? ""),
  } as XenditPayoutDestination)
}

/** "<ธนาคาร> •••• 1234" / "PromptPay mobile •••• 5678" — ชื่อธนาคารตามภาษาของ admin; null = ยังไม่มีข้อมูลที่โอนได้ */
export const destinationLabel = (destination: MaskedPayoutDestination | null | undefined): string => {
  if (!destination) {
    return t("ecom-affiliate", "approvePrompt.noDestination")
  }
  const bank = destination.account_type === "BANK_ACCOUNT" ? findXenditThBank(destination.bank_code) : undefined
  const thai = getI18n()?.resolvedLanguage === "th"
  const name = bank
    ? thai
      ? bank.name_th
      : bank.name_en
    : t("ecom-affiliate", `payoutInfo.accountTypes.${destination.account_type}`)
  return `${name} •••• ${destination.account_last4}`
}

/**
 * ADR-028: error ของ approve/reject ตามรหัส — FetchError ของ JS SDK 2.23.1 เก็บเฉพาะ `message` ของ body (ไม่มี `code`)
 * จึงจับคู่ด้วยข้อความคงที่ที่ workflow throw คู่กับรหัสนั้น (unit ตรวจว่าข้อความยังอยู่ใน source ของ workflow)
 */
export const PAYOUT_ACTION_ERRORS: readonly { code: string; message: string; prefix?: boolean; key: string }[] = [
  { code: "XENDIT_PAYOUT_REJECTED", message: "Xendit rejected the payout: ", prefix: true, key: "xenditRejected" },
  { code: "AFFILIATE_PAYOUT_NOT_REQUESTED", message: "Only requested withdrawals can be approved", key: "notRequested" },
  { code: "AFFILIATE_PAYOUT_NOT_REQUESTED", message: "Only requested withdrawals can be rejected", key: "notRequested" },
  { code: "AFFILIATE_NOT_ACTIVE", message: "Affiliate is not active", key: "notActive" },
  { code: "AFFILIATE_PAYOUT_INFO_REQUIRED", message: "Payout information is not ready for transfer", key: "payoutInfoRequired" },
  { code: "AFFILIATE_WITHDRAWAL_UNAVAILABLE", message: "Withdrawals are not available", key: "unavailable" },
]

export const payoutActionErrorMessage = (error: Error): string => {
  const known = PAYOUT_ACTION_ERRORS.find(({ message, prefix }) =>
    prefix ? error.message.startsWith(message) : error.message === message
  )
  if (!known) {
    return error.message
  }
  const detail = known.prefix ? error.message.slice(known.message.length) : undefined
  return t("ecom-affiliate", `payouts.errors.${known.key}`, { code: detail })
}

/** ADM-9 (spec 08 กฎ 5): ค่าเริ่มต้นของฟอร์ม = เดือนก่อนหน้าตามเวลาเครื่องของแอดมิน `[วันที่ 1 00:00, วันที่ 1 ของเดือนนี้ 00:00)` */
export const defaultPayoutPeriod = (now: Date) => ({
  period_from: new Date(now.getFullYear(), now.getMonth() - 1, 1),
  period_to: new Date(now.getFullYear(), now.getMonth(), 1),
})

// spec 10 กฎ 4d (AI18N-4): ข้อความเป็น function — แปลตอน parse ตามภาษาปัจจุบัน
const invalidDate = () => t("ecom-affiliate", "payoutForm.errors.invalidDate")

// ADM-9 (spec 08 กฎ 8): รูปค่าของฟอร์ม — กฎตรวจอยู่ใน toPayoutBody แล้ว map error เข้า form.setError (แบบ toProgramBody)
export const payoutFormSchema = z.object({
  affiliate_id: z.string(),
  period_from: z.date().nullable(),
  period_to: z.date().nullable(),
})
export type PayoutForm = z.input<typeof payoutFormSchema>

export const PAYOUT_PARSE_OPTIONS = {
  error: fieldErrorMap({ period_from: invalidDate, period_to: invalidDate }),
}

type PayoutBody = { affiliate_id: string; period_from: Date; period_to: Date }

export const toPayoutBody = (
  form: PayoutForm,
): { body: PayoutBody } | { error: string; field: keyof PayoutForm } => {
  const { affiliate_id, period_from, period_to } = form
  if (!affiliate_id) {
    return { error: t("ecom-affiliate", "payoutForm.errors.affiliate"), field: "affiliate_id" }
  }
  if (!period_from) {
    return { error: t("ecom-affiliate", "payoutForm.errors.fromRequired"), field: "period_from" }
  }
  if (!period_to) {
    return { error: t("ecom-affiliate", "payoutForm.errors.toRequired"), field: "period_to" }
  }
  if (period_to.getTime() <= period_from.getTime()) {
    return { error: t("ecom-affiliate", "payoutForm.errors.toAfterFrom"), field: "period_to" }
  }
  return { body: { affiliate_id, period_from, period_to } }
}

// validator ของ mark-paid เป็น `min(1).optional()` — ว่าง/ช่องว่างล้วนต้องไม่ส่ง key (ส่ง "" ได้ 400)
export const markPaidBody = (reference: string): { reference?: string } => {
  const trimmed = reference.trim()
  return trimmed ? { reference: trimmed } : {}
}

// ADM-24 (spec 08 กฎ 28b): params ของ useComboboxData (q/id/limit/offset) + active และ suspended ใน request เดียว
// เรียงชื่อฝั่ง server (order=name, tiebreak ด้วย id) → รายการเรียงชื่อข้ามหน้า ไม่เรียงซ้ำฝั่ง client; pending ไม่อยู่ในตัวเลือก
export type AffiliateOptionParams = { q?: string; id?: string; limit?: number; offset?: number }

export const affiliateOptionsQuery = (params: AffiliateOptionParams) => ({
  ...params,
  status: ["active", "suspended"] as Affiliate["status"][],
  order: "name",
  fields: "id,name,email,status",
})
