import { medusaIntegrationTestRunner, TestEventUtils } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { createStep, createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import {
  addShippingMethodToCartWorkflow,
  completeCartWorkflow,
  createCartWorkflow,
  createPaymentCollectionForCartWorkflow,
  createPaymentSessionsWorkflow,
  createProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import {
  updateAffiliateProgramStep,
  UpdateAffiliateProgramInput,
} from "../../src/workflows/affiliate/affiliate-program"
import { createAdminUser } from "../helpers/admin"
import { registerBody } from "../helpers/affiliate-payee"
import { installPlainHttpErrors } from "../helpers/http-error"

// secret ของ token มาจาก env เท่านั้น (medusa-config → module option) — ตั้งก่อน runner โหลด config
process.env.AFFILIATE_TOKEN_SECRET = "afn4-integration-secret"

jest.setTimeout(600 * 1000)

const DAY = 24 * 60 * 60 * 1000
const bearer = (token: string) => ({ headers: { authorization: `Bearer ${token}` } })

// axios error มี circular reference → ห่อเป็น Error ที่มีแค่ status/body (CLAUDE.md)
const rethrow = (e: { response?: { status: number; data: unknown } }) => {
  throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)
}

// compensation ของ updateAffiliateProgramStep: step ถัดไปล้ม → คืนค่า program เดิม
const failAfterUpdateStep = createStep("afn4-fail-after-update", async () => {
  throw new Error("afn4: fail after update")
})
const updateThenFailWorkflow = createWorkflow("afn4-update-then-fail", function (input: UpdateAffiliateProgramInput) {
  updateAffiliateProgramStep(input)
  failAfterUpdateStep()
  return new WorkflowResponse(undefined)
})

// AF-N4 (spec 05 กฎ 56): scope ที่แอดมินบันทึกแทนที่ทั้งก้อน ไม่ merge กับค่าเดิม (AC-391)
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let container: MedusaContainer
    let affiliates: AffiliateModuleService
    let regionId: string
    let shippingOptionId: string
    let productP: { id: string; variants: { id: string }[] }
    let productQ: { id: string; variants: { id: string }[] }
    let admin: { headers: { authorization: string } }
    let seq = 0

    beforeAll(async () => {
      container = getContainer()
      process.env.SEED_ADMIN_EMAIL = "afn4-admin@example.com"
      process.env.SEED_ADMIN_PASSWORD = "afn4-test-password"
      await seedThailand({ container, args: [] })
      affiliates = container.resolve(AFFILIATE_MODULE)

      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data: regions } = await query.graph({ entity: "region", fields: ["id"] })
      regionId = regions[0].id
      const { data: options } = await query.graph({
        entity: "shipping_option",
        fields: ["id", "shipping_profile_id"],
        filters: { name: "Standard" },
      })
      shippingOptionId = options[0].id
      const { data: channels } = await query.graph({ entity: "sales_channel", fields: ["id"] })

      const product = (handle: string) => ({
        title: handle,
        handle,
        status: ProductStatus.PUBLISHED,
        shipping_profile_id: options[0].shipping_profile_id,
        options: [{ title: "Size", values: ["One"] }],
        variants: [
          {
            title: "One",
            manage_inventory: false,
            options: { Size: "One" },
            prices: [{ currency_code: "thb", amount: 1070 }],
          },
        ],
        sales_channels: [{ id: channels[0].id }],
      })
      // รอ subscriber ของ product (search index) ให้เสร็จก่อน runner snapshot DB
      const eventBus = container.resolve(Modules.EVENT_BUS)
      const indexed = Promise.all(
        ["product.created", "product-variant.created"].map((name) =>
          TestEventUtils.waitSubscribersExecution(name, eventBus, { triggerCount: 2 })
        )
      )
      const { result } = await createProductsWorkflow(container).run({
        input: { products: [product("afn4-p"), product("afn4-q")] },
      })
      await indexed
      ;[productP, productQ] = result
    })

    beforeEach(async () => {
      seq += 1
      admin = await createAdminUser(container, `afn4-admin-${seq}@example.com`)
    })

    const createProgram = async (scope: Record<string, unknown>) =>
      (
        await api
          .post(
            "/admin/affiliate/programs",
            {
              name: "AF-N4",
              status: "published",
              starts_at: new Date(Date.now() - DAY).toISOString(),
              ends_at: new Date(Date.now() + 7 * DAY).toISOString(),
              commission_value: 10,
              scope,
            },
            admin
          )
          .catch(rethrow)
      ).data.program.id as string
    const updateScope = (id: string, scope: Record<string, unknown>) =>
      api.post(`/admin/affiliate/programs/${id}`, { scope }, admin).catch(rethrow)
    const storedScope = async (id: string) =>
      (await affiliates.retrieveAffiliateProgram(id, { select: ["id", "scope"] })).scope

    const loginAffiliate = async (code: string) => {
      const credentials = { email: `${code}@example.com`, password: "affiliate-password" }
      const { data } = await api.post("/auth/affiliate/emailpass/register", credentials)
      const { data: created } = await api.post("/affiliate/register", registerBody(code), bearer(data.token))
      await affiliates.updateAffiliates({ id: created.affiliate.id, status: "active" })
      return created.affiliate.id as string
    }

    const placeOrder = async (variantIds: string[], token: string) => {
      const email = `afn4-buyer-${seq}@example.com`
      const customer = await container.resolve(Modules.CUSTOMER).createCustomers({ email, has_account: true })
      const { result: cart } = await createCartWorkflow(container).run({
        input: {
          region_id: regionId,
          customer_id: customer.id,
          email,
          metadata: { affiliate_token: token },
          shipping_address: {
            first_name: "Somchai",
            last_name: "Jaidee",
            address_1: "1 Sukhumvit",
            city: "Bangkok",
            postal_code: "10110",
            country_code: "th",
          },
          items: variantIds.map((variant_id) => ({ variant_id, quantity: 1 })),
        },
      })
      await addShippingMethodToCartWorkflow(container).run({
        input: { cart_id: cart.id, options: [{ id: shippingOptionId }] },
      })
      const { result: collection } = await createPaymentCollectionForCartWorkflow(container).run({
        input: { cart_id: cart.id },
      })
      await createPaymentSessionsWorkflow(container).run({
        input: { payment_collection_id: collection.id, provider_id: "pp_system_default" },
      })
      const placed = TestEventUtils.waitSubscribersExecution("order.placed", container.resolve(Modules.EVENT_BUS))
      const { result: order } = await completeCartWorkflow(container).run({ input: { id: cart.id } })
      await placed
      return order.id
    }

    it("AC-391 (1) all → product_ids: stored scope is replaced and a product outside product_ids earns 0", async () => {
      const affiliateId = await loginAffiliate("afn4all")
      const id = await createProgram({ all: true })

      await updateScope(id, { product_ids: [productP.id] })
      expect(await storedScope(id)).toEqual({ product_ids: [productP.id] })

      const token = await affiliates.signClickToken(affiliateId, new Date(Date.now() - 60 * 1000))
      const orderId = await placeOrder([productP.variants[0].id, productQ.variants[0].id], token)
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const {
        data: [order],
      } = await query.graph({ entity: "order", fields: ["items.id", "items.variant_id"], filters: { id: orderId } })
      const lineOf = (variantId: string) => order.items!.find((i) => i!.variant_id === variantId)!.id

      const entries = await affiliates.listAffiliateCommissionEntries({ order_id: orderId })
      // ฿1,070 รวม VAT 7% → ฿1,000 ก่อน VAT × 10% = ฿100 เฉพาะ P; Q (นอก product_ids) = 0 (ไม่มี entry)
      expect(entries).toEqual([expect.objectContaining({ line_item_id: lineOf(productP.variants[0].id), amount: 100 })])
    })

    it("AC-391 (2) product_ids + category_ids → all: old keys do not linger", async () => {
      const id = await createProgram({ product_ids: [productP.id], category_ids: ["pcat_afn4"] })
      await updateScope(id, { all: true })
      expect(await storedScope(id)).toEqual({ all: true })
    })

    it("AC-391 (3) product_ids → variant_ids: the stored scope equals what was sent", async () => {
      const id = await createProgram({ product_ids: [productP.id, productQ.id] })
      await updateScope(id, { variant_ids: [productQ.variants[0].id] })
      expect(await storedScope(id)).toEqual({ variant_ids: [productQ.variants[0].id] })
    })

    it("AC-391 (4) an update without scope keeps the stored scope", async () => {
      const id = await createProgram({ product_ids: [productP.id] })
      await api.post(`/admin/affiliate/programs/${id}`, { name: "AF-N4 renamed" }, admin).catch(rethrow)
      expect(await storedScope(id)).toEqual({ product_ids: [productP.id] })
    })

    it("AC-391 (5) compensation restores the previous scope as a whole", async () => {
      const id = await createProgram({ product_ids: [productP.id] })
      const { errors } = await updateThenFailWorkflow(container).run({
        input: { id, scope: { all: true } },
        throwOnError: false,
      })
      expect(errors[0]?.error?.message).toEqual("afn4: fail after update")
      expect(await storedScope(id)).toEqual({ product_ids: [productP.id] })
    })
  },
})
