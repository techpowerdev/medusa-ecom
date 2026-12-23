import { readdirSync, readFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { PAYMENT_ALREADY_COMPLETED } from "../errors"
import { guardPaidStripeSession } from "../stripe-session-guard"

// PAY-6 (spec 06 กฎข้อ 7A, AC-13 a–f, ADR-015 A + ภาคผนวก): guard ด้วย mock payment module
type Session = {
  id: string
  provider_id: string
  data?: Record<string, unknown> | null
  authorized_at?: Date | null
  payment?: { id: string } | null
}

const stripeSession = (overrides: Partial<Session> = {}): Session => ({
  id: "payses_1",
  provider_id: "pp_stripe-promptpay_stripe",
  data: { id: "pi_1" },
  authorized_at: null,
  payment: null,
  ...overrides,
})

type SetupOpts = {
  cartId?: string | null
  authorize?: () => Promise<unknown>
  storedStatus?: string
  /** สถานะ PI ที่ payment module บันทึกต่อ session (r70) — ค่า `undefined` = ไม่มี `data.status` */
  statusOf?: (id: string) => string | undefined
  cancelPayment?: (...args: unknown[]) => Promise<unknown>
  providerService?: unknown
}

function setup(sessions: Session[], opts: SetupOpts = {}) {
  const collection = {
    id: "pay_col_1",
    cart: opts.cartId === null ? null : { id: opts.cartId ?? "cart_1" },
    payment_sessions: sessions,
  }
  const query = { graph: jest.fn(async () => ({ data: [collection] })) }
  let lockReleased = false
  const cancelState: boolean[] = [] // lockReleased ตอน cancelPayment ถูกเรียก (r70 — ต้องเรียกใต้ lock)
  const cancelPayment = jest.fn(async (...args: unknown[]) => {
    cancelState.push(lockReleased)
    return opts.cancelPayment ? opts.cancelPayment(...args) : { data: { status: "canceled" } }
  })
  const payment = {
    authorizePaymentSession: jest.fn(opts.authorize ?? (async () => ({ id: "pay_1" }))),
    // payment module บันทึก `data` (PI) ที่ provider คืนก่อน throw NOT_ALLOWED
    retrievePaymentSession: jest.fn(async (id: string) => ({
      id,
      data: { id: "pi_1", status: opts.statusOf ? opts.statusOf(id) : (opts.storedStatus ?? "requires_action") },
    })),
    // field ภายในของ payment module 2.23.1 (ADR-015 ภาคผนวก 3 M1)
    paymentProviderService_: "providerService" in opts ? opts.providerService : { cancelPayment },
  }
  const locking = {
    execute: jest.fn(async (_key: string, job: () => Promise<unknown>) => {
      try {
        return await job()
      } finally {
        lockReleased = true
      }
    }),
  }
  const logger = { warn: jest.fn(), info: jest.fn(), error: jest.fn(), debug: jest.fn() }
  const services: Record<string, unknown> = {
    [ContainerRegistrationKeys.QUERY]: query,
    [ContainerRegistrationKeys.LOGGER]: logger,
    [Modules.PAYMENT]: payment,
    [Modules.LOCKING]: locking,
  }
  const req = { method: "POST", params: { id: collection.id }, scope: { resolve: (key: string) => services[key] } }
  const next = jest.fn()
  const run = () => guardPaidStripeSession(req as any, {} as any, next)
  return { run, next, payment, locking, cancelPayment, cancelState, logger }
}

const notAllowed = () => new MedusaError(MedusaError.Types.NOT_ALLOWED, "Session: payses_1 was not authorized")

describe("guardPaidStripeSession (AC-13)", () => {
  it.each([
    ["returns a payment (PI succeeded / requires_capture)", async () => ({ id: "pay_1" })],
    ["returns null (PI processing)", async () => null],
  ])("(a) answers 409 PAYMENT_ALREADY_COMPLETED when authorizePaymentSession %s", async (_label, authorize) => {
    const { run, next, payment } = setup([stripeSession()], { authorize })

    await expect(run()).rejects.toMatchObject({
      type: MedusaError.Types.CONFLICT,
      code: PAYMENT_ALREADY_COMPLETED,
    })
    expect(payment.authorizePaymentSession).toHaveBeenCalledWith("payses_1", {})
    expect(next).not.toHaveBeenCalled()
  })

  it.each([
    ["authorized_at", { authorized_at: new Date() }],
    ["a payment", { payment: { id: "pay_1" } }],
  ])("(b) answers 409 without calling the provider when the session already has %s", async (_label, overrides) => {
    const { run, next, payment } = setup([stripeSession(overrides)])

    await expect(run()).rejects.toMatchObject({ code: PAYMENT_ALREADY_COMPLETED })
    expect(payment.authorizePaymentSession).not.toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
  })

  it("(c) lets Medusa create the new session when the PI is not paid (NOT_ALLOWED)", async () => {
    const { run, next } = setup([stripeSession({ provider_id: "pp_stripe_stripe" })], {
      authorize: async () => {
        throw notAllowed()
      },
    })

    await run()
    expect(next).toHaveBeenCalledWith()
  })

  it("(a) NOT_ALLOWED but the stored PI status is processing (non-async method) → 409 without another provider call", async () => {
    const { run, next, payment } = setup([stripeSession()], {
      authorize: async () => {
        throw notAllowed()
      },
      storedStatus: "processing",
    })

    await expect(run()).rejects.toMatchObject({ code: PAYMENT_ALREADY_COMPLETED })
    expect(payment.authorizePaymentSession).toHaveBeenCalledTimes(1)
    expect(payment.retrievePaymentSession).toHaveBeenCalledWith("payses_1", { select: ["data"] })
    expect(next).not.toHaveBeenCalled()
  })

  it("(d) fails closed on any other error (e.g. Stripe unavailable)", async () => {
    const { run, next } = setup([stripeSession()], {
      authorize: async () => {
        throw new Error("Stripe is down")
      },
    })

    await expect(run()).rejects.toThrow("Stripe is down")
    expect(next).not.toHaveBeenCalled()
  })

  it.each([
    ["a non-Stripe session (pp_system_default)", [stripeSession({ provider_id: "pp_system_default", data: {} })]],
    ["a Stripe session without a PaymentIntent id", [stripeSession({ data: {} })]],
    ["no session", []],
  ])("(e) skips the provider for %s", async (_label, sessions) => {
    const { run, next, payment, locking } = setup(sessions)

    await run()
    expect(payment.authorizePaymentSession).not.toHaveBeenCalled()
    expect(locking.execute).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalledWith()
  })

  it.each([
    ["api guard", join(__dirname, "..", "stripe-session-guard.ts")],
    ["shared lib (PAY-N7a)", join(__dirname, "..", "..", "..", "..", "lib", "stripe-session-guard.ts")],
  ])("(f) %s never imports the Stripe SDK (reads PI status through the payment module only)", (_label, file) => {
    const source = readFileSync(file, "utf8")
    expect(source).not.toMatch(/from\s+["']stripe["']|require\(\s*["']stripe["']\s*\)|import\(\s*["']stripe["']\s*\)/)
  })

  it("locks on the cart id of the collection (same key as processPaymentWorkflow)", async () => {
    const { run, locking } = setup([stripeSession()], { cartId: "cart_42", authorize: async () => Promise.reject(notAllowed()) })

    await run()
    expect(locking.execute).toHaveBeenCalledWith("cart_42", expect.any(Function), expect.anything())
  })

  it("locks on the payment collection id when the collection has no cart (order payment, ADR-015 appendix)", async () => {
    const { run, locking } = setup([stripeSession()], { cartId: null, authorize: async () => Promise.reject(notAllowed()) })

    await run()
    expect(locking.execute).toHaveBeenCalledWith("pay_col_1", expect.any(Function), expect.anything())
  })
})

