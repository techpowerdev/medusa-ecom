import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type {
  ILockingModule,
  IPaymentModuleService,
  Logger,
  MedusaContainer,
  RemoteQueryFunction,
} from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { PAYMENT_ALREADY_COMPLETED } from "./errors"

// PAY-6 (spec 06 กฎข้อ 7A, ADR-015 A): Medusa 2.22.1 ลบ session เดิมตอนสร้าง session ใหม่ได้แม้ PI `succeeded` แล้ว
// → ก่อนให้ route ของ Medusa ลบ ตรวจ session Stripe เดิมผ่าน `authorizePaymentSession` ของ payment module (ไม่เรียก Stripe ตรง)
// ถ้าชำระแล้วหรือกำลังชำระ → 409 ผ่าน businessErrorHandler (PROMO-2) และ session เดิมยังอยู่ให้ webhook complete cart

const LOCK_TIMEOUT_SECONDS = 30 // เท่ากับ lock ของ processPaymentWorkflow

type ExistingSession = {
  id: string
  provider_id: string
  data?: { id?: unknown } | null
  authorized_at?: Date | string | null
  payment?: { id: string } | null
}

const alreadyCompleted = () =>
  new MedusaError(
    MedusaError.Types.CONFLICT,
    "Payment for this payment collection has already been completed",
    PAYMENT_ALREADY_COMPLETED
  )

const isStripeSessionWithIntent = (session: ExistingSession) =>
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
        return data?.status // PI ยังไม่ชำระ / ถูกยกเลิก → ให้ route ของ Medusa ทำต่อตามปกติ
      }
    } else {
      throw error // fail closed: ไม่รู้สถานะ PI → ไม่ลบ session
    }
  }
  throw alreadyCompleted()
}

// PAY-N6 (spec 06 กฎข้อ 44, ADR-015 ภาคผนวก 3): สถานะ PI ที่ยกเลิกได้ก่อนให้ route ของ Medusa ลบ session
const UNPAID_STATUSES = new Set(["requires_payment_method", "requires_confirmation", "requires_action"])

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

async function cancelUnpaid(scope: MedusaContainer, payment: IPaymentModuleService, sessions: ExistingSession[]) {
  if (!sessions.length) {
    return
  }
  const cancelPayment = providerCancelPayment(payment)
  for (const session of sessions) {
    try {
      // ไม่ส่ง idempotency_key: การยกเลิกซ้ำของ route ต้องได้ผลจริงจาก Stripe (กฎข้อ 44b)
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
  if (!sessions.length) {
    return
  }

  // key เดียวกับ processPaymentWorkflow (cart_id); collection ของ order ไม่มี cart → payment_collection_id (ภาคผนวก ADR-015)
  const lockKey: string = collection.cart?.id ?? collection.id
  const payment = scope.resolve<IPaymentModuleService>(Modules.PAYMENT)
  const locking = scope.resolve<ILockingModule>(Modules.LOCKING)
  await locking.execute(
    lockKey,
    async () => {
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
    },
    { timeout: LOCK_TIMEOUT_SECONDS }
  )
}

export async function guardPaidStripeSession(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  await assertCollectionNotPaid(req.scope, req.params.id, { cancel: true })
  next()
}
