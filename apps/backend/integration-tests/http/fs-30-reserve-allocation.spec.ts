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
import { registerCustomer, storeHeadersFor } from "../helpers/customer"
import { FLASH_SALE_MODULE } from "../../src/modules/flash_sale"
import { FLASH_LIMIT_EXCEEDED } from "../../src/modules/flash_sale/errors"
import FlashSaleModuleService, { type CartAllocationRow } from "../../src/modules/flash_sale/service"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(300 * 1000)

// FS-30: spec 03 กฎข้อ 36, AC-37 — complete จองตามหน่วยราคา flash ของ FlashSaleCartAllocation (FS-29)
// allocation ตั้งตรงผ่าน module (ทุก test ตั้งชุดเองหลัง cart พร้อม — ไม่พึ่งว่าใครเขียน allocation ระหว่างสร้าง cart)

type CompleteResult =
  | { ok: true; orderId: string }
  | { ok: false; status?: number; type?: string; code?: string; message?: string }

const conflict = (code: string) => ({
  ok: false,
  status: 409,
  type: "conflict",
  code,
  message: expect.stringMatching(/\S/),
})

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let container: MedusaContainer
    let flashSale: FlashSaleModuleService
    let publishableKey: string
    const headersOfCart = new Map<string, { headers: Record<string, string> }>()
    let regionId: string
    let flashVariantId: string
    let otherVariantId: string
    let shippingOptionId: string
    const activePromotionIds: string[] = []
    let seq = 0

    beforeAll(async () => {
      container = getContainer()
      process.env.SEED_ADMIN_EMAIL = "fs30-admin@example.com"
      process.env.SEED_ADMIN_PASSWORD = "fs30-test-password"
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
      flashVariantId = products[0].variants.find((v) => v.title === "L")!.id
      otherVariantId = products[0].variants.find((v) => v.title === "M")!.id
      const { data: options } = await query.graph({
        entity: "shipping_option",
        fields: ["id"],
        filters: { name: "Standard" },
      })
      shippingOptionId = options[0].id
    })

    afterEach(async () => {
      await container
        .resolve(Modules.PROMOTION)
        .updatePromotions(activePromotionIds.splice(0).map((id) => ({ id, status: "inactive" as const })))
    })

    const setupFlashSale = async ({ per_customer_limit }: { per_customer_limit: number }) => {
      const promotionModule = container.resolve(Modules.PROMOTION)
      seq += 1
      const campaign = await promotionModule.createCampaigns({
        name: `FS-30 flash ${seq}`,
        campaign_identifier: `FS30-${seq}`,
      })
      const [promotion] = await promotionModule.createPromotions([
        {
          code: `FS30FLASH${seq}`,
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
            target_rules: [{ attribute: "items.variant_id", operator: "in", values: [flashVariantId] }],
          },
        },
      ])
      activePromotionIds.push(promotion.id)
      await flashSale.createFlashSaleConfigs({ campaign_id: campaign.id, per_customer_limit, total_cap: null, units_sold: 0 })
      return campaign.id
    }

    // cart ของลูกค้าที่ล็อกอิน (เจ้าของ cart — CORE-12) พร้อม shipping + payment session (manual)
    const createReadyCart = async (items: { variant_id: string; quantity: number }[]) => {
      seq += 1
      const customer = await registerCustomer(api, publishableKey, `fs30-${seq}@example.com`, "fs30-buyer-password")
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
      await addShippingMethodToCartWorkflow(container).run({
        input: { cart_id: cart.id, options: [{ id: shippingOptionId }] },
      })
      const { result: collection } = await createPaymentCollectionForCartWorkflow(container).run({
        input: { cart_id: cart.id },
      })
      await createPaymentSessionsWorkflow(container).run({
        input: { payment_collection_id: collection.id, provider_id: "pp_system_default" },
      })
      headersOfCart.set(cart.id, storeHeadersFor(publishableKey, customer.token))
      return { cartId: cart.id, customerId: customer.customerId }
    }

    const linesOf = async (cartId: string) => {
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "cart",
        fields: ["items.id", "items.variant_id", "items.quantity", "items.adjustments.promotion_id"],
        filters: { id: cartId },
      })
      return (
        data[0] as {
          items: { id: string; variant_id: string; quantity: number; adjustments?: { promotion_id: string }[] }[]
        }
      ).items
    }

    const lineOf = async (cartId: string, variantId: string) => (await linesOf(cartId)).find((i) => i.variant_id === variantId)!

    const setAllocations = (cartId: string, rows: CartAllocationRow[]) => flashSale.replaceCartAllocations(cartId, rows)

    const complete = async (cartId: string): Promise<CompleteResult> =>
      api.post(`/store/carts/${cartId}/complete`, {}, headersOfCart.get(cartId)).then(
        ({ data }) =>
          data.type === "order"
            ? { ok: true as const, orderId: data.order.id }
            : { ok: false as const, status: 200, code: data.error?.type },
        (e: { response?: { status: number; data?: { type?: string; code?: string; message?: string } } }) => ({
          ok: false as const,
          status: e.response?.status,
          ...e.response?.data,
        })
      )

    const state = async (campaignId: string, customerId: string, cartId: string) => {
      const [config] = await flashSale.listFlashSaleConfigs({ campaign_id: campaignId })
      const [usage] = await flashSale.listFlashSaleUsages({ campaign_id: campaignId, customer_id: customerId })
      const reservations = await flashSale.listFlashSaleReservations({ cart_id: cartId })
      return {
        units_sold: config.units_sold,
        usage: usage?.units ?? 0,
        reservations: reservations.map((r) => r.units),
      }
    }

    it("(AC-37) qty 3, limit 2, allocation units 1 → order; reservation 1, usage 1, units_sold +1", async () => {
      const campaignId = await setupFlashSale({ per_customer_limit: 2 })
      const { cartId, customerId } = await createReadyCart([{ variant_id: flashVariantId, quantity: 3 }])
      const line = await lineOf(cartId, flashVariantId)
      expect(line.adjustments).toHaveLength(1)
      await setAllocations(cartId, [
        { line_item_id: line.id, variant_id: flashVariantId, campaign_id: campaignId, quantity: 3, units: 1 },
      ])

      const result = await complete(cartId)

      expect(result).toEqual({ ok: true, orderId: expect.any(String) })
      expect(await state(campaignId, customerId, cartId)).toEqual({ units_sold: 1, usage: 1, reservations: [1] })
    })

    it("no allocation → counts the full quantity 3 (FLASH_LIMIT_EXCEEDED)", async () => {
      const campaignId = await setupFlashSale({ per_customer_limit: 2 })
      const { cartId, customerId } = await createReadyCart([{ variant_id: flashVariantId, quantity: 3 }])
      await setAllocations(cartId, [])

      expect(await complete(cartId)).toEqual(conflict(FLASH_LIMIT_EXCEEDED))
      expect(await state(campaignId, customerId, cartId)).toEqual({ units_sold: 0, usage: 0, reservations: [] })
    })

    it("allocation.quantity ≠ line quantity → counts the full quantity (FLASH_LIMIT_EXCEEDED)", async () => {
      const campaignId = await setupFlashSale({ per_customer_limit: 2 })
      const { cartId, customerId } = await createReadyCart([{ variant_id: flashVariantId, quantity: 3 }])
      const line = await lineOf(cartId, flashVariantId)
      await setAllocations(cartId, [
        { line_item_id: line.id, variant_id: flashVariantId, campaign_id: campaignId, quantity: 2, units: 1 },
      ])

      expect(await complete(cartId)).toEqual(conflict(FLASH_LIMIT_EXCEEDED))
      expect(await state(campaignId, customerId, cartId)).toEqual({ units_sold: 0, usage: 0, reservations: [] })
    })

    it("an allocation of a line without the flash adjustment is not counted", async () => {
      const campaignId = await setupFlashSale({ per_customer_limit: 1 })
      const { cartId, customerId } = await createReadyCart([
        { variant_id: flashVariantId, quantity: 1 },
        { variant_id: otherVariantId, quantity: 1 },
      ])
      const flashLine = await lineOf(cartId, flashVariantId)
      const otherLine = await lineOf(cartId, otherVariantId)
      expect(otherLine.adjustments ?? []).toHaveLength(0)
      await setAllocations(cartId, [
        { line_item_id: flashLine.id, variant_id: flashVariantId, campaign_id: campaignId, quantity: 1, units: 1 },
        { line_item_id: otherLine.id, variant_id: otherVariantId, campaign_id: campaignId, quantity: 1, units: 1 },
      ])

      const result = await complete(cartId)

      expect(result).toEqual({ ok: true, orderId: expect.any(String) })
      expect(await state(campaignId, customerId, cartId)).toEqual({ units_sold: 1, usage: 1, reservations: [1] })
    })
  },
})
