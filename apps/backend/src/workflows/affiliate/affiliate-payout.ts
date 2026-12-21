import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { BigNumberInput } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MathBN, MedusaError } from "@medusajs/framework/utils"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import {
  AFFILIATE_PAYOUT_INFO_MISSING_MESSAGE_PREFIX,
  AFFILIATE_PAYOUT_INFO_REQUIRED,
  AFFILIATE_PAYOUT_NOT_MANUAL,
  AFFILIATE_PAYOUT_NOT_MANUAL_MESSAGE,
  AFFILIATE_WHT_RATE_REQUIRED,
  AFFILIATE_WHT_RATE_REQUIRED_MESSAGE,
  AFFILIATE_WHT_SNAPSHOT_MISSING_MESSAGE,
} from "../../modules/affiliate/errors"
import AffiliateModuleService from "../../modules/affiliate/service"
import { getPayeeMissing, type PayeeProfileState } from "../../modules/affiliate/utils/payee-profile"
import { buildPayout } from "../../modules/affiliate/utils/payout"
import { AFFILIATE_SETTING_SCOPE } from "../../modules/affiliate/utils/withdrawal-fee"
import {
  computeWithholding,
  readWhtRate,
  toWhtPayee,
  type StoredWhtRateSetting,
  type WhtPayee,
} from "../../modules/affiliate/utils/withholding"

export type CreateAffiliatePayoutInput = {
  affiliate_id: string
  period_from: Date
  period_to: Date
}

export type CancelAffiliatePayoutInput = { id: string }

export type MarkAffiliatePayoutPaidInput = {
  id: string
  reference?: string | null
}

/**
 * spec 13 กฎ 25 (KYC-12a): ทาง manual ต้องมี profile ครบ + verified (`missing` ว่าง) — ไม่มี override ของแอดมิน
 * อ่านอย่างเดียว เรียกใต้ lock `affiliate-payout:<affiliate_id>` ก่อนเขียนใดๆ (บทเรียน #813); message มีเฉพาะรหัส ไม่มีค่าของผู้ใช้
 */
const assertPayeeVerified = async (service: AffiliateModuleService, affiliateId: string) => {
  // อ่านตรงแบบ retrievePayeeProfile (affiliate-withdrawal.ts import ไฟล์นี้ — import กลับจะวนตอนโหลด workflow)
  const [profile] = await service.listAffiliatePayeeProfiles({ affiliate_id: affiliateId }, { take: 1 })
  const state = (profile as unknown as PayeeProfileState | undefined) ?? null
  const missing = getPayeeMissing(state)
  if (missing.length) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `${AFFILIATE_PAYOUT_INFO_MISSING_MESSAGE_PREFIX}${missing.join(", ")}`,
      AFFILIATE_PAYOUT_INFO_REQUIRED
    )
  }
  return state!
}

const whtRateRequired = (message: string) =>
  new MedusaError(MedusaError.Types.INVALID_DATA, message, AFFILIATE_WHT_RATE_REQUIRED)

/**
 * Q8 / rule 19: approved + reversed entries (reversed only when its source line is approved/paid — owner 2026-10-26)
 * created before period_to that are not in any payout yet
 * (filtered in the DB). Entries left over from an earlier round (net ≤ 0) are picked up here — that is the carry-over.
 */
export const prepareAffiliatePayoutStep = createStep(
  "prepare-affiliate-payout",
  async (input: CreateAffiliatePayoutInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.retrieveAffiliate(input.affiliate_id, { select: ["id"] })
    const profile = await assertPayeeVerified(service, input.affiliate_id)

    // spec 12 กฎ 43a (XP-N19): ยังไม่ตั้งอัตราหักภาษี → ไม่สร้างแถว (อ่านอย่างเดียวใต้ lock ก่อนเขียน)
    const [setting] = await service.listAffiliateSettings(
      { scope: AFFILIATE_SETTING_SCOPE },
      { select: ["withdrawal_wht_rate", "raw_withdrawal_wht_rate"], take: 1 }
    )
    const whtRate = readWhtRate(
      setting as StoredWhtRateSetting | undefined,
      container.resolve(ContainerRegistrationKeys.LOGGER)
    )
    if (whtRate === null) {
      throw whtRateRequired(AFFILIATE_WHT_RATE_REQUIRED_MESSAGE)
    }

    const entries = await service.listPayableCommissionEntries({
      affiliate_id: input.affiliate_id,
      period_to: input.period_to,
    })

    // กฎ 43b: ยอดแบบ BigNumber (ไม่ผ่าน float) เพราะคิดภาษีต่อจากยอดนี้
    const draft = buildPayout(entries, { exact: true })
    const whtAmount = draft ? computeWithholding(draft.amount, whtRate) : null
    // กฎ 43b, c: manual ไม่มีค่าธรรมเนียม → net = amount − wht ต้อง > 0 (ไม่งั้น code เดิมของ Q8)
    const netAmount = draft && whtAmount !== null ? MathBN.sub(draft.amount, whtAmount) : null
    if (!draft || netAmount === null || MathBN.lte(netAmount, 0)) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Nothing to pay: no unpaid approved entries or the net amount is not positive"
      )
    }

    // manual ส่ง status เองอย่างชัดเจน (ไม่พึ่ง validator ของ route — review #848)
    return new StepResponse({
      ...input,
      amount: draft.amount.toFixed(),
      currency: draft.currency,
      entry_ids: draft.entry_ids,
      status: "draft" as const,
      // กฎ 43d, e: snapshot ตอนสร้าง draft
      wht_rate: whtRate,
      wht_amount: whtAmount!,
      net_amount: netAmount.toFixed(),
      wht_payee: toWhtPayee(profile),
    })
  }
)

