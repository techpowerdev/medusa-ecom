import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { AFFILIATE_MODULE } from "../../../../modules/affiliate"
import type AffiliateModuleService from "../../../../modules/affiliate/service"
import { XENDIT_PAYOUT_MODULE } from "../../../../modules/xendit-payout"
import type XenditPayoutModuleService from "../../../../modules/xendit-payout/service"
import { applyXenditPayoutStatusWorkflow } from "../../../../workflows/affiliate/apply-xendit-payout-status"

// spec 12 XP-6a (กฎ 13, 19; ADR-050 D5): webhook v3 ของ Xendit payout — ไม่ใช้ authenticate ของ Medusa (Xendit ไม่ใช่ actor)
// แต่ตรวจ x-callback-token แบบ constant time ก่อนทำอะไร; สถานะตัดสินจาก GET ใน workflow ไม่ใช่ payload; ทางนี้ไม่ส่ง create (กฎ 12c)
// ไม่ log body ของ webhook (กฎ 17)

// ตรวจ body เองใน handler (asId) แทน zod ผ่าน validateAndTransformBody ของ middlewares.ts โดยตั้งใจ: middleware รันก่อน handler
// = ก่อนตรวจ x-callback-token → request ที่ไม่มี token จะได้ 400 (บอกรูปร่าง body ที่ระบบรับ) แทน 401 ขัดกฎ 13a; body ผิดรูปหลังผ่าน token → ignored
type XenditWebhookBody = { data?: { payout_id?: unknown; reference_id?: unknown } }

const ID_PATTERN = /^[A-Za-z0-9_-]{1,255}$/
const asId = (value: unknown) => (typeof value === "string" && ID_PATTERN.test(value) ? value : undefined)

export async function POST(req: MedusaRequest<XenditWebhookBody>, res: MedusaResponse) {
  // กฎ 13a, 19: module ไม่ลงทะเบียน (ไม่ตั้ง key) หรือ token ไม่ตรง → 401 โดยไม่อ่าน DB/ไม่เรียก Xendit
  if (!req.scope.hasRegistration(XENDIT_PAYOUT_MODULE)) {
    res.status(401).json({ message: "Unauthorized" })
    return
  }
  const xendit: XenditPayoutModuleService = req.scope.resolve(XENDIT_PAYOUT_MODULE)
  if (!(await xendit.verifyCallbackToken(req.headers["x-callback-token"]))) {
    res.status(401).json({ message: "Unauthorized" })
    return
  }

  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
  const referenceId = asId(req.body?.data?.reference_id)
  const xenditPayoutId = asId(req.body?.data?.payout_id)

  try {
    const service: AffiliateModuleService = req.scope.resolve(AFFILIATE_MODULE)
    const [payout] = referenceId && xenditPayoutId
      ? await service.listAffiliatePayouts({ id: referenceId, method: "xendit" }, { select: ["id"] })
      : []
    if (!payout) {
      logger.info("xendit_payout_webhook_ignored")
      res.json({ received: true, ignored: true })
      return
    }

    const { errors } = await applyXenditPayoutStatusWorkflow(req.scope).run({
      input: { payout_id: payout.id, xendit_payout_id: xenditPayoutId! },
      throwOnError: false,
    })
    if (errors.length) {
      // lock ไม่ว่าง / DB / Xendit ล่ม → 503 ให้ Xendit ส่งซ้ำ (log เฉพาะ id + ชื่อ error)
      const error = errors[0]?.error as { name?: string; code?: string } | undefined
      logger.warn(`xendit_payout_webhook_retry payout=${payout.id} error=${error?.code ?? error?.name ?? "unknown"}`)
      res.status(503).json({ received: false })
      return
    }
  } catch (error) {
    logger.warn(`xendit_payout_webhook_retry error=${(error as { name?: string })?.name ?? "unknown"}`)
    res.status(503).json({ received: false })
    return
  }
  res.json({ received: true })
}