// PAY-N6 (spec 06 กฎข้อ 44, AC-553, ADR-015 ภาคผนวก 3): ยกเลิก PI ของ session ที่ยังไม่จ่ายใต้ lock ก่อน next()
describe("guardPaidStripeSession — r70 cancel before replace (AC-553)", () => {
  const rejectNotAllowed = async () => {
    throw notAllowed()
  }
  const two = () => [
    stripeSession({ id: "payses_1", data: { id: "pi_1" } }),
    stripeSession({ id: "payses_2", provider_id: "pp_stripe_stripe", data: { id: "pi_2" } }),
  ]

  it("(1) two unpaid sessions → authorizes both first, cancels both under the lock with (provider_id, { data }), then next() once", async () => {
    const { run, next, payment, cancelPayment, cancelState } = setup(two(), { authorize: rejectNotAllowed })

    await run()

    expect(payment.authorizePaymentSession).toHaveBeenCalledTimes(2)
    expect(cancelPayment).toHaveBeenCalledTimes(2)
    expect(cancelPayment).toHaveBeenNthCalledWith(1, "pp_stripe-promptpay_stripe", { data: { id: "pi_1" } })
    expect(cancelPayment).toHaveBeenNthCalledWith(2, "pp_stripe_stripe", { data: { id: "pi_2" } })
    const lastAuthorize = Math.max(...payment.authorizePaymentSession.mock.invocationCallOrder)
    expect(Math.min(...cancelPayment.mock.invocationCallOrder)).toBeGreaterThan(lastAuthorize)
    expect(cancelState).toEqual([false, false])
    expect(next).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledWith()
  })

  it.each(["requires_payment_method", "requires_confirmation", "requires_action"])(
    "(1) PI %s → cancelPayment then next()",
    async (status) => {
      const { run, next, cancelPayment } = setup([stripeSession()], { authorize: rejectNotAllowed, storedStatus: status })

      await run()
      expect(cancelPayment).toHaveBeenCalledTimes(1)
      expect(next).toHaveBeenCalledWith()
    }
  )

  it("(1) first session unpaid + second session paid → 409 without cancelling any session", async () => {
    const { run, next, cancelPayment } = setup(two(), {
      authorize: jest
        .fn<Promise<unknown>, []>()
        .mockImplementationOnce(rejectNotAllowed)
        .mockImplementationOnce(async () => ({ id: "pay_2" })),
    })

    await expect(run()).rejects.toMatchObject({ code: PAYMENT_ALREADY_COMPLETED })
    expect(cancelPayment).not.toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
  })

  it("(1) PI canceled → next() without cancelPayment", async () => {
    const { run, next, cancelPayment } = setup([stripeSession()], { authorize: rejectNotAllowed, storedStatus: "canceled" })

    await run()
    expect(cancelPayment).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalledWith()
  })

  it("(1) PI processing → 409 without cancelPayment", async () => {
    const { run, next, cancelPayment } = setup([stripeSession()], { authorize: rejectNotAllowed, storedStatus: "processing" })

    await expect(run()).rejects.toMatchObject({ code: PAYMENT_ALREADY_COMPLETED })
    expect(cancelPayment).not.toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
  })

  it.each([
    ["no data.status", undefined],
    ["an unknown status", "weird"],
  ])("(1) %s → fails closed without next() or cancelPayment", async (_label, status) => {
    const { run, next, cancelPayment } = setup([stripeSession()], { authorize: rejectNotAllowed, statusOf: () => status })

    await expect(run()).rejects.toThrow()
    expect(cancelPayment).not.toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
  })

  describe("(2) cancelPayment rejects → re-checks the session", () => {
    const cancelError = new Error("An error occurred in cancelPayment: unexpected state")

    function failingCancel(recheck: () => Promise<unknown>, recheckStatus = "requires_action") {
      const statuses = ["requires_action", recheckStatus]
      const ctx = setup([stripeSession()], {
        authorize: jest.fn<Promise<unknown>, []>().mockImplementationOnce(rejectNotAllowed).mockImplementationOnce(recheck),
        statusOf: () => statuses.shift() ?? recheckStatus,
        cancelPayment: async () => {
          throw cancelError
        },
      })
      return ctx
    }

    it.each([
      ["returns a payment (paid meanwhile)", async () => ({ id: "pay_1" })],
      ["returns null (pending authorization)", async () => null],
    ])("re-check %s → 409", async (_label, recheck) => {
      const { run, next, payment, cancelPayment } = failingCancel(recheck)

      await expect(run()).rejects.toMatchObject({ code: PAYMENT_ALREADY_COMPLETED })
      expect(cancelPayment).toHaveBeenCalledTimes(1)
      expect(payment.authorizePaymentSession).toHaveBeenCalledTimes(2)
      expect(next).not.toHaveBeenCalled()
    })

    it("re-check NOT_ALLOWED with stored status processing → 409", async () => {
      const { run, next } = failingCancel(rejectNotAllowed, "processing")

      await expect(run()).rejects.toMatchObject({ code: PAYMENT_ALREADY_COMPLETED })
      expect(next).not.toHaveBeenCalled()
    })

    it.each(["requires_action", "canceled"])(
      "re-check NOT_ALLOWED with stored status %s → rejects with the cancel error and warns PAYMENT_SESSION_CANCEL_FAILED",
      async (status) => {
        const { run, next, logger } = failingCancel(rejectNotAllowed, status)

        await expect(run()).rejects.toBe(cancelError)
        expect(next).not.toHaveBeenCalled()
        expect(logger.warn).toHaveBeenCalledTimes(1)
        expect(logger.warn.mock.calls[0][0]).toMatch(/^PAYMENT_SESSION_CANCEL_FAILED .*payses_1.*pi_1/)
      }
    )

    it("re-check errors → throws that error", async () => {
      const { run, next } = failingCancel(async () => {
        throw new Error("Stripe is down")
      })

      await expect(run()).rejects.toThrow("Stripe is down")
      expect(next).not.toHaveBeenCalled()
    })
  })

  it.each([
    ["no cancelPayment function", {}],
    ["no provider service", undefined],
  ])("(3) provider service with %s → fails closed without next()", async (_label, providerService) => {
    const { run, next } = setup([stripeSession()], { authorize: rejectNotAllowed, providerService })

    await expect(run()).rejects.toThrow()
    expect(next).not.toHaveBeenCalled()
  })

  // PAY-N7a (AC-556 (4)): ตรรกะย้ายไป src/lib/stripe-session-guard.ts — ยังมีที่อ้าง field ภายในที่เดียว
  it("(5) paymentProviderService_ is referenced only in lib/stripe-session-guard.ts and src/api never imports the Stripe SDK", () => {
    const src = join(__dirname, "..", "..", "..", "..")
    const files = (readdirSync(src, { recursive: true }) as string[])
      .filter((f) => /\.(ts|tsx|js)$/.test(f) && !f.split(sep).includes("__tests__"))
      .map((f) => join(src, f))
    const usesProviderService = files.filter((f) => readFileSync(f, "utf8").includes("paymentProviderService_"))
    expect(usesProviderService.map((f) => relative(src, f))).toEqual([join("lib", "stripe-session-guard.ts")])
    const stripeImports = files
      .filter((f) => relative(src, f).startsWith(`api${sep}`))
      .filter((f) => /from\s+["']stripe["']|require\(\s*["']stripe["']\s*\)/.test(readFileSync(f, "utf8")))
    expect(stripeImports).toEqual([])
  })
})
