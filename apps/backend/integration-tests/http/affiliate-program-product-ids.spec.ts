import { medusaIntegrationTestRunner, TestEventUtils } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import {
  addShippingMethodToCartWorkflow,
  completeCartWorkflow,
  createCartWorkflow,
  createPaymentCollectionForCartWorkflow,
  createPaymentSessionsWorkflow,
  createProductsWorkflow,
  createProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { createAdminUser } from "../helpers/admin"
import { registerBody } from "../helpers/affiliate-payee"
import { installPlainHttpErrors } from "../helpers/http-error"

// secret ของ token มาจาก env เท่านั้น (medusa-config → module option) — ตั้งก่อน runner โหลด config
process.env.AFFILIATE_TOKEN_SECRET = "af29-integration-secret"

jest.setTimeout(600 * 1000)

const DAY = 24 * 60 * 60 * 1000
const BULK = 1100
const bearer = (token: string) => ({ headers: { authorization: `Bearer ${token}` } })

// axios error มี circular reference → ห่อเป็น Error ที่มีแค่ status/body (CLAUDE.md)
const failure = (e: { response?: { status: number; data: unknown } }) => ({
  status: e.response?.status,
  data: e.response?.data as { type?: string; message?: string },
})
const rethrow = (e: { response?: { status: number; data: unknown } }) => {
  throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)
}

