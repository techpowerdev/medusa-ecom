import { AuthenticatedMedusaRequest, MedusaResponse, refetchEntity } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { toAdminPayout } from "../../../../../../modules/affiliate/utils/payout-info"
import {
  resolveXenditPayoutWorkflow,
  xenditPayoutMismatch,
  type ResolveXenditPayoutInput,
} from "../../../../../../workflows/affiliate/resend-xendit-payout"
import { AdminResolvePayout } from "../../../validators"

// spec 12 XP-7 (กฎ 16c; ADR-050 D5): แอดมินปิด payout ที่ยืนยันกับ Xendit ไม่ได้ (ไม่มี UI ใน v1 — runbook ใน production.md, XP-10)
// auth admin เดิมของ /admin/*; ห้ามส่ง create ในทางนี้ (กฎ 12c)
export async function POST(req: AuthenticatedMedusaRequest<AdminResolvePayout>, res: MedusaResponse) {
  const input = { id: req.params.id, now: new Date().toISOString(), ...req.validatedBody } as ResolveXenditPayoutInput
  try {
    await resolveXenditPayoutWorkflow(req.scope).run({ input })
  } catch (error) {
    // GET ของ id ที่แอดมินระบุได้ 404/400 (ไม่มีรายการนี้ที่ Xendit / id ผิดรูป) → ไม่ตรงกับ payout
    // 401/403 (key ของเราเสีย) / 5xx / timeout = error ของระบบ ไม่บอกแอดมินว่า id ผิด (review #861)
    // (error ผ่าน serializeError ของ workflow engine — ตรวจจาก property ไม่ใช้ instanceof)
    const e = error as { name?: unknown; status?: unknown } | undefined
    if (e?.name === "XenditPayoutError" && (e.status === 404 || e.status === 400)) {
      throw xenditPayoutMismatch()
    }
    throw error
  }
  req.scope
    .resolve(ContainerRegistrationKeys.LOGGER)
    .info(
      `xendit_payout_resolved payout=${req.params.id} by=${req.auth_context.actor_id} ` +
        ("xendit_payout_id" in input && input.xendit_payout_id ? `xendit_payout_id=${input.xendit_payout_id}` : "not_found_at_xendit")
    )
  const payout = await refetchEntity({
    entity: "affiliate_payout",
    idOrFilter: req.params.id,
    scope: req.scope,
    fields: req.queryConfig.fields,
  })
  res.json({ payout: toAdminPayout(payout) })
}
