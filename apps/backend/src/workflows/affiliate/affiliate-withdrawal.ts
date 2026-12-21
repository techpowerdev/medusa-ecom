import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MathBN, MedusaError } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import {
  AFFILIATE_PAYOUT_INFO_REQUIRED,
  AFFILIATE_PAYOUT_INFO_REQUIRED_MESSAGE,
  AFFILIATE_PAYOUT_NOT_REQUESTED,
  AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM,
  AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED,
  AFFILIATE_WITHDRAWAL_BELOW_MINIMUM,
  AFFILIATE_WITHDRAWAL_IN_PROGRESS,
  AFFILIATE_WITHDRAWAL_UNAVAILABLE,
  AFFILIATE_WITHDRAWAL_UNAVAILABLE_MESSAGE,
  PAYOUT_NOT_REJECTABLE_MESSAGE,
} from "../../modules/affiliate/errors"
import AffiliateModuleService from "../../modules/affiliate/service"
import { getPayeeMissing, type PayeeMissingCode, type PayeeProfileState } from "../../modules/affiliate/utils/payee-profile"
import { buildPayout } from "../../modules/affiliate/utils/payout"
import { isXenditPayoutReady, payeeBankOf, type PayeePayoutSource } from "../../modules/affiliate/utils/payout-info"
import {
  AFFILIATE_SETTING_SCOPE,
  readWithdrawalFee,
  type StoredAffiliateSetting,
} from "../../modules/affiliate/utils/withdrawal-fee"
import {
  computeWithholding,
  readWhtRate,
  toWhtPayee,
  type StoredWhtRateSetting,
} from "../../modules/affiliate/utils/withholding"
import { XENDIT_PAYOUT_MODULE } from "../../modules/xendit-payout"
import { findXenditThBank } from "../../modules/xendit-payout/banks"
import { XENDIT_TH_MAXIMUM_NET } from "../../modules/xendit-payout/limits"
import { createAffiliatePayoutStep, getAffiliatePayoutAffiliateStep, payoutPaidLockKey } from "./affiliate-payout"

// spec 12 (XP-4, ADR-050): affiliate ขอถอนยอดที่ approved ผ่าน Xendit — เงินเป็น BigNumber/MathBN ตลอดทาง (กฎ 3: ห้ามแปลงเป็น number)
export const WITHDRAWAL_CURRENCY = "thb"
/** กฎ 4: ขั้นต่ำคิดจากยอดขอถอน (ก่อนหักค่าธรรมเนียม — owner ข้อ 3); กฎ 43c: และยอดสุทธิ > 0 */
export const WITHDRAWAL_MINIMUM = "500"
/** payout xendit ที่ยังค้าง — มีแล้วขอใหม่ไม่ได้ (กฎ 5) */
const OPEN_STATUSES = ["requested", "processing"]

/** key เดียวกับ create-affiliate-payout (manual) — คำขอถอนกับ payout manual ของ affiliate เดียวกันทำทีละรายการ (กฎ 12a, 12d) */
export const withdrawalLockKey = (affiliateId: string) => `affiliate-payout:${affiliateId}`

export type DestinationHint = { label: string; account_last4: string }

/**
 * กฎ 6 (Q-XP-3 = ก), 41d, 42b: ชื่อธนาคาร + 4 ตัวท้ายของบัญชีใน profile — ก้อน bank ไม่พร้อม (กฎ 7, 41) / ไม่มีแถว → null;
 * ไม่คืนเลขเต็ม/ชื่อบัญชี
 */
export const toDestinationHint = (profile: PayeePayoutSource | null | undefined): DestinationHint | null => {
  const bank = payeeBankOf(profile)
  if (!bank || !isXenditPayoutReady(bank)) {
    return null
  }
  return {
    label: findXenditThBank(bank.bank_code)!.name_th,
    account_last4: bank.account_number.slice(-4),
  }
}

/** spec 12 กฎ 42: profile ของ affiliate (1:1) — ไม่มีแถว (affiliate เดิม) → null */
export const retrievePayeeProfile = async (service: AffiliateModuleService, affiliateId: string) => {
  const [profile] = await service.listAffiliatePayeeProfiles({ affiliate_id: affiliateId }, { take: 1 })
  return (profile as unknown as PayeeProfileState | undefined) ?? null
}

