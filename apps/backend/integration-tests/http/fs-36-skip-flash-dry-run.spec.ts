import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import {
  addShippingMethodToCartWorkflow,
  createCartWorkflow,
  createPaymentCollectionForCartWorkflow,
  createPaymentSessionsWorkflow,
} from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { exclusiveAutomaticRule } from "../../src/lib/promotion-exclusivity"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"
import { FLASH_SALE_MODULE } from "../../src/modules/flash_sale"
import FlashSaleModuleService from "../../src/modules/flash_sale/service"
import { flashDryRun } from "../../src/workflows/hooks/flash-sale-allocation"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(300 * 1000)

// FS-36: spec 03 กฎข้อ 41 — AC-43 (a)–(d); handler setPromotionContext ไม่ dry run / ไม่เขียน allocation เมื่อไม่มี flash campaign ที่ active
// dry run ของ handler นับผ่าน `flashDryRun.computeActions` (proxy ของ module ทำให้แยกจาก call ของ step Medusa ด้วยอาร์กิวเมนต์ไม่ได้)
// assert จำนวนครั้งแทน toHaveBeenCalled — อาร์กิวเมนต์แรกคือ proxy ของ module ที่ jest พิมพ์ไม่ได้ (AwilixResolutionError)

type Headers = { headers: Record<string, string> }