// AF-29 (spec 05 รอบ 57 กฎ 53–54, ADR-044): scope.product_ids — validation (AC-274) + eligible (AC-275)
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
      process.env.SEED_ADMIN_EMAIL = "af29-admin@example.com"
      process.env.SEED_ADMIN_PASSWORD = "af29-test-password"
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

      // P มีค่า option "Two" ไว้ให้ test เพิ่ม variant V2 หลังสร้างโปรแกรม
      const product = (handle: string, values: string[]) => ({
        title: handle,
        handle,
        status: ProductStatus.PUBLISHED,
        shipping_profile_id: options[0].shipping_profile_id,
        options: [{ title: "Size", values }],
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
        input: { products: [product("af29-p", ["One", "Two"]), product("af29-q", ["One"])] },
      })
      await indexed
      ;[productP, productQ] = result
    })

    beforeEach(async () => {
      seq += 1
      admin = await createAdminUser(container, `af29-admin-${seq}@example.com`)
    })

    const programBody = (scope: Record<string, unknown>) => ({
      name: "AF-29",
      status: "published",
      starts_at: new Date(Date.now() - DAY).toISOString(),
      ends_at: new Date(Date.now() + 7 * DAY).toISOString(),
      commission_value: 10,
      scope,
    })
    const createProgram = (scope: Record<string, unknown>) =>
      api.post("/admin/affiliate/programs", programBody(scope), admin)
    const updateProgram = (id: string, scope: Record<string, unknown>) =>
      api.post(`/admin/affiliate/programs/${id}`, { scope }, admin)
    const getProgram = async (id: string) =>
      (await api.get(`/admin/affiliate/programs/${id}`, admin).catch(rethrow)).data.program
    const programCount = async () => (await api.get("/admin/affiliate/programs", admin).catch(rethrow)).data.count

    const loginAffiliate = async (code: string) => {
      const credentials = { email: `${code}@example.com`, password: "affiliate-password" }
      const { data } = await api.post("/auth/affiliate/emailpass/register", credentials)
      const { data: created } = await api.post("/affiliate/register", registerBody(code), bearer(data.token))
      await affiliates.updateAffiliates({ id: created.affiliate.id, status: "active" })
      const { data: login } = await api.post("/auth/affiliate/emailpass", credentials)
      return { token: login.token as string, id: created.affiliate.id as string }
    }

    const createBulkProducts = async (count: number) => {
      const created = await container.resolve(Modules.PRODUCT).createProducts(
        Array.from({ length: count }, (_, i) => ({
          title: `af29-bulk-${i}`,
          handle: `af29-bulk-${String(i).padStart(4, "0")}`,
          status: ProductStatus.PUBLISHED,
          options: [{ title: "Size", values: ["One"] }],
          variants: [{ title: "One", manage_inventory: false, options: { Size: "One" } }],
        }))
      )
      return created.map((p) => p.id)
    }

    const placeOrder = async (items: { variant_id: string; quantity: number }[], token: string) => {
      const email = `af29-buyer-${seq}@example.com`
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
          items,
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

    describe("AC-274: validation of scope.product_ids", () => {
      it("(1) creates a program with existing product_ids and returns them", async () => {
        const { status, data } = await createProgram({ product_ids: [productP.id] }).catch(rethrow)
        expect(status).toEqual(200)
        expect((await getProgram(data.program.id)).scope.product_ids).toEqual([productP.id])
      })

      it("(2) rejects an unknown product id with 400 invalid_data and creates nothing", async () => {
        const before = await programCount()
        const error = await createProgram({ product_ids: [productP.id, "prod_missing"] }).then(
          () => null,
          failure
        )
        expect(error?.status).toEqual(400)
        expect(error?.data.type).toEqual("invalid_data")
        expect(error?.data.message).toContain("prod_missing")
        expect(error?.data.message).not.toContain(productP.id)
        expect(await programCount()).toEqual(before)
      })

      it("(3) rejects an update that adds an unknown id and keeps the stored scope", async () => {
        const { data } = await createProgram({ product_ids: [productP.id] }).catch(rethrow)
        const error = await updateProgram(data.program.id, { product_ids: [productP.id, "prod_missing"] }).then(
          () => null,
          failure
        )
        expect(error?.status).toEqual(400)
        expect(error?.data.type).toEqual("invalid_data")
        expect(error?.data.message).toContain("prod_missing")
        expect((await getProgram(data.program.id)).scope).toEqual({ product_ids: [productP.id] })
      })

      it.each([
        ["duplicate ids", () => [productP.id, productP.id]],
        ["an empty string", () => [""]],
      ])("(4) rejects %s with 400 invalid_data", async (_, ids) => {
        const error = await createProgram({ product_ids: ids() }).then(() => null, failure)
        expect(error?.status).toEqual(400)
        expect(error?.data.type).toEqual("invalid_data")
      })

      it("(5) a soft-deleted product fails a new program but an update keeping it passes (rule 54c)", async () => {
        const [deletedId] = await createBulkProducts(1)
        const { data } = await createProgram({ product_ids: [deletedId] }).catch(rethrow)
        await container.resolve(Modules.PRODUCT).softDeleteProducts([deletedId])

        const error = await createProgram({ product_ids: [deletedId] }).then(() => null, failure)
        expect(error?.status).toEqual(400)
        expect(error?.data.message).toContain(deletedId)

        const { status } = await updateProgram(data.program.id, { product_ids: [deletedId, productQ.id] }).catch(
          rethrow
        )
        expect(status).toEqual(200)
        expect((await getProgram(data.program.id)).scope.product_ids).toEqual([deletedId, productQ.id])
      })
    })

    describe(`AC-274 (6) / AC-275: ${BULK} products`, () => {
      let bulkIds: string[]

      beforeEach(async () => {
        bulkIds = await createBulkProducts(BULK)
      })

      it(`(6) accepts all ${BULK} ids, finds an unknown id in the second batch and rejects 10,000 unknown ids with 400`, async () => {
        const { status, data } = await createProgram({ product_ids: bulkIds }).catch(rethrow)
        expect(status).toEqual(200)
        expect((await getProgram(data.program.id)).scope.product_ids).toEqual(bulkIds)

        const withMissing = [...bulkIds.slice(0, 1050), "prod_missing_batch2", ...bulkIds.slice(1050)]
        const second = await createProgram({ product_ids: withMissing }).then(() => null, failure)
        expect(second?.status).toEqual(400)
        expect(second?.data.message).toEqual("Unknown product ids: prod_missing_batch2")

        const random = Array.from({ length: 10_000 }, (_, i) => `prod_01AF29MISSING${String(i).padStart(12, "0")}`)
        const huge = await createProgram({ product_ids: random }).then(() => null, failure)
        expect(huge?.status).toEqual(400)
        expect(huge?.data.type).toEqual("invalid_data")
        expect(huge?.data.message).toMatch(/^Unknown product ids: /)
        expect(huge?.data.message).toContain(random[19])
        expect(huge?.data.message).not.toContain(random[20])
        expect(huge?.data.message?.endsWith(" and 9980 more")).toBe(true)
      })

      it(`AC-275: the portal lists all ${BULK} products of a product_ids program, batched over 1,000`, async () => {
        const affiliate = await loginAffiliate("af29bulk")
        await createProgram({ product_ids: bulkIds }).catch(rethrow)

        const seen = new Set<string>()
        let count = 0
        for (let page = 1; ; page++) {
          const { data } = await api
            .get(`/affiliate/products?status=active&limit=50&page=${page}`, bearer(affiliate.token))
            .catch(rethrow)
          count = data.count
          data.products.forEach((p: { product: { id: string } }) => seen.add(p.product.id))
          if (data.products.length < 50) {
            break
          }
        }
        expect(count).toEqual(BULK)
        expect(seen.size).toEqual(BULK)
        expect(seen.has(bulkIds[1049])).toBe(true)
      })
    })

    it("AC-275: a variant added after saving the program earns commission and shows on the portal; other products do not", async () => {
      const affiliate = await loginAffiliate("af29ann")
      await createProgram({ product_ids: [productP.id] }).catch(rethrow)

      const {
        result: [v2],
      } = await createProductVariantsWorkflow(container).run({
        input: {
          product_variants: [
            {
              product_id: productP.id,
              title: "Two",
              manage_inventory: false,
              options: { Size: "Two" },
              prices: [{ currency_code: "thb", amount: 1070 }],
            },
          ],
        },
      })

      const token = await affiliates.signClickToken(affiliate.id, new Date(Date.now() - 60 * 1000))
      const orderId = await placeOrder(
        [
          { variant_id: v2.id, quantity: 1 },
          { variant_id: productQ.variants[0].id, quantity: 1 },
        ],
        token
      )
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const {
        data: [order],
      } = await query.graph({ entity: "order", fields: ["items.id", "items.variant_id"], filters: { id: orderId } })
      const lineOf = (variantId: string) => order.items!.find((i) => i!.variant_id === variantId)!.id

      const entries = await affiliates.listAffiliateCommissionEntries({ order_id: orderId })
      // ฿1,070 รวม VAT 7% → ฿1,000 ก่อน VAT × 10% = ฿100 (กฎ 3)
      expect(entries).toEqual([expect.objectContaining({ line_item_id: lineOf(v2.id), amount: 100 })])
      expect(entries.some((e) => e.line_item_id === lineOf(productQ.variants[0].id))).toBe(false)

      const { data } = await api.get("/affiliate/products?status=active", bearer(affiliate.token)).catch(rethrow)
      const ids = data.products.map((p: { product: { id: string } }) => p.product.id)
      expect(ids).toEqual([productP.id])
      expect(data.products[0].product.variants.map((v: { id: string }) => v.id).sort()).toEqual(
        [productP.variants[0].id, v2.id].sort()
      )
    })
  },
})