export type WithdrawalQuote = {
  /** กฎ 19, 22, 43a: module xendit_payout ลงทะเบียน (ตั้ง XENDIT_SECRET_KEY) และตั้งค่าธรรมเนียม + อัตราหักภาษีแล้ว */
  enabled: boolean
  amount: string
  fee: string | null
  /** กฎ 43b, f: อัตรา (เปอร์เซ็นต์) และภาษีหัก ณ ที่จ่ายของยอดนี้ — null = ยังไม่ตั้งอัตรา */
  wht_rate: string | null
  wht_amount: string | null
  /** กฎ 43b: amount − wht_amount − fee */
  net_amount: string | null
  currency_code: string
  minimum: string
  /** กฎ 4, 37b, 41c: เพดานยอดสุทธิค่าเดียว — เกินให้แอดมินจ่ายทาง manual */
  maximum_net: string
  /** spec 13 กฎ 8: `payee_missing` ว่าง (profile ครบ + verified) */
  payout_ready: boolean
  /** spec 13 กฎ 7–8: รหัสที่ยังขาดของ profile (ลำดับคงที่) */
  payee_missing: PayeeMissingCode[]
  destination_hint: DestinationHint | null
  open_payout_id: string | null
  /** ใช้ภายใน (ไม่ส่งให้ portal) */
  entry_ids: string[]
  period_from: Date
  period_to: Date
}

/** ยอดเงินเป็น string ทศนิยมเต็ม (ไม่ผ่าน float) */
const money = (value: Parameters<typeof MathBN.convert>[0]) => MathBN.convert(value).toFixed()

const invalid = (code: string, message: string) => new MedusaError(MedusaError.Types.INVALID_DATA, message, code)
const conflict = (code: string, message: string) => new MedusaError(MedusaError.Types.CONFLICT, message, code)

/**
 * XP-N3 กฎ 25c: entry หลายสกุลปน → `buildPayout` throw `invalid_data` ไม่มี code — ทางถอน (GET + POST) แปลงเป็น
 * `AFFILIATE_WITHDRAWAL_UNAVAILABLE` (ทาง manual `create-affiliate-payout` เรียก buildPayout ตรง คงเดิม)
 */
const buildPayoutForWithdrawal = (entries: Parameters<typeof buildPayout>[0]) => {
  try {
    return buildPayout(entries, { exact: true })
  } catch (error) {
    if (MedusaError.isMedusaError(error) && error.type === MedusaError.Types.INVALID_DATA) {
      throw invalid(AFFILIATE_WITHDRAWAL_UNAVAILABLE, "Withdrawals are only available in THB")
    }
    throw error
  }
}

/**
 * ยอดถอนได้ ณ เวลา `now` (กฎ 3, 6, 7, 19, 22) — อ่านอย่างเดียวภายใน module affiliate
 * GET /affiliate/me/withdrawable ใช้แสดง และ validateWithdrawalStep ใช้ตรวจใต้ lock
 */
