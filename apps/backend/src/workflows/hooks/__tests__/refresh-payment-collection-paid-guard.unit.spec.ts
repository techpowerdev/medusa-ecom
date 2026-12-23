import { readdirSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join, relative, sep } from "node:path"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"

// PAY-N7a (spec 06 กฎข้อ 45b–c, AC-556): handler ตัวเดียวของ refreshPaymentCollectionForCartWorkflow.hooks.validate
const validate = jest.fn()
jest.mock("@medusajs/medusa/core-flows", () => ({
  refreshPaymentCollectionForCartWorkflow: { hooks: { validate } },
}))
const checkStripeSessions = jest.fn(async () => undefined)
jest.mock("../../../lib/stripe-session-guard", () => {
  const actual = jest.requireActual("../../../lib/stripe-session-guard")
  return { checkStripeSessions, isStripeSessionWithIntent: actual.isStripeSessionWithIntent }
})
const stripeSession = { id: "payses_1", provider_id: "pp_stripe-promptpay_stripe", data: { id: "pi_1" }, authorized_at: null, payment: null }

type WillDelete = (data: { input: Record<string, unknown>; cart?: unknown }) => boolean
type Handler = (data: { input: Record<string, unknown>; cart: unknown }, ctx: { container: MedusaContainer }) => Promise<unknown>

const collection = (over: Record<string, unknown> = {}) => ({
  id: "pay_col_1",
  raw_amount: { value: "100", precision: 20 },
  currency_code: "thb",
  payment_sessions: [{ id: "payses_1" }],
  ...over,
})
const cartWith = (over: Record<string, unknown> = {}, pc: Record<string, unknown> | null = {}) => ({
  id: "cart_1",
  currency_code: "thb",
  raw_total: { value: "100", precision: 20 },
  payment_collection: pc === null ? null : collection(pc),
  ...over,
})
const changed = { raw_total: { value: "150", precision: 20 } }

