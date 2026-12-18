import { MedusaError, Modules } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import { AFFILIATE_STATUS_CHANGED } from "../../modules/affiliate/errors"
import AffiliateModuleService from "../../modules/affiliate/service"

type AffiliateStatus = "pending" | "active" | "suspended"

// Admin approves/suspends (Q1) and fills payout_info (Q5); email/code are not editable in v1
export type UpdateAffiliateInput = {
  id: string
  status?: AffiliateStatus
  /** แทนที่ทั้งก้อน (spec 12 กฎ 23); `null` = ล้าง; ไม่ส่ง = คงเดิม */
  payout_info?: PayoutInfo
  /** AF-15 (spec 05 กฎ 39b): สถานะที่หน้า admin เห็น — ไม่ตรงสถานะปัจจุบัน → 409 AFFILIATE_STATUS_CHANGED */
  expected_status?: AffiliateStatus
}

type PayoutInfo = Record<string, unknown> | null

/**
 * spec 12 กฎ 23 (XP-N1): payout_info = แทนที่ทั้งก้อน — Medusa 2.23.1 `updateX` เรียก MikroORM
 * `assign(entity, data, { mergeObjectProperties: true })` จึง merge JSON กับค่าเดิม; key เดิมที่ไม่อยู่ในค่าใหม่ต้องส่งเป็น
 * `undefined` จึงถูกลบ (แบบเดียวกับ `app_metadata` ของ `updateAuthIdentities` — CLAUDE.md)
 */
export const replacePayoutInfo = (current: unknown, next: PayoutInfo): PayoutInfo => {
  if (next === null || !current || typeof current !== "object" || Array.isArray(current)) {
    return next
  }
  return { ...Object.fromEntries(Object.keys(current).map((key) => [key, undefined])), ...next }
}

// กฎ 39b: ตรวจ expected_status กับการอัปเดตอยู่ใต้ lock เดียวกันต่อ affiliate (ไม่อ่านแล้วเขียนแยกโดยไม่มี lock)
export const updateAffiliateStep = createStep(
  "update-affiliate",
  async ({ expected_status, ...input }: UpdateAffiliateInput, { container }) => {
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const locking = container.resolve(Modules.LOCKING)
    const { affiliate, previous } = await locking.execute(`affiliate:${input.id}`, async () => {
      const { id, status, payout_info } = await service.retrieveAffiliate(input.id, {
        select: ["id", "status", "payout_info"],
      })
      if (expected_status && expected_status !== status) {
        throw new MedusaError(
          MedusaError.Types.CONFLICT,
          `Affiliate status changed to ${status} (expected ${expected_status})`,
          AFFILIATE_STATUS_CHANGED
        )
      }
      const update =
        input.payout_info === undefined
          ? input
          : { ...input, payout_info: replacePayoutInfo(payout_info, input.payout_info) }
      return { affiliate: await service.updateAffiliates(update), previous: { id, status, payout_info } }
    })
    return new StepResponse(affiliate, previous)
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    // คืนค่าเดิมทั้งก้อน (กฎ 23) — ค่าปัจจุบันอาจมี key ที่ค่าเดิมไม่มี
    const current = await service.retrieveAffiliate(previous.id, { select: ["id", "payout_info"] })
    await service.updateAffiliates({
      ...previous,
      payout_info: replacePayoutInfo(current.payout_info, previous.payout_info as PayoutInfo),
    })
  }
)

export const updateAffiliateWorkflow = createWorkflow(
  "update-affiliate",
  function (input: UpdateAffiliateInput) {
    return new WorkflowResponse(updateAffiliateStep(input))
  }
)
