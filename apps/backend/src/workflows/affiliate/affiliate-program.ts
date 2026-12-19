import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import { AFFILIATE_PROGRAM_CHANGED } from "../../modules/affiliate/errors"
import AffiliateModuleService from "../../modules/affiliate/service"
import { ProgramScope } from "../../modules/affiliate/utils/commission"
import { chunk, PRODUCT_ID_BATCH } from "../../modules/affiliate/utils/portal"

type ProgramStatus = "draft" | "published" | "ended"

export type AffiliateProgramInput = {
  name: string
  starts_at: Date
  ends_at: Date
  status?: ProgramStatus
  announce_text?: string | null
  commission_value: number
  scope: ProgramScope
  attribution_window_days?: number
  cap_per_order?: number | null
  hold_days?: number
}

export type UpdateAffiliateProgramInput = Partial<AffiliateProgramInput> & {
  id: string
  /** AF-N5 (spec 05 กฎ 57): updated_at ที่ผู้แก้โหลดมา — ไม่ตรงค่าปัจจุบัน → 409 AFFILIATE_PROGRAM_CHANGED; ไม่ส่ง = ไม่ตรวจ */
  expected_updated_at?: Date
}

/** AF-N5 (spec 05 กฎ 57): lock ต่อโปรแกรม — การแก้โปรแกรมเดียวกันทำทีละ request (อ่าน previous/ตรวจ/เขียน/compensation ใต้ lock เดียว) */
export const affiliateProgramLockKey = (id: string) => `affiliate-program:${id}`

// status moves forward only: draft → published → ended (rule 10: ended = closed early)
const STATUS_ORDER: ProgramStatus[] = ["draft", "published", "ended"]

const FIELDS = [
  "id",
  "name",
  "starts_at",
  "ends_at",
  "status",
  "announce_text",
  "commission_value",
  "scope",
  "attribution_window_days",
  "cap_per_order",
  "hold_days",
  "updated_at",
]

const UNKNOWN_IDS_SHOWN = 20

/**
 * AF-N4 (spec 05 กฎ 56): scope = แทนที่ทั้งก้อน — Medusa 2.23.1 `updateX` เรียก MikroORM
 * `assign(entity, data, { mergeObjectProperties: true })` จึง merge JSON กับค่าเดิม (เช่น `all: true` ค้างหลังเปลี่ยนเป็น
 * `product_ids` → ค่าคอมคิดทั้งร้าน); key เดิมที่ไม่อยู่ในค่าใหม่ต้องส่งเป็น `undefined` จึงถูกลบ
 * (ค่าใน scope เป็น boolean/array ทั้งหมด — array ถูกแทนที่ทั้งก้อนอยู่แล้ว ไม่มี object ซ้อน)
 */
export const replaceScope = (current: unknown, next: ProgramScope): ProgramScope => {
  if (!current || typeof current !== "object" || Array.isArray(current)) {
    return next
  }
  return { ...Object.fromEntries(Object.keys(current).map((key) => [key, undefined])), ...next }
}

/**
 * AF-29 (spec 05 กฎ 54b–c): อ่านอย่างเดียว (ไม่มี compensation) — ตรวจเฉพาะ product id ที่เพิ่มใหม่
 * (สร้าง = ทุกตัว; แก้ = ตัวที่ไม่อยู่ใน scope.product_ids ที่เก็บไว้) ด้วย Query ชุดละ ≤ 1,000 id
 * id ที่ไม่พบ (รวมที่ soft-delete) → INVALID_DATA (400) ก่อน step สร้าง/แก้
 */