describe("refresh-payment-collection-paid-guard (PAY-N7a)", () => {
  let willDeletePaymentSessions: WillDelete
  let handler: Handler

  beforeAll(() => {
    jest.isolateModules(() => {
      willDeletePaymentSessions = require("../refresh-payment-collection-paid-guard").willDeletePaymentSessions
    })
    expect(validate).toHaveBeenCalledTimes(1)
    handler = validate.mock.calls[0][0]
  })

  describe("(1) willDeletePaymentSessions mirrors when('should-update-payment-collection')", () => {
    it.each([
      ["no payment collection", { cart_id: "cart_1" }, cartWith({}, null), false],
      ["no payment session", { cart_id: "cart_1" }, cartWith(changed, { payment_sessions: [] }), false],
      ["same amount + same currency", { cart_id: "cart_1" }, cartWith(), false],
      ["same amount + other currency", { cart_id: "cart_1" }, cartWith({}, { currency_code: "usd" }), true],
      ["amount changed + input.cart_id", { cart_id: "cart_1" }, cartWith(changed), true],
      ["amount changed + input.cart with a collection", { cart: { id: "cart_1", payment_collection: { id: "pay_col_1" } } }, cartWith(changed), true],
      ["amount changed + input.cart without a collection", { cart: { id: "cart_1" } }, cartWith(changed), false],
      ["collection without raw_amount (Medusa compares -1)", { cart_id: "cart_1" }, cartWith({}, { raw_amount: undefined }), true],
    ])("%s → %s", (_label, input, cart, expected) => {
      expect(willDeletePaymentSessions({ input, cart })).toBe(expected)
    })
  })

  // ล้ม = Medusa เปลี่ยนเงื่อนไขการลบ session หรือลำดับ hook — ทบทวน willDeletePaymentSessions + ADR-015 ภาคผนวก 4 ตอน bump ไม่ใช่แก้ string ให้ผ่าน
  it("(2) self-check: the installed core-flows still deletes sessions on the same condition, after the validate hook", () => {
    const coreFlowsDist = dirname(createRequire(require.resolve("@medusajs/medusa/core-flows")).resolve("@medusajs/core-flows"))
    const source = readFileSync(join(coreFlowsDist, "cart", "workflows", "refresh-payment-collection.js"), "utf8")
    expect(source).toContain("MathBN.eq(cart.payment_collection?.raw_amount ?? -1, cart.raw_total)")
    expect(source).toContain("cart.payment_collection.currency_code !== cart.currency_code")
    expect(source).toContain("return !!input.cart.payment_collection;")
    expect(source).toContain("return !!input.cart_id;")
    const hookAt = source.indexOf('createHook)("validate"')
    const deleteAt = source.indexOf("deletePaymentSessionsWorkflow.runAsStep")
    expect(hookAt).toBeGreaterThan(-1)
    expect(deleteAt).toBeGreaterThan(hookAt)
  })

  describe("(3) handler", () => {
    function container(collectionRow: Record<string, unknown> = { id: "pay_col_1", payments: [], payment_sessions: [stripeSession] }) {
      const graph = jest.fn(async () => ({ data: [collectionRow] }))
      const locking = { execute: jest.fn(), acquire: jest.fn() }
      const payment = { authorizePaymentSession: jest.fn() }
      const resolve = jest.fn((key: string) => {
        if (key === ContainerRegistrationKeys.QUERY) {
          return { graph }
        }
        return key === Modules.LOCKING ? locking : key === Modules.PAYMENT ? payment : undefined
      })
      return { container: { resolve } as unknown as MedusaContainer, resolve, graph, locking, payment }
    }

    beforeEach(() => checkStripeSessions.mockClear())

    it("refresh will not delete → no query, no payment module, no check", async () => {
      const ctx = container()

      await handler({ input: { cart_id: "cart_1" }, cart: cartWith() }, { container: ctx.container })
      expect(ctx.resolve).not.toHaveBeenCalled()
      expect(checkStripeSessions).not.toHaveBeenCalled()
    })

    it("refresh will delete → the no-lock check with { cancel: true } and never locking.execute", async () => {
      const ctx = container()

      await handler({ input: { cart_id: "cart_1" }, cart: cartWith(changed) }, { container: ctx.container })
      expect(checkStripeSessions).toHaveBeenCalledTimes(1)
      expect(checkStripeSessions).toHaveBeenCalledWith(ctx.container, [stripeSession], { cancel: true })
      expect(ctx.locking.execute).not.toHaveBeenCalled()
      expect(ctx.locking.acquire).not.toHaveBeenCalled()
    })

    it("errors of the check propagate (409 / fail closed stops the workflow before the deletion)", async () => {
      const ctx = container()
      const error = new Error("conflict")
      checkStripeSessions.mockRejectedValueOnce(error as never)

      await expect(handler({ input: { cart_id: "cart_1" }, cart: cartWith(changed) }, { container: ctx.container })).rejects.toBe(error)
    })

    it("fully refunded collection (ADR-025, same as the PAY-28 middleware) → no check", async () => {
      const ctx = container({
        id: "pay_col_1",
        order: null,
        payments: [{ canceled_at: null, captures: [{ raw_amount: { value: "100", precision: 20 } }], refunds: [{ raw_amount: { value: "100", precision: 20 } }] }],
        payment_sessions: [{ id: "payses_1", payment: { id: "pay_1" } }],
      })

      await handler({ input: { cart_id: "cart_1" }, cart: cartWith(changed) }, { container: ctx.container })
      expect(checkStripeSessions).not.toHaveBeenCalled()
    })
  })

  it("is the only handler of refreshPaymentCollectionForCartWorkflow.hooks.validate in src (createHook takes one handler)", () => {
    const src = join(__dirname, "..", "..", "..")
    const files = (readdirSync(src, { recursive: true }) as string[])
      .filter((f) => /\.(ts|tsx|js)$/.test(f) && !f.split(sep).includes("__tests__"))
      .filter((f) => /refreshPaymentCollectionForCartWorkflow\.hooks\.validate\(/.test(readFileSync(join(src, f), "utf8")))
    expect(files.map((f) => relative(src, join(src, f)))).toEqual([join("workflows", "hooks", "refresh-payment-collection-paid-guard.ts")])
  })
})
