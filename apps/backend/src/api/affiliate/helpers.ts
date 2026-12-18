import { AuthenticatedMedusaRequest, MedusaNextFunction, MedusaResponse } from "@medusajs/framework/http"
import { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"

// payout_info is never exposed on the portal API (spec 05 rule 8)
export const AFFILIATE_PORTAL_FIELDS = ["id", "email", "name", "code", "status", "created_at"]

export const refetchAffiliate = async (id: string, scope: MedusaContainer) => {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [affiliate],
  } = await query.graph(
    { entity: "affiliate", fields: AFFILIATE_PORTAL_FIELDS, filters: { id } },
    { throwIfKeyNotFound: true }
  )

  return affiliate
}

// AF-13 กฎ 34 (Q5): portal เห็นแค่ว่ามีข้อมูลรับเงินหรือไม่ — object ที่มีอย่างน้อย 1 key
export const hasPayoutInfo = (payoutInfo: unknown): boolean =>
  typeof payoutInfo === "object" &&
  payoutInfo !== null &&
  !Array.isArray(payoutInfo) &&
  Object.keys(payoutInfo).length > 0

type AffiliateStatus = "pending" | "active" | "suspended"
type PortalAffiliate = Awaited<ReturnType<typeof refetchAffiliate>>

// อ่าน affiliate ของ token ครั้งเดียวต่อ request (middleware สถานะ + route ใช้ร่วมกัน) — review #110
const affiliateByRequest = new WeakMap<object, Promise<PortalAffiliate>>()
export const affiliateOf = (req: AuthenticatedMedusaRequest): Promise<PortalAffiliate> => {
  if (!affiliateByRequest.has(req)) {
    affiliateByRequest.set(req, refetchAffiliate(req.auth_context.actor_id, req.scope))
  }
  return affiliateByRequest.get(req)!
}

/** Q6: สิทธิ์ตามสถานะ affiliate — รันหลัง authenticate("affiliate") สถานะอื่น → 403 */
export const requireAffiliateStatus =
  (...allowed: AffiliateStatus[]) =>
  async (req: AuthenticatedMedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) => {
    const { status } = await affiliateOf(req)
    if (!allowed.includes(status)) {
      return next(new MedusaError(MedusaError.Types.FORBIDDEN, `Affiliate status "${status}" cannot access this route`))
    }
    next()
  }

// field ของโปรแกรมที่ affiliate เห็น (ไม่ส่ง scope ภายใน)
export const PORTAL_PROGRAM_FIELDS = [
  "id",
  "name",
  "starts_at",
  "ends_at",
  "announce_text",
  "commission_type",
  "commission_value",
  "attribution_window_days",
  "cap_per_order",
  "hold_days",
]

// field ของ payout ที่ affiliate เห็น (spec 05 AC-32: ไม่มี reference/entry_ids; spec 12 กฎ 18: เพิ่ม method/fee/net_amount/failure_code/requested_at
// — ไม่มี destination, xendit_*, rejection_reason)
export const PORTAL_PAYOUT_FIELDS = [
  "id",
  "affiliate_id",
  "amount",
  "currency",
  "period_from",
  "period_to",
  "status",
  "method",
  "fee",
  "net_amount",
  "failure_code",
  "requested_at",
  "paid_at",
  "created_at",
]

export const refetchPortalPayout = async (id: string, scope: MedusaContainer) => {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [payout],
  } = await query.graph(
    { entity: "affiliate_payout", fields: PORTAL_PAYOUT_FIELDS, filters: { id } },
    { throwIfKeyNotFound: true }
  )
  return payout
}
