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
import { sendOpsAlert } from "../../lib/ops-alert"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import {
  AFFILIATE_NOT_ACTIVE,
  AFFILIATE_NOT_ACTIVE_MESSAGE,
  AFFILIATE_PAYOUT_INFO_REQUIRED,
  AFFILIATE_PAYOUT_INFO_REQUIRED_MESSAGE,
  AFFILIATE_PAYOUT_NOT_REQUESTED,
  AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM,
  AFFILIATE_WITHDRAWAL_UNAVAILABLE,
  AFFILIATE_WITHDRAWAL_UNAVAILABLE_MESSAGE,
  PAYOUT_ABOVE_MAXIMUM_MESSAGE_PREFIX,
  PAYOUT_NOT_APPROVABLE_MESSAGE,
  XENDIT_PAYOUT_REJECTED,
  XENDIT_PAYOUT_REJECTED_MESSAGE_PREFIX,
} from "../../modules/affiliate/errors"
import AffiliateModuleService from "../../modules/affiliate/service"
import { getPayeeMissing } from "../../modules/affiliate/utils/payee-profile"
import { toPayeeDestination } from "../../modules/affiliate/utils/payout-info"
import { EmailTemplates } from "../../modules/resend/templates"
import { XENDIT_PAYOUT_MODULE } from "../../modules/xendit-payout"
import type { XenditPayoutError } from "../../modules/xendit-payout/errors"
import { XENDIT_TH_MAXIMUM_NET } from "../../modules/xendit-payout/limits"
import { recipientOf, routingOf, type XenditPayoutDestination } from "../../modules/xendit-payout/request"
import type XenditPayoutModuleService from "../../modules/xendit-payout/service"
import { getAffiliatePayoutAffiliateStep, payoutPaidLockKey } from "./affiliate-payout"
import { retrievePayeeProfile, withdrawalLockKey } from "./affiliate-withdrawal"

// spec 12 XP-5a (กฎ 8–12, ADR-050 D2/D5): แอดมินอนุมัติคำขอถอน → ส่งคำสั่งโอนไป Xendit (เงินออกจริง)
// ตรวจทั้งหมดก่อน (อ่านอย่างเดียว) → เขียน processing → ส่ง Xendit เป็น step สุดท้าย (บทเรียน AC-357)

export type ApproveAffiliateWithdrawalInput = {
  id: string
  /** กฎ 10: ผู้เรียกส่งมาเอง (v1 = admin user id จาก route; "system" สงวนไว้สำหรับโหมดอัตโนมัติ) */
  approved_by: string
}

// re-export เพื่อผู้ใช้เดิมของไฟล์นี้ (ตัวจริงอยู่ affiliate-payout.ts)
export { payoutPaidLockKey }

/**
 * กฎ 28 (XP-N8): ttl (วินาที) ของสอง lock ใน workflow ที่เรียก Xendit ขณะถือ lock (approve, resend, resolve, apply-xendit-payout-status)
 * acquireLockStep ตั้งอายุครั้งเดียวไม่ต่อ → ต้องครอบ รอ lock ตัวที่สอง 5 วิ + HTTP 2 ครั้งที่เพดาน (create + GET) + เผื่อ DB/ops alert 30 วิ
 * workflow ที่ใช้ key เดียวกันแต่ไม่เรียก Xendit คง ttl 30
 */
export const XENDIT_PAYOUT_LOCK_TTL_S = 90

const invalid = (code: string, message: string) => new MedusaError(MedusaError.Types.INVALID_DATA, message, code)

/**
 * routingOf/recipientOf (ตัวเดียวกับ toXenditPayoutRequest) โยน invalid_request (XenditPayoutError) เมื่อส่งไม่ได้ — ที่นี่ต้องการแค่ผลว่าผ่านหรือไม่
 * review #917: ตรวจ bank_code ด้วย; error ชนิดอื่น (bug/ข้อมูลผิดรูป) throw ต่อ ไม่กลืนเป็น invalid_request
 */
const isSendableDestination = (destination: XenditPayoutDestination) => {
  try {
    routingOf(destination)
    recipientOf(destination)
    return true
  } catch (error) {
    if (isXenditError(error)) {
      return false
    }
    throw error
  }
}

type MarkProcessingInput = ApproveAffiliateWithdrawalInput & { destination: XenditPayoutDestination | null }

/**
 * กฎ 9, 19, 37d, 41g: ตรวจใต้ lock ทั้งสองตัวก่อนเขียนใดๆ — คืนปลายทางที่จะ snapshot (null = payout มี destination แล้ว ห้ามเขียนทับ — กฎ 8)
 * export handler แยกเพื่อ unit test (แบบ sendXenditPayout)
 */
