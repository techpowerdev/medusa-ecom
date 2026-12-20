import { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, deleteFilesWorkflow, releaseLockStep, uploadFilesWorkflow } from "@medusajs/medusa/core-flows"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import { AFFILIATE_PAYEE_DOCUMENT_INVALID } from "../../modules/affiliate/errors"
import AffiliateModuleService from "../../modules/affiliate/service"
import { withdrawalLockKey } from "./affiliate-withdrawal"
import { validatePayeeEditableStep } from "./payee-profile"

// spec 13 (KYC-4b, กฎ 6, 11, 13, 20; ADR-052 D1/D2): เอกสารยืนยันตัวตนของ affiliate ผ่าน File Module ของ Medusa (`access: "private"`)
// เก็บแค่ file id (= key) ใน profile — ไม่มี URL; ห้าม log เนื้อไฟล์/ชื่อไฟล์/key (กฎ 13)

export const PAYEE_DOCUMENT_KINDS = ["id_card", "bank_book"] as const
export type PayeeDocumentKind = (typeof PAYEE_DOCUMENT_KINDS)[number]
export const isPayeeDocumentKind = (kind: unknown): kind is PayeeDocumentKind =>
  PAYEE_DOCUMENT_KINDS.includes(kind as PayeeDocumentKind)

/** กฎ 6: ขนาดหลัง decode 1–10,485,760 ไบต์ */
export const PAYEE_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024

