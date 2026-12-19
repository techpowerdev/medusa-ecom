import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { BigNumberInput } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import { AFFILIATE_PAYOUT_NOT_MANUAL, AFFILIATE_PAYOUT_NOT_MANUAL_MESSAGE } from "../../modules/affiliate/errors"
import AffiliateModuleService from "../../modules/affiliate/service"
import { buildPayout } from "../../modules/affiliate/utils/payout"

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
 * Q8 / rule 19: approved + reversed entries (reversed only when its source line is approved/paid — owner 2026-10-26)
 * created before period_to that are not in any payout yet
 * (filtered in the DB). Entries left over from an earlier round (net ≤ 0) are picked up here — that is the carry-over.
 */
export const prepareAffiliatePayoutStep = createStep(
  "prepare-affiliate-payout",
  async (input: CreateAffiliatePayoutInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.retrieveAffiliate(input.affiliate_id, { select: ["id"] })

    const entries = await service.listPayableCommissionEntries({
      affiliate_id: input.affiliate_id,
      period_to: input.period_to,
    })

    const draft = buildPayout(entries)
    if (!draft) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Nothing to pay: no unpaid approved entries or the net amount is not positive"
      )
    }

    // manual ส่ง status เองอย่างชัดเจน (ไม่พึ่ง validator ของ route — review #848)
    return new StepResponse({ ...input, ...draft, status: "draft" as const })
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
    const payout = await service.retrieveAffiliatePayout(input.id, { select: ["id", "method", "status", "entry_ids"] })
    assertManualPayout(payout)
    if (payout.status !== "draft") {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Payout is already paid")
    }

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
    const key = transform({ input }, ({ input }) => payoutPaidLockKey(input.id))
    acquireLockStep({ key, timeout: 5, ttl: 30 })

    markAffiliatePayoutEntriesPaidStep({ id: input.id })
    const payout = setAffiliatePayoutPaidStep(input)

    releaseLockStep({ key })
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
