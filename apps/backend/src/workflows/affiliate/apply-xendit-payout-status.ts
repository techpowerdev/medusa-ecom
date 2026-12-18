import { ContainerRegistrationKeys, MathBN } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import AffiliateModuleService from "../../modules/affiliate/service"
import { XENDIT_PAYOUT_MODULE } from "../../modules/xendit-payout"
import type XenditPayoutModuleService from "../../modules/xendit-payout/service"
import type { XenditPayout } from "../../modules/xendit-payout/service"
import { getAffiliatePayoutAffiliateStep } from "./affiliate-payout"
import { withdrawalLockKey } from "./affiliate-withdrawal"
import { alertDuplicateRisk, payoutPaidLockKey } from "./approve-affiliate-withdrawal"

// spec 12 XP-6a (กฎ 12c, 13, 14; ADR-050 D5): นำสถานะจาก Xendit มาใช้กับ payout — ผู้เรียก: webhook (และ job/resolve ของ XP-7)
// สถานะตัดสินจาก GET เท่านั้น (ไม่ใช่ payload) และ **ไม่มี create** ในทางนี้ (กฎ 12c); ตรวจทั้งหมดก่อนเขียน

export type ApplyXenditPayoutStatusInput = {
  /** affiliate_payout.id (= reference_id ที่ส่ง Xendit) */
  payout_id: string
  /** id ของรายการฝั่ง Xendit ที่จะ GET (webhook: data.payout_id) */
  xendit_payout_id: string
}

export type XenditTransitionPlan = {
  status?: "paid" | "failed"
  xendit_status?: string
  failure_code?: string
}

// กฎ 14: สถานะปลายทางของ Xendit ที่ถือว่าโอนไม่สำเร็จ
const XENDIT_FAILED_STATUSES = new Set(["FAILED", "REJECTED", "COMPLIANCE_REJECTED", "CANCELLED", "EXPIRED"])

/**
 * กฎ 14 (pure): เดินหน้าอย่างเดียว, ซ้ำ/สลับลำดับ = no-op (ผลว่าง)
 * processing + SUCCEEDED → paid · processing + สถานะล้ม → failed (failure_code จาก Xendit หรือชื่อสถานะ) ·
 * processing + สถานะกลางทาง → บันทึก xendit_status · อื่น → ไม่เปลี่ยน (reversed/alert ของคู่ผิดปกติ = XP-6b)
 */
export function planXenditTransition(
  current: string,
  xendit: Pick<XenditPayout, "status" | "failure_code">
): XenditTransitionPlan {
  if (current !== "processing") {
    return {}
  }
  if (xendit.status === "SUCCEEDED") {
    return { status: "paid", xendit_status: xendit.status }
  }
  if (XENDIT_FAILED_STATUSES.has(xendit.status)) {
    return { status: "failed", xendit_status: xendit.status, failure_code: xendit.failure_code ?? xendit.status }
  }
  return { xendit_status: xendit.status }
}

/** GET /v3/payouts/{id} เท่านั้น (กฎ 12c) — ล้ม (Xendit ล่ม/timeout) → throw ให้ webhook ตอบ 503 */
export const fetchXenditPayoutStep = createStep(
  "fetch-xendit-payout",
  async (input: { xendit_payout_id: string }, { container }) => {
    const xendit: XenditPayoutModuleService = container.resolve(XENDIT_PAYOUT_MODULE)
    return new StepResponse(await xendit.getPayout(input.xendit_payout_id))
  }
)

type LinkResult = { proceed: boolean; status: string }

/**
 * กฎ 13b: ตรวจ reference_id = payout.id, THB, destination_amount = net_amount × 100 (MathBN) ก่อนเชื่อ id
 * - ไม่ตรง → ไม่เปลี่ยน (log เฉพาะ id; ops alert `mismatch` = XP-6b)
 * - payout มี id อื่นอยู่แล้ว → ไม่เปลี่ยน + ops alert duplicate_risk
 * - payout ยังไม่มี id → บันทึก id นี้ (ปิดกรณีผลไม่แน่ชัดของกฎ 11 โดยไม่ส่ง create); compensation ล้างกลับเป็น null
 */
