import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"
import { PROMOTION_NOT_COMBINABLE, exclusiveAutomaticRule } from "../../src/lib/promotion-exclusivity"
import { FLASH_SALE_MODULE } from "../../src/modules/flash_sale"
import FlashSaleModuleService from "../../src/modules/flash_sale/service"

jest.setTimeout(300 * 1000)

// CORE-N38 (spec 01 follow-up r76b, ADR-009 ภาคผนวก 2026-12-26 Q-CORE-N38 = ก):
// โค้ดที่ Medusa ไม่ใช้ (status draft/inactive, campaign ยังไม่เริ่ม/หมดเวลา) ต้องไม่ทำให้แฟลช (exclusive automatic) หลุด
// โค้ดที่ active ยังชนะแฟลชเหมือนเดิม และ GB-* ยังห้ามซ้อนกับโค้ดที่ active

type Headers = { headers: Record<string, string> }
type Cart = {
  id: string
  item_total: number
  promotions: { code: string }[]
  items: { adjustments?: { code: string }[] }[]
}

const HOUR = 60 * 60 * 1000
const FLASH = "N38FLASH"
const DRAFT = "N38DRAFT"
const INACTIVE = "N38INACTIVE"
const EXPIRED = "N38EXPIRED"
const NOT_STARTED = "N38NOTSTARTED"
const VALID = "N38VALID"
const GB_CODE = "GB-N38"
const CART_FIELDS = "id,item_total,*promotions,*items,*items.adjustments"

const promoCodes = (cart: Cart) => cart.promotions.map((p) => p.code).sort()
const adjustmentCodes = (cart: Cart) =>
  [...new Set(cart.items.flatMap((i) => (i.adjustments ?? []).map((a) => a.code)))].sort()

