import type { AuthenticatedMedusaRequest, MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { RemoteQueryFunction } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { RESET_COLLECTION_FIELDS, isResettableCollection } from "../../../lib/refunded-payments"
import { assertCollectionNotPaid } from "../payment-collections/stripe-session-guard"

// PAY-28 (spec 06 กฎข้อ 30, ADR-036): route ของ Medusa ที่แก้ cart รัน refreshPaymentCollectionForCartWorkflow ซึ่งลบ session
// ได้แม้ PI `succeeded` (ADR-015) → ตรวจด้วยฟังก์ชันเดียวกับ PAY-6 ก่อนถึง route; ชำระแล้ว → 409 PAYMENT_ALREADY_COMPLETED
// collection ที่คืนเงินครบแล้ว (เกณฑ์ ADR-025) → ผ่าน (session ที่มี payment ที่คืนแล้วไม่ใช่การจ่ายที่รอ webhook)
const CART_FIELDS = ["id", "customer_id", ...RESET_COLLECTION_FIELDS.map((field) => `payment_collection.${field}`)]

type CartIdOf = (req: MedusaRequest) => unknown

function guardCart(cartIdOf: CartIdOf, ownerOnly = false) {
  return async (req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) => {
    const cartId = cartIdOf(req)
    if (typeof cartId !== "string" || !cartId) {
      return next()
    }
    const query = req.scope.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({ entity: "cart", fields: CART_FIELDS, filters: { id: cartId } })
    const cart = data[0]
    const collection = cart?.payment_collection
    if (!collection?.id || (ownerOnly && cart.customer_id !== (req as AuthenticatedMedusaRequest).auth_context?.actor_id) || isResettableCollection(collection)) {
      return next()
    }
    await assertCollectionNotPaid(req.scope, collection.id)
    next()
  }
}

/** route `/store/carts/:id/*` — ลงทะเบียนแบบระบุ method จึงรันหลัง auth + ownership (ADR-013) */
export const guardPaidStripeSessionOfCart = guardCart((req) => req.params.id)

/**
 * `POST /store/group-buy/groups/:token/join` (joinGroupWorkflow → updateCartPromotionsWorkflow กับ cart ใน body):
 * ownership ตรวจใน workflow (404 — ADR-013) → cart ของคนอื่นผ่านไปให้ workflow ตอบ ไม่บอกสถานะการชำระ
 */
export const guardPaidStripeSessionOfJoinCart = guardCart(
  (req) => ((req.body ?? {}) as Record<string, unknown>).cart_id,
  true
)
