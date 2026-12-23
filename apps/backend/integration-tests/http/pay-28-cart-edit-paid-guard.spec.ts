import path from "path"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules, PaymentActions } from "@medusajs/framework/utils"
import { processPaymentWorkflow, refundPaymentsWorkflow } from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

// SDK `stripe` ตัวเดียวกับที่ @medusajs/payment-stripe ใช้ (แบบ payment-session-guard.spec.ts ของ PAY-6) — mock เฉพาะ network
const stripeSdkPath = require.resolve("stripe", {
  paths: [
    path.dirname(
      require.resolve("@medusajs/payment-stripe/package.json", {
        paths: [require.resolve("@medusajs/medusa/package.json")],
      })
    ),
  ],
})
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Stripe = require(stripeSdkPath)
const PaymentIntents = Stripe.resources.PaymentIntents.prototype

const PROMPTPAY = "pp_stripe-promptpay_stripe"
const ADDRESS = {
  first_name: "Somchai",
  last_name: "Jaidee",
  address_1: "1 Sukhumvit Rd",
  city: "Bangkok",
  postal_code: "10110",
  country_code: "th",
}

type Res = { status: number; data: any }
const settle = (request: Promise<any>): Promise<Res> =>
  request.then(
    (r) => ({ status: r.status, data: r.data }),
    (e) => ({ status: e.response?.status, data: e.response?.data })
  )