const DAY = 24 * 60 * 60 * 1000

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let container: MedusaContainer
    let flashSale: FlashSaleModuleService
    let publishableKey: string
    let regionId: string
    let variantA: string
    let variantB: string
    let variantC: string
    let shippingOptionId: string
    const promotionIds: string[] = []
    let seq = 0

    beforeAll(async () => {
      container = getContainer()
      process.env.SEED_ADMIN_EMAIL = "fs36-admin@example.com"
      process.env.SEED_ADMIN_PASSWORD = "fs36-test-password"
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
      const variantOf = (title: string) => products[0].variants.find((v) => v.title === title)!.id
      variantA = variantOf("L")
      variantB = variantOf("M")
      variantC = variantOf("S")
      const { data: options } = await query.graph({ entity: "shipping_option", fields: ["id"], filters: { name: "Standard" } })
      shippingOptionId = options[0].id
    })

    afterEach(async () => {
      jest.restoreAllMocks()
      await container
        .resolve(Modules.PROMOTION)
        .updatePromotions(promotionIds.splice(0).map((id) => ({ id, status: "inactive" as const })))
    })

    const setupFlashSale = async ({
      starts_at,
      ends_at,
      variants = [variantA],
      per_customer_limit = null,
    }: {
      starts_at: Date
      ends_at: Date
      variants?: string[]
      per_customer_limit?: number | null
    }) => {
      const promotionModule = container.resolve(Modules.PROMOTION)
      seq += 1
      const campaign = await promotionModule.createCampaigns({
        name: `FS-36 flash ${seq}`,
        campaign_identifier: `FS36-${seq}`,
        starts_at,
        ends_at,
      })
      const [promotion] = await promotionModule.createPromotions([
        {
          code: `FS36FLASH${seq}`,
          type: "standard",
          status: "active",
          is_automatic: true,
          campaign_id: campaign.id,
          rules: [exclusiveAutomaticRule()],
          application_method: {
            type: "percentage",
            target_type: "items",
            allocation: "each",
            max_quantity: 10,
            value: 20,
            target_rules: [{ attribute: "items.variant_id", operator: "in", values: variants }],
          },
        },
      ])
      promotionIds.push(promotion.id)
      await flashSale.createFlashSaleConfigs({ campaign_id: campaign.id, per_customer_limit })
      return { campaignId: campaign.id, promotionId: promotion.id }
    }

    const wrap = (e: { response?: { status: number; data?: unknown } }) =>
      new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)

    const createReadyCart = async (items: { variant_id: string; quantity: number }[]) => {
      seq += 1
      const customer = await registerCustomer(api, publishableKey, `fs36-${seq}@example.com`, "fs36-buyer-password")
      const headers: Headers = storeHeadersFor(publishableKey, customer.token)
      const { result: cart } = await createCartWorkflow(container).run({
        input: {
          region_id: regionId,
          customer_id: customer.customerId,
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
      await addShippingMethodToCartWorkflow(container).run({ input: { cart_id: cart.id, options: [{ id: shippingOptionId }] } })
      return { cartId: cart.id, customerId: customer.customerId, headers }
    }

    const pay = async (cartId: string) => {
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({ entity: "cart", fields: ["payment_collection.id"], filters: { id: cartId } })
      const existing = (data[0] as { payment_collection?: { id: string } | null }).payment_collection?.id
      const collectionId =
        existing ?? (await createPaymentCollectionForCartWorkflow(container).run({ input: { cart_id: cartId } })).result.id
      await createPaymentSessionsWorkflow(container).run({
        input: { payment_collection_id: collectionId, provider_id: "pp_system_default" },
      })
    }

    // นับ dry run ของ handler และการเขียน allocation (DELETE+INSERT ผ่าน replaceCartAllocations) ระหว่าง refresh
    const watch = () => ({
      dryRun: jest.spyOn(flashDryRun, "computeActions"),
      replace: jest.spyOn(flashSale, "replaceCartAllocations"),
    })

    const addLine = (cart: { cartId: string; headers: Headers }, variant_id: string) =>
      api
        .post(`/store/carts/${cart.cartId}/line-items`, { variant_id, quantity: 1 }, cart.headers)
        .catch((e) => Promise.reject(wrap(e)))

    const allocationsOf = async (cartId: string) =>
      (await flashSale.listFlashSaleCartAllocations({ cart_id: cartId })).map(({ variant_id, units }) => ({ variant_id, units }))

    it("(a) only an ended flash campaign has a config → refresh does no dry run and writes no allocation", async () => {
      const now = Date.now()
      await setupFlashSale({ starts_at: new Date(now - 2 * DAY), ends_at: new Date(now - DAY) })
      const cart = await createReadyCart([{ variant_id: variantA, quantity: 1 }])

      const spies = watch()
      await addLine(cart, variantB)

      expect(spies.dryRun.mock.calls.length).toBe(0)
      expect(spies.replace).not.toHaveBeenCalled()
      expect(await allocationsOf(cart.cartId)).toEqual([])
    })

    it("(b) an active flash campaign but no campaign line in the cart → no allocation written", async () => {
      const now = Date.now()
      await setupFlashSale({ starts_at: new Date(now - DAY), ends_at: new Date(now + DAY), variants: [variantC] })
      const cart = await createReadyCart([{ variant_id: variantA, quantity: 1 }])

      const spies = watch()
      await addLine(cart, variantB)

      expect(spies.replace).not.toHaveBeenCalled()
      expect(await allocationsOf(cart.cartId)).toEqual([])
    })

    it("(c) an active flash campaign with a campaign line → dry run and allocation as in FS-31", async () => {
      const now = Date.now()
      await setupFlashSale({ starts_at: new Date(now - DAY), ends_at: new Date(now + DAY) })
      const cart = await createReadyCart([{ variant_id: variantA, quantity: 2 }])

      const spies = watch()
      await addLine(cart, variantB)

      expect(spies.dryRun.mock.calls.length).toBeGreaterThan(0)
      expect(await allocationsOf(cart.cartId)).toEqual([{ variant_id: variantA, units: 2 }])
    })

    it("(d) the campaign ends while the cart holds an allocation → the next refresh clears it once; complete books nothing", async () => {
      const now = Date.now()
      const { campaignId } = await setupFlashSale({
        starts_at: new Date(now - DAY),
        ends_at: new Date(now + DAY),
        per_customer_limit: 2,
      })
      const cart = await createReadyCart([{ variant_id: variantA, quantity: 2 }])
      expect(await allocationsOf(cart.cartId)).toEqual([{ variant_id: variantA, units: 2 }])

      await container.resolve(Modules.PROMOTION).updateCampaigns({ id: campaignId, ends_at: new Date(Date.now() - 1000) })

      const spies = watch()
      await addLine(cart, variantB)
      expect(spies.dryRun.mock.calls.length).toBe(0)
      expect(spies.replace).toHaveBeenCalledTimes(1)
      expect(await allocationsOf(cart.cartId)).toEqual([])

      spies.replace.mockClear()
      await addLine(cart, variantC)
      expect(spies.replace).not.toHaveBeenCalled()

      await pay(cart.cartId)
      const { data } = await api.post(`/store/carts/${cart.cartId}/complete`, {}, cart.headers).catch((e) => Promise.reject(wrap(e)))
      expect(data.type).toBe("order")
      expect(data.order.discount_total).toBe(0)
      expect(await flashSale.listFlashSaleReservations({ cart_id: cart.cartId })).toEqual([])
      const [config] = await flashSale.listFlashSaleConfigs({ campaign_id: campaignId })
      expect(config.units_sold).toBe(0)
      expect(await flashSale.listFlashSaleUsages({ campaign_id: campaignId, customer_id: cart.customerId })).toEqual([])
    })
  },
})
