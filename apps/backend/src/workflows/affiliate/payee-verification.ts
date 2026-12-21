import { MedusaError } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import {
  AFFILIATE_PAYEE_CHANGED,
  AFFILIATE_PAYEE_CHANGED_MESSAGE,
  AFFILIATE_PAYEE_INCOMPLETE,
  AFFILIATE_PAYEE_INCOMPLETE_MESSAGE,
} from "../../modules/affiliate/errors"
import AffiliateModuleService from "../../modules/affiliate/service"
import { getPayeeMissing, type PayeeProfileState } from "../../modules/affiliate/utils/payee-profile"
import { withdrawalLockKey } from "./affiliate-withdrawal"

// spec 13 KYC-7b1 (กฎ 7, 8, 20): แอดมิน verify/reject ข้อมูลผู้รับเงิน — ใต้ lock `affiliate-payout:<affiliate_id>` ตัวเดียวกับคำขอถอน
// และการแก้ profile/เอกสารของ affiliate (review #915 nit 5) → ไม่สลับกับการเขียนของ affiliate; ตรวจครบก่อนเขียน (บทเรียน #813)

export type PayeeVerificationDecision = { status: "verified"; actor_id: string } | { status: "rejected"; reason: string }

export type SetPayeeVerificationInput = {
  affiliate_id: string
  /** updated_at ของข้อมูลที่แอดมินเห็น — ไม่ตรงแถวปัจจุบัน → 409 AFFILIATE_PAYEE_CHANGED */
  expected_updated_at: Date
  decision: PayeeVerificationDecision
}

type PayeeRow = PayeeProfileState & { id: string; updated_at: Date | string } & Record<string, unknown>

/** field ที่ผลการตรวจเขียน — compensation คืนค่าเดิมทุกตัว */
const VERIFICATION_FIELDS = ["verification_status", "verified_at", "verified_by", "rejection_reason"] as const

const changesOf = (decision: PayeeVerificationDecision) =>
  decision.status === "verified"
    ? { verification_status: "verified", verified_at: new Date(), verified_by: decision.actor_id, rejection_reason: null }
    : { verification_status: "rejected", verified_at: null, verified_by: null, rejection_reason: decision.reason }

/**
 * กฎ 20: expected_updated_at ต้องตรง (เทียบระดับ ms เท่ากับค่าที่ API ส่งออก — แบบ AF-N5) → verify ต้องไม่ขาดอะไรนอกจาก `verification` (กฎ 7)
 * → เขียนผลการตรวจ; compensation คืนค่าเดิม
 */
export const setPayeeVerificationStep = createStep(
  "set-payee-verification",
  async (input: SetPayeeVerificationInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const [row] = (await service.listAffiliatePayeeProfiles({ affiliate_id: input.affiliate_id })) as PayeeRow[]
    if (!row) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Payee profile not found")
    }
    if (new Date(input.expected_updated_at).getTime() !== new Date(row.updated_at).getTime()) {
      throw new MedusaError(
        MedusaError.Types.CONFLICT,
        AFFILIATE_PAYEE_CHANGED_MESSAGE,
        AFFILIATE_PAYEE_CHANGED
      )
    }
    if (input.decision.status === "verified" && getPayeeMissing(row).some((code) => code !== "verification")) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        AFFILIATE_PAYEE_INCOMPLETE_MESSAGE,
        AFFILIATE_PAYEE_INCOMPLETE
      )
    }

    const previous: Record<string, unknown> = { id: row.id }
    for (const key of VERIFICATION_FIELDS) {
      previous[key] = row[key] ?? null
    }
    const updated = await service.updateAffiliatePayeeProfiles({ id: row.id, ...changesOf(input.decision) } as never)
    return new StepResponse(updated, previous)
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.updateAffiliatePayeeProfiles(previous as never)
  }
)

/** lock → ตรวจ + เขียน → release (verify และ reject ใช้ workflow เดียว ต่างกันที่ `decision`) */
export const setAffiliatePayeeVerificationWorkflow = createWorkflow(
  "set-affiliate-payee-verification",
  function (input: SetPayeeVerificationInput) {
    const key = transform({ input }, ({ input }) => withdrawalLockKey(input.affiliate_id))
    acquireLockStep({ key, timeout: 5, ttl: 30 })

    const row = setPayeeVerificationStep(input)

    releaseLockStep({ key })
    return new WorkflowResponse(row)
  }
)