// PAY-28 (spec 06 กฎข้อ 30, AC-40 a–c, ADR-036): guard route แก้ cart เมื่อ PI ของ session Stripe ชำระแล้ว
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let pk: string
    let regionId: string
    let owner: { headers: Record<string, string> }
    let piStatus: string
    let seq = 0

    beforeAll(async () => {
      await seedThailand({ container: getContainer(), args: [] })
      pk = await getPublishableKey(getContainer())
      const { data } = await api.get("/store/regions", { headers: { "x-publishable-api-key": pk } })
      regionId = data.regions[0].id
      const a = await registerCustomer(api, pk, "pay28-a@example.com", "pay28-password-a")
      owner = storeHeadersFor(pk, a.token)
    })

    let retrieve: jest.SpyInstance
    beforeEach(() => {
      piStatus = "requires_action"
      jest.spyOn(Stripe.StripeResource.prototype, "_makeRequest").mockImplementation(() => {
        throw new Error("unexpected network call to Stripe in test")
      })
      jest
        .spyOn(Stripe.resources.Customers.prototype, "create")
        .mockImplementation(async () => ({ id: "cus_pay28_test", object: "customer" }))
      const intent = (id: string, status: string, amount = 0) => ({
        id,
        object: "payment_intent",
        currency: "thb",
        status,
        amount,
        amount_received: status === "succeeded" ? amount : 0,
      })
      jest
        .spyOn(PaymentIntents, "create")
        .mockImplementation(async (params: any) => ({ ...intent(`pi_pay28_${++seq}`, "requires_payment_method", params.amount), metadata: params.metadata }))
      jest.spyOn(PaymentIntents, "cancel").mockImplementation(async (id: string) => intent(id, "canceled"))
      jest.spyOn(PaymentIntents, "capture").mockImplementation(async (id: string) => intent(id, "succeeded"))
      retrieve = jest.spyOn(PaymentIntents, "retrieve").mockImplementation(async (id: string) => intent(id, piStatus))
      jest
        .spyOn(Stripe.resources.Refunds.prototype, "create")
        .mockImplementation(async (params: any) => ({ id: `re_pay28_${++seq}`, object: "refund", status: "succeeded", ...params }))
    })

    afterEach(() => {
      jest.restoreAllMocks()
    })

    const query = () => getContainer().resolve("query")

    async function cart(providerId: string | null = PROMPTPAY) {
      const { data: products } = await api.get(`/store/products?region_id=${regionId}`, owner)
      const variants = products.products.map((p) => p.variants[0].id)
      const { data: cartRes } = await api.post(
        "/store/carts",
        { region_id: regionId, items: [{ variant_id: variants[0], quantity: 1 }], shipping_address: ADDRESS },
        owner
      )
      const cartId = cartRes.cart.id
      const { data: options } = await api.get(`/store/shipping-options?cart_id=${cartId}`, owner)
      const optionId = options.shipping_options.find((o) => o.name === "Standard").id
      await api.post(`/store/carts/${cartId}/shipping-methods`, { option_id: optionId }, owner)
      if (!providerId) {
        return { cartId, optionId, variants, lineId: cartRes.cart.items[0].id, session: null as any, collectionId: "" }
      }
      const { data: pc } = await api.post("/store/payment-collections", { cart_id: cartId }, owner)
      const collectionId = pc.payment_collection.id
      const { data } = await api.post(
        `/store/payment-collections/${collectionId}/payment-sessions`,
        { provider_id: providerId },
        owner
      )
      retrieve.mockClear()
      return {
        cartId,
        optionId,
        variants,
        lineId: cartRes.cart.items[0].id,
        collectionId,
        session: data.payment_collection.payment_sessions[0],
      }
    }

    async function sessionIds(collectionId: string) {
      const { data } = await query().graph({
        entity: "payment_collection",
        fields: ["payment_sessions.id"],
        filters: { id: collectionId },
      })
      return data[0].payment_sessions.map((s) => s?.id)
    }

    type Ctx = Awaited<ReturnType<typeof cart>>
    // spec 06 กฎข้อ 30a — 9 คู่ method/path ที่ refresh payment collection (8 คู่ของ Medusa 2.22.1 + `/taxes` ตั้งแต่ 2.23.0 — OPS-47 AC-69)
    const routes: [string, (c: Ctx) => Promise<any>][] = [
      ["POST /store/carts/:id", (c) => api.post(`/store/carts/${c.cartId}`, { metadata: { pay28: "1" } }, owner)],
      [
        "POST /store/carts/:id/line-items",
        (c) => api.post(`/store/carts/${c.cartId}/line-items`, { variant_id: c.variants[1], quantity: 1 }, owner),
      ],
      [
        "POST /store/carts/:id/line-items/:line_id",
        (c) => api.post(`/store/carts/${c.cartId}/line-items/${c.lineId}`, { quantity: 2 }, owner),
      ],
      ["DELETE /store/carts/:id/line-items/:line_id", (c) => api.delete(`/store/carts/${c.cartId}/line-items/${c.lineId}`, owner)],
      ["POST /store/carts/:id/promotions", (c) => api.post(`/store/carts/${c.cartId}/promotions`, { promo_codes: ["PAY28"] }, owner)],
      [
        "DELETE /store/carts/:id/promotions",
        (c) => api.delete(`/store/carts/${c.cartId}/promotions`, { ...owner, data: { promo_codes: ["PAY28"] } }),
      ],
      [
        "POST /store/carts/:id/shipping-methods",
        (c) => api.post(`/store/carts/${c.cartId}/shipping-methods`, { option_id: c.optionId }, owner),
      ],
      ["POST /store/carts/:id/customer", (c) => api.post(`/store/carts/${c.cartId}/customer`, {}, owner)],
      ["POST /store/carts/:id/taxes", (c) => api.post(`/store/carts/${c.cartId}/taxes`, {}, owner)],
    ]
    const addItem = routes[1][1]

    const expectConflict = (res: Res) =>
      expect(res).toEqual({
        status: 409,
        data: { type: "conflict", code: "PAYMENT_ALREADY_COMPLETED", message: expect.any(String) },
      })

    it.each(routes)("(a) %s → 409 PAYMENT_ALREADY_COMPLETED and the paid session stays", async (_label, send) => {
      const c = await cart()
      piStatus = "succeeded"

      expectConflict(await settle(send(c)))
      expect(retrieve).toHaveBeenCalled()
      expect(await sessionIds(c.collectionId)).toEqual([c.session.id])
      expect(PaymentIntents.cancel).not.toHaveBeenCalled()
    })

    // medusa-config ไม่ตั้ง `asyncPaymentMethodTypes` → provider คืน `pending` แล้ว module throw NOT_ALLOWED แต่บันทึก `data` (PI) ก่อน
    // → guard อ่าน `data.status` = processing แล้วตอบ 409 (ADR-015 A) ก่อน Medusa อัปเดต amount ของ collection / ลบ session
    it("(a) PI processing → 409 and neither the session nor the collection amount changes", async () => {
      const c = await cart()
      const amountOf = async () =>
        (await query().graph({ entity: "payment_collection", fields: ["amount"], filters: { id: c.collectionId } })).data[0].amount
      const before = await amountOf()
      piStatus = "processing"

      expectConflict(await settle(addItem(c)))
      expect(await sessionIds(c.collectionId)).toEqual([c.session.id])
      expect(await amountOf()).toEqual(before)
      expect(PaymentIntents.cancel).not.toHaveBeenCalled()
      expect(retrieve).toHaveBeenCalledTimes(1)
    })

    it("(a) session already authorized → 409 without asking the provider", async () => {
      const c = await cart()
      piStatus = "succeeded"
      await getContainer().resolve(Modules.PAYMENT).authorizePaymentSession(c.session.id, {})
      retrieve.mockClear()

      expectConflict(await settle(addItem(c)))
      expect(retrieve).not.toHaveBeenCalled()
      expect(await sessionIds(c.collectionId)).toEqual([c.session.id])
    })

    it.each(["requires_action", "canceled"])("(b) PI %s → 200 and Medusa deletes the session (total changed)", async (status) => {
      const c = await cart()
      piStatus = status

      expect((await settle(addItem(c))).status).toEqual(200)
      expect(await sessionIds(c.collectionId)).toEqual([])
    })

    // ผลข้างเคียงของ authorizePaymentSession (payment module 2.22.1 บันทึก status ก่อน throw NOT_ALLOWED — ไม่มี transaction):
    // QR พร้อมเพย์ที่แสดงอยู่ (PI requires_action) + แก้ cart โดยยอดไม่เปลี่ยน → session เดิมอยู่ต่อแต่ status เป็น requires_more
    it("(b) PI requires_action and the total does not change → 200, the session stays with status requires_more", async () => {
      const c = await cart()
      piStatus = "requires_action"

      expect((await settle(routes[0][1](c))).status).toEqual(200)
      const { data } = await query().graph({
        entity: "payment_session",
        fields: ["id", "status"],
        filters: { id: c.session.id },
      })
      expect(data).toEqual([{ id: c.session.id, status: "requires_more" }])
    })

    it.each([
      ["no payment session", null],
      ["a manual session (pp_system_default)", "pp_system_default"],
    ])("(b) %s → 200 without asking the provider", async (_label, providerId) => {
      const c = await cart(providerId)
      piStatus = "succeeded"

      expect((await settle(addItem(c))).status).toEqual(200)
      expect(retrieve).not.toHaveBeenCalled()
    })

    it("(b) fully refunded collection (ADR-025) → 200", async () => {
      const c = await cart()
      piStatus = "succeeded"
      const payment = await getContainer().resolve(Modules.PAYMENT).authorizePaymentSession(c.session.id, {})
      await refundPaymentsWorkflow(getContainer()).run({ input: [{ payment_id: payment!.id, amount: payment!.amount as number }] })

      expect((await settle(addItem(c))).status).toEqual(200)
    })

    it("(b) provider error → not 2xx and the session stays (fail closed)", async () => {
      const c = await cart()
      retrieve.mockImplementation(async () => {
        throw new Error("Stripe is down")
      })

      const res = await settle(addItem(c))
      expect(res.status).toBeGreaterThanOrEqual(400)
      expect(await sessionIds(c.collectionId)).toEqual([c.session.id])
    })

    // `/taxes` ย้ายไปอยู่ใน `routes` (OPS-47 — 2.23.0 refresh payment collection หลังคำนวณภาษี)
    it.each([
      ["GET /store/carts/:id", (c: Ctx) => api.get(`/store/carts/${c.cartId}`, owner)],
    ])("(b) %s does not pass through the guard", async (_label, send) => {
      const c = await cart()
      piStatus = "succeeded"

      expect((await settle(send(c))).status).toEqual(200)
      expect(retrieve).not.toHaveBeenCalled()
    })

    it("(c) after the 409 the captured webhook completes the cart: one order, payment_status captured, one payment", async () => {
      const c = await cart()
      piStatus = "succeeded"
      expectConflict(await settle(api.post(`/store/carts/${c.cartId}`, { promo_codes: ["PAY28"] }, owner)))
      // review nit 2: authorizePaymentSession ของ guard กับ PI succeeded สร้าง payment + capture แล้ว
      // → webhook เข้า branch `capture-payment` ของ processPaymentWorkflow (ไม่ใช่ autocapture) และไม่ capture ซ้ำ
      const paymentsOf = async () =>
        (
          await query().graph({
            entity: "payment_collection",
            fields: ["payments.id", "payments.captures.id"],
            filters: { id: c.collectionId },
          })
        ).data[0].payments
      const beforeWebhook = await paymentsOf()
      expect(beforeWebhook).toHaveLength(1)
      expect(beforeWebhook[0].captures).toHaveLength(1)

      await processPaymentWorkflow(getContainer()).run({
        input: { action: PaymentActions.SUCCESSFUL, data: { session_id: c.session.id, amount: c.session.amount } },
      })

      const { data: orders } = await query().graph({
        entity: "order_cart",
        fields: ["order_id"],
        filters: { cart_id: c.cartId },
      })
      expect(orders).toHaveLength(1)
      const { data: order } = await api.get(`/store/orders/${orders[0].order_id}?fields=id,payment_status`, owner)
      expect(order.order.payment_status).toEqual("captured")
      const payments = await paymentsOf()
      expect(payments).toHaveLength(1)
      expect(payments[0].id).toEqual(beforeWebhook[0].id)
      expect(payments[0].captures).toHaveLength(1)
    })

    // PAY-N7a (spec 06 กฎข้อ 45b–c, AC-555, ADR-015 ภาคผนวก 4): handler ของ refreshPaymentCollectionForCartWorkflow.hooks.validate
    // ยกเลิก PI ใต้ lock cart id ของ workflow ชั้นนอกก่อน Medusa ลบ session — เฉพาะเมื่อ refresh จะลบ session (ยอด/สกุลเงินเปลี่ยน)
    describe("PAY-N7a cancel before refresh deletes", () => {
      // error ของ Stripe จริงเมื่อยกเลิก PI ที่อยู่ในสถานะที่ยกเลิกไม่ได้ (แบบ AC-552)
      const unexpectedState = (id: string, status: string) =>
        Object.assign(new Error(`This PaymentIntent's status is ${status}`), {
          type: "StripeInvalidRequestError",
          code: "payment_intent_unexpected_state",
          payment_intent: { id, object: "payment_intent", currency: "thb", status },
        })
      const canceledIntent = (id: string) => ({ id, object: "payment_intent", currency: "thb", status: "canceled" })
      const cancelMock = () => PaymentIntents.cancel as jest.Mock
      const lastIntentId = async () => {
        const results = (PaymentIntents.create as jest.Mock).mock.results
        return (await results[results.length - 1].value).id as string
      }

      // lock ของ workflow ชั้นนอก (key = cart id) ถืออยู่ → acquire ด้วย owner อื่น reject ทันที (in-memory provider ไม่รอคิว)
      const PROBE_OWNER = "pay-n7a-probe"
      async function probeLock(cartId: string): Promise<"acquired" | "rejected"> {
        const locking = getContainer().resolve(Modules.LOCKING)
        try {
          await locking.acquire(cartId, { ownerId: PROBE_OWNER, expire: 1 })
        } catch {
          return "rejected"
        }
        await locking.release(cartId, { ownerId: PROBE_OWNER })
        return "acquired"
      }

      async function cartState(cartId: string) {
        const { data } = await query().graph({
          entity: "cart",
          fields: ["total", "items.id", "items.variant_id", "items.quantity"],
          filters: { id: cartId },
        })
        const items = data[0].items.map((i) => ({ id: i?.id, variant_id: i?.variant_id, quantity: i?.quantity }))
        return { total: data[0].total, items: items.sort((a, b) => String(a.id).localeCompare(String(b.id))) }
      }

      async function paymentsOf(collectionId: string) {
        const { data } = await query().graph({
          entity: "payment_collection",
          fields: ["payments.id"],
          filters: { id: collectionId },
        })
        return data[0].payments
      }

      async function createPercentPromotion(code: string) {
        await getContainer()
          .resolve(Modules.PROMOTION)
          .createPromotions([
            {
              code,
              type: "standard",
              status: "active",
              is_automatic: false,
              application_method: { type: "percentage", target_type: "order", allocation: "across", value: 10 },
            },
          ])
      }

      const changingRoutes: [string, (c: Ctx) => Promise<any>][] = [
        ["POST /store/carts/:id/line-items", addItem],
        [
          "POST /store/carts/:id/promotions",
          async (c) => {
            await createPercentPromotion("PAYN7A")
            return api.post(`/store/carts/${c.cartId}/promotions`, { promo_codes: ["PAYN7A"] }, owner)
          },
        ],
      ]

      it.each(changingRoutes)(
        "(1) %s with the total changing and PI requires_action → hook cancels the PI under the outer cart lock, then Medusa deletes the session",
        async (_label, send) => {
          const c = await cart()
          const intentId = await lastIntentId()
          const totalBefore = (await cartState(c.cartId)).total
          piStatus = "requires_action"
          const canceled = new Set<string>()
          let probeDuringCancel: string | undefined
          cancelMock().mockImplementation(async (id: string) => {
            if (canceled.has(id)) {
              throw unexpectedState(id, "canceled")
            }
            canceled.add(id)
            probeDuringCancel = await probeLock(c.cartId)
            piStatus = "canceled"
            return canceledIntent(id)
          })

          const res = await settle(send(c))
          expect(res.status).toEqual(200)
          expect((await cartState(c.cartId)).total).not.toEqual(totalBefore)
          expect(await sessionIds(c.collectionId)).toEqual([])
          // ครั้งแรกจาก hook (ก่อนลบ) ครั้งที่สองจาก provider deletePayment (reject canceled → provider ข้าม)
          expect(cancelMock().mock.calls.map((call) => call[0])).toEqual([intentId, intentId])
          expect(probeDuringCancel).toEqual("rejected")
          // self-check ของ probe: หลัง request จบ lock ถูกปล่อย → acquire ได้
          expect(await probeLock(c.cartId)).toEqual("acquired")
        }
      )

      it("(2) total unchanged (POST /store/carts/:id metadata) → 200 without cancelling or asking the provider again; session and PI stay", async () => {
        const c = await cart()
        piStatus = "requires_action"

        expect((await settle(routes[0][1](c))).status).toEqual(200)
        expect(cancelMock()).not.toHaveBeenCalled()
        // retrieve เท่ากับของ middleware PAY-28 (1 ครั้ง) — hook ไม่ query/ไม่เรียก provider
        expect(retrieve).toHaveBeenCalledTimes(1)
        expect(await sessionIds(c.collectionId)).toEqual([c.session.id])
      })

      it("(3) paid while the hook cancels → 409, the session stays with one payment, the cart edit is rolled back, then the captured webhook makes one order", async () => {
        const c = await cart()
        const before = await cartState(c.cartId)
        piStatus = "requires_action"
        cancelMock().mockImplementationOnce(async (id: string) => {
          piStatus = "succeeded" // ลูกค้าจ่ายก่อน Stripe รับคำขอยกเลิก
          throw unexpectedState(id, "succeeded")
        })

        expectConflict(await settle(addItem(c)))
        expect(cancelMock()).toHaveBeenCalledTimes(1)
        expect(await sessionIds(c.collectionId)).toEqual([c.session.id])
        expect(await paymentsOf(c.collectionId)).toHaveLength(1)
        expect(await cartState(c.cartId)).toEqual(before)

        await processPaymentWorkflow(getContainer()).run({
          input: { action: PaymentActions.SUCCESSFUL, data: { session_id: c.session.id, amount: c.session.amount } },
        })
        const { data: orders } = await query().graph({
          entity: "order_cart",
          fields: ["order_id"],
          filters: { cart_id: c.cartId },
        })
        expect(orders).toHaveLength(1)
      })

      it("(4) PI becomes processing after the middleware → 409 without cancelling, session stays", async () => {
        const c = await cart()
        piStatus = "processing"
        retrieve.mockImplementationOnce(async (id: string) => ({
          id,
          object: "payment_intent",
          currency: "thb",
          status: "requires_action",
          amount: 0,
          amount_received: 0,
        }))

        expectConflict(await settle(addItem(c)))
        expect(cancelMock()).not.toHaveBeenCalled()
        expect(retrieve).toHaveBeenCalledTimes(2)
        expect(await sessionIds(c.collectionId)).toEqual([c.session.id])
      })

      it("(5) provider error while cancelling (PI still open) → 5xx, session stays, cart unchanged, retrieve 3 times", async () => {
        const c = await cart()
        const before = await cartState(c.cartId)
        piStatus = "requires_action"
        cancelMock().mockImplementation(async () => {
          throw Object.assign(new Error("An error occurred with our connection to Stripe."), { type: "StripeConnectionError" })
        })

        const res = await settle(addItem(c))
        expect(res.status).toBeGreaterThanOrEqual(500)
        expect(await sessionIds(c.collectionId)).toEqual([c.session.id])
        expect(await cartState(c.cartId)).toEqual(before)
        // middleware + hook + ตรวจซ้ำหลังยกเลิกล้ม (กฎข้อ 44c)
        expect(retrieve).toHaveBeenCalledTimes(3)
        expect(cancelMock()).toHaveBeenCalledTimes(1)
      })
    })
  },
})
