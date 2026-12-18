import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { sendOpsAlert } from "../../lib/ops-alert"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import {
  AFFILIATE_PAYOUT_NOT_RESOLVABLE,
  NOT_FOUND_AT_XENDIT,
  XENDIT_PAYOUT_MISMATCH,
} from "../../modules/affiliate/errors"
import AffiliateModuleService from "../../modules/affiliate/service"
import { EmailTemplates } from "../../modules/resend/templates"
import { getAffiliatePayoutAffiliateStep, payoutPaidLockKey } from "./affiliate-payout"
import { withdrawalLockKey } from "./affiliate-withdrawal"
import { sendXenditPayoutStep, type SendXenditPayoutResult } from "./approve-affiliate-withdrawal"
import { applyXenditPayoutStatusWorkflow, setXenditPayoutStatusStep } from "./apply-xendit-payout-status"

// spec 12 XP-7 (กฎ 12c, 16b, 16c; ADR-050 D5): ส่ง create ซ้ำของ payout ที่ผลไม่แน่ชัด (job เท่านั้น) ภายในเพดาน + resolve ของแอดมิน
// สถานะหลังได้ id ตัดสินโดย apply-xendit-payout-status (XP-6a/6b) — ไฟล์นี้ไม่มี state machine ของตัวเอง

/**
 * กฎ 16b: ส่ง create ซ้ำได้เฉพาะภายในเวลานี้นับจาก approved_at — ต้องต่ำกว่าอายุ idempotency key ของ Xendit ที่ XP-11 ยืนยัน
 * (ถ้า XP-11 พบว่าสั้นกว่า ให้ลดค่านี้ก่อน merge feature branch)
 */
export const XENDIT_RESEND_WINDOW_MS = 60 * 60 * 1000

type ResendState = {
  method?: string | null
  status?: string | null
  xendit_payout_id?: string | null
  approved_at?: Date | string | null
  resend_stopped_at?: Date | string | null
}

/** กฎ 16b: resend_stopped_at ว่าง และ now − approved_at < เพดาน (ไม่มี approved_at = ไม่ส่ง) */
export function canResendXenditPayout(payout: ResendState, now: Date): boolean {
  if (payout.resend_stopped_at || !payout.approved_at) {
    return false
  }
  return now.getTime() - new Date(payout.approved_at).getTime() < XENDIT_RESEND_WINDOW_MS
}

/** กฎ 16c: processing + xendit + ไม่มี id + (เลยเพดาน หรือ resend_stopped_at ตั้งแล้ว) */
export function isXenditPayoutResolvable(payout: ResendState, now: Date): boolean {
  return (
    payout.method === "xendit" &&
    payout.status === "processing" &&
    !payout.xendit_payout_id &&
    !canResendXenditPayout(payout, now)
  )
}

export type ResendCheck = "send" | "stop" | "none"

export type ResendDecision =
  | { action: "apply"; xendit_payout_id: string }
  | { action: "fail"; failure_code: string }
  | { action: "stop"; cause: string }
  | { action: "none" }

/**
 * กฎ 16b (pure): ผลของการส่งซ้ำ → สิ่งที่ทำต่อ
 * - ได้ id → apply-xendit-payout-status · 400 → failed + XENDIT_<error_code>
 * - 401/403/404 (หรือแปลง request ไม่ได้) → **ห้าม failed** (ไม่ได้พิสูจน์ว่า Xendit ไม่มีรายการ) → หยุดส่งซ้ำ + unconfirmed
 * - ผลไม่แน่ชัด → ไม่ทำอะไร (รอบหน้า ภายในเพดาน) · เลยเพดาน → หยุด + unconfirmed
 */
export function decideResend(check: ResendCheck, sent: SendXenditPayoutResult | undefined): ResendDecision {
  if (check === "stop") {
    return { action: "stop", cause: "window" }
  }
  if (check !== "send" || !sent) {
    return { action: "none" }
  }
  if (sent.outcome === "accepted" && sent.xendit_payout_id) {
    return { action: "apply", xendit_payout_id: sent.xendit_payout_id }
  }
  if (sent.outcome === "rejected") {
    if (sent.http_status === 400) {
      return { action: "fail", failure_code: `XENDIT_${sent.error_code ?? "HTTP_400"}` }
    }
    return { action: "stop", cause: sent.http_status === undefined ? "invalid_request" : `http_${sent.http_status}` }
  }
  return { action: "none" }
}

