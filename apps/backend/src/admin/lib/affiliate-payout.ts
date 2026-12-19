import { castNumber, getLocaleAmount } from "@medusajs/dashboard/lib"
import { getI18n } from "react-i18next"
import { z } from "zod"
import { PAYOUT_ACTION_ERROR_MESSAGES } from "../../modules/affiliate/errors"
import type { MaskedPayoutDestination } from "../../modules/affiliate/utils/payout-info"
import { findXenditThBank } from "../../modules/xendit-payout/banks"
import { t } from "../i18n/t"
import type { AdminPayoutDetail, Affiliate, Payout, PayoutStatus } from "./affiliate"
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

/** XP-8b: สีของป้ายสถานะ (ค่าที่ไม่รู้จัก = สีของ rejected) */
const STATUS_COLORS = {
  draft: "orange",
  requested: "orange",
  processing: "blue",
  paid: "green",
  failed: "red",
  rejected: "grey",
  reversed: "red",
} as const satisfies Record<PayoutStatus, "green" | "red" | "blue" | "orange" | "grey">

export const payoutStatusColor = (status: PayoutStatus) => STATUS_COLORS[status] ?? STATUS_COLORS.rejected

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
 * กฎ 8, 17, 30 (XP-N8): ปลายทางของ prompt อนุมัติ — snapshot ของ payout (อนุมัติซ้ำหลัง Xendit ปฏิเสธ) ใช้เลย;
 * ไม่มี → GET /admin/affiliate/payouts/:id สด แล้วใช้ `destination ?? destination_preview` (backend mask แล้ว ไม่ดึง payout_info เต็ม)
 * null = ยังไม่พร้อมโอน (กฎ 7)
 */
export const approveDestinationOf = async (
  payout: Pick<Payout, "id" | "destination">,
  fetchPayout: (id: string) => Promise<AdminPayoutDetail>
): Promise<MaskedPayoutDestination | null> => {
  if (payout.destination) {
    return payout.destination
  }
  const { payout: fresh } = await fetchPayout(payout.id)
  return fresh.destination ?? fresh.destination_preview ?? null
}

/**
 * "<ธนาคาร> ••••⍽1234" / "PromptPay mobile ••••⍽5678" — ชื่อธนาคารตามภาษาของ admin; null = ยังไม่มีข้อมูลที่โอนได้
 * ⍽ = U+00A0: "••••" กับ 4 ตัวท้ายไม่ตัดแยกบรรทัด (spec 12 กฎ 34)
 */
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
  return `${name} ••••\u00a0${destination.account_last4}`
}

// ADR-028: รหัส error ของ approve/reject → key ข้อความ (`payouts.errors.*`) — ข้อความ backend ที่ใช้หารหัสอยู่ใน modules/affiliate/errors.ts
const PAYOUT_ERROR_KEYS: Record<string, string> = {
  XENDIT_PAYOUT_REJECTED: "xenditRejected",
  AFFILIATE_PAYOUT_NOT_REQUESTED: "notRequested",
  AFFILIATE_NOT_ACTIVE: "notActive",
  AFFILIATE_PAYOUT_INFO_REQUIRED: "payoutInfoRequired",
  AFFILIATE_WITHDRAWAL_UNAVAILABLE: "unavailable",
  AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM: "aboveMaximum",
}

export const payoutActionErrorMessage = (error: Error): string => {
  const known = PAYOUT_ACTION_ERROR_MESSAGES.find(({ message, prefix }) =>
    prefix ? error.message.startsWith(message) : error.message === message
  )
  if (!known) {
    return error.message
  }
  const detail = known.prefix ? error.message.slice(known.message.length) : undefined
  // XP-N15 (spec 12 กฎ 37e, 38): เพดานจาก backend เป็นเลขดิบ ("700000") → เงินแบบตาราง Payouts (THB เท่านั้น — กฎ 4)
  if (known.code === "AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM" && detail) {
    return t("ecom-affiliate", "payouts.errors.aboveMaximum", { amount: getLocaleAmount(castNumber(detail), "thb") })
  }
  return t("ecom-affiliate", `payouts.errors.${PAYOUT_ERROR_KEYS[known.code]}`, { code: detail })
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