/** ADR-052 D2: ชนิดจาก magic bytes เท่านั้น (ไม่เชื่อ MIME/นามสกุลจาก client) */
const DOCUMENT_TYPES = [
  { mime: "image/jpeg", ext: "jpg", magic: [0xff, 0xd8, 0xff] },
  { mime: "image/png", ext: "png", magic: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { mime: "application/pdf", ext: "pdf", magic: [0x25, 0x50, 0x44, 0x46, 0x2d] },
] as const

/** นามสกุลของ mime ที่เก็บ (ใช้ตั้งชื่อตอน stream ของแอดมิน — กฎ 14) */
export const payeeDocumentExt = (mime: string) => DOCUMENT_TYPES.find((t) => t.mime === mime)?.ext ?? "bin"

// base64 มาตรฐาน (padding ไม่บังคับ) — ไม่รับ data URL/อักขระอื่น (Buffer.from ข้ามอักขระที่ไม่รู้จักแบบเงียบ)
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/

// ข้อความคงที่ ไม่มีค่าของผู้ใช้ (กฎ 13)
const invalidDocument = () =>
  new MedusaError(
    MedusaError.Types.INVALID_DATA,
    "content_base64 must be a base64 JPEG, PNG or PDF file of 1 to 10485760 bytes",
    AFFILIATE_PAYEE_DOCUMENT_INVALID
  )

export type ParsedPayeeDocument = { content: string; mime: string; ext: string }

/**
 * กฎ 6: ตรวจ base64 → ขนาด → magic bytes; คืน base64 แบบ canonical ให้ provider
 * (file-local/r2-file ถือว่าเป็น base64 เมื่อ decode แล้ว encode กลับได้ค่าเดิม — ไม่งั้นเขียนเป็น binary string)
 */
export const parsePayeeDocument = (contentBase64: unknown): ParsedPayeeDocument => {
  if (typeof contentBase64 !== "string" || contentBase64.length % 4 === 1 || !BASE64.test(contentBase64)) {
    throw invalidDocument()
  }
  const bytes = Buffer.from(contentBase64, "base64")
  if (bytes.length < 1 || bytes.length > PAYEE_DOCUMENT_MAX_BYTES) {
    throw invalidDocument()
  }
  const type = DOCUMENT_TYPES.find((t) => t.magic.every((b, i) => bytes[i] === b))
  if (!type) {
    throw invalidDocument()
  }
  return { content: bytes.toString("base64"), mime: type.mime, ext: type.ext }
}

export type UploadAffiliatePayeeDocumentInput = { affiliate_id: string; kind: unknown; content_base64: unknown }

/** อ่านอย่างเดียว — ตรวจก่อนขอ lock/เขียน (ไม่มีไฟล์ถูกเก็บเมื่อไม่ผ่าน) */
export const validatePayeeDocumentStep = createStep(
  "validate-payee-document",
  async (input: UploadAffiliatePayeeDocumentInput) => {
    if (!isPayeeDocumentKind(input.kind)) {
      throw invalidDocument()
    }
    return new StepResponse({ kind: input.kind, ...parsePayeeDocument(input.content_base64) })
  }
)

type DocumentFields = Record<string, unknown> & { id: string }

export type SetPayeeDocumentInput = { affiliate_id: string; kind: PayeeDocumentKind; file_id: string; mime: string }
export type PayeeDocumentResult = {
  document: { kind: PayeeDocumentKind; mime: string; uploaded_at: string }
  previous_file_id: string | null
}

/**
 * ตั้ง file id/mime/เวลาใหม่ + รีเซ็ตการตรวจ (กฎ 20) — แถวมีแน่เพราะ validatePayeeEditableStep กันแล้ว (กฎ 2)
 * compensation คืนค่าเดิมทุก field ที่เขียน; คืน file id เดิมให้ลบหลัง workflow สำเร็จ
 */
export const setPayeeDocumentStep = createStep(
  "set-payee-document",
  async (input: SetPayeeDocumentInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const [existing] = (await service.listAffiliatePayeeProfiles({ affiliate_id: input.affiliate_id })) as DocumentFields[]
    const now = new Date()
    const changes: Record<string, unknown> = {
      [`${input.kind}_file_id`]: input.file_id,
      [`${input.kind}_mime`]: input.mime,
      [`${input.kind}_uploaded_at`]: now,
      verification_status: "pending_review",
      verified_at: null,
      verified_by: null,
      rejection_reason: null,
      submitted_at: now,
    }
    const restore: DocumentFields = { id: existing.id }
    for (const key of Object.keys(changes)) {
      restore[key] = existing[key] ?? null
    }
    await service.updateAffiliatePayeeProfiles({ id: existing.id, ...changes })
    const result: PayeeDocumentResult = {
      document: { kind: input.kind, mime: input.mime, uploaded_at: now.toISOString() },
      previous_file_id: (existing[`${input.kind}_file_id`] as string | null) ?? null,
    }
    return new StepResponse(result, restore)
  },
  async (restore, { container }) => {
    if (!restore) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.updateAffiliatePayeeProfiles(restore)
  }
)

/**
 * ตรวจไฟล์ → lock `affiliate-payout:<affiliate_id>` (เดียวกับคำขอถอน — กฎ 11) → ตรวจว่าแก้ได้ → อัป private (compensation ของ core ลบไฟล์ใหม่)
 * → บันทึกลง profile → release; ชื่อไฟล์สร้างที่ server ไม่มี `/` (file-local เลือกโฟลเดอร์ private จาก prefix `private-` ของ key — กฎ 6)
 */
export const uploadAffiliatePayeeDocumentWorkflow = createWorkflow(
  "upload-affiliate-payee-document",
  function (input: UploadAffiliatePayeeDocumentInput) {
    const doc = validatePayeeDocumentStep(input)

    const key = transform({ input }, ({ input }) => withdrawalLockKey(input.affiliate_id))
    acquireLockStep({ key, timeout: 5, ttl: 30 })

    // body ว่าง: ตรวจแค่กฎ 11 + มีแถว profile แล้ว (ยังไม่มี → 400 AFFILIATE_PAYEE_INVALID เพราะต้องกรอกทุกช่องก่อน — กฎ 2)
    validatePayeeEditableStep(transform({ input }, ({ input }) => ({ affiliate_id: input.affiliate_id, body: {} })))

    const files = uploadFilesWorkflow.runAsStep({
      input: transform({ input, doc }, ({ input, doc }) => ({
        files: [
          {
            filename: `affiliate-kyc-${input.affiliate_id}-${doc.kind}.${doc.ext}`,
            mimeType: doc.mime,
            content: doc.content,
            access: "private" as const,
          },
        ],
      })),
    })

    const result = setPayeeDocumentStep(
      transform({ input, doc, files }, ({ input, doc, files }) => ({
        affiliate_id: input.affiliate_id,
        kind: doc.kind,
        file_id: files[0].id,
        mime: doc.mime,
      }))
    )

    releaseLockStep({ key })
    return new WorkflowResponse(result)
  }
)

/**
 * ใช้จาก route: รัน workflow แล้ว**หลังสำเร็จ**ลบไฟล์เดิมด้วย `deleteFilesWorkflow` ของ core
 * ลบล้ม → log warn ไม่มี key (กฎ 13) และ request ไม่ล้ม (spec 13 หัวข้อ Workflows)
 */
export const uploadAffiliatePayeeDocument = async (
  scope: MedusaContainer,
  input: UploadAffiliatePayeeDocumentInput
): Promise<PayeeDocumentResult["document"]> => {
  const { result } = await uploadAffiliatePayeeDocumentWorkflow(scope).run({ input })
  if (result.previous_file_id) {
    try {
      await deleteFilesWorkflow(scope).run({ input: { ids: [result.previous_file_id] } })
    } catch {
      scope
        .resolve(ContainerRegistrationKeys.LOGGER)
        .warn(`affiliate_payee_document_delete_failed affiliate=${input.affiliate_id} kind=${result.document.kind}`)
    }
  }
  return result.document
}