export async function quoteWithdrawal(
  container: MedusaContainer,
  affiliateId: string,
  now: Date = new Date()
): Promise<WithdrawalQuote> {
  const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

  // spec 12 กฎ 42 (KYC-5a): บัญชี + ความพร้อมอ่านจาก profile (ข้อมูลรับเงินเดิมบนแถว affiliate ถูกลบ — spec 13 กฎ 22)
  const profile = await retrievePayeeProfile(service, affiliateId)
  const [setting] = await service.listAffiliateSettings(
    { scope: AFFILIATE_SETTING_SCOPE },
    { select: ["withdrawal_fee", "raw_withdrawal_fee", "withdrawal_wht_rate", "raw_withdrawal_wht_rate"], take: 1 }
  )
  const fee = readWithdrawalFee(setting as StoredAffiliateSetting | undefined, logger)
  const whtRate = readWhtRate(setting as StoredWhtRateSetting | undefined, logger)
  const [open] = await service.listAffiliatePayouts(
    { affiliate_id: affiliateId, method: "xendit", status: OPEN_STATUSES as ("requested" | "processing")[] },
    { select: ["id"], take: 1 }
  )

  const entries = await service.listPayableCommissionEntries({ affiliate_id: affiliateId, period_to: now })
  const draft = buildPayoutForWithdrawal(entries)
  const amount = draft ? draft.amount : MathBN.convert(0)
  const entry_ids = draft?.entry_ids ?? []

  // กฎ 3: period_from = created_at ต่ำสุดของ entry ในคำขอ
  const [first] = entry_ids.length
    ? await service.listAffiliateCommissionEntries(
        { id: entry_ids },
        { select: ["created_at"], order: { created_at: "ASC" }, take: 1 }
      )
    : []

  const missing = getPayeeMissing(profile)
  const whtAmount = whtRate === null ? null : computeWithholding(amount, whtRate)
  return {
    enabled: container.hasRegistration(XENDIT_PAYOUT_MODULE) && fee !== null && whtRate !== null,
    amount: money(amount),
    fee,
    wht_rate: whtRate,
    wht_amount: whtAmount,
    net_amount: fee === null || whtAmount === null ? null : money(MathBN.sub(amount, whtAmount, fee)),
    currency_code: draft?.currency ?? WITHDRAWAL_CURRENCY,
    minimum: WITHDRAWAL_MINIMUM,
    maximum_net: XENDIT_TH_MAXIMUM_NET,
    payout_ready: missing.length === 0,
    payee_missing: missing,
    destination_hint: toDestinationHint(profile),
    open_payout_id: open?.id ?? null,
    entry_ids,
    period_from: first ? new Date(first.created_at) : now,
    period_to: now,
  }
}

export type RequestAffiliateWithdrawalInput = {
  affiliate_id: string
  /** ค่าที่ portal แสดงก่อนยืนยัน (กฎ 5) */
  expected_amount: string
  expected_fee: string
  /** กฎ 43d: ภาษีที่ portal แสดงก่อนยืนยัน */
  expected_wht_amount: string
}

/** กฎ 5: ตรวจตามลำดับ (อ่านอย่างเดียว — รันใต้ lock ก่อนเขียน payout ซึ่งเป็น step สุดท้าย) */
export const validateWithdrawalStep = createStep(
  "validate-withdrawal",
  async (input: RequestAffiliateWithdrawalInput, { container }) => {
    const quote = await quoteWithdrawal(container, input.affiliate_id)

    if (
      !quote.enabled ||
      quote.fee === null ||
      quote.wht_rate === null ||
      quote.wht_amount === null ||
      quote.net_amount === null
    ) {
      throw invalid(AFFILIATE_WITHDRAWAL_UNAVAILABLE, AFFILIATE_WITHDRAWAL_UNAVAILABLE_MESSAGE)
    }
    // spec 13 กฎ 8 (KYC-5a): profile ครบ + verified — ตำแหน่งเดียวกับการตรวจข้อมูลรับเงินเดิม (spec 12 กฎ 5, 42b)
    if (!quote.payout_ready) {
      throw invalid(AFFILIATE_PAYOUT_INFO_REQUIRED, AFFILIATE_PAYOUT_INFO_REQUIRED_MESSAGE)
    }
    if (quote.open_payout_id) {
      throw conflict(AFFILIATE_WITHDRAWAL_IN_PROGRESS, "A withdrawal request is already in progress")
    }
    if (
      !MathBN.eq(quote.amount, input.expected_amount) ||
      !MathBN.eq(quote.fee, input.expected_fee) ||
      !MathBN.eq(quote.wht_amount, input.expected_wht_amount)
    ) {
      throw conflict(
        AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED,
        `Withdrawable amount changed: amount ${quote.amount}, fee ${quote.fee}, withholding tax ${quote.wht_amount}`
      )
    }
    if (quote.currency_code !== WITHDRAWAL_CURRENCY) {
      throw invalid(AFFILIATE_WITHDRAWAL_UNAVAILABLE, "Withdrawals are only available in THB")
    }
    // กฎ 43c: ยอดสุทธิหลังหักภาษี + ค่าธรรมเนียมต้อง > 0
    if (MathBN.lt(quote.amount, WITHDRAWAL_MINIMUM) || MathBN.lte(quote.net_amount, 0)) {
      throw invalid(AFFILIATE_WITHDRAWAL_BELOW_MINIMUM, `Minimum withdrawal is ${WITHDRAWAL_MINIMUM}`)
    }
    // กฎ 37c, 41c: เพดานยอดสุทธิ (อ่านใต้ lock)
    if (MathBN.gt(quote.net_amount, quote.maximum_net)) {
      throw invalid(
        AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM,
        `Maximum net withdrawal for this destination is ${quote.maximum_net}`
      )
    }

    // กฎ 43e: snapshot ตัวตนผู้รับ — profile ครบ + verified แล้ว (payout_ready) อ่านใต้ lock เดียวกับการตรวจ
    const profile = await retrievePayeeProfile(container.resolve(AFFILIATE_MODULE), input.affiliate_id)
    const wht_payee = toWhtPayee(profile!)

    return new StepResponse({
      affiliate_id: input.affiliate_id,
      period_from: quote.period_from,
      period_to: quote.period_to,
      amount: quote.amount,
      currency: quote.currency_code,
      entry_ids: quote.entry_ids,
      method: "xendit" as const,
      status: "requested" as const,
      fee: quote.fee,
      wht_rate: quote.wht_rate,
      wht_amount: quote.wht_amount,
      wht_payee,
      net_amount: quote.net_amount,
      requested_at: quote.period_to,
    })
  }
)

