import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, defineFileConfig } from "@medusajs/framework/utils"
import { scheduledJobsDisabled } from "../lib/scheduled-jobs"
import { AFFILIATE_MODULE } from "../modules/affiliate"
import type AffiliateModuleService from "../modules/affiliate/service"
import { XENDIT_PAYOUT_MODULE } from "../modules/xendit-payout"
import { alertXenditPayout, applyXenditPayoutStatusWorkflow } from "../workflows/affiliate/apply-xendit-payout-status"
import { resendXenditPayoutWorkflow } from "../workflows/affiliate/resend-xendit-payout"

// spec 12 XP-7 (กฎ 15, 16; ADR-050 D5): ตามสถานะ payout Xendit ที่ค้าง processing (webhook หาย / timeout ตอนสร้าง)
// - มี xendit_payout_id → apply-xendit-payout-status (GET อย่างเดียว)
// - ไม่มี id + resend_stopped_at ว่าง → resend-xendit-payout (ตัดสินเพดาน/ส่งซ้ำ/หยุด ใต้ lock ใน workflow)
// - ไม่มี id + resend_stopped_at ตั้งแล้ว → ไม่อ่านเลย (รอแอดมิน resolve) — workflow ก็ตรวจซ้ำใต้ lock
// แยก workflow ต่อ payout: lock ไม่ว่าง/Xendit ล่ม → ข้ามรายการนั้นรอบนี้ (log เฉพาะ id + ชื่อ error — กฎ 17)

/** กฎ 16: แตะเฉพาะ payout ที่ updated_at เก่ากว่านี้ (กันชนกับ approve/webhook ที่เพิ่งทำ) */
export const XENDIT_RECONCILE_STALE_MS = 10 * 60_000
/** กฎ 15: processing นานกว่านี้นับจาก approved_at → alert stuck */
export const XENDIT_PAYOUT_STUCK_MS = 48 * 60 * 60_000
/** stale ต่อรอบ (ทุก 15 นาที) — ที่เหลือรอบหน้า (เรียง reconcile_checked_at: ไม่เคยตรวจก่อน แล้วตรวจนานสุดก่อน — กฎ 29); stuck ไล่ทีละ batch จนครบ */
export const XENDIT_RECONCILE_BATCH = 100

type ProcessingPayout = {
  id: string
  affiliate_id: string
  status: string
  xendit_payout_id: string | null
  xendit_status: string | null
  resend_stopped_at: Date | null
  approved_at: Date | null
}

export type ReconcileXenditPayoutsOptions = { /** ค่าเริ่มต้น XENDIT_RECONCILE_BATCH — test ใช้ค่าเล็ก */ batch?: number }

const errorName = (error: unknown) => {
  const e = error as { code?: unknown; name?: unknown } | undefined
  return String(e?.code ?? e?.name ?? "unknown")
}