export async function validateApprovableWithdrawal(
  input: ApproveAffiliateWithdrawalInput,
  { container }: { container: MedusaContainer }
): Promise<StepResponse<MarkProcessingInput>> {
  if (!container.hasRegistration(XENDIT_PAYOUT_MODULE)) {
    throw invalid(AFFILIATE_WITHDRAWAL_UNAVAILABLE, AFFILIATE_WITHDRAWAL_UNAVAILABLE_MESSAGE)
  }
  const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
  const payout = await service.retrieveAffiliatePayout(input.id, {
    select: ["id", "affiliate_id", "method", "status", "destination", "net_amount", "raw_net_amount"],
  })
  if (payout.method !== "xendit" || payout.status !== "requested") {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      PAYOUT_NOT_APPROVABLE_MESSAGE,
      AFFILIATE_PAYOUT_NOT_REQUESTED
    )
  }
  const affiliate = await service.retrieveAffiliate(payout.affiliate_id, { select: ["id", "status"] })
  if (affiliate.status !== "active") {
    throw invalid(AFFILIATE_NOT_ACTIVE, AFFILIATE_NOT_ACTIVE_MESSAGE)
  }
  // spec 13 กฎ 8–9 (KYC-5a; spec 12 กฎ 42): destination ว่าง → profile ต้องพร้อม (ครบ + verified) แล้ว snapshot บัญชี + recipient จาก profile
  // ใต้สอง lock; destination มีแล้ว → ไม่ตรวจ/ไม่อ่าน profile (snapshot ไม่ถูกเขียนทับ — กฎ 8)
  let destination: XenditPayoutDestination | null = null
  if (!payout.destination) {
    const profile = await retrievePayeeProfile(service, payout.affiliate_id)
    if (!profile || getPayeeMissing(profile).length) {
      throw invalid(AFFILIATE_PAYOUT_INFO_REQUIRED, AFFILIATE_PAYOUT_INFO_REQUIRED_MESSAGE)
    }
    destination = toPayeeDestination(profile)
  }
  // กฎ 37d, 41c: เพดานค่าเดียว ตรวจก่อนเขียน; เกิน → คง requested ไม่เรียก Xendit
  const maximum = XENDIT_TH_MAXIMUM_NET
  const rawNet = (payout as unknown as { raw_net_amount?: { value: string } }).raw_net_amount
  if (MathBN.gt(rawNet?.value ?? (payout.net_amount as unknown as string), maximum)) {
    throw invalid(AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM, `${PAYOUT_ABOVE_MAXIMUM_MESSAGE_PREFIX}${maximum}`)
  }
  // กฎ 41b, 41g: ส่งได้เฉพาะบัญชีธนาคาร — snapshot PromptPay เดิมปฏิเสธตรงนี้ใต้ lock ก่อนเขียนใดๆ (ไม่ mark processing แล้วค่อย
  // compensate — บทเรียน #813) ด้วย code/ข้อความเดียวกับที่ toXenditPayoutRequest ปฏิเสธ (invalid_request); ไม่เรียก Xendit
  // spec 13 กฎ 10 (review #915): snapshot ธนาคารที่ไม่มี recipient (ก่อน KYC-5a) หรือ recipient ไม่ครบ → ปฏิเสธเหมือนกัน ด้วย recipientOf ตัวเดียวกับ request
  const snapshot = payout.destination as XenditPayoutDestination | null
  // review #917: bank_code ที่ routingOf ปฏิเสธก็ตรวจตรงนี้เช่นกัน
  if (snapshot && (snapshot.account_type !== "BANK_ACCOUNT" || !isSendableDestination(snapshot))) {
    throw invalid(XENDIT_PAYOUT_REJECTED, `${XENDIT_PAYOUT_REJECTED_MESSAGE_PREFIX}invalid_request`)
  }
  return new StepResponse<MarkProcessingInput>({ ...input, destination })
}

export const validateApprovableStep = createStep("validate-approvable-withdrawal", validateApprovableWithdrawal)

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

type ConflictState = { id: string; xendit_conflict_at?: Date | string | null; resend_stopped_at?: Date | string | null }

/**
 * XP-N5 กฎ 24a: 409 → update เดียว ตั้ง xendit_conflict_at + resend_stopped_at เฉพาะ field ที่ยังว่าง (409 ซ้ำไม่เขียนทับ) ใต้สอง lock ของผู้เรียก
 * เขียนล้ม → log error แล้วไปต่อ (ไม่ throw — คำสั่งอาจถึง Xendit แล้ว ห้ามคืน requested); runbook ถือว่าเคย 409 จาก alert/log นี้
 */
async function markXenditConflict(
  service: AffiliateModuleService,
  payout: ConflictState,
  logger: { error: (msg: string) => void }
) {
  const now = new Date()
  const data = {
    ...(payout.xendit_conflict_at ? {} : { xendit_conflict_at: now }),
    ...(payout.resend_stopped_at ? {} : { resend_stopped_at: now }),
  }
  if (!Object.keys(data).length) {
    return
  }
  try {
    await service.updateAffiliatePayouts({ id: payout.id, ...data } as unknown as UpdatePayoutData)
  } catch {
    logger.error(`xendit_payout_conflict_mark_failed payout=${payout.id}`)
  }
}