const wrap = (e: { response?: { status: number; data?: unknown } }) =>
  new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let container: MedusaContainer
    let headers: Headers
    let regionId: string
    let flashVariantId: string

    beforeAll(async () => {
      container = getContainer()
      process.env.SEED_ADMIN_EMAIL = "coren38-admin@example.com"
      process.env.SEED_ADMIN_PASSWORD = "coren38-test-password"
      await seedThailand({ container, args: [] })
      const publishableKey = await getPublishableKey(container)
      const customer = await registerCustomer(api, publishableKey, "coren38-buyer@example.com", "coren38-buyer-password")
      headers = storeHeadersFor(publishableKey, customer.token)

      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data: regions } = await query.graph({ entity: "region", fields: ["id"] })
      regionId = regions[0].id
      const { data: products } = await query.graph({
        entity: "product",
        fields: ["variants.id", "variants.title"],
        filters: { handle: "t-shirt" },
      })
      flashVariantId = products[0].variants.find((v) => v.title === "S")!.id

      const promotionModule = container.resolve(Modules.PROMOTION)
      const flashSale: FlashSaleModuleService = container.resolve(FLASH_SALE_MODULE)
      const campaign = (identifier: string, starts: number, ends: number) =>
        promotionModule.createCampaigns({
          name: identifier,
          campaign_identifier: identifier,
          starts_at: new Date(Date.now() + starts),
          ends_at: new Date(Date.now() + ends),
        })

      // แฟลชจริง: campaign active + FlashSaleConfig + exclusivity rule (แบบ FS-5)
      const flashCampaign = await campaign("N38-FLASH", -HOUR, HOUR)
      await flashSale.createFlashSaleConfigs({
        campaign_id: flashCampaign.id,
        per_customer_limit: null,
        total_cap: null,
        units_sold: 0,
      })
      const expired = await campaign("N38-EXPIRED", -2 * HOUR, -HOUR)
      const notStarted = await campaign("N38-NOTSTARTED", HOUR, 2 * HOUR)

      const orderCode = (code: string, extra: Record<string, unknown> = {}) => ({
        code,
        type: "standard" as const,
        status: "active" as const,
        is_automatic: false,
        application_method: { type: "percentage" as const, target_type: "order" as const, allocation: "across" as const, value: 10 },
        ...extra,
      })
      await promotionModule.createPromotions([
        {
          code: FLASH,
          type: "standard",
          status: "active",
          is_automatic: true,
          campaign_id: flashCampaign.id,
          rules: [exclusiveAutomaticRule()],
          application_method: {
            type: "percentage",
            target_type: "items",
            allocation: "each",
            max_quantity: 10,
            value: 20,
            target_rules: [{ attribute: "items.variant_id", operator: "in", values: [flashVariantId] }],
          },
        },
        orderCode(DRAFT, { status: "draft" }),
        orderCode(INACTIVE, { status: "inactive" }),
        orderCode(EXPIRED, { campaign_id: expired.id }),
        orderCode(NOT_STARTED, { campaign_id: notStarted.id }),
        orderCode(VALID),
        orderCode(GB_CODE),
      ])
    })

    const getCart = async (id: string): Promise<Cart> => {
      const { data } = await api
        .get(`/store/carts/${id}?fields=${CART_FIELDS}`, headers)
        .catch((e) => Promise.reject(wrap(e)))
      return data.cart
    }

    const createFlashCart = async (): Promise<Cart> => {
      const { data } = await api
        .post("/store/carts", { region_id: regionId, items: [{ variant_id: flashVariantId, quantity: 1 }] }, headers)
        .catch((e) => Promise.reject(wrap(e)))
      return getCart(data.cart.id)
    }

    const applyCodes = async (id: string, promo_codes: string[]) => {
      const res = await api
        .post(`/store/carts/${id}/promotions`, { promo_codes }, headers)
        .catch((e) => Promise.reject(wrap(e)))
      return { status: res.status, cart: res.data.cart as { promotions: { code: string }[] } }
    }

    const failure = (request: Promise<unknown>) =>
      request.then(
        () => ({ status: 200, data: undefined }),
        (e: { response?: { status: number; data: unknown } }) => ({ status: e.response?.status, data: e.response?.data })
      )

    it("control: ตะกร้าที่ไม่มีโค้ดได้แฟลช", async () => {
      const cart = await createFlashCart()
      expect(promoCodes(cart)).toEqual([FLASH])
      expect(adjustmentCodes(cart)).toEqual([FLASH])
    })

    it.each([
      ["status draft", DRAFT],
      ["status inactive", INACTIVE],
      ["campaign หมดเวลา", EXPIRED],
      ["campaign ยังไม่เริ่ม", NOT_STARTED],
    ])("โค้ด %s → 200, โค้ดไม่อยู่ใน promotions และแฟลชคงอยู่ (item_total เท่าเดิม)", async (_label, code) => {
      const cart = await createFlashCart()
      expect(adjustmentCodes(cart)).toEqual([FLASH])

      const res = await applyCodes(cart.id, [code])
      expect(res.status).toEqual(200)
      // storefront map เป็น PROMOTION_NOT_APPLICABLE เมื่อโค้ดไม่อยู่ใน cart.promotions ของ response
      expect(res.cart.promotions.map((p) => p.code)).not.toContain(code)

      const after = await getCart(cart.id)
      expect(promoCodes(after)).toEqual([FLASH])
      expect(adjustmentCodes(after)).toEqual([FLASH])
      expect(after.item_total).toEqual(cart.item_total)
    })

    it("โค้ดที่ active ยังชนะแฟลช (ADR-009) — แฟลชหลุด", async () => {
      const cart = await createFlashCart()
      const res = await applyCodes(cart.id, [VALID])
      expect(res.status).toEqual(200)

      const after = await getCart(cart.id)
      expect(promoCodes(after)).toEqual([VALID])
      expect(adjustmentCodes(after)).toEqual([VALID])
    })

    it("GB-* ที่ active ยังชนะแฟลชเหมือนเดิม", async () => {
      const cart = await createFlashCart()
      await applyCodes(cart.id, [GB_CODE])

      const after = await getCart(cart.id)
      expect(promoCodes(after)).toEqual([GB_CODE])
      expect(adjustmentCodes(after)).toEqual([GB_CODE])
    })

    it("GB-* + โค้ดที่ active ยังถูกปฏิเสธ 409 PROMOTION_NOT_COMBINABLE", async () => {
      const cart = await createFlashCart()
      await applyCodes(cart.id, [GB_CODE])

      const res = await failure(api.post(`/store/carts/${cart.id}/promotions`, { promo_codes: [VALID] }, headers))
      expect(res).toEqual({
        status: 409,
        data: { type: "conflict", code: PROMOTION_NOT_COMBINABLE, message: expect.stringMatching(/\S/) },
      })
      expect(promoCodes(await getCart(cart.id))).toEqual([GB_CODE])
    })

    it("GB-* + โค้ดที่ไม่ active → ไม่นับเป็นการซ้อน: 200 และ GB-* คงอยู่", async () => {
      const cart = await createFlashCart()
      await applyCodes(cart.id, [GB_CODE])

      const res = await applyCodes(cart.id, [DRAFT])
      expect(res.status).toEqual(200)

      const after = await getCart(cart.id)
      expect(promoCodes(after)).toEqual([GB_CODE])
      expect(adjustmentCodes(after)).toEqual([GB_CODE])
    })
  },
})