// spec 12 XP-4: ผู้เรียกระบุ status เสมอ (manual = draft, ขอถอน = requested + method/fee/net_amount/requested_at; ยอดเป็น string ทศนิยม — MathBN)
export type CreateAffiliatePayoutStepInput = CreateAffiliatePayoutInput & {
  amount: BigNumberInput
  currency: string
  entry_ids: string[]
  method?: "manual" | "xendit"
  status: "draft" | "requested"
  fee?: BigNumberInput
  net_amount?: BigNumberInput
  requested_at?: Date
  /** XP-N19 กฎ 43d, e: snapshot ภาษีหัก ณ ที่จ่าย + ตัวตนผู้รับ (ทั้งสอง method) */
  wht_rate: BigNumberInput
  wht_amount: BigNumberInput
  wht_payee: WhtPayee
}

type CreatePayoutData = Exclude<Parameters<AffiliateModuleService["createAffiliatePayouts"]>[0], unknown[]>

export const createAffiliatePayoutStep = createStep(
  "create-affiliate-payout",
  async (input: CreateAffiliatePayoutStepInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    // type ที่ MedusaService สร้างจาก model.bigNumber() คือ number แต่ runtime รับ BigNumberInput (string) — ไม่ผ่าน float
    const data = input as unknown as CreatePayoutData
    const payout = await service.createAffiliatePayouts(data)
    return new StepResponse(payout, payout.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.deleteAffiliatePayouts(id)
  }
)

/** spec 12 กฎ 1: mark paid/cancel เป็นทาง manual เท่านั้น — ตรวจก่อนการตรวจ `draft` เดิม (payout xendit ทุกสถานะ) */
const assertManualPayout = (payout: { method?: string | null }) => {
  if (payout.method !== "manual") {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, AFFILIATE_PAYOUT_NOT_MANUAL_MESSAGE, AFFILIATE_PAYOUT_NOT_MANUAL)
  }
}

// Ledger rule 5: entries move forward only (approved → paid); reversed entries keep their status
export const markAffiliatePayoutEntriesPaidStep = createStep(
  "mark-affiliate-payout-entries-paid",
  async (input: { id: string }, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const payout = await service.retrieveAffiliatePayout(input.id, {
      select: ["id", "affiliate_id", "method", "status", "entry_ids", "wht_rate", "raw_wht_rate"],
    })
    assertManualPayout(payout)
    if (payout.status !== "draft") {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Payout is already paid")
    }
    // spec 12 กฎ 43d (XP-N19): draft ที่สร้างก่อน XP-N19 ไม่มี snapshot ภาษี → แอดมิน cancel แล้วสร้างใหม่
    const rawWhtRate = (payout as unknown as { raw_wht_rate?: unknown }).raw_wht_rate
    if ((rawWhtRate ?? payout.wht_rate) === null || (rawWhtRate ?? payout.wht_rate) === undefined) {
      throw whtRateRequired(AFFILIATE_WHT_SNAPSHOT_MISSING_MESSAGE)
    }
    // spec 13 กฎ 25b: ก่อนเขียนใดๆ — affiliate แก้ profile ไม่ได้ระหว่างนี้เพราะ workflow ถือ lock affiliate-payout:<id> (กฎ 25c)
    await assertPayeeVerified(service, payout.affiliate_id)

    const approved = await service.listAffiliateCommissionEntries(
      { id: payout.entry_ids as string[], status: "approved" },
      { select: ["id"] }
    )
    const ids = approved.map((e) => e.id)
    if (ids.length) {
      await service.updateAffiliateCommissionEntries({
        selector: { id: ids, status: "approved" },
        data: { status: "paid" },
      })
    }
    return new StepResponse(ids, ids)
  },
  // Compensation only undoes this uncommitted run (same exception as rule 15)
  async (ids, { container }) => {
    if (!ids?.length) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.updateAffiliateCommissionEntries({
      selector: { id: ids, status: "paid" },
      data: { status: "approved" },
    })
  }
)