export const linkXenditPayoutIdStep = createStep(
  "link-xendit-payout-id",
  async (input: { payout_id: string; xendit: XenditPayout }, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const payout = await service.retrieveAffiliatePayout(input.payout_id, {
      select: ["id", "affiliate_id", "method", "status", "currency", "net_amount", "raw_net_amount", "xendit_payout_id"],
    })
    const { xendit } = input
    const rawNet = (payout as unknown as { raw_net_amount?: { value: string } | null }).raw_net_amount
    const net = rawNet?.value ?? (payout.net_amount as unknown as string | null)

    const matches =
      payout.method === "xendit" &&
      xendit.reference_id === payout.id &&
      xendit.destination_currency === "THB" &&
      net !== null &&
      net !== undefined &&
      MathBN.eq(MathBN.mult(net, 100), xendit.destination_amount)
    if (!matches) {
      logger.warn(`xendit_payout_mismatch payout=${payout.id} xendit_payout_id=${xendit.payout_id}`)
      return new StepResponse<LinkResult, string | null>({ proceed: false, status: payout.status }, null)
    }

    if (payout.xendit_payout_id && payout.xendit_payout_id !== xendit.payout_id) {
      logger.warn(`xendit_payout_duplicate_risk payout=${payout.id} xendit_payout_id=${xendit.payout_id}`)
      await alertDuplicateRisk(container, payout.id, payout.affiliate_id, logger, {
        status: payout.status,
        xendit_payout_id: xendit.payout_id,
        note: `เสี่ยงจ่ายซ้ำ: Xendit มีสองรายการต่อ payout เดียว (ผูกไว้แล้ว ${payout.xendit_payout_id}) ตรวจใน dashboard ด้วย reference_id = payout id`,
      })
      return new StepResponse<LinkResult, string | null>({ proceed: false, status: payout.status }, null)
    }

    if (!payout.xendit_payout_id) {
      await service.updateAffiliatePayouts({ id: payout.id, xendit_payout_id: xendit.payout_id })
      logger.info(`xendit_payout_linked payout=${payout.id} xendit_payout_id=${xendit.payout_id}`)
      return new StepResponse<LinkResult, string | null>({ proceed: true, status: payout.status }, payout.id)
    }
    return new StepResponse<LinkResult, string | null>({ proceed: true, status: payout.status }, null)
  },
  async (linkedId, { container }) => {
    if (!linkedId) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.updateAffiliatePayouts({ id: linkedId, xendit_payout_id: null })
  }
)

export const planXenditTransitionStep = createStep(
  "plan-xendit-transition",
  async (input: { link: LinkResult; xendit: XenditPayout }) =>
    new StepResponse<XenditTransitionPlan>(input.link.proceed ? planXenditTransition(input.link.status, input.xendit) : {})
)

/**
 * ทำเฉพาะแผน → paid: entry `approved → paid` ใน entry_ids (reversed คงเดิม — ledger กฎ 5)
 * ไม่ใช้ markAffiliatePayoutEntriesPaidStep (ทาง manual — throw เมื่อไม่ใช่ draft); compensation paid → approved
 */
