import { randomUUID } from "crypto"
import type { BigNumberInput } from "@medusajs/framework/types"
import { MathBN } from "@medusajs/framework/utils"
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
import { AFFILIATE_SETTING_SCOPE } from "../../modules/affiliate/utils/withdrawal-fee"

// spec 12 Workflows `update-affiliate-settings` (XP-3b, กฎ 22, ADR-050 D3): แอดมินตั้งค่าธรรมเนียมถอน + อัตราหักภาษี ณ ที่จ่าย (XP-N19 กฎ 43a)
// lock `affiliate-settings` → upsert แถว scope "global" → release (ผลสุดท้าย = request ที่ได้ lock ทีหลัง)
export const AFFILIATE_SETTINGS_LOCK_KEY = "affiliate-settings"
const LOCK_TIMEOUT_SECONDS = 5
const LOCK_TTL_SECONDS = 30

export type UpsertAffiliateSettingInput = {
  /** ผ่าน validator แล้ว (string ทศนิยม ≤ 2 ใน [0, 500)) — ไม่ส่ง = คงค่าเดิม (กฎ 43a) */
  withdrawal_fee?: string
  /** XP-N19 กฎ 43a: ผ่าน validator แล้ว (string ทศนิยม ≤ 2 ใน [0, 35]) — ไม่ส่ง = คงค่าเดิม */
  withdrawal_wht_rate?: string
  /** admin user id จาก req.auth_context.actor_id */
  updated_by: string
}

type SettingValues = { withdrawal_fee: string | null; withdrawal_wht_rate: string | null }

type UpsertCompensation = { created_id: string } | ({ id: string; updated_by: string | null } & SettingValues)

// type ที่ MedusaService สร้างจาก model.bigNumber() คือ number แต่ runtime รับ BigNumberInput (string) —
// ส่ง string ตรงเพื่อไม่ผ่าน float (เงินคำนวณด้วย MathBN เสมอ)
const asBigNumberField = (value: string | null) => value as unknown as number | null

/** ค่าที่เก็บอยู่เป็น string จาก raw (ไม่ผ่าน float) — null/ไม่มี = null */
const storedValue = (row: Record<string, unknown>, key: keyof SettingValues): string | null => {
  const stored = (row[`raw_${key}`] ?? row[key]) as BigNumberInput | null | undefined
  return stored === null || stored === undefined ? null : MathBN.convert(stored).toFixed()
}

/** เฉพาะ key ที่ส่งมา (upsert แก้เฉพาะ key ที่ส่ง — กฎ 43a) */
const providedValues = (input: UpsertAffiliateSettingInput) => ({
  ...(input.withdrawal_fee !== undefined ? { withdrawal_fee: asBigNumberField(input.withdrawal_fee) } : {}),
  ...(input.withdrawal_wht_rate !== undefined ? { withdrawal_wht_rate: asBigNumberField(input.withdrawal_wht_rate) } : {}),
})

export const upsertAffiliateSettingStep = createStep(
  "upsert-affiliate-setting",
  async (input: UpsertAffiliateSettingInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const [existing] = await service.listAffiliateSettings(
      { scope: AFFILIATE_SETTING_SCOPE },
      {
        select: [
          "id",
          "withdrawal_fee",
          "raw_withdrawal_fee",
          "withdrawal_wht_rate",
          "raw_withdrawal_wht_rate",
          "updated_by",
        ],
        take: 1,
      }
    )
    if (!existing) {
      // แถวที่สอง (lock ถูกข้าม) ชน unique scope → error ไม่ใช่แถวซ้ำ
      const created = await service.createAffiliateSettings({
        scope: AFFILIATE_SETTING_SCOPE,
        ...providedValues(input),
        updated_by: input.updated_by,
      })
      return new StepResponse(created, { created_id: created.id } as UpsertCompensation)
    }
    const updated = await service.updateAffiliateSettings({
      id: existing.id,
      ...providedValues(input),
      updated_by: input.updated_by,
    })
    const row = existing as unknown as Record<string, unknown>
    return new StepResponse(updated, {
      id: existing.id,
      withdrawal_fee: storedValue(row, "withdrawal_fee"),
      withdrawal_wht_rate: storedValue(row, "withdrawal_wht_rate"),
      updated_by: existing.updated_by ?? null,
    } as UpsertCompensation)
  },
  async (compensation, { container }) => {
    if (!compensation) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    if ("created_id" in compensation) {
      // hard delete — ไม่ทิ้งแถว soft-deleted ไว้ (สร้างแถว global ใหม่ได้ทันที)
      await service.deleteAffiliateSettings(compensation.created_id)
      return
    }
    await service.updateAffiliateSettings({
      id: compensation.id,
      withdrawal_fee: asBigNumberField(compensation.withdrawal_fee),
      withdrawal_wht_rate: asBigNumberField(compensation.withdrawal_wht_rate),
      updated_by: compensation.updated_by,
    })
  }
)

export const updateAffiliateSettingsWorkflow = createWorkflow(
  "update-affiliate-settings",
  function (input: UpsertAffiliateSettingInput) {
    // ownerId ต่อการรัน: สอง request พร้อมกันต้องเป็นคนละเจ้าของ lock
    const lock = transform({ input }, () => ({
      key: AFFILIATE_SETTINGS_LOCK_KEY,
      ownerId: `update-affiliate-settings:${randomUUID()}`,
    }))
    acquireLockStep({ key: lock.key, ownerId: lock.ownerId, timeout: LOCK_TIMEOUT_SECONDS, ttl: LOCK_TTL_SECONDS })
    const setting = upsertAffiliateSettingStep(input)
    releaseLockStep({ key: lock.key, ownerId: lock.ownerId })
    return new WorkflowResponse(setting)
  }
)