export const setAffiliatePayoutPaidStep = createStep(
  "set-affiliate-payout-paid",
  async (input: MarkAffiliatePayoutPaidInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const payout = await service.updateAffiliatePayouts({
      id: input.id,
      status: "paid",
      paid_at: new Date(),
      reference: input.reference ?? null,
    })
    return new StepResponse(payout, input.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.updateAffiliatePayouts({ id, status: "draft", paid_at: null, reference: null })
  }
)

/** spec 05 กฎ 25: key ที่สองของ payout — mark-paid/cancel/approve/reject/webhook ต้องใช้ตัวนี้ตัวเดียว (สะกดต่าง = lock ไม่กันกัน) */
export const payoutPaidLockKey = (payoutId: string) => `affiliate-payout-paid:${payoutId}`

// Rule 25: read affiliate_id before taking any lock so cancel can lock the same key as create
export const getAffiliatePayoutAffiliateStep = createStep(
  "get-affiliate-payout-affiliate",
  async (input: CancelAffiliatePayoutInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const payout = await service.retrieveAffiliatePayout(input.id, { select: ["id", "affiliate_id"] })
    return new StepResponse(payout.affiliate_id)
  }
)

// Q9: cancelling a draft = soft-delete; entries are untouched (a draft never changes them) so rule 19 frees them
export const cancelAffiliatePayoutStep = createStep(
  "cancel-affiliate-payout",
  async (input: CancelAffiliatePayoutInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const payout = await service.retrieveAffiliatePayout(input.id, { select: ["id", "method", "status"] })
    assertManualPayout(payout)
    if (payout.status !== "draft") {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Only draft payouts can be cancelled")
    }
    await service.softDeleteAffiliatePayouts(input.id)
    return new StepResponse(input.id, input.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.restoreAffiliatePayouts(id)
  }
)

export const createAffiliatePayoutWorkflow = createWorkflow(
  "create-affiliate-payout",
  function (input: CreateAffiliatePayoutInput) {
    // Serialize per affiliate so two drafts cannot take the same entries
    const key = transform({ input }, ({ input }) => `affiliate-payout:${input.affiliate_id}`)
    acquireLockStep({ key, timeout: 5, ttl: 30 })

    const draft = prepareAffiliatePayoutStep(input)
    const payout = createAffiliatePayoutStep(draft)

    releaseLockStep({ key })
    return new WorkflowResponse(payout)
  }
)

export const markAffiliatePayoutPaidWorkflow = createWorkflow(
  "mark-affiliate-payout-paid",
  function (input: MarkAffiliatePayoutPaidInput) {
    // spec 13 กฎ 25c: ลำดับ lock ตายตัวแบบ cancel (affiliate → payout-paid) ทีละ key เป็น step แยก (บทเรียน LINE-N1)
    // affiliate key = key ที่การแก้ profile/verify ถือ (กฎ 11, 20) → profile ไม่เปลี่ยนระหว่างตรวจ
    const affiliateId = getAffiliatePayoutAffiliateStep(input)
    const affiliateKey = transform({ affiliateId }, ({ affiliateId }) => `affiliate-payout:${affiliateId}`)
    const paidKey = transform({ input }, ({ input }) => payoutPaidLockKey(input.id))
    acquireLockStep({ key: affiliateKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-lock" })
    acquireLockStep({ key: paidKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-paid-lock" })

    markAffiliatePayoutEntriesPaidStep({ id: input.id })
    const payout = setAffiliatePayoutPaidStep(input)

    const keys = transform({ affiliateKey, paidKey }, ({ affiliateKey, paidKey }) => [paidKey, affiliateKey])
    releaseLockStep({ key: keys })
    return new WorkflowResponse(payout)
  }
)

export const cancelAffiliatePayoutWorkflow = createWorkflow(
  "cancel-affiliate-payout",
  function (input: CancelAffiliatePayoutInput) {
    // Rule 25: fixed order affiliate → payout-paid, held until the end (incl. compensation).
    // affiliate key = create's key so a restored draft cannot overlap a new one;
    // payout-paid key = mark-paid's key so a payout cannot be cancelled while it is being paid
    const affiliateId = getAffiliatePayoutAffiliateStep(input)
    const affiliateKey = transform({ affiliateId }, ({ affiliateId }) => `affiliate-payout:${affiliateId}`)
    const paidKey = transform({ input }, ({ input }) => payoutPaidLockKey(input.id))
    acquireLockStep({ key: affiliateKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-lock" })
    acquireLockStep({ key: paidKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-paid-lock" })

    const id = cancelAffiliatePayoutStep(input)

    const keys = transform({ affiliateKey, paidKey }, ({ affiliateKey, paidKey }) => [paidKey, affiliateKey])
    releaseLockStep({ key: keys })
    return new WorkflowResponse(id)
  }
)
