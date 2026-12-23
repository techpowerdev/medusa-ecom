import type { IPaymentModuleService, Logger, MedusaContainer, RemoteQueryFunction } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { PAYMENT_ALREADY_COMPLETED } from "../api/store/payment-collections/errors"

// PAY-6/PAY-N6/PAY-N7 (spec 06 กฎข้อ 7A, 44, 45a — ADR-015 A + ภาคผนวก 3–4): ตรรกะตรวจ + ยกเลิก PI ของ session Stripe ที่ใช้ร่วม
// ระหว่าง guard ของ route (ถือ lock เอง — `api/store/payment-collections/stripe-session-guard.ts`), hook ของ refresh (อยู่ใต้ lock ของ
// workflow ชั้นนอก) และ job หมดเวลาชำระ GB — ไฟล์นี้ไม่ขอ lock; อ่านสถานะ PI ผ่าน payment module เท่านั้น (ไม่เรียก Stripe ตรง)

export type ExistingSession = {
  id: string
  provider_id: string
  data?: { id?: unknown } | null
  authorized_at?: Date | string | null
  payment?: { id: string } | null
}

/** สถานะ PI ที่ยกเลิกได้ก่อนให้ Medusa ลบ session (กฎข้อ 44a) */
export const UNPAID_STATUSES: ReadonlySet<string> = new Set([
  "requires_payment_method",
  "requires_confirmation",
  "requires_action",
])

const alreadyCompleted = () =>
  new MedusaError(
    MedusaError.Types.CONFLICT,
    "Payment for this payment collection has already been completed",
    PAYMENT_ALREADY_COMPLETED
  )

export const isStripeSessionWithIntent = (session: ExistingSession) =>
  session.provider_id.startsWith("pp_stripe") && typeof session.data?.id === "string" && !!session.data.id

/** คืนสถานะ PI ที่ payment module บันทึก (`data.status`) เมื่อยังไม่ชำระ; ชำระแล้ว/กำลังชำระ → 409; error อื่น → throw */
async function assertNotPaid(payment: IPaymentModuleService, session: ExistingSession): Promise<unknown> {
  if (session.authorized_at || session.payment) {
    throw alreadyCompleted()
  }
  try {
    // คืน payment (PI succeeded / requires_capture) หรือ null (PI processing แบบ async) = ห้ามลบ session
    await payment.authorizePaymentSession(session.id, {})
  } catch (error) {
    if ((error as MedusaError)?.type === MedusaError.Types.NOT_ALLOWED) {
      // payment module 2.22.1 บันทึก `data` (PI ที่ provider อ่านมา) ก่อน throw — PI `processing` ของ method ที่ไม่ได้ตั้งเป็น async
      // (ไม่มี `asyncPaymentMethodTypes`) ได้ `pending` แทน `pending_authorization` → อ่านสถานะที่บันทึกแล้วถือว่ากำลังชำระ (ADR-015 A)
      const { data } = await payment.retrievePaymentSession(session.id, { select: ["data"] })
      if (data?.status !== "processing") {
        return data?.status // PI ยังไม่ชำระ / ถูกยกเลิก → ให้ Medusa ทำต่อตามปกติ
      }
    } else {
      throw error // fail closed: ไม่รู้สถานะ PI → ไม่ลบ session
    }
  }
  throw alreadyCompleted()
}

type CancelPayment = (providerId: string, input: { data: unknown }) => Promise<unknown>

/**
 * payment module 2.23.1 ไม่มี method สาธารณะที่ยกเลิก PI ของ session → เรียก provider `cancelPayment` ผ่าน field ภายใน
 * `paymentProviderService_` (M1 — owner Q-R70-1 = ก); ไม่มี → throw (fail closed) ไม่ข้ามการยกเลิกเงียบๆ (กฎข้อ 44d)
 */
function providerCancelPayment(payment: IPaymentModuleService): CancelPayment {
  const providerService = (payment as unknown as { paymentProviderService_?: { cancelPayment?: unknown } })
    .paymentProviderService_
  if (typeof providerService?.cancelPayment !== "function") {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "Payment provider service cannot cancel payments")
  }
  return (providerService.cancelPayment as CancelPayment).bind(providerService)
}

