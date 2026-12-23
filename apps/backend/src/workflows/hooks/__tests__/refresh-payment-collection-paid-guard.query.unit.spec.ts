import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { RESET_COLLECTION_FIELDS } from "../../../lib/refunded-payments"

// PAY-N8 (spec 06 กฎข้อ 47, AC-562 (1)): handler ของกฎ 45c query `payment_collection` ครั้งเดียว — ใช้ lib จริง (ไม่ mock
// `lib/stripe-session-guard`) mock แค่ core-flows (จับ handler) + container
const validate = jest.fn()
jest.mock("@medusajs/medusa/core-flows", () => ({
  refreshPaymentCollectionForCartWorkflow: { hooks: { validate } },
}))

type Handler = (data: { input: Record<string, unknown>; cart: unknown }, ctx: { container: MedusaContainer }) => Promise<unknown>

const session = { id: "payses_1", provider_id: "pp_stripe-promptpay_stripe", data: { id: "pi_1" }, authorized_at: null, payment: null }
const notAllowed = () => new MedusaError(MedusaError.Types.NOT_ALLOWED, "Session: payses_1 was not authorized")
const changedCart = {
  id: "cart_1",
  currency_code: "thb",
  raw_total: { value: "150", precision: 20 },
  payment_collection: { id: "pay_col_1", raw_amount: { value: "100", precision: 20 }, currency_code: "thb", payment_sessions: [{ id: "payses_1" }] },
}

function setup(row: Record<string, unknown>) {
  const cancelPayment = jest.fn(async () => ({ data: { status: "canceled" } }))
  const payment = {
    authorizePaymentSession: jest.fn(async () => Promise.reject(notAllowed())),
    retrievePaymentSession: jest.fn(async (id: string) => ({ id, data: { id: "pi_1", status: "requires_action" } })),
    paymentProviderService_: { cancelPayment },
  }
  const locking = { execute: jest.fn(), acquire: jest.fn() }
  const graph = jest.fn(async () => ({ data: [row] }))
  const services: Record<string, unknown> = {
    [ContainerRegistrationKeys.QUERY]: { graph },
    [ContainerRegistrationKeys.LOGGER]: { warn: jest.fn() },
    [Modules.PAYMENT]: payment,
    [Modules.LOCKING]: locking,
  }
  const container = { resolve: jest.fn((key: string) => services[key]) } as unknown as MedusaContainer
  const collectionQueries = () =>
    (graph.mock.calls as unknown as [{ entity: string; fields: string[] }][]).filter(([arg]) => arg.entity === "payment_collection")
  return { container, payment, locking, graph, cancelPayment, collectionQueries }
}

describe("refresh-payment-collection-paid-guard — single payment_collection query (PAY-N8)", () => {
  let handler: Handler

  beforeAll(() => {
    jest.isolateModules(() => {
      require("../refresh-payment-collection-paid-guard")
    })
    expect(validate).toHaveBeenCalledTimes(1)
    handler = validate.mock.calls[0][0]
  })

  it("unpaid Stripe session + collection not resettable → 1 query (ADR-025 + session fields), cancels the PI, no locking", async () => {
    const ctx = setup({ id: "pay_col_1", cart: { id: "cart_1" }, order: null, payments: [], payment_sessions: [session] })

    await handler({ input: { cart_id: "cart_1" }, cart: changedCart }, { container: ctx.container })

    const queries = ctx.collectionQueries()
    expect(queries).toHaveLength(1)
    expect(queries[0][0].fields).toEqual(
      expect.arrayContaining([...RESET_COLLECTION_FIELDS, "payment_sessions.provider_id", "payment_sessions.data", "payment_sessions.authorized_at"])
    )
    expect(ctx.cancelPayment).toHaveBeenCalledTimes(1)
    expect(ctx.cancelPayment).toHaveBeenCalledWith("pp_stripe-promptpay_stripe", { data: { id: "pi_1" } })
    expect(ctx.locking.execute).not.toHaveBeenCalled()
    expect(ctx.locking.acquire).not.toHaveBeenCalled()
  })

  it("resettable collection (ADR-025) → 1 query and the payment module is not called", async () => {
    const ctx = setup({
      id: "pay_col_1",
      order: null,
      payments: [{ canceled_at: null, captures: [{ raw_amount: { value: "100", precision: 20 } }], refunds: [{ raw_amount: { value: "100", precision: 20 } }] }],
      payment_sessions: [{ ...session, payment: { id: "pay_1" } }],
    })

    await handler({ input: { cart_id: "cart_1" }, cart: changedCart }, { container: ctx.container })

    expect(ctx.graph).toHaveBeenCalledTimes(1)
    expect(ctx.payment.authorizePaymentSession).not.toHaveBeenCalled()
    expect(ctx.payment.retrievePaymentSession).not.toHaveBeenCalled()
    expect(ctx.cancelPayment).not.toHaveBeenCalled()
    expect((ctx.container.resolve as jest.Mock).mock.calls.map((c) => c[0])).not.toContain(Modules.PAYMENT)
  })
})
