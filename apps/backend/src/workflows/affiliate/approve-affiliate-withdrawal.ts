import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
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
import {
  AFFILIATE_NOT_ACTIVE,
  AFFILIATE_NOT_ACTIVE_MESSAGE,
  AFFILIATE_PAYOUT_INFO_REQUIRED,
  AFFILIATE_PAYOUT_INFO_REQUIRED_MESSAGE,
  AFFILIATE_PAYOUT_NOT_REQUESTED,
  AFFILIATE_WITHDRAWAL_UNAVAILABLE,
  AFFILIATE_WITHDRAWAL_UNAVAILABLE_MESSAGE,
  PAYOUT_NOT_APPROVABLE_MESSAGE,
  XENDIT_PAYOUT_REJECTED,
  XENDIT_PAYOUT_REJECTED_MESSAGE_PREFIX,
} from "../../modules/affiliate/errors"
import AffiliateModuleService from "../../modules/affiliate/service"
import { isXenditPayoutReady } from "../../modules/affiliate/utils/payout-info"
import { EmailTemplates } from "../../modules/resend/templates"
import { XENDIT_PAYOUT_MODULE } from "../../modules/xendit-payout"
import type { XenditPayoutError } from "../../modules/xendit-payout/errors"
import type { XenditPayoutDestination } from "../../modules/xendit-payout/request"
import type XenditPayoutModuleService from "../../modules/xendit-payout/service"
import { getAffiliatePayoutAffiliateStep, payoutPaidLockKey } from "./affiliate-payout"
import { withdrawalLockKey } from "./affiliate-withdrawal"

// spec 12 XP-5a (กฎ 8–12, ADR-050 D2/D5): แอดมินอนุมัติคำขอถอน → ส่งคำสั่งโอนไป Xendit (เงินออกจริง)
// ตรวจทั้งหมดก่อน (อ่านอย่างเดียว) → เขียน processing → ส่ง Xendit เป็น step สุดท้าย (บทเรียน AC-357)

export type ApproveAffiliateWithdrawalInput = {
  id: string
  /** กฎ 10: ผู้เรียกส่งมาเอง (v1 = admin user id จาก route; "system" สงวนไว้สำหรับโหมดอัตโนมัติ) */
  approved_by: string
}

// re-export เพื่อผู้ใช้เดิมของไฟล์นี้ (ตัวจริงอยู่ affiliate-payout.ts)
export { payoutPaidLockKey }

const invalid = (code: string, message: string) => new MedusaError(MedusaError.Types.INVALID_DATA, message, code)

/** กฎ 8: ปลายทางที่ส่ง Xendit มาจาก payout_info ที่พร้อมแล้ว (กฎ 7) — เก็บเฉพาะ key ที่ request ใช้ */
export const toPayoutDestination = (payoutInfo: Record<string, unknown>): XenditPayoutDestination => {
  const account_type = (payoutInfo.account_type ?? "BANK_ACCOUNT") as XenditPayoutDestination["account_type"]
  return {
    account_type,
    ...(account_type === "BANK_ACCOUNT" ? { bank_code: payoutInfo.bank_code as string } : {}),
    account_number: payoutInfo.account_number as string,
    account_name: payoutInfo.account_name as string,
  }
}

type MarkProcessingInput = ApproveAffiliateWithdrawalInput & { destination: XenditPayoutDestination | null }

/** กฎ 9, 19: ตรวจใต้ lock ทั้งสองตัวก่อนเขียนใดๆ — คืนปลายทางที่จะ snapshot (null = payout มี destination แล้ว ห้ามเขียนทับ — กฎ 8) */
export const validateApprovableStep = createStep(
  "validate-approvable-withdrawal",
  async (input: ApproveAffiliateWithdrawalInput, { container }) => {
    if (!container.hasRegistration(XENDIT_PAYOUT_MODULE)) {
      throw invalid(AFFILIATE_WITHDRAWAL_UNAVAILABLE, AFFILIATE_WITHDRAWAL_UNAVAILABLE_MESSAGE)
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const payout = await service.retrieveAffiliatePayout(input.id, {
      select: ["id", "affiliate_id", "method", "status", "destination"],
    })
    if (payout.method !== "xendit" || payout.status !== "requested") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        PAYOUT_NOT_APPROVABLE_MESSAGE,
        AFFILIATE_PAYOUT_NOT_REQUESTED
      )
    }
    const affiliate = await service.retrieveAffiliate(payout.affiliate_id, { select: ["id", "status", "payout_info"] })
    if (affiliate.status !== "active") {
      throw invalid(AFFILIATE_NOT_ACTIVE, AFFILIATE_NOT_ACTIVE_MESSAGE)
    }
    if (payout.destination) {
      return new StepResponse<MarkProcessingInput>({ ...input, destination: null })
    }
    if (!isXenditPayoutReady(affiliate.payout_info)) {
      throw invalid(AFFILIATE_PAYOUT_INFO_REQUIRED, AFFILIATE_PAYOUT_INFO_REQUIRED_MESSAGE)
    }
    return new StepResponse<MarkProcessingInput>({
      ...input,
      destination: toPayoutDestination(affiliate.payout_info as Record<string, unknown>),
    })
  }
)