export const requestAffiliateWithdrawalWorkflow = createWorkflow(
  "request-affiliate-withdrawal",
  function (input: RequestAffiliateWithdrawalInput) {
    const key = transform({ input }, ({ input }) => withdrawalLockKey(input.affiliate_id))
    acquireLockStep({ key, timeout: 5, ttl: 30 })

    const draft = validateWithdrawalStep(input)
    // step สุดท้ายที่เขียน (compensation ลบแถว — ของเดิม)
    const payout = createAffiliatePayoutStep(draft)

    releaseLockStep({ key })
    return new WorkflowResponse(payout)
  }
)

// ---------------------------------------------------------------------------
// spec 12 XP-5b: แอดมินปฏิเสธคำขอถอน (กฎ 2, 9) — payout → rejected คืน entry ให้ถอนใหม่ได้ทันที (SQL กฎ 2) โดยไม่แตะ entry

export type RejectAffiliateWithdrawalInput = {
  id: string
  /** trim แล้วจาก validator (1–500) — ไม่ส่ง = null */
  reason?: string | null
}

/** กฎ 9: reject ได้เฉพาะ xendit `requested` — ตรวจแล้วเขียนใน step เดียว (step สุดท้ายที่เขียน, ใต้สอง lock) */
export const rejectAffiliateWithdrawalStep = createStep(
  "reject-affiliate-withdrawal",
  async (input: RejectAffiliateWithdrawalInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const payout = await service.retrieveAffiliatePayout(input.id, { select: ["id", "method", "status"] })
    if (payout.method !== "xendit" || payout.status !== "requested") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        PAYOUT_NOT_REJECTABLE_MESSAGE,
        AFFILIATE_PAYOUT_NOT_REQUESTED
      )
    }
    const updated = await service.updateAffiliatePayouts({
      id: input.id,
      status: "rejected",
      rejection_reason: input.reason ?? null,
    })
    return new StepResponse(updated, input.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.updateAffiliatePayouts({ id, status: "requested", rejection_reason: null })
  }
)

export const rejectAffiliateWithdrawalWorkflow = createWorkflow(
  "reject-affiliate-withdrawal",
  function (input: RejectAffiliateWithdrawalInput) {
    // lock ลำดับตายตัว affiliate → payout-paid ทีละ step (spec 05 กฎ 25, LINE-N1) — key เดียวกับ request/manual/mark-paid/cancel
    const affiliateId = getAffiliatePayoutAffiliateStep({ id: input.id })
    const affiliateKey = transform({ affiliateId }, ({ affiliateId }) => withdrawalLockKey(affiliateId))
    const paidKey = transform({ input }, ({ input }) => payoutPaidLockKey(input.id))
    acquireLockStep({ key: affiliateKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-lock" })
    acquireLockStep({ key: paidKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-paid-lock" })

    const payout = rejectAffiliateWithdrawalStep(input)

    const keys = transform({ affiliateKey, paidKey }, ({ affiliateKey, paidKey }) => [paidKey, affiliateKey])
    releaseLockStep({ key: keys })
    return new WorkflowResponse(payout)
  }
)
