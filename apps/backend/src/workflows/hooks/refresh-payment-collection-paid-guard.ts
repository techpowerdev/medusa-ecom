import { ContainerRegistrationKeys, MathBN } from "@medusajs/framework/utils"
import type { BigNumberInput, RemoteQueryFunction } from "@medusajs/framework/types"
import { refreshPaymentCollectionForCartWorkflow } from "@medusajs/medusa/core-flows"
import { RESET_COLLECTION_FIELDS, isResettableCollection } from "../../lib/refunded-payments"
import { type ExistingSession, checkStripeSessions, isStripeSessionWithIntent } from "../../lib/stripe-session-guard"

// PAY-N7a (spec 06 กฎข้อ 45, ADR-015 ภาคผนวก 4): refreshPaymentCollectionForCartWorkflow ลบ session เมื่อยอด/สกุลเงินเปลี่ยน
// (provider `deletePayment` ข้าม PI `succeeded`) → hook `validate` (รันก่อนลบ) ยกเลิก PI ที่ยังไม่จ่ายก่อน — เฉพาะเมื่อ refresh จะลบจริง
// **ไม่ขอ lock**: hook อยู่ใต้ lock cart id ของ workflow ชั้นนอก (lock ของ refresh เอง skip ใน sub-workflow) — `locking.execute` key เดิมจะรอตัวเอง
// createHook มี handler ได้ตัวเดียว งานอื่นที่ใช้ hook นี้ต้องรวม handler ที่ไฟล์นี้

type RefreshCart = {
  currency_code?: string | null
  raw_total?: BigNumberInput | null
  payment_collection?: {
    id?: string | null
    raw_amount?: BigNumberInput | null
    currency_code?: string | null
    payment_sessions?: unknown[] | null
  } | null
}

const SESSION_CHECK_FIELDS = ["payment_sessions.provider_id", "payment_sessions.data", "payment_sessions.authorized_at"]

type RefreshInput = { cart_id?: string; cart?: { payment_collection?: unknown } | null }

/**
 * ทำนายผลของ `when("should-update-payment-collection")` ของ core-flows 2.23.1 (`cart/workflows/refresh-payment-collection.js`)
 * ตรงตัว — unit ล็อกข้อความใน source ไว้ (AC-556 (2)); ไม่มี collection/session → ไม่มีอะไรให้ลบ
 */
export function willDeletePaymentSessions({ input, cart }: { input: RefreshInput; cart?: RefreshCart | null }): boolean {
  const collection = cart?.payment_collection
  if (!cart || !collection?.id || !collection.payment_sessions?.length) {
    return false
  }
  const shouldExecute = input.cart ? !!input.cart.payment_collection : !!input.cart_id
  if (MathBN.eq(collection.raw_amount ?? -1, cart.raw_total as BigNumberInput)) {
    return collection.currency_code !== cart.currency_code
  }
  return shouldExecute
}

refreshPaymentCollectionForCartWorkflow.hooks.validate(async ({ input, cart }, { container }) => {
  if (!willDeletePaymentSessions({ input: input as RefreshInput, cart })) {
    return // QR/PI ที่ยอดไม่เปลี่ยนยังใช้ได้ — ไม่ query session ไม่เรียก provider (กฎข้อ 45c)
  }
  const collectionId: string = cart.payment_collection.id
  // collection ที่คืนเงินครบแล้ว (เกณฑ์ ADR-025) → ผ่านแบบเดียวกับ middleware PAY-28 (กฎข้อ 45d): session มีแต่ payment ที่คืนแล้ว ไม่มี PI ให้ยกเลิก
  const query = container.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY)
  // query ครั้งเดียว: field ของ ADR-025 + field ของ session ที่ตัวตรวจใช้ (กฎข้อ 47)
  const { data } = await query.graph({
    entity: "payment_collection",
    fields: [...RESET_COLLECTION_FIELDS, ...SESSION_CHECK_FIELDS],
    filters: { id: collectionId },
  })
  if (isResettableCollection(data[0])) {
    return
  }
  const sessions = ((data[0]?.payment_sessions ?? []) as ExistingSession[]).filter(isStripeSessionWithIntent)
  // ชำระแล้ว/กำลังชำระ/จ่ายระหว่างยกเลิก → 409 PAYMENT_ALREADY_COMPLETED (workflow หยุดก่อนลบ + compensation ของ Medusa);
  // ยกเลิกล้มและยังเปิดอยู่/สถานะแปลก → throw (fail closed); ยังไม่จ่าย → ยกเลิกแล้วให้ Medusa ลบตามเดิม
  await checkStripeSessions(container, sessions, { cancel: true })
})