/**
 * ยกเลิก PI ของ session เดียวผ่าน provider ของ Medusa (ไม่ส่ง idempotency_key — การยกเลิกซ้ำต้องได้ผลจริงจาก Stripe, กฎข้อ 44b)
 * ยกเลิกไม่ได้ → throw error ของ provider ตรงตัว (ไม่ตรวจซ้ำ — ผู้เรียกตัดสินเอง เช่น กฎข้อ 46b)
 */
export async function cancelStripeSessionPayment(payment: IPaymentModuleService, session: ExistingSession): Promise<void> {
  await providerCancelPayment(payment)(session.provider_id, { data: session.data })
}

async function cancelUnpaid(scope: MedusaContainer, payment: IPaymentModuleService, sessions: ExistingSession[]) {
  if (!sessions.length) {
    return
  }
  const cancelPayment = providerCancelPayment(payment) // ไม่มี → throw ก่อนยกเลิก session แรก (กฎข้อ 44d)
  for (const session of sessions) {
    try {
      await cancelPayment(session.provider_id, { data: session.data })
    } catch (error) {
      // provider throw Error ธรรมดาที่ไม่บอกสถานะ PI → ตรวจซ้ำ: ชำระแล้ว/กำลังชำระ → 409, error → throw (กฎข้อ 44c)
      await assertNotPaid(payment, session)
      // ยังไม่ชำระ (รวม `canceled` — เช่น Stripe ยกเลิกแล้วแต่คำตอบหาย) → fail closed; ครั้งถัดไป guard เห็น `canceled` → ผ่าน
      scope
        .resolve<Logger>(ContainerRegistrationKeys.LOGGER)
        .warn(`PAYMENT_SESSION_CANCEL_FAILED session=${session.id} payment_intent=${String(session.data?.id)}`)
      throw error
    }
  }
}

/** session Stripe ที่มี PI ของ collection + key ของ lock (cart id; collection ของ order ไม่มี cart → collection id — ภาคผนวก ADR-015) */
export async function stripeSessionsOfCollection(
  scope: MedusaContainer,
  collectionId: string
): Promise<{ lockKey: string; sessions: ExistingSession[] }> {
  const query = scope.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "payment_collection",
    fields: [
      "id",
      "cart.id",
      "payment_sessions.id",
      "payment_sessions.provider_id",
      "payment_sessions.data",
      "payment_sessions.authorized_at",
      "payment_sessions.payment.id",
    ],
    filters: { id: collectionId },
  })
  const collection = data[0]
  const sessions = ((collection?.payment_sessions ?? []) as ExistingSession[]).filter(isStripeSessionWithIntent)
  return { lockKey: collection?.cart?.id ?? collection?.id ?? collectionId, sessions }
}

/**
 * ตรวจทุก session (ชำระแล้ว/กำลังชำระ → 409, error อื่น → throw) แล้วถ้า `cancel` ยกเลิก PI ที่ยังไม่จ่าย — **ไม่ขอ lock**
 * (ผู้เรียกต้องอยู่ใต้ lock key เดียวกับ processPaymentWorkflow แล้ว); สถานะแปลก → throw
 */
export async function checkStripeSessions(
  scope: MedusaContainer,
  sessions: ExistingSession[],
  { cancel = false }: { cancel?: boolean } = {}
): Promise<void> {
  if (!sessions.length) {
    return
  }
  const payment = scope.resolve<IPaymentModuleService>(Modules.PAYMENT)
  const toCancel: ExistingSession[] = []
  for (const session of sessions) {
    const status = await assertNotPaid(payment, session)
    if (!cancel || status === "canceled") {
      continue
    }
    if (typeof status !== "string" || !UNPAID_STATUSES.has(status)) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `Unexpected PaymentIntent status of session ${session.id}`)
    }
    toCancel.push(session)
  }
  await cancelUnpaid(scope, payment, toCancel)
}

/** ตัวไม่ถือ lock ของ collection (กฎข้อ 45a) — ใช้ใน hook ที่อยู่ใต้ lock ของ workflow ชั้นนอก */
export async function checkCollectionStripeSessions(
  scope: MedusaContainer,
  collectionId: string,
  options: { cancel?: boolean } = {}
): Promise<void> {
  const { sessions } = await stripeSessionsOfCollection(scope, collectionId)
  await checkStripeSessions(scope, sessions, options)
}
