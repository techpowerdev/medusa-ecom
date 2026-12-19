import { ContainerRegistrationKeys, MathBN } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { sendOpsAlert } from "../../lib/ops-alert"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import AffiliateModuleService from "../../modules/affiliate/service"
import { EmailTemplates } from "../../modules/resend/templates"
import { XENDIT_PAYOUT_MODULE } from "../../modules/xendit-payout"
import type XenditPayoutModuleService from "../../modules/xendit-payout/service"
import type { XenditPayout } from "../../modules/xendit-payout/service"
import { getAffiliatePayoutAffiliateStep, payoutPaidLockKey } from "./affiliate-payout"
import { withdrawalLockKey } from "./affiliate-withdrawal"
import { alertDuplicateRisk, XENDIT_PAYOUT_LOCK_TTL_S } from "./approve-affiliate-withdrawal"

// spec 12 XP-6a (กฎ 12c, 13, 14; ADR-050 D5): นำสถานะจาก Xendit มาใช้กับ payout — ผู้เรียก: webhook (และ job/resolve ของ XP-7)
// สถานะตัดสินจาก GET เท่านั้น (ไม่ใช่ payload) และ **ไม่มี create** ในทางนี้ (กฎ 12c); ตรวจทั้งหมดก่อนเขียน

export type ApplyXenditPayoutStatusInput = {
  /** affiliate_payout.id (= reference_id ที่ส่ง Xendit) */
  payout_id: string
  /** id ของรายการฝั่ง Xendit ที่จะ GET (webhook: data.payout_id) */
  xendit_payout_id: string
}

/**
 * เหตุของ ops alert จาก state machine (กฎ 15; `mismatch` อยู่ที่ linkXenditPayoutIdStep)
 * `unexpected_status` = "คู่อื่น" ของกฎ 14 (เช่น requested + ใดๆ) — กฎ 15 ไม่ได้ตั้งชื่อเหตุไว้
 */
export type XenditAlertReason = "insufficient_balance" | "reversed" | "duplicate_risk" | "unexpected_status"

export type XenditTransitionPlan = {
  status?: "paid" | "failed" | "reversed"
  xendit_status?: string
  failure_code?: string
  alert?: XenditAlertReason
  /** โอนสำเร็จแล้ว (SUCCEEDED หรือ REVERSED จาก processing): entry approved → paid + paid_at/reference */
  mark_entries_paid?: boolean
}

// กฎ 14: สถานะปลายทางของ Xendit ที่ถือว่าโอนไม่สำเร็จ
const XENDIT_FAILED_STATUSES = new Set(["FAILED", "REJECTED", "COMPLIANCE_REJECTED", "CANCELLED", "EXPIRED"])

/**
 * กฎ 14 (pure): เดินหน้าอย่างเดียว, ซ้ำ/สลับลำดับ = no-op (ผลว่าง)
 * processing + SUCCEEDED → paid · processing + สถานะล้ม → failed (failure_code จาก Xendit หรือชื่อสถานะ; INSUFFICIENT_BALANCE → alert) ·
 * processing + สถานะกลางทาง → บันทึก xendit_status · paid + REVERSED → reversed + alert (entry คง paid — Q-XP-4 = ก) ·
 * processing + REVERSED (webhook SUCCEEDED หาย) → เหมือน processing → paid → reversed: entry → paid + alert reversed ·
 * failed + SUCCEEDED → ไม่เปลี่ยน + alert duplicate_risk · ซ้ำ (paid + SUCCEEDED, failed + สถานะล้ม, reversed + REVERSED) → no-op ·
 * คู่อื่น → ไม่เปลี่ยน + alert unexpected_status
 */
export function planXenditTransition(
  current: string,
  xendit: Pick<XenditPayout, "status" | "failure_code">
): XenditTransitionPlan {
  const status = xendit.status
  switch (current) {
    case "processing":
      if (status === "SUCCEEDED") {
        return { status: "paid", xendit_status: status, mark_entries_paid: true }
      }
      if (XENDIT_FAILED_STATUSES.has(status)) {
        const failure_code = xendit.failure_code ?? status
        return {
          status: "failed",
          xendit_status: status,
          failure_code,
          ...(failure_code === "INSUFFICIENT_BALANCE" ? { alert: "insufficient_balance" as const } : {}),
        }
      }
      if (status === "REVERSED") {
        return { status: "reversed", xendit_status: status, alert: "reversed", mark_entries_paid: true }
      }
      return { xendit_status: status }
    case "paid":
      if (status === "SUCCEEDED") return {}
      if (status === "REVERSED") return { status: "reversed", xendit_status: status, alert: "reversed" }
      return { alert: "unexpected_status" }
    case "failed":
      if (XENDIT_FAILED_STATUSES.has(status)) return {}
      if (status === "SUCCEEDED") return { alert: "duplicate_risk" }
      return { alert: "unexpected_status" }
    case "reversed":
      return status === "REVERSED" ? {} : { alert: "unexpected_status" }
    default:
      return { alert: "unexpected_status" }
  }
}

