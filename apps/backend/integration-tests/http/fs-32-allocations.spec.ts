import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import {
  addShippingMethodToCartWorkflow,
  completeCartWorkflow,
  createCartWorkflow,
  createPaymentCollectionForCartWorkflow,
  createPaymentSessionsWorkflow,
} from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"
import { FLASH_SALE_MODULE } from "../../src/modules/flash_sale"
import FlashSaleModuleService from "../../src/modules/flash_sale/service"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(300 * 1000)

// FS-32: spec 03 กฎข้อ 37, AC-39 — GET /store/customers/me/flash-sales/allocations?cart_id=|order_id=
// allocation ตั้งตรงผ่าน module (FS-29) หลัง cart พร้อม — route อ่านอย่างเดียว ไม่พึ่งว่าใครเขียน allocation

const ROUTE = "/store/customers/me/flash-sales/allocations"
type Headers = { headers: Record<string, string> }

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let container: MedusaContainer
    let flashSale: FlashSaleModuleService
    let publishableKey: string
    let regionId: string
    let variantId: string
    let shippingOptionId: string
    const promotionIds: string[] = []
    let seq = 0

    beforeAll(async () => {
      container = getContainer()
      process.env.SEED_ADMIN_EMAIL = "fs32-admin@example.com"
      process.env.SEED_ADMIN_PASSWORD = "fs32-test-password"
      await seedThailand({ container, args: [] })
      flashSale = container.resolve(FLASH_SALE_MODULE)
      publishableKey = await getPublishableKey(container)

      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data: regions } = await query.graph({ entity: "region", fields: ["id"] })
      regionId = regions[0].id
      const { data: products } = await query.graph({
        entity: "product",
        fields: ["variants.id", "variants.title"],
        filters: { handle: "t-shirt" },
      })
      variantId = products[0].variants.find((v) => v.title === "L")!.id
      const { data: options } = await query.graph({ entity: "shipping_option", fields: ["id"], filters: { name: "Standard" } })
      shippingOptionId = options[0].id
    })

    afterEach(async () => {
      await container
        .resolve(Modules.PROMOTION)
        .updatePromotions(promotionIds.splice(0).map((id) => ({ id, status: "inactive" as const })))
    })

    const setupFlashSale = async (config: { per_customer_limit?: number | null; total_cap?: number | null }) => {
      const promotionModule = container.resolve(Modules.PROMOTION)
      seq += 1
      const campaign = await promotionModule.createCampaigns({ name: `FS-32 flash ${seq}`, campaign_identifier: `FS32-${seq}` })
      const [promotion] = await promotionModule.createPromotions([
        {
          code: `FS32FLASH${seq}`,
          type: "standard",
          status: "active",
          is_automatic: true,
          campaign_id: campaign.id,
          application_method: {
            type: "percentage",
            target_type: "items",
            allocation: "each",
            max_quantity: 10,
            value: 20,
            target_rules: [{ attribute: "items.variant_id", operator: "in", values: [variantId] }],
          },
        },
      ])
      promotionIds.push(promotion.id)
      await flashSale.createFlashSaleConfigs({ campaign_id: campaign.id, per_customer_limit: null, total_cap: null, ...config })
      return campaign.id
    }

    const createCustomer = async () => {
      seq += 1
      const customer = await registerCustomer(api, publishableKey, `fs32-${seq}@example.com`, "fs32-buyer-password")
      return { id: customer.customerId, headers: storeHeadersFor(publishableKey, customer.token) }
    }

    const createReadyCart = async (customerId: string, quantity: number) => {
      const { result: cart } = await createCartWorkflow(container).run({
        input: {
          region_id: regionId,
          customer_id: customerId,
          shipping_address: {
            first_name: "Somchai",
            last_name: "Jaidee",
            address_1: "1 Sukhumvit",
            city: "Bangkok",
            postal_code: "10110",
            country_code: "th",
          },
          items: [{ variant_id: variantId, quantity }],
        },
      })
      await addShippingMethodToCartWorkflow(container).run({ input: { cart_id: cart.id, options: [{ id: shippingOptionId }] } })
      const { result: collection } = await createPaymentCollectionForCartWorkflow(container).run({ input: { cart_id: cart.id } })
      await createPaymentSessionsWorkflow(container).run({
        input: { payment_collection_id: collection.id, provider_id: "pp_system_default" },
      })
      return cart.id
    }

    const lineIdOf = async (cartId: string) => {
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({ entity: "cart", fields: ["items.id"], filters: { id: cartId } })
      return (data[0] as { items: { id: string }[] }).items[0].id
    }

    // cart flash qty `quantity` พร้อม allocation units `units` ของ line (ตั้งตรงผ่าน module)
    const cartWithAllocation = async (customerId: string, campaignId: string, quantity: number, units: number) => {
      const cartId = await createReadyCart(customerId, quantity)
      const lineId = await lineIdOf(cartId)
      await flashSale.replaceCartAllocations(cartId, [
        { line_item_id: lineId, variant_id: variantId, campaign_id: campaignId, quantity, units },
      ])
      return { cartId, lineId }
    }

    const get = (query: string, headers?: Headers) =>
      api.get(`${ROUTE}${query}`, headers ?? storeHeadersFor(publishableKey)).then(
        (res) => ({ status: res.status, data: res.data, cacheControl: String(res.headers["cache-control"] ?? "") }),
        (e: { response?: { status: number; data?: unknown } }) => ({ status: e.response?.status, data: e.response?.data, cacheControl: "" })
      )

    it("cart (AC-38 b shape): one row flash_units 1 quantity 3, stale=false; no-store; another customer completing makes it stale", async () => {
      const campaignId = await setupFlashSale({ per_customer_limit: 2, total_cap: 2 })
      const customer = await createCustomer()
      await flashSale.createFlashSaleUsages({ campaign_id: campaignId, customer_id: customer.id, units: 1 })
      const { cartId, lineId } = await cartWithAllocation(customer.id, campaignId, 3, 1)

      const before = await get(`?cart_id=${cartId}`, customer.headers)
      expect(before.status).toBe(200)
      expect(before.cacheControl).toContain("no-store")
      expect(before.cacheControl).toContain("private")
      expect(before.data).toEqual({
        lines: [{ line_item_id: lineId, variant_id: variantId, campaign_id: campaignId, quantity: 3, flash_units: 1 }],
        stale: false,
      })

      // ลูกค้าอื่น complete 2 หน่วยจน cap ครบ → สิทธิ์ที่เหลือของลูกค้าคนแรก = 0 < 1
      const other = await createCustomer()
      await completeCartWorkflow(container).run({ input: { id: await createReadyCart(other.id, 2) } })

      const after = await get(`?cart_id=${cartId}`, customer.headers)
      expect(after.status).toBe(200)
      expect(after.data).toEqual({ lines: before.data.lines, stale: true })
    })

    it("cart: rows of removed lines or a changed quantity are not returned", async () => {
      const campaignId = await setupFlashSale({})
      const customer = await createCustomer()
      const { cartId, lineId } = await cartWithAllocation(customer.id, campaignId, 3, 1)
      await flashSale.replaceCartAllocations(cartId, [
        { line_item_id: lineId, variant_id: variantId, campaign_id: campaignId, quantity: 2, units: 1 },
        { line_item_id: "cali_gone", variant_id: variantId, campaign_id: campaignId, quantity: 1, units: 1 },
      ])

      const res = await get(`?cart_id=${cartId}`, customer.headers)
      expect(res).toEqual(expect.objectContaining({ status: 200, data: { lines: [], stale: false } }))
    })

    it("order: line_item_id is the order item id; stale=false", async () => {
      const campaignId = await setupFlashSale({})
      const customer = await createCustomer()
      const { cartId } = await cartWithAllocation(customer.id, campaignId, 3, 1)
      const { result: order } = await completeCartWorkflow(container).run({ input: { id: cartId } })
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({ entity: "order", fields: ["items.id"], filters: { id: order.id } })
      const orderItemId = (data[0] as { items: { id: string }[] }).items[0].id

      const res = await get(`?order_id=${order.id}`, customer.headers)

      expect(res.status).toBe(200)
      expect(res.cacheControl).toContain("no-store")
      expect(res.data).toEqual({
        lines: [{ line_item_id: orderItemId, variant_id: variantId, campaign_id: campaignId, quantity: 3, flash_units: 1 }],
        stale: false,
      })
    })

    // FS-39 (review #669 nit): allocation ค้างของ line ที่ไม่อยู่ใน cart แล้ว (variant + quantity ตรงกับ order item) ไม่ถูก map เข้า order
    it("order: an allocation of a line no longer in the cart is not mapped even if variant and quantity match", async () => {
      const campaignId = await setupFlashSale({})
      const customer = await createCustomer()
      const cartId = await createReadyCart(customer.id, 3)
      await flashSale.replaceCartAllocations(cartId, [
        { line_item_id: "cali_gone", variant_id: variantId, campaign_id: campaignId, quantity: 3, units: 1 },
      ])
      const { result: order } = await completeCartWorkflow(container).run({ input: { id: cartId } })

      const res = await get(`?order_id=${order.id}`, customer.headers)
      expect(res).toEqual(expect.objectContaining({ status: 200, data: { lines: [], stale: false } }))
    })

    it("a cart/order of another customer or an unknown id → 404", async () => {
      const campaignId = await setupFlashSale({})
      const owner = await createCustomer()
      const stranger = await createCustomer()
      const { cartId } = await cartWithAllocation(owner.id, campaignId, 1, 1)
      const { cartId: orderedCartId } = await cartWithAllocation(owner.id, campaignId, 1, 1)
      const { result: order } = await completeCartWorkflow(container).run({ input: { id: orderedCartId } })

      expect((await get(`?cart_id=${cartId}`, stranger.headers)).status).toBe(404)
      expect((await get(`?order_id=${order.id}`, stranger.headers)).status).toBe(404)
      expect((await get(`?cart_id=cart_does_not_exist`, owner.headers)).status).toBe(404)
      expect((await get(`?order_id=order_does_not_exist`, owner.headers)).status).toBe(404)
    })

    it("no token → 401; neither or both params → 400", async () => {
      const customer = await createCustomer()

      expect((await get(`?cart_id=cart_x`)).status).toBe(401)
      expect((await get("", customer.headers)).status).toBe(400)
      expect((await get(`?cart_id=cart_x&order_id=order_x`, customer.headers)).status).toBe(400)
    })
  },
})
