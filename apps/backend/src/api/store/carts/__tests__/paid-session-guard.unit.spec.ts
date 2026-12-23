import { readFileSync } from "node:fs"
import { join } from "node:path"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { PAYMENT_ALREADY_COMPLETED } from "../../payment-collections/errors"
import { guardPaidStripeSessionOfCart, guardPaidStripeSessionOfJoinCart } from "../paid-session-guard"

// PAY-28 (spec 06 กฎข้อ 30, AC-40 a/b/d, ADR-036): guard การแก้ cart เมื่อ PI ของ session Stripe ชำระแล้ว — mock query/payment/locking
type Collection = Record<string, unknown> & { id: string }

const stripeSession = { id: "payses_1", provider_id: "pp_stripe_stripe", data: { id: "pi_1" }, authorized_at: null, payment: null }
const pendingCollection = (sessions: unknown[] = [stripeSession]): Collection => ({
  id: "pay_col_1",
  cart: { id: "cart_1" },
  payments: [],
  payment_sessions: sessions,
})
// เกณฑ์ ADR-025: capture แล้วคืนครบ และไม่มี session ที่ยังรอ payment
const refundedCollection = (): Collection => ({
  id: "pay_col_1",
  cart: { id: "cart_1" },
  payments: [{ id: "pay_1", canceled_at: null, captures: [{ raw_amount: { value: "590" } }], refunds: [{ raw_amount: { value: "590" } }] }],
  payment_sessions: [{ ...stripeSession, payment: { id: "pay_1" } }],
})

function setup(
  collection: Collection | null,
  opts: { authorize?: () => Promise<unknown>; customerId?: string; body?: Record<string, unknown>; actorId?: string } = {}
) {
  const graph = jest.fn(async ({ entity }: { entity: string }) =>
    entity === "cart"
      ? { data: [{ id: "cart_1", customer_id: opts.customerId ?? "cus_1", payment_collection: collection }] }
      : { data: collection ? [collection] : [] }
  )
  const payment = {
    authorizePaymentSession: jest.fn(opts.authorize ?? (async () => ({ id: "pay_1" }))),
    retrievePaymentSession: jest.fn(async (id: string) => ({ id, data: { id: "pi_1", status: "requires_action" } })),
    paymentProviderService_: { cancelPayment: jest.fn(async () => ({ data: { status: "canceled" } })) },
  }
  const locking = { execute: jest.fn(async (_key: string, job: () => Promise<unknown>) => job()) }
  const services: Record<string, unknown> = {
    [ContainerRegistrationKeys.QUERY]: { graph },
    [Modules.PAYMENT]: payment,
    [Modules.LOCKING]: locking,
  }
  const req = {
    method: "POST",
    params: { id: "cart_1", token: "gb_token" },
    body: opts.body ?? {},
    auth_context: { actor_id: opts.actorId ?? "cus_1" },
    scope: { resolve: (key: string) => services[key] },
  }
  const next = jest.fn()
  return {
    run: () => guardPaidStripeSessionOfCart(req as any, {} as any, next),
    runJoin: () => guardPaidStripeSessionOfJoinCart(req as any, {} as any, next),
    next,
    payment,
    locking,
  }
}

const notAllowed = () => new MedusaError(MedusaError.Types.NOT_ALLOWED, "Session: payses_1 was not authorized")