export const validateAffiliateScopeProductsStep = createStep(
  "validate-affiliate-scope-products",
  async (input: { program_id?: string; scope?: ProgramScope }, { container }) => {
    const productIds = input.scope?.product_ids ?? []
    if (!productIds.length) {
      return new StepResponse(undefined)
    }
    let stored = new Set<string>()
    if (input.program_id) {
      const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
      const program = await service.retrieveAffiliateProgram(input.program_id, { select: ["id", "scope"] })
      stored = new Set((program.scope as ProgramScope | null)?.product_ids)
    }
    const added = productIds.filter((id) => !stored.has(id))

    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const found = new Set<string>()
    for (const ids of chunk(added, PRODUCT_ID_BATCH)) {
      const { data } = await query.graph({ entity: "product", fields: ["id"], filters: { id: ids } })
      data.forEach((product) => found.add(product.id))
    }
    const unknown = added.filter((id) => !found.has(id))
    if (unknown.length) {
      const more = unknown.length - UNKNOWN_IDS_SHOWN
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Unknown product ids: ${unknown.slice(0, UNKNOWN_IDS_SHOWN).join(", ")}${more > 0 ? ` and ${more} more` : ""}`
      )
    }
    return new StepResponse(undefined)
  }
)

export const createAffiliateProgramStep = createStep(
  "create-affiliate-program",
  async (input: AffiliateProgramInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const program = await service.createAffiliatePrograms(input)
    return new StepResponse(program, program.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.deleteAffiliatePrograms(id)
  }
)

export const updateAffiliateProgramStep = createStep(
  "update-affiliate-program",
  async ({ expected_updated_at, ...input }: UpdateAffiliateProgramInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const { updated_at, ...previous } = await service.retrieveAffiliateProgram(input.id, { select: FIELDS })

    // กฎ 57: ตรวจก่อนเขียน (อยู่ใต้ lock ของ workflow) — เทียบระดับ ms เท่ากับค่าที่ API ส่งออก (ISO)
    if (expected_updated_at && new Date(expected_updated_at).getTime() !== new Date(updated_at).getTime()) {
      throw new MedusaError(
        MedusaError.Types.CONFLICT,
        "Program was changed by someone else; reload and try again",
        AFFILIATE_PROGRAM_CHANGED
      )
    }

    if (
      input.status &&
      STATUS_ORDER.indexOf(input.status) < STATUS_ORDER.indexOf(previous.status)
    ) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Program status cannot move from ${previous.status} to ${input.status}`
      )
    }
    const startsAt = new Date(input.starts_at ?? previous.starts_at)
    const endsAt = new Date(input.ends_at ?? previous.ends_at)
    if (startsAt >= endsAt) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "ends_at must be after starts_at")
    }

    const update = input.scope === undefined ? input : { ...input, scope: replaceScope(previous.scope, input.scope) }
    const program = await service.updateAffiliatePrograms(update)
    return new StepResponse(program, previous)
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    // คืน scope เดิมทั้งก้อน (กฎ 56) — ค่าปัจจุบันอาจมี key ที่ค่าเดิมไม่มี
    const current = await service.retrieveAffiliateProgram(previous.id, { select: ["id", "scope"] })
    await service.updateAffiliatePrograms({
      ...previous,
      scope: replaceScope(current.scope, previous.scope as ProgramScope),
    })
  }
)

// Only drafts can be removed; published/ended programs are referenced by the ledger
export const deleteAffiliateProgramStep = createStep(
  "delete-affiliate-program",
  async (input: { id: string }, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const program = await service.retrieveAffiliateProgram(input.id, { select: ["id", "status"] })
    if (program.status !== "draft") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Only draft programs can be deleted; end the program instead"
      )
    }
    await service.softDeleteAffiliatePrograms(input.id)
    return new StepResponse(input.id, input.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    await service.restoreAffiliatePrograms(id)
  }
)

export const createAffiliateProgramWorkflow = createWorkflow(
  "create-affiliate-program",
  function (input: AffiliateProgramInput) {
    validateAffiliateScopeProductsStep({ scope: input.scope })
    return new WorkflowResponse(createAffiliateProgramStep(input))
  }
)

export const updateAffiliateProgramWorkflow = createWorkflow(
  "update-affiliate-program",
  function (input: UpdateAffiliateProgramInput) {
    // กฎ 57: lock ต่อโปรแกรมเป็น step แยก (ล้มกลางทาง → compensation ของ acquireLockStep ปล่อย lock หลังคืนค่าเดิม)
    const lockKey = transform({ input }, ({ input }) => affiliateProgramLockKey(input.id))
    acquireLockStep({ key: lockKey, timeout: 10, ttl: 30 })
    validateAffiliateScopeProductsStep({ program_id: input.id, scope: input.scope })
    const program = updateAffiliateProgramStep(input)
    releaseLockStep({ key: lockKey })
    return new WorkflowResponse(program)
  }
)

export const deleteAffiliateProgramWorkflow = createWorkflow(
  "delete-affiliate-program",
  function (input: { id: string }) {
    return new WorkflowResponse(deleteAffiliateProgramStep(input))
  }
)