const UNCONFIRMED_NOTES: Record<string, string> = {
  window:
    "ยืนยันผลการโอนกับ Xendit ไม่ได้ภายใน 1 ชม. หลังอนุมัติ — หยุดส่งคำสั่งซ้ำแล้ว ตรวจใน dashboard ของ Xendit ด้วย reference_id = payout id แล้วใช้ resolve",
}
const unconfirmedNote = (cause: string) =>
  UNCONFIRMED_NOTES[cause] ??
  `ส่งคำสั่งซ้ำแล้ว Xendit ตอบ ${cause} — ไม่ได้พิสูจน์ว่าไม่มีรายการ จึงคง processing และหยุดส่งซ้ำ ตรวจใน dashboard ของ Xendit ด้วย reference_id = payout id แล้วใช้ resolve`

/**
 * กฎ 15: ops alert ของ XP-7 — key `xendit-payout:<payout_id>:<เหตุ>[:<subtype>]` (เหตุต่างกันแจ้งแยกได้); ไม่มีข้อมูลบัญชี (กฎ 17); ไม่ throw
 */
export async function alertXenditPayoutOps(
  container: Parameters<typeof sendOpsAlert>[0],
  alert: {
    payout_id: string
    affiliate_id: string
    reason: "unconfirmed" | "stuck"
    subtype?: string
    status: string
    xendit_payout_id?: string | null
    xendit_status?: string | null
    note: string
  }
) {
  const { subtype, ...data } = alert
  try {
    await sendOpsAlert(container, {
      code: `XENDIT_PAYOUT_${alert.reason.toUpperCase()}`,
      template: EmailTemplates.XENDIT_PAYOUT_ALERT,
      idempotency_key: `xendit-payout:${alert.payout_id}:${alert.reason}${subtype ? `:${subtype}` : ""}`,
      resource_type: "affiliate_payout",
      resource_id: alert.payout_id,
      data: { ...data, ...(subtype ? { cause: subtype } : {}) },
    })
  } catch {
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(`xendit_payout_alert_failed payout=${alert.payout_id} reason=${alert.reason}`)
  }
}

const PAYOUT_STATE_FIELDS = ["id", "affiliate_id", "method", "status", "xendit_payout_id", "approved_at", "resend_stopped_at"]

/** อ่านใต้ lock ทั้งสอง: ยังเป็น payout ที่ต้องส่งซ้ำไหม (send) / เลยเพดานแล้ว (stop) / ไม่ต้องทำอะไร (none) — อ่านอย่างเดียว */
export const checkXenditResendStep = createStep(
  "check-xendit-resend",
  async (input: { id: string; now: string }, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const payout = (await service.retrieveAffiliatePayout(input.id, { select: PAYOUT_STATE_FIELDS })) as unknown as ResendState
    if (payout.method !== "xendit" || payout.status !== "processing" || payout.xendit_payout_id || payout.resend_stopped_at) {
      return new StepResponse<ResendCheck>("none")
    }
    return new StepResponse<ResendCheck>(canResendXenditPayout(payout, new Date(input.now)) ? "send" : "stop")
  }
)

/**
 * กฎ 16b: หยุดส่ง create ซ้ำถาวร (resend_stopped_at = now ถ้ายังว่าง) + ops alert unconfirmed ครั้งเดียว — payout คง processing (entry ยังจอง)
 * compensation: ล้าง resend_stopped_at ที่ตั้งในรอบนี้
 */