describe("guardPaidStripeSessionOfCart (AC-40)", () => {
  it("(a) PI paid → 409 PAYMENT_ALREADY_COMPLETED under the cart lock, next() not called", async () => {
    const { run, next, payment, locking } = setup(pendingCollection())

    await expect(run()).rejects.toMatchObject({ type: MedusaError.Types.CONFLICT, code: PAYMENT_ALREADY_COMPLETED })
    expect(payment.authorizePaymentSession).toHaveBeenCalledWith("payses_1", {})
    expect(locking.execute).toHaveBeenCalledWith("cart_1", expect.any(Function), expect.anything())
    expect(next).not.toHaveBeenCalled()
  })

  it("(a) session already authorized → 409 without calling the provider", async () => {
    const { run, payment } = setup(pendingCollection([{ ...stripeSession, authorized_at: new Date() }]))

    await expect(run()).rejects.toMatchObject({ code: PAYMENT_ALREADY_COMPLETED })
    expect(payment.authorizePaymentSession).not.toHaveBeenCalled()
  })

  it("(b) PI not paid (NOT_ALLOWED) → next()", async () => {
    const { run, next } = setup(pendingCollection(), { authorize: () => Promise.reject(notAllowed()) })

    await run()
    expect(next).toHaveBeenCalledWith()
  })

  it("(b) provider error → fails closed", async () => {
    const { run, next } = setup(pendingCollection(), { authorize: () => Promise.reject(new Error("Stripe is down")) })

    await expect(run()).rejects.toThrow("Stripe is down")
    expect(next).not.toHaveBeenCalled()
  })

  it.each([
    ["no payment collection", null],
    ["a manual session only", pendingCollection([{ ...stripeSession, provider_id: "pp_system_default", data: {} }])],
    ["a fully refunded collection (ADR-025)", refundedCollection()],
  ])("(b) %s → next() without the provider or the lock", async (_label, collection) => {
    const { run, next, payment, locking } = setup(collection)

    await run()
    expect(payment.authorizePaymentSession).not.toHaveBeenCalled()
    expect(locking.execute).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalledWith()
  })
})

describe("guardPaidStripeSessionOfJoinCart (group buy join — cart_id in body)", () => {
  it("owner's cart with a paid PI → 409", async () => {
    const { runJoin, next } = setup(pendingCollection(), { body: { cart_id: "cart_1" } })

    await expect(runJoin()).rejects.toMatchObject({ code: PAYMENT_ALREADY_COMPLETED })
    expect(next).not.toHaveBeenCalled()
  })

  it.each([
    ["another customer's cart (the workflow answers 404 — ADR-013)", { body: { cart_id: "cart_1" }, customerId: "cus_other" }],
    ["no cart_id (validation answers 400)", { body: {} }],
  ])("%s → next() without the provider", async (_label, opts) => {
    const { runJoin, next, payment } = setup(pendingCollection(), opts)

    await runJoin()
    expect(payment.authorizePaymentSession).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalledWith()
  })
})

// PAY-N6 (spec 06 กฎข้อ 44e, AC-553 (4)): guard ของ route แก้ cart / group-buy join ไม่ยกเลิก PI
describe("cart guards do not cancel the PaymentIntent (AC-553 (4))", () => {
  it.each([
    ["guardPaidStripeSessionOfCart", "run", {}],
    ["guardPaidStripeSessionOfJoinCart", "runJoin", { body: { cart_id: "cart_1" } }],
  ] as const)("%s with an unpaid session → next() without cancelPayment", async (_label, runner, opts) => {
    const ctx = setup(pendingCollection(), { ...opts, authorize: () => Promise.reject(notAllowed()) })

    await ctx[runner]()
    expect(ctx.next).toHaveBeenCalledWith()
    expect(ctx.payment.paymentProviderService_.cancelPayment).not.toHaveBeenCalled()
  })
})

describe("one check shared by both guards (AC-40 d)", () => {
  const read = (...p: string[]) => readFileSync(join(__dirname, "..", "..", ...p), "utf8")

  it("authorizePaymentSession appears only in the shared function", () => {
    expect(read("carts", "paid-session-guard.ts")).not.toMatch(/authorizePaymentSession/)
    expect(read("carts", "paid-session-guard.ts")).toMatch(/assertCollectionNotPaid\(/)
    expect(read("payment-collections", "stripe-session-guard.ts")).toMatch(
      /export async function guardPaidStripeSession[\s\S]*assertCollectionNotPaid\(/
    )
  })
})
