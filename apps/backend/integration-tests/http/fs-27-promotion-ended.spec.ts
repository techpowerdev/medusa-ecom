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
import FlashSaleModuleService from "../../src/modules/flash_sale/service"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(300 * 1000)

// FS-27: spec 03 กฎข้อ 32, AC-34 (a)–(d) — complete ปฏิเสธ 409 PROMOTION_ENDED เมื่อ adjustment มาจาก promotion
// ที่ไม่ active ตามนิยามของ Medusa (listActivePromotions) ณ ตอน complete (manual payment; ทางบัตร Stripe จริงอยู่ใน e2e ของ FS-28)

type Headers = { headers: Record<string, string> }
type CompleteResult =
  | { ok: true; order: { id: string; discount_total: number; total: number } }
  | { ok: false; status?: number; type?: string; code?: string; message?: string }

const HOUR = 60 * 60 * 1000
// contract ที่ client เห็น (storefront FS-28 map code นี้)
const PROMOTION_ENDED = "PROMOTION_ENDED"

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let container: MedusaContainer
    let flashSale: FlashSaleModuleService
    let publishableKey: string
    const headersOfCart = new Map<string, Headers>()
    let regionId: string
    let variantId: string
    let shippingOptionId: string
    const promotionIds: string[] = []
    let seq = 0

    beforeAll(async () => {
      container = getContainer()
      process.env.SEED_ADMIN_EMAIL = "fs27-admin@example.com"
      process.env.SEED_ADMIN_PASSWORD = "fs27-test-password"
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
      const { data: options } = await query.graph({
        entity: "shipping_option",
        fields: ["id"],
        filters: { name: "Standard" },
      })
      shippingOptionId = options[0].id
    })

    // promotion ของ test ก่อนหน้าต้องไม่ปนกับ test ถัดไป
    afterEach(async () => {
      await container
        .resolve(Modules.PROMOTION)
        .updatePromotions(promotionIds.splice(0).map((id) => ({ id, status: "inactive" as const })))
    })

    // promotion ลด 20% ของ variant (อัตโนมัติ = flash พร้อม FlashSaleConfig, ไม่อัตโนมัติ = โค้ด) ใน campaign ที่กำลัง active
    const setupPromotion = async ({ automatic, campaign = true }: { automatic: boolean; campaign?: boolean }) => {
      const promotionModule = container.resolve(Modules.PROMOTION)
      seq += 1
      const created = campaign
        ? await promotionModule.createCampaigns({
            name: `FS-27 campaign ${seq}`,
            campaign_identifier: `FS27-${seq}`,
            starts_at: new Date(Date.now() - HOUR),
            ends_at: new Date(Date.now() + HOUR),
          })
        : null
      const code = `FS27${automatic ? "FLASH" : "CODE"}${seq}`
      const [promotion] = await promotionModule.createPromotions([
        {
          code,
          type: "standard",
          status: "active",
          is_automatic: automatic,
          campaign_id: created?.id,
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
      if (automatic && created) {
        await flashSale.createFlashSaleConfigs({ campaign_id: created.id, per_customer_limit: null, total_cap: null, units_sold: 0 })
      }
      return { promotionId: promotion.id, campaignId: created?.id ?? null, code }
    }

    const endCampaign = (campaignId: string) =>
      container.resolve(Modules.PROMOTION).updateCampaigns({ id: campaignId, ends_at: new Date(Date.now() - 60 * 1000) })

    const wrap = (e: { response?: { status: number; data?: unknown } }) =>
      new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)

    const applyCodes = async (cartId: string, promo_codes: string[]) => {
      const { data } = await api
        .post(`/store/carts/${cartId}/promotions`, { promo_codes }, headersOfCart.get(cartId))
        .catch((e) => Promise.reject(wrap(e)))
      return data.cart as { total: number; discount_total: number; items: { adjustments?: { promotion_id: string }[] }[] }
    }

    // สร้าง payment session ใหม่ (การคำนวณ promotion ใหม่ทำให้ Medusa refresh payment collection)
    const pay = async (cartId: string) => {
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({ entity: "cart", fields: ["payment_collection.id"], filters: { id: cartId } })
      const existing = (data[0] as { payment_collection?: { id: string } | null }).payment_collection?.id
      const collectionId =
        existing ??
        (await createPaymentCollectionForCartWorkflow(container).run({ input: { cart_id: cartId } })).result.id
      await createPaymentSessionsWorkflow(container).run({
        input: { payment_collection_id: collectionId, provider_id: "pp_system_default" },
      })
    }

    // cart ของลูกค้าที่ล็อกอิน (เจ้าของ cart — CORE-12) + shipping + (โค้ด) + payment session → พร้อม complete
    const createReadyCart = async (code?: string) => {
      seq += 1
      const email = `fs27-${seq}@example.com`
      const customer = await registerCustomer(api, publishableKey, email, "fs27-buyer-password")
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
          items: [{ variant_id: variantId, quantity: 1 }],
        },
      })
      headersOfCart.set(cart.id, storeHeadersFor(publishableKey, customer.token))
      await addShippingMethodToCartWorkflow(container).run({
        input: { cart_id: cart.id, options: [{ id: shippingOptionId }] },
      })
      if (code) {
        await applyCodes(cart.id, [code])
      }
      await pay(cart.id)
      return cart.id
    }

    const adjustmentPromotionIds = async (cartId: string) => {
      const { data } = await api.get(`/store/carts/${cartId}?fields=*items.adjustments`, headersOfCart.get(cartId))
      return (data.cart.items as { adjustments?: { promotion_id: string }[] }[]).flatMap((i) =>
        (i.adjustments ?? []).map((a) => a.promotion_id)
      )
    }

    const complete = async (cartId: string): Promise<CompleteResult> =>
      api.post(`/store/carts/${cartId}/complete`, {}, headersOfCart.get(cartId)).then(
        ({ data }) =>
          data.type === "order"
            ? { ok: true as const, order: data.order }
            : { ok: false as const, status: 200, code: data.error?.type },
        (e: { response?: { status: number; data?: { type?: string; code?: string; message?: string } } }) => ({
          ok: false as const,
          status: e.response?.status,
          ...e.response?.data,
        })
      )

    const promotionEnded = { ok: false, status: 409, type: "conflict", code: PROMOTION_ENDED, message: expect.stringMatching(/\S/) }

    const orderOfCart = async (cartId: string) => {
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({ entity: "cart", fields: ["id", "order.id"], filters: { id: cartId } })
      return (data[0] as { order?: { id: string } | null }).order?.id ?? null
    }

    const flashState = async (campaignId: string) => {
      const [config] = await flashSale.listFlashSaleConfigs({ campaign_id: campaignId })
      const usages = await flashSale.listFlashSaleUsages({ campaign_id: campaignId })
      return { units_sold: config.units_sold, usages: usages.length }
    }

    it("(a) flash (อัตโนมัติ) ที่ campaign หมดเวลาหลังใส่ตะกร้า → 409 PROMOTION_ENDED ไม่มี order/reservation/usage", async () => {
      const { promotionId, campaignId } = await setupPromotion({ automatic: true })
      const cartId = await createReadyCart()
      expect(await adjustmentPromotionIds(cartId)).toEqual([promotionId])

      await endCampaign(campaignId!)
      const result = await complete(cartId)

      expect(result).toEqual(promotionEnded)
      expect(await orderOfCart(cartId)).toBeNull()
      expect(await flashSale.listFlashSaleReservations({ cart_id: cartId })).toHaveLength(0)
      expect(await flashState(campaignId!)).toEqual({ units_sold: 0, usages: 0 })
    })

    it("(b) โค้ด (is_automatic: false) ที่ campaign หมดเวลาหลังใส่ → 409 PROMOTION_ENDED", async () => {
      const { promotionId, campaignId, code } = await setupPromotion({ automatic: false })
      const cartId = await createReadyCart(code)
      expect(await adjustmentPromotionIds(cartId)).toEqual([promotionId])

      await endCampaign(campaignId!)

      expect(await complete(cartId)).toEqual(promotionEnded)
      expect(await orderOfCart(cartId)).toBeNull()
    })

    it("(b) promotion ถูกตั้ง status เป็น inactive หลังใส่ → 409 PROMOTION_ENDED", async () => {
      const { promotionId, code } = await setupPromotion({ automatic: false, campaign: false })
      const cartId = await createReadyCart(code)
      expect(await adjustmentPromotionIds(cartId)).toEqual([promotionId])

      await container.resolve(Modules.PROMOTION).updatePromotions([{ id: promotionId, status: "inactive" }])

      expect(await complete(cartId)).toEqual(promotionEnded)
      expect(await orderOfCart(cartId)).toBeNull()
    })

    it("(c) campaign ยังไม่หมด → ได้ order ที่มีส่วนลดตามเดิม และจอง flash ตามเดิม", async () => {
      const { campaignId } = await setupPromotion({ automatic: true })
      const cartId = await createReadyCart()

      const result = await complete(cartId)

      expect(result).toMatchObject({ ok: true })
      expect((result as { order: { discount_total: number } }).order.discount_total).toBeGreaterThan(0)
      expect(await flashState(campaignId!)).toEqual({ units_sold: 1, usages: 1 })
    })

    it("(d) หลัง 409 คำนวณ promotion ใหม่ด้วยโค้ดเดิม → adjustment ที่หมดหายไป ยอดเต็ม และ complete ได้ order ราคาเต็ม", async () => {
      const { promotionId, campaignId, code } = await setupPromotion({ automatic: false })
      const cartId = await createReadyCart(code)
      await endCampaign(campaignId!)
      expect(await complete(cartId)).toEqual(promotionEnded)

      const cart = await applyCodes(cartId, [code])

      expect(cart.items.flatMap((i) => (i.adjustments ?? []).map((a) => a.promotion_id))).not.toContain(promotionId)
      expect(cart.discount_total).toBe(0)
      await pay(cartId)
      const result = await complete(cartId)
      expect(result).toMatchObject({ ok: true })
      const order = (result as { order: { discount_total: number; total: number } }).order
      expect(order.discount_total).toBe(0)
      expect(order.total).toBe(cart.total)
    })
  },
})