type UpdatePayoutData = Extract<Parameters<AffiliateModuleService["updateAffiliatePayouts"]>[0], { id?: string }>

/**
 * requested → processing + ผู้อนุมัติ; snapshot destination เฉพาะครั้งแรก (ค่าเดิมเป็น null จึงไม่มีปัญหา merge JSON — XP-N1)
 * compensation (Xendit ปฏิเสธถาวร): คืน requested + ล้างผู้อนุมัติ แต่คง destination (กฎ 8)
 */
export const markWithdrawalProcessingStep = createStep(
  "mark-withdrawal-processing",
  async (input: MarkProcessingInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.updateAffiliatePayouts({
      id: input.id,
      status: "processing",
      approved_at: new Date(),
      approved_by: input.approved_by,
      ...(input.destination ? { destination: input.destination } : {}),
    } as unknown as UpdatePayoutData)
    return new StepResponse(input.id, input.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.updateAffiliatePayouts({ id, status: "requested", approved_at: null, approved_by: null })
  }
)

const isXenditError = (error: unknown): error is XenditPayoutError =>
  !!error && typeof error === "object" && (error as { name?: unknown }).name === "XenditPayoutError"

export type SendXenditPayoutResult = {
  outcome: "accepted" | "uncertain" | "rejected"
  xendit_payout_id: string | null
  /** เฉพาะ outcome "rejected" (โหมด resend): HTTP status ของ Xendit (ไม่มี = แปลง request ไม่ได้ ไม่ได้ยิง) + รหัส */
  http_status?: number
  error_code?: string
}

export type SendXenditPayoutInput = {
  id: string
  /**
   * "throw" (ค่าเริ่มต้น — approve): ปฏิเสธถาวร → throw ให้ compensation คืน requested
   * "return" (XP-7 resend-xendit-payout — กฎ 16b): คืน outcome "rejected" + status ให้ workflow ตัดสินเอง (400 → failed, อื่น → หยุดส่งซ้ำ)
   */
  on_rejected?: "throw" | "return"
}

/**
 * กฎ 11, 12: ส่ง create ไป Xendit จาก snapshot ใน DB (reference_id = idempotency-key = payout.id) — step สุดท้ายของ workflow ที่ส่ง create
 * - สำเร็จ → บันทึก xendit_payout_id/xendit_status
 * - ปฏิเสธถาวร (kind "rejected" รวม invalid_request) → throw XENDIT_PAYOUT_REJECTED (compensation ก่อนหน้าคืน requested)
 * - ผลไม่แน่ชัด (kind "uncertain" หรือ error อื่น) → ไม่ throw: คง processing + xendit_payout_id = null ห้ามคืน entry;
 *   409 DUPLICATE_ERROR → ops alert duplicate_risk
 * ไม่มี compensation (ไม่มี compensation ใดเรียก Xendit)
 */
export const sendXenditPayoutStep = createStep(
  "send-xendit-payout",
  async (input: SendXenditPayoutInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const xendit: XenditPayoutModuleService = container.resolve(XENDIT_PAYOUT_MODULE)
    const payout = await service.retrieveAffiliatePayout(input.id, {
      select: ["id", "affiliate_id", "net_amount", "raw_net_amount", "currency", "destination"],
    })
    const rawNet = (payout as unknown as { raw_net_amount?: { value: string } }).raw_net_amount

    let created: Awaited<ReturnType<XenditPayoutModuleService["createPayout"]>>
    try {
      created = await xendit.createPayout({
        id: payout.id,
        net_amount: rawNet?.value ?? (payout.net_amount as unknown as string),
        currency_code: payout.currency,
        destination: payout.destination as unknown as XenditPayoutDestination,
      })
    } catch (error) {
      if (isXenditError(error) && error.kind === "rejected" && input.on_rejected === "return") {
        return new StepResponse<SendXenditPayoutResult>({
          outcome: "rejected",
          xendit_payout_id: null,
          ...(error.status !== undefined ? { http_status: error.status } : {}),
          ...(error.error_code ? { error_code: error.error_code } : {}),
        })
      }
      if (isXenditError(error) && error.kind === "rejected") {
        // ข้อความมีแค่รหัส (ไม่มี body ของ Xendit/ข้อมูลบัญชี — กฎ 17)
        throw invalid(XENDIT_PAYOUT_REJECTED, `${XENDIT_PAYOUT_REJECTED_MESSAGE_PREFIX}${error.error_code ?? error.reason}`)
      }
      const reason = isXenditError(error) ? error.reason : "unexpected"
      logger.warn(`xendit_payout_uncertain payout=${payout.id} reason=${reason}`)
      if (isXenditError(error) && error.duplicate) {
        await alertDuplicateRisk(container, payout.id, payout.affiliate_id, logger)
      }
      return new StepResponse<SendXenditPayoutResult>({ outcome: "uncertain", xendit_payout_id: null })
    }

    try {
      await service.updateAffiliatePayouts({
        id: payout.id,
        xendit_payout_id: created.payout_id,
        xendit_status: created.status,
      })
    } catch (error) {
      // Xendit รับคำสั่งแล้ว — ห้าม throw (จะคืน requested); webhook/job ผูก id ทีหลัง (กฎ 13b)
      logger.warn(`xendit_payout_link_failed payout=${payout.id} xendit_payout_id=${created.payout_id}`)
      return new StepResponse<SendXenditPayoutResult>({ outcome: "uncertain", xendit_payout_id: null })
    }
    return new StepResponse<SendXenditPayoutResult>({ outcome: "accepted", xendit_payout_id: created.payout_id })
  }
)

/**
 * กฎ 11, 13b, 15: เสี่ยงจ่ายซ้ำ (ไม่ throw — แจ้งล้มไม่กระทบผลโอน)
 * ค่าเริ่มต้น = 409 DUPLICATE_ERROR ตอนส่ง create; XP-6a/6b ใช้กับ webhook (ส่ง detail เอง)
 * key = `xendit-payout:<id>:duplicate_risk:<subtype>` — subtype แยกเหตุการณ์ (OPS-45) ไม่งั้น alert 409 กลืน failed + SUCCEEDED ทีหลัง (review #859)
 */
export type DuplicateRiskSubtype = "conflict_409" | "second_id" | "failed_succeeded"

export async function alertDuplicateRisk(
  container: Parameters<typeof sendOpsAlert>[0],
  payoutId: string,
  affiliateId: string,
  logger: { error: (msg: string) => void },
  detail: { subtype: DuplicateRiskSubtype; status: string; error_code?: string; xendit_payout_id?: string; note: string } = {
    subtype: "conflict_409",
    status: "processing",
    error_code: "DUPLICATE_ERROR",
    note: "เสี่ยงจ่ายซ้ำ: Xendit ตอบ 409 DUPLICATE_ERROR ของ payout นี้ ตรวจใน dashboard ด้วย reference_id = payout id",
  }
) {
  try {
    await sendOpsAlert(container, {
      code: "XENDIT_PAYOUT_DUPLICATE_RISK",
      template: EmailTemplates.XENDIT_PAYOUT_ALERT,
      idempotency_key: `xendit-payout:${payoutId}:duplicate_risk:${detail.subtype}`,
      resource_type: "affiliate_payout",
      resource_id: payoutId,
      data: {
        payout_id: payoutId,
        affiliate_id: affiliateId,
        reason: "duplicate_risk",
        ...detail,
      },
    })
  } catch {
    logger.error(`xendit_payout_alert_failed payout=${payoutId} reason=duplicate_risk`)
  }
}

export const approveAffiliateWithdrawalWorkflow = createWorkflow(
  "approve-affiliate-withdrawal",
  function (input: ApproveAffiliateWithdrawalInput) {
    // หัวข้อ Workflows: อ่าน affiliate_id ก่อน (ไม่ถือ lock) แล้วขอ lock ทีละ key ตามลำดับตายตัว (LINE-N1)
    const affiliateId = getAffiliatePayoutAffiliateStep({ id: input.id })
    const affiliateKey = transform({ affiliateId }, ({ affiliateId }) => withdrawalLockKey(affiliateId))
    const paidKey = transform({ input }, ({ input }) => payoutPaidLockKey(input.id))
    acquireLockStep({ key: affiliateKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-lock" })
    acquireLockStep({ key: paidKey, timeout: 5, ttl: 30 }).config({ name: "acquire-affiliate-payout-paid-lock" })

    const approval = validateApprovableStep(input)
    markWithdrawalProcessingStep(approval)
    const result = sendXenditPayoutStep({ id: input.id })

    // คำสั่งโอนอาจถึง Xendit แล้ว — ปล่อย lock ล้ม (lock หมดอายุเองใน ttl) ต้องไม่ย้อนกลับไป compensate เป็น requested
    const keys = transform({ affiliateKey, paidKey }, ({ affiliateKey, paidKey }) => [paidKey, affiliateKey])
    releaseLockStep({ key: keys }).config({ name: "release-affiliate-payout-locks", continueOnPermanentFailure: true })
    return new WorkflowResponse(result)
  }
)