export const stopXenditResendStep = createStep(
  "stop-xendit-resend",
  async (input: { id: string; now: string; cause: string }, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const payout = await service.retrieveAffiliatePayout(input.id, { select: ["id", "affiliate_id", "status", "resend_stopped_at"] })
    if (payout.resend_stopped_at) {
      return new StepResponse<string | null, string | null>(null, null)
    }
    await service.updateAffiliatePayouts({ id: payout.id, resend_stopped_at: new Date(input.now) })
    logger.warn(`xendit_payout_resend_stopped payout=${payout.id} cause=${input.cause}`)
    await alertXenditPayoutOps(container, {
      payout_id: payout.id,
      affiliate_id: payout.affiliate_id,
      reason: "unconfirmed",
      subtype: input.cause,
      status: payout.status,
      xendit_payout_id: null,
      note: unconfirmedNote(input.cause),
    })
    return new StepResponse<string | null, string | null>(payout.id, payout.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.updateAffiliatePayouts({ id, resend_stopped_at: null })
  }
)

export type ResendXenditPayoutInput = { id: string; /** ISO — job ส่งเวลาของรอบ (test ควบคุมเวลาได้) */ now: string }

/**
 * `resend-xendit-payout` (job เท่านั้น — กฎ 12c, 16b): สอง lock → ตรวจ → ส่ง create ด้วย key/body เดิม (sendXenditPayoutStep ตัวเดียวกับ approve)
 * → ได้ id: apply-xendit-payout-status (sub-workflow ใต้ lock เดิม — acquire/release ของ sub-workflow ถูกข้ามโดย Medusa)
 * · 400: failed · 401/403/404: หยุด + unconfirmed · เลยเพดาน: หยุด + unconfirmed (ไม่ส่ง)
 */
export const resendXenditPayoutWorkflow = createWorkflow(
  "resend-xendit-payout",
  function (input: ResendXenditPayoutInput) {
    const affiliateId = getAffiliatePayoutAffiliateStep({ id: input.id })
    const affiliateKey = transform({ affiliateId }, ({ affiliateId }) => withdrawalLockKey(affiliateId))
    const paidKey = transform({ input }, ({ input }) => payoutPaidLockKey(input.id))
    acquireLockStep({ key: affiliateKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-lock" })
    acquireLockStep({ key: paidKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-paid-lock" })

    const check = checkXenditResendStep(input)
    const sent = when("resend-xendit-payout-send", { check }, ({ check }) => check === "send").then(() =>
      sendXenditPayoutStep({ id: input.id, on_rejected: "return" })
    )
    const decision = transform({ check, sent }, ({ check, sent }) => decideResend(check, sent))

    when("resend-xendit-payout-apply", { decision }, ({ decision }) => decision.action === "apply").then(() => {
      const target = transform({ input, decision }, ({ input, decision }) => ({
        payout_id: input.id,
        xendit_payout_id: (decision as { xendit_payout_id: string }).xendit_payout_id,
      }))
      applyXenditPayoutStatusWorkflow.runAsStep({ input: target })
    })
    when("resend-xendit-payout-fail", { decision }, ({ decision }) => decision.action === "fail").then(() => {
      const failed = transform({ input, decision }, ({ input, decision }) => ({
        payout_id: input.id,
        xendit_payout_id: "",
        plan: { status: "failed" as const, failure_code: (decision as { failure_code: string }).failure_code },
      }))
      setXenditPayoutStatusStep(failed)
    })
    when("resend-xendit-payout-stop", { decision }, ({ decision }) => decision.action === "stop").then(() => {
      const stop = transform({ input, decision }, ({ input, decision }) => ({
        id: input.id,
        now: input.now,
        cause: (decision as { cause: string }).cause,
      }))
      stopXenditResendStep(stop)
    })

    // คำสั่งอาจถึง Xendit แล้ว — ปล่อย lock ล้มต้องไม่ย้อนผล (lock หมดอายุเองใน ttl) แบบ approve
    const keys = transform({ affiliateKey, paidKey }, ({ affiliateKey, paidKey }) => [paidKey, affiliateKey])
    releaseLockStep({ key: keys }).config({ name: "release-affiliate-payout-locks", continueOnPermanentFailure: true })
    return new WorkflowResponse(decision)
  }
)

export type ResolveXenditPayoutInput =
  | { id: string; now: string; xendit_payout_id: string; not_found_at_xendit?: never }
  | { id: string; now: string; not_found_at_xendit: true; xendit_payout_id?: never }

/** กฎ 16c: ตรวจใต้ lock ว่า resolve ได้ (อ่านอย่างเดียว) ไม่งั้น 400 AFFILIATE_PAYOUT_NOT_RESOLVABLE */
export const validateXenditResolvableStep = createStep(
  "validate-xendit-resolvable",
  async (input: { id: string; now: string }, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const payout = (await service.retrieveAffiliatePayout(input.id, { select: PAYOUT_STATE_FIELDS })) as unknown as ResendState
    if (!isXenditPayoutResolvable(payout, new Date(input.now))) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Only processing Xendit payouts without a Xendit payout id that are past the resend window or stopped can be resolved",
        AFFILIATE_PAYOUT_NOT_RESOLVABLE
      )
    }
    return new StepResponse(true)
  }
)

/** กฎ 13b, 16c: apply ไม่ผูก id (reference/ยอด/สกุลไม่ตรง) → 400 XENDIT_PAYOUT_MISMATCH (ไม่มีอะไรถูกเขียน) */
export const assertXenditPayoutLinkedStep = createStep(
  "assert-xendit-payout-linked",
  async (input: { id: string; xendit_payout_id: string }, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const payout = await service.retrieveAffiliatePayout(input.id, { select: ["id", "xendit_payout_id"] })
    if (payout.xendit_payout_id !== input.xendit_payout_id) {
      throw xenditPayoutMismatch()
    }
    return new StepResponse(true)
  }
)

export const xenditPayoutMismatch = () =>
  new MedusaError(
    MedusaError.Types.INVALID_DATA,
    "The Xendit payout was not found or does not match this payout",
    XENDIT_PAYOUT_MISMATCH
  )

/**
 * `resolve-xendit-payout` (admin — กฎ 16c; ห้ามส่ง create): สอง lock → ตรวจ resolvable →
 * `{ xendit_payout_id }`: apply-xendit-payout-status (GET + ตรวจ 13b + ผูก + สถานะ) แล้วยืนยันว่าผูกแล้ว ·
 * `{ not_found_at_xendit: true }`: failed + NOT_FOUND_AT_XENDIT (entry คืนตามกฎ 2)
 */
export const resolveXenditPayoutWorkflow = createWorkflow(
  "resolve-xendit-payout",
  function (input: ResolveXenditPayoutInput) {
    const affiliateId = getAffiliatePayoutAffiliateStep({ id: input.id })
    const affiliateKey = transform({ affiliateId }, ({ affiliateId }) => withdrawalLockKey(affiliateId))
    const paidKey = transform({ input }, ({ input }) => payoutPaidLockKey(input.id))
    acquireLockStep({ key: affiliateKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-lock" })
    acquireLockStep({ key: paidKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-paid-lock" })

    validateXenditResolvableStep({ id: input.id, now: input.now })

    when("resolve-xendit-payout-link", { input }, ({ input }) => !!input.xendit_payout_id).then(() => {
      const target = transform({ input }, ({ input }) => ({ payout_id: input.id, xendit_payout_id: input.xendit_payout_id as string }))
      applyXenditPayoutStatusWorkflow.runAsStep({ input: target })
      assertXenditPayoutLinkedStep(transform({ input }, ({ input }) => ({ id: input.id, xendit_payout_id: input.xendit_payout_id as string })))
    })
    when("resolve-xendit-payout-not-found", { input }, ({ input }) => !input.xendit_payout_id && input.not_found_at_xendit === true).then(
      () => {
        const failed = transform({ input }, ({ input }) => ({
          payout_id: input.id,
          xendit_payout_id: "",
          plan: { status: "failed" as const, failure_code: NOT_FOUND_AT_XENDIT },
        }))
        setXenditPayoutStatusStep(failed)
      }
    )

    const keys = transform({ affiliateKey, paidKey }, ({ affiliateKey, paidKey }) => [paidKey, affiliateKey])
    releaseLockStep({ key: keys }).config({ name: "release-affiliate-payout-locks", continueOnPermanentFailure: true })
    return new WorkflowResponse(true)
  }
)
