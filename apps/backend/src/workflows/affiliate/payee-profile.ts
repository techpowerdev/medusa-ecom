import { MedusaError } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import { AFFILIATE_PAYEE_LOCKED } from "../../modules/affiliate/errors"
import AffiliateModuleService from "../../modules/affiliate/service"
import {
  normalizePayeeProfileInput,
  normalizePayeeTerms,
  type NormalizedPayeeProfile,
  type NormalizedPayeeTerms,
  type PayeeProfileInput,
  type PayeeTermsInput,
} from "../../modules/affiliate/utils/payee-profile"
import { withdrawalLockKey } from "./affiliate-withdrawal"

// spec 13 (KYC-3, ADR-051): ข้อมูลผู้รับเงินของ affiliate — ตรวจทั้งหมดก่อนเขียน แล้วเขียนเป็น step สุดท้าย (บทเรียน #813)

/** body ของสมัคร (ส่วนข้อมูลผู้รับเงิน) / `POST /affiliate/me/payee` — validator ตรวจแค่ชื่อ key ค่าจริงตรวจที่ normalize (กฎ 1–5, 16) */
export type PayeeBody = { [K in keyof PayeeProfileInput]?: unknown } & PayeeTermsInput

/** ค่าที่เขียนลงแถว (ไม่รวมเวลา — step ตั้งเอง) */
export type PayeeWrite = NormalizedPayeeProfile & Partial<NormalizedPayeeTerms>

/** กฎ 1–5 แล้วกฎ 16 — `requireAll` = สร้างแถวใหม่ (สมัคร / POST แรก) ต้องมีทุกช่อง + ยอมรับข้อตกลง (กฎ 2) */
export const preparePayeeWrite = async (body: PayeeBody, requireAll: boolean): Promise<PayeeWrite> => {
  // normalize ตรวจชนิดของทุกค่าเอง (รับ unknown ได้ตอน runtime)
  const profile = await normalizePayeeProfileInput(body as PayeeProfileInput, { requireAll })
  const terms = normalizePayeeTerms(body, { requireAll })
  return { ...profile, ...(terms ?? {}) }
}

/** ตอนสร้าง/แก้: ยอมรับข้อตกลงในครั้งนี้ → เวลาที่ยอมรับ (กฎ 16) */
const termsAcceptedAt = (data: PayeeWrite, now: Date) => (data.terms_version ? { terms_accepted_at: now } : {})

/** สร้างแถวใหม่ — ค่าที่ขาด (เช่น terms) ถูกกันไว้แล้วด้วย requireAll ตอนตรวจ */
const createPayeeRow = (service: AffiliateModuleService, affiliateId: string, data: PayeeWrite, now: Date) =>
  service.createAffiliatePayeeProfiles({
    affiliate_id: affiliateId,
    ...(data as Required<PayeeWrite>),
    ...termsAcceptedAt(data, now),
    submitted_at: now,
  } as { affiliate_id: string } & Required<PayeeWrite> & { terms_accepted_at: Date; submitted_at: Date })

// ---------------------------------------------------------------------------
// สมัคร (create-affiliate-account): body เดิมช่วงเปลี่ยนผ่าน (กฎ 18a) ไม่มีส่วนนี้ → null

/** อ่านอย่างเดียว — ตรวจก่อนสร้าง affiliate (กฎ 18) */
export const validatePayeeRegistrationStep = createStep(
  "validate-payee-registration",
  async (body: PayeeBody | undefined) => new StepResponse(body ? await preparePayeeWrite(body, true) : null)
)

