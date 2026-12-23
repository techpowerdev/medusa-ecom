import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { ILockingModule, MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { checkStripeSessions, stripeSessionsOfCollection } from "../../../lib/stripe-session-guard"

// PAY-6 (spec 06 กฎข้อ 7A, ADR-015 A): Medusa 2.22.1 ลบ session เดิมตอนสร้าง session ใหม่ได้แม้ PI `succeeded` แล้ว
// → ก่อนให้ route ของ Medusa ลบ ตรวจ session Stripe เดิมผ่าน `authorizePaymentSession` ของ payment module (ไม่เรียก Stripe ตรง)
// ถ้าชำระแล้วหรือกำลังชำระ → 409 ผ่าน businessErrorHandler (PROMO-2) และ session เดิมยังอยู่ให้ webhook complete cart
// ตรรกะตรวจ + ยกเลิกอยู่ที่ `src/lib/stripe-session-guard.ts` (PAY-N7a กฎข้อ 45a) — ไฟล์นี้เพิ่มเฉพาะ lock ของ route

const LOCK_TIMEOUT_SECONDS = 30 // เท่ากับ lock ของ processPaymentWorkflow

/**
 * PAY-28 (spec 06 กฎข้อ 30b, ADR-036): ตรรกะตรวจตัวเดียวของ route สร้าง session (PAY-6) และ route แก้ cart —
 * ไม่มี session Stripe ที่มี PI → คืนทันทีโดยไม่เรียก provider; นอกนั้นตรวจทุก session ใต้ lock (ชำระแล้ว → 409, error อื่น → throw)
 * `cancel` (เฉพาะ route สร้าง session — กฎข้อ 44): หลังตรวจครบ ยกเลิก PI ที่ยังไม่จ่ายใต้ lock เดียวกัน; สถานะแปลก → throw
 */
export async function assertCollectionNotPaid(
  scope: MedusaContainer,
  collectionId: string,
  { cancel = false }: { cancel?: boolean } = {}
): Promise<void> {
  const { lockKey, sessions } = await stripeSessionsOfCollection(scope, collectionId)
  if (!sessions.length) {
    return
  }
  // key เดียวกับ processPaymentWorkflow (cart_id); collection ของ order ไม่มี cart → payment_collection_id (ภาคผนวก ADR-015)
  const locking = scope.resolve<ILockingModule>(Modules.LOCKING)
  await locking.execute(lockKey, () => checkStripeSessions(scope, sessions, { cancel }), { timeout: LOCK_TIMEOUT_SECONDS })
}

export async function guardPaidStripeSession(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  await assertCollectionNotPaid(req.scope, req.params.id, { cancel: true })
  next()
}