/** กฎ 15: ops alert ของ payout xendit — key ผูกกับเหตุการณ์ `xendit-payout:<payout_id>:<เหตุ>`; ไม่มีข้อมูลบัญชี (กฎ 17); ไม่ throw */
export async function alertXenditPayout(
  container: Parameters<typeof sendOpsAlert>[0],
  alert: {
    payout_id: string
    affiliate_id: string
    /** `unconfirmed`/`stuck` = job/resend ของ XP-7 (กฎ 15, 16b) */
    reason: XenditAlertReason | "mismatch" | "unconfirmed" | "stuck"
    status: string
    /** null = ยังไม่รู้ id ฝั่ง Xendit (unconfirmed — กฎ 16b) */
    xendit_payout_id: string | null
    xendit_status?: string | null
    failure_code?: string | null
    note: string
  },
  /** ต่อท้าย key เพื่อแยกเหตุการณ์ (เช่น unexpected_status:<ของเรา>_<Xendit>) */
  keySuffix?: string
) {
  try {
    await sendOpsAlert(container, {
      code: `XENDIT_PAYOUT_${alert.reason.toUpperCase()}`,
      template: EmailTemplates.XENDIT_PAYOUT_ALERT,
      idempotency_key: `xendit-payout:${alert.payout_id}:${alert.reason}${keySuffix ? `:${keySuffix}` : ""}`,
      resource_type: "affiliate_payout",
      resource_id: alert.payout_id,
      data: alert,
    })
  } catch {
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(`xendit_payout_alert_failed payout=${alert.payout_id} reason=${alert.reason}`)
  }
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

    const mismatched = [
      payout.method !== "xendit" && "method",
      xendit.reference_id !== payout.id && "reference_id",
      xendit.destination_currency !== "THB" && "destination_currency",
      (net === null || net === undefined || !MathBN.eq(MathBN.mult(net, 100), xendit.destination_amount)) && "destination_amount",
    ].filter(Boolean)
    if (mismatched.length) {
      // XP-6b (กฎ 13b, 15): แทน log warn ด้วย ops alert — บอกแค่ชื่อ field ที่ไม่ตรง ไม่ใส่ค่า/ข้อมูลบัญชี
      await alertXenditPayout(container, {
        payout_id: payout.id,
        affiliate_id: payout.affiliate_id,
        reason: "mismatch",
        status: payout.status,
        xendit_payout_id: xendit.payout_id,
        note: `ข้อมูลจาก Xendit ไม่ตรงกับ payout (${mismatched.join(", ")}) — ไม่เปลี่ยนสถานะ ตรวจใน dashboard ด้วย reference_id = payout id`,
      })
      return new StepResponse<LinkResult, string | null>({ proceed: false, status: payout.status }, null)
    }

    if (payout.xendit_payout_id && payout.xendit_payout_id !== xendit.payout_id) {
      logger.warn(`xendit_payout_duplicate_risk payout=${payout.id} xendit_payout_id=${xendit.payout_id}`)
      await alertDuplicateRisk(container, payout.id, payout.affiliate_id, logger, {
        subtype: "second_id",
        status: payout.status,
        xendit_payout_id: xendit.payout_id,
        note: `เสี่ยงจ่ายซ้ำ: Xendit มีสองรายการต่อ payout เดียว (ผูกไว้แล้ว ${payout.xendit_payout_id}) ตรวจใน dashboard ด้วย reference_id = payout id`,
      })
      return new StepResponse<LinkResult, string | null>({ proceed: false, status: payout.status }, null)
    }

    // ผูก id เฉพาะ processing (ทางผลไม่แน่ชัดของกฎ 11) — สถานะอื่นเป็น "คู่อื่น" ของกฎ 14 = ไม่เปลี่ยน + alert (XP-6b)
    if (!payout.xendit_payout_id && payout.status === "processing") {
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
 * ทำเฉพาะแผนที่โอนสำเร็จ (mark_entries_paid — paid หรือ processing → reversed): entry `approved → paid` ใน entry_ids (reversed คงเดิม — ledger กฎ 5)
 * ไม่ใช้ markAffiliatePayoutEntriesPaidStep (ทาง manual — throw เมื่อไม่ใช่ draft); compensation paid → approved
 */
export const markXenditPayoutEntriesPaidStep = createStep(
  "mark-xendit-payout-entries-paid",
  async (input: { payout_id: string; plan: XenditTransitionPlan }, { container }) => {
    if (!input.plan.mark_entries_paid) {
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
      ...(plan.mark_entries_paid ? { paid_at: new Date(), reference: input.xendit_payout_id } : {}),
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

// กฎ 2: payout ที่ยังจอง/ใช้ entry อยู่ (failed/rejected คืน entry แล้ว)
const ENTRY_HOLDING_STATUSES = new Set(["draft", "requested", "processing", "paid", "reversed"])

const ALERT_NOTES: Record<Exclude<XenditAlertReason, "duplicate_risk">, string> = {
  insufficient_balance: "ยอดเงินในบัญชี Xendit ไม่พอ — payout เป็น failed และ entry คืนแล้ว เติมเงินก่อนอนุมัติรายการถัดไป",
  reversed: "ธนาคารตีกลับหลังโอนสำเร็จ — payout เป็น reversed, entry คง paid (Q-XP-4) แอดมินจัดการกับ affiliate เอง",
  unexpected_status: "สถานะจาก Xendit ไม่เข้ากับสถานะของ payout — ไม่เปลี่ยนสถานะ ตรวจใน dashboard ด้วย reference_id = payout id",
}

/** กฎ 14, 15: ส่ง ops alert ตามแผน (หลังเขียนผลแล้ว; best-effort ไม่ย้อนผล) */
export const alertXenditPayoutStep = createStep(
  "alert-xendit-payout",
  async (input: { payout_id: string; xendit: XenditPayout; plan: XenditTransitionPlan }, { container }) => {
    const reason = input.plan.alert
    if (!reason) {
      return new StepResponse(null)
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const payout = await service.retrieveAffiliatePayout(input.payout_id, {
      select: ["id", "affiliate_id", "status", "entry_ids", "failure_code"],
    })
    const base = {
      payout_id: payout.id,
      affiliate_id: payout.affiliate_id,
      status: payout.status,
      xendit_payout_id: input.xendit.payout_id,
    }
    if (reason === "duplicate_risk") {
      // failed + SUCCEEDED: entry ถูกคืนแล้ว — หา payout ใหม่ที่ใช้ entry เดียวกัน
      const entryIds = new Set((payout.entry_ids as string[] | null) ?? [])
      const others = (
        await service.listAffiliatePayouts({ affiliate_id: payout.affiliate_id }, { select: ["id", "status", "entry_ids"] })
      )
        .filter(
          (p) =>
            p.id !== payout.id &&
            ENTRY_HOLDING_STATUSES.has(p.status) &&
            ((p.entry_ids as string[] | null) ?? []).some((id) => entryIds.has(id))
        )
        .map((p) => p.id)
      const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
      await alertDuplicateRisk(container, payout.id, payout.affiliate_id, logger, {
        subtype: "failed_succeeded",
        status: payout.status,
        xendit_payout_id: input.xendit.payout_id,
        note:
          "เสี่ยงจ่ายซ้ำ: entry ถูกคืนแล้วและอาจถูกถอน/จ่ายซ้ำ — Xendit แจ้ง SUCCEEDED หลัง payout เป็น failed" +
          (others.length ? ` · payout ใหม่ที่ใช้ entry เดียวกัน: ${others.join(", ")}` : ""),
      })
      return new StepResponse(reason)
    }
    await alertXenditPayout(
      container,
      {
        ...base,
        reason,
        failure_code: payout.failure_code ?? input.xendit.failure_code ?? null,
        note: ALERT_NOTES[reason],
      },
      // คู่ผิดปกติแต่ละคู่เป็นเหตุการณ์ต่างกัน (status ไม่เปลี่ยนในทางนี้ — payout.status = สถานะตอนตัดสิน)
      reason === "unexpected_status" ? `${payout.status}_${input.xendit.status}` : undefined
    )
    return new StepResponse(reason)
  }
)

export const applyXenditPayoutStatusWorkflow = createWorkflow(
  "apply-xendit-payout-status",
  function (input: ApplyXenditPayoutStatusInput) {
    // หัวข้อ Workflows: lock ลำดับเดียวกับ approve/reject — affiliate แล้ว payout-paid ทีละ step (LINE-N1)
    const affiliateId = getAffiliatePayoutAffiliateStep({ id: input.payout_id })
    const affiliateKey = transform({ affiliateId }, ({ affiliateId }) => withdrawalLockKey(affiliateId))
    const paidKey = transform({ input }, ({ input }) => payoutPaidLockKey(input.payout_id))
    acquireLockStep({ key: affiliateKey, timeout: 5, ttl: XENDIT_PAYOUT_LOCK_TTL_S }).config({ name: "acquire-affiliate-payout-lock" })
    acquireLockStep({ key: paidKey, timeout: 5, ttl: XENDIT_PAYOUT_LOCK_TTL_S }).config({ name: "acquire-affiliate-payout-paid-lock" })

    const xendit = fetchXenditPayoutStep({ xendit_payout_id: input.xendit_payout_id })
    const link = linkXenditPayoutIdStep({ payout_id: input.payout_id, xendit })
    const plan = planXenditTransitionStep({ link, xendit })
    markXenditPayoutEntriesPaidStep({ payout_id: input.payout_id, plan })
    const status = setXenditPayoutStatusStep({ payout_id: input.payout_id, xendit_payout_id: input.xendit_payout_id, plan })
    alertXenditPayoutStep({ payout_id: input.payout_id, xendit, plan })

    const keys = transform({ affiliateKey, paidKey }, ({ affiliateKey, paidKey }) => [paidKey, affiliateKey])
    // ปล่อย lock ล้มไม่ย้อนผลที่เขียนแล้ว (lock หมดอายุเองใน ttl) — แบบ approve
    releaseLockStep({ key: keys }).config({ name: "release-affiliate-payout-locks", continueOnPermanentFailure: true })
    return new WorkflowResponse({ status, plan })
  }
)