export async function reconcileXenditPayouts(
  container: MedusaContainer,
  now: Date = new Date(),
  { batch = XENDIT_RECONCILE_BATCH }: ReconcileXenditPayoutsOptions = {}
): Promise<void> {
  // กฎ 19: ไม่ตั้ง XENDIT_SECRET_KEY = ไม่มี module → ไม่มีอะไรให้ตาม
  if (!container.hasRegistration(XENDIT_PAYOUT_MODULE)) {
    return
  }
  const startedAt = Date.now()
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
  const select = ["id", "affiliate_id", "status", "xendit_payout_id", "xendit_status", "resend_stopped_at", "approved_at"]

  const stale = (await service.listAffiliatePayouts(
    {
      method: "xendit",
      status: "processing",
      updated_at: { $lt: new Date(now.getTime() - XENDIT_RECONCILE_STALE_MS) },
      // ไม่มี id + หยุดส่งแล้ว = รอแอดมิน resolve — ไม่อ่าน (กันกินโควตา batch ทุกรอบเพราะ updated_at ไม่ขยับ)
      $or: [{ xendit_payout_id: { $ne: null } }, { resend_stopped_at: null }],
    },
    // กฎ 29a: NULLS FIRST ต้องระบุชัด (ASC ของ Postgres = NULLS LAST) — order ส่งผ่าน DAL ไป MikroORM (QueryOrder "ASC NULLS FIRST")
    { select, order: { reconcile_checked_at: "ASC NULLS FIRST", id: "ASC" }, take: batch }
  )) as unknown as ProcessingPayout[]

  for (const payout of stale) {
    // กฎ 29a: ขยับคิวก่อนตรวจ (สำเร็จหรือล้ม) — เขียนเฉพาะ field นี้: job ไม่ถือ lock ห้ามเขียนทั้ง object ทับสิ่งที่ webhook/resend เพิ่งเขียน
    try {
      await service.updateAffiliatePayouts({ id: payout.id, reconcile_checked_at: now })
    } catch {
      logger.error(`xendit_payout_reconcile_mark_failed payout=${payout.id}`)
      continue
    }
    try {
      if (payout.xendit_payout_id) {
        await applyXenditPayoutStatusWorkflow(container).run({
          input: { payout_id: payout.id, xendit_payout_id: payout.xendit_payout_id },
        })
      } else {
        // เวลาของรายการนี้ = เวลาต้นรอบ + เวลาที่ผ่านไปในรอบ — เพดานต้องไม่ใช้เวลาต้นรอบกับทั้ง batch (review #861)
        const itemNow = new Date(now.getTime() + (Date.now() - startedAt))
        await resendXenditPayoutWorkflow(container).run({ input: { id: payout.id, now: itemNow.toISOString() } })
      }
    } catch (error) {
      logger.warn(`xendit_payout_reconcile_skipped payout=${payout.id} error=${errorName(error)}`)
    }
  }

  // กฎ 15: processing > 48 ชม. (อ่านหลังตามสถานะแล้ว) — key ผูก payout จึงแจ้งครั้งเดียวต่อ payout
  // กฎ 29b: ไล่ทุกแถวแบบ keyset (approved_at, id) ทีละ batch — alert idempotent ด้วย key เดิม
  const stuckBefore = new Date(now.getTime() - XENDIT_PAYOUT_STUCK_MS)
  let stuckCount = 0
  let last: ProcessingPayout | undefined
  do {
    const after = last
      ? [{ $or: [{ approved_at: { $gt: last.approved_at } }, { approved_at: last.approved_at, id: { $gt: last.id } }] }]
      : []
    const page = (await service.listAffiliatePayouts(
      { method: "xendit", status: "processing", $and: [{ approved_at: { $lt: stuckBefore } }, ...after] },
      { select, order: { approved_at: "ASC", id: "ASC" }, take: batch }
    )) as unknown as ProcessingPayout[]
    for (const payout of page) {
      await alertXenditPayout(container, {
        payout_id: payout.id,
        affiliate_id: payout.affiliate_id,
        reason: "stuck",
        status: payout.status,
        xendit_payout_id: payout.xendit_payout_id,
        xendit_status: payout.xendit_status,
        note: "payout ค้าง processing เกิน 48 ชม. — ตรวจใน dashboard ของ Xendit ด้วย reference_id = payout id",
      })
    }
    stuckCount += page.length
    last = page.length === batch ? page[page.length - 1] : undefined
  } while (last)
  logger.info(`xendit-payout-reconcile: checked ${stale.length} processing payouts, ${stuckCount} stuck`)
}

export default async function xenditPayoutReconcileJob(container: MedusaContainer) {
  await reconcileXenditPayouts(container)
}

export const config = {
  name: "xendit-payout-reconcile",
  // กฎ 16: ทุก 15 นาที
  schedule: "*/15 * * * *",
}

// OPS-15b (spec 07 AC-26): ไม่ลงทะเบียน cron ใน integration test — test เรียก reconcileXenditPayouts ตรง
defineFileConfig({ isDisabled: () => scheduledJobsDisabled() })
