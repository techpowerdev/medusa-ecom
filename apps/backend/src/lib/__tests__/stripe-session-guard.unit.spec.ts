import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { PAYMENT_ALREADY_COMPLETED } from "../../api/store/payment-collections/errors"
import { cancelStripeSessionPayment, checkCollectionStripeSessions, UNPAID_STATUSES } from "../stripe-session-guard"

// PAY-N7a (spec 06 กฎข้อ 45a, AC-556): helper ร่วมแบบไม่ถือ lock — ใช้ใน hook ที่อยู่ใต้ lock ของ workflow ชั้นนอกแล้ว
// (พฤติกรรมตรวจ/ยกเลิกทั้งหมดครอบโดย unit ของ guard เดิม `api/store/payment-collections/__tests__/stripe-session-guard.unit.spec.ts`)
const session = { id: "payses_1", provider_id: "pp_stripe-promptpay_stripe", data: { id: "pi_1" }, authorized_at: null, payment: null }
const notAllowed = () => new MedusaError(MedusaError.Types.NOT_ALLOWED, "Session: payses_1 was not authorized")

function setup({ storedStatus = "requires_action", authorize = async (): Promise<unknown> => Promise.reject(notAllowed()) } = {}) {
  const cancelPayment = jest.fn(async () => ({ data: { status: "canceled" } }))
  const payment = {
    authorizePaymentSession: jest.fn(authorize),
    retrievePaymentSession: jest.fn(async (id: string) => ({ id, data: { id: "pi_1", status: storedStatus } })),
    paymentProviderService_: { cancelPayment },
  }
  const locking = { execute: jest.fn(), acquire: jest.fn() }
  const query = { graph: jest.fn(async () => ({ data: [{ id: "pay_col_1", cart: { id: "cart_1" }, payment_sessions: [session] }] })) }
  const services: Record<string, unknown> = {
    [ContainerRegistrationKeys.QUERY]: query,
    [ContainerRegistrationKeys.LOGGER]: { warn: jest.fn() },
    [Modules.PAYMENT]: payment,
    [Modules.LOCKING]: locking,
  }
  const scope = { resolve: jest.fn((key: string) => services[key]) } as unknown as MedusaContainer
  return { scope, payment, locking, cancelPayment }
}

describe("checkCollectionStripeSessions (PAY-N7a — no lock)", () => {
  it("cancel: true + PI unpaid → cancels the PI without resolving or calling the locking module", async () => {
    const { scope, locking, cancelPayment } = setup()

    await checkCollectionStripeSessions(scope, "pay_col_1", { cancel: true })

    expect(cancelPayment).toHaveBeenCalledWith("pp_stripe-promptpay_stripe", { data: { id: "pi_1" } })
    expect(locking.execute).not.toHaveBeenCalled()
    expect(locking.acquire).not.toHaveBeenCalled()
    expect((scope.resolve as jest.Mock).mock.calls.map((c) => c[0])).not.toContain(Modules.LOCKING)
  })

  it("default (no cancel) → checks only", async () => {
    const { scope, cancelPayment } = setup()

    await checkCollectionStripeSessions(scope, "pay_col_1")
    expect(cancelPayment).not.toHaveBeenCalled()
  })

  it("paid → 409 PAYMENT_ALREADY_COMPLETED without cancelling", async () => {
    const { scope, cancelPayment } = setup({ authorize: async () => ({ id: "pay_1" }) })

    await expect(checkCollectionStripeSessions(scope, "pay_col_1", { cancel: true })).rejects.toMatchObject({
      code: PAYMENT_ALREADY_COMPLETED,
    })
    expect(cancelPayment).not.toHaveBeenCalled()
  })
})

describe("cancelStripeSessionPayment (helper for PAY-N7b)", () => {
  it("calls the provider cancel once and rethrows its error as is (no re-check)", async () => {
    const { payment, cancelPayment } = setup()
    const error = new Error("An error occurred in cancelPayment")
    cancelPayment.mockRejectedValueOnce(error)

    await expect(cancelStripeSessionPayment(payment as never, session)).rejects.toBe(error)
    expect(cancelPayment).toHaveBeenCalledTimes(1)
    expect(payment.authorizePaymentSession).not.toHaveBeenCalled()
  })

  it("exports the cancellable PI statuses", () => {
    expect([...UNPAID_STATUSES].sort()).toEqual(["requires_action", "requires_confirmation", "requires_payment_method"])
  })
})