/** สร้างแถวของ affiliate ที่เพิ่งสร้าง — compensation ลบแถว */
export const createPayeeProfileStep = createStep(
  "create-payee-profile",
  async (input: { affiliate_id: string; data: PayeeWrite | null }, { container }) => {
    if (!input.data) {
      return new StepResponse(null, null)
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const now = new Date()
    const row = await createPayeeRow(service, input.affiliate_id, input.data, now)
    return new StepResponse(row, row.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.deleteAffiliatePayeeProfiles(id)
  }
)

// ---------------------------------------------------------------------------
// portal: POST /affiliate/me/payee

export type UpsertAffiliatePayeeProfileInput = { affiliate_id: string; body: PayeeBody }

/** payout xendit ที่ยังค้าง — มีแล้วแก้ข้อมูลผู้รับเงินไม่ได้ (กฎ 11) */
const LOCKING_PAYOUT_STATUSES: ("requested" | "processing")[] = ["requested", "processing"]

/** กฎ 11 + ตรวจ body ทั้งหมด (อ่านอย่างเดียว ใต้ lock) — ยังไม่มีแถว = ต้องครบทุกช่อง (กฎ 2) */
export const validatePayeeEditableStep = createStep(
  "validate-payee-editable",
  async (input: UpsertAffiliatePayeeProfileInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const [open] = await service.listAffiliatePayouts(
      { affiliate_id: input.affiliate_id, method: "xendit", status: LOCKING_PAYOUT_STATUSES },
      { select: ["id"], take: 1 }
    )
    if (open) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Payee information cannot be changed while a withdrawal is in progress",
        AFFILIATE_PAYEE_LOCKED
      )
    }
    const [existing] = await service.listAffiliatePayeeProfiles({ affiliate_id: input.affiliate_id }, { select: ["id"], take: 1 })
    return new StepResponse(await preparePayeeWrite(input.body, !existing))
  }
)

type PayeeRow = Record<string, unknown> & { id: string }
type UpsertCompensation = { created: string } | { restore: PayeeRow }

/**
 * เขียน field ที่ส่ง + รีเซ็ตการตรวจทุกครั้งที่ affiliate แก้ (กฎ 20) — ยังไม่มีแถว → สร้าง
 * compensation: แถวเดิม → คืนค่าเดิมทุก field ที่เขียน; เพิ่งสร้าง → ลบ
 */
export const upsertPayeeProfileStep = createStep(
  "upsert-payee-profile",
  async (input: { affiliate_id: string; data: PayeeWrite }, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const now = new Date()
    const [existing] = (await service.listAffiliatePayeeProfiles({ affiliate_id: input.affiliate_id })) as PayeeRow[]
    if (!existing) {
      const row = await createPayeeRow(service, input.affiliate_id, input.data, now)
      return new StepResponse(row, { created: row.id } as UpsertCompensation)
    }
    const changes: Record<string, unknown> = {
      ...input.data,
      ...termsAcceptedAt(input.data, now),
      verification_status: "pending_review",
      verified_at: null,
      verified_by: null,
      rejection_reason: null,
      submitted_at: now,
    }
    const restore: PayeeRow = { id: existing.id }
    for (const key of Object.keys(changes)) {
      restore[key] = existing[key] ?? null
    }
    const row = await service.updateAffiliatePayeeProfiles({ id: existing.id, ...changes })
    return new StepResponse(row, { restore } as UpsertCompensation)
  },
  async (compensation, { container }) => {
    if (!compensation) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    if ("created" in compensation) {
      await service.deleteAffiliatePayeeProfiles(compensation.created)
      return
    }
    await service.updateAffiliatePayeeProfiles(compensation.restore)
  }
)

/** lock `affiliate-payout:<affiliate_id>` ตัวเดียวกับคำขอถอน (กฎ 11) → ตรวจ → เขียน → release */
export const upsertAffiliatePayeeProfileWorkflow = createWorkflow(
  "upsert-affiliate-payee-profile",
  function (input: UpsertAffiliatePayeeProfileInput) {
    const key = transform({ input }, ({ input }) => withdrawalLockKey(input.affiliate_id))
    acquireLockStep({ key, timeout: 5, ttl: 30 })

    const data = validatePayeeEditableStep(input)
    const row = upsertPayeeProfileStep(transform({ input, data }, ({ input, data }) => ({ affiliate_id: input.affiliate_id, data })))

    releaseLockStep({ key })
    return new WorkflowResponse(row)
  }
)