export const markXenditPayoutEntriesPaidStep = createStep(
  "mark-xendit-payout-entries-paid",
  async (input: { payout_id: string; plan: XenditTransitionPlan }, { container }) => {
    if (input.plan.status !== "paid") {
      return new StepResponse<string[], string[]>([], [])
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const payout = await service.retrieveAffiliatePayout(input.payout_id, { select: ["id", "entry_ids"] })
    const approved = await service.listAffiliateCommissionEntries(
      { id: payout.entry_ids as string[], status: "approved" },
      { select: ["id"] }
    )
    const ids = approved.map((e) => e.id)
    if (ids.length) {
      await service.updateAffiliateCommissionEntries({ selector: { id: ids, status: "approved" }, data: { status: "paid" } })
    }
    return new StepResponse(ids, ids)
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.updateAffiliateCommissionEntries({ selector: { id: ids, status: "paid" }, data: { status: "approved" } })
  }
)

type PayoutStatusSnapshot = {
  id: string
  status: string
  paid_at: Date | null
  reference: string | null
  xendit_status: string | null
  failure_code: string | null
}

type SetXenditPayoutStatusInput = { payout_id: string; xendit_payout_id: string; plan: XenditTransitionPlan }

type UpdatePayoutData = Extract<Parameters<AffiliateModuleService["updateAffiliatePayouts"]>[0], { id?: string }>

/** เขียนผลตามแผน (paid: paid_at + reference = xendit_payout_id; failed: failure_code) — compensation คืนค่าเดิม */
export const setXenditPayoutStatusStep = createStep(
  "set-xendit-payout-status",
  async (input: SetXenditPayoutStatusInput, { container }) => {
    const { plan } = input
    if (!plan.status && !plan.xendit_status) {
      return new StepResponse<string | null, PayoutStatusSnapshot | null>(null, null)
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const before = (await service.retrieveAffiliatePayout(input.payout_id, {
      select: ["id", "status", "paid_at", "reference", "xendit_status", "failure_code"],
    })) as unknown as PayoutStatusSnapshot

    await service.updateAffiliatePayouts({
      id: input.payout_id,
      xendit_status: plan.xendit_status,
      ...(plan.status ? { status: plan.status } : {}),
      ...(plan.status === "paid" ? { paid_at: new Date(), reference: input.xendit_payout_id } : {}),
      ...(plan.status === "failed" ? { failure_code: plan.failure_code } : {}),
    } as unknown as UpdatePayoutData)
    logger.info(
      `xendit_payout_status payout=${input.payout_id} status=${plan.status ?? before.status} xendit_status=${plan.xendit_status}` +
        (plan.failure_code ? ` failure_code=${plan.failure_code}` : "")
    )
    return new StepResponse<string | null, PayoutStatusSnapshot | null>(plan.status ?? before.status, before)
  },
  async (before, { container }) => {
    if (!before) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.updateAffiliatePayouts({ ...before } as unknown as UpdatePayoutData)
  }
)

export const applyXenditPayoutStatusWorkflow = createWorkflow(
  "apply-xendit-payout-status",
  function (input: ApplyXenditPayoutStatusInput) {
    // หัวข้อ Workflows: lock ลำดับเดียวกับ approve/reject — affiliate แล้ว payout-paid ทีละ step (LINE-N1)
    const affiliateId = getAffiliatePayoutAffiliateStep({ id: input.payout_id })
    const affiliateKey = transform({ affiliateId }, ({ affiliateId }) => withdrawalLockKey(affiliateId))
    const paidKey = transform({ input }, ({ input }) => payoutPaidLockKey(input.payout_id))
    acquireLockStep({ key: affiliateKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-lock" })
    acquireLockStep({ key: paidKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-paid-lock" })

    const xendit = fetchXenditPayoutStep({ xendit_payout_id: input.xendit_payout_id })
    const link = linkXenditPayoutIdStep({ payout_id: input.payout_id, xendit })
    const plan = planXenditTransitionStep({ link, xendit })
    markXenditPayoutEntriesPaidStep({ payout_id: input.payout_id, plan })
    const status = setXenditPayoutStatusStep({ payout_id: input.payout_id, xendit_payout_id: input.xendit_payout_id, plan })

    const keys = transform({ affiliateKey, paidKey }, ({ affiliateKey, paidKey }) => [paidKey, affiliateKey])
    // ปล่อย lock ล้มไม่ย้อนผลที่เขียนแล้ว (lock หมดอายุเองใน ttl) — แบบ approve
    releaseLockStep({ key: keys }).config({ name: "release-affiliate-payout-locks", continueOnPermanentFailure: true })
    return new WorkflowResponse({ status, plan })
  }
)