const conflictAlertDetail = (errorCode?: string) => ({
  subtype: "conflict_409" as const,
  status: "processing",
  error_code: errorCode ?? "NONE",
  note:
    "เสี่ยงจ่ายซ้ำ: Xendit ตอบ HTTP 409 ของ payout นี้ (มีรายการของ idempotency key = payout id แล้ว) — หยุดส่งคำสั่งซ้ำแล้ว ห้าม not_found_at_xendit; ตรวจใน dashboard ด้วย reference_id = payout id แล้ว resolve ผูก xendit_payout_id",
})

/**
 * กฎ 11, 12: ส่ง create ไป Xendit จาก snapshot ใน DB (reference_id = idempotency-key = payout.id) — step สุดท้ายของ workflow ที่ส่ง create
 * - สำเร็จ → บันทึก xendit_payout_id/xendit_status
 * - ปฏิเสธถาวร (kind "rejected" รวม invalid_request) → throw XENDIT_PAYOUT_REJECTED (compensation ก่อนหน้าคืน requested)
 * - ผลไม่แน่ชัด (kind "uncertain" หรือ error อื่น) → ไม่ throw: คง processing + xendit_payout_id = null ห้ามคืน entry;
 *   HTTP 409 (ทุก error_code — XP-N5 กฎ 24a) → ตั้ง xendit_conflict_at + resend_stopped_at (ที่ยังว่าง) ใน update เดียว แล้ว ops alert duplicate_risk
 * ไม่มี compensation (ไม่มี compensation ใดเรียก Xendit หรือล้างสอง field ของ 409)
 * export handler แยกเพื่อ unit test (แบบ release-allocated-evoucher-codes)
 */
export async function sendXenditPayout(
  input: SendXenditPayoutInput,
  { container }: { container: MedusaContainer }
): Promise<StepResponse<SendXenditPayoutResult>> {
  const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const xendit: XenditPayoutModuleService = container.resolve(XENDIT_PAYOUT_MODULE)
  const payout = await service.retrieveAffiliatePayout(input.id, {
    select: ["id", "affiliate_id", "net_amount", "raw_net_amount", "currency", "destination", "xendit_conflict_at", "resend_stopped_at"],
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
      await markXenditConflict(service, payout as unknown as ConflictState, logger)
      await alertDuplicateRisk(container, payout.id, payout.affiliate_id, logger, conflictAlertDetail(error.error_code))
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

export const sendXenditPayoutStep = createStep("send-xendit-payout", sendXenditPayout)

/**
 * กฎ 11, 13b, 15: เสี่ยงจ่ายซ้ำ (ไม่ throw — แจ้งล้มไม่กระทบผลโอน)
 * conflict_409 = HTTP 409 ตอนส่ง create (XP-N5 — conflictAlertDetail); XP-6a/6b ใช้กับ webhook (ส่ง detail เอง)
 * key = `xendit-payout:<id>:duplicate_risk:<subtype>` — subtype แยกเหตุการณ์ (OPS-45) ไม่งั้น alert 409 กลืน failed + SUCCEEDED ทีหลัง (review #859)
 */
export type DuplicateRiskSubtype = "conflict_409" | "second_id" | "failed_succeeded"

export async function alertDuplicateRisk(
  container: Parameters<typeof sendOpsAlert>[0],
  payoutId: string,
  affiliateId: string,
  logger: { error: (msg: string) => void },
  detail: { subtype: DuplicateRiskSubtype; status: string; error_code?: string; xendit_payout_id?: string; note: string }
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
    acquireLockStep({ key: affiliateKey, timeout: 5, ttl: XENDIT_PAYOUT_LOCK_TTL_S }).config({ name: "acquire-affiliate-payout-lock" })
    acquireLockStep({ key: paidKey, timeout: 5, ttl: XENDIT_PAYOUT_LOCK_TTL_S }).config({ name: "acquire-affiliate-payout-paid-lock" })

    const approval = validateApprovableStep(input)
    markWithdrawalProcessingStep(approval)
    const result = sendXenditPayoutStep({ id: input.id })

    // คำสั่งโอนอาจถึง Xendit แล้ว — ปล่อย lock ล้ม (lock หมดอายุเองใน ttl) ต้องไม่ย้อนกลับไป compensate เป็น requested
    const keys = transform({ affiliateKey, paidKey }, ({ affiliateKey, paidKey }) => [paidKey, affiliateKey])
    releaseLockStep({ key: keys }).config({ name: "release-affiliate-payout-locks", continueOnPermanentFailure: true })
    return new WorkflowResponse(result)
  }
)
