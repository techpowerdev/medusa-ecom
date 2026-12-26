import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"
import { PROMOTION_NOT_COMBINABLE, exclusiveAutomaticRule } from "../../src/lib/promotion-exclusivity"
import { exclusivityDryRun } from "../../src/workflows/hooks/promotion-exclusivity"
import { FLASH_SALE_MODULE } from "../../src/modules/flash_sale"
import FlashSaleModuleService from "../../src/modules/flash_sale/service"

jest.setTimeout(300 * 1000)

// CORE-N39 (spec 01 กฎ 221, ADR-009 ภาคผนวก CORE-N39 — ทาง ข ของ Q-CORE-N38):
// โค้ด manual ที่ active แต่ Medusa ไม่ใส่ (ไม่ผ่าน rule ยอดขั้นต่ำ / currency / limit / งบ campaign / ไม่มี target) ต้องไม่ทำให้แฟลชหลุด
// — hook dry run `computeActions` ด้วย context "true" แล้วนับเฉพาะโค้ด manual ที่ได้ action เพิ่มส่วนลด

type Headers = { headers: Record<string, string> }
type Cart = {
  id: string
  item_total: number
  promotions: { code: string }[]
  items: { adjustments?: { code: string }[] }[]
}

const HOUR = 60 * 60 * 1000
const FLASH = "N39FLASH"
const MIN_TOTAL = "N39MINTOTAL"
const CURRENCY = "N39USD"
const LIMIT = "N39LIMIT"
const BUDGET = "N39BUDGET"
const SHIPPING = "N39SHIP"
const INACTIVE = "N39INACTIVE"
const VALID = "N39VALID"
const GB_CODE = "GB-N39"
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
      process.env.SEED_ADMIN_EMAIL = "coren39-admin@example.com"
      process.env.SEED_ADMIN_PASSWORD = "coren39-test-password"
      await seedThailand({ container, args: [] })
      const publishableKey = await getPublishableKey(container)
      const customer = await registerCustomer(api, publishableKey, "coren39-buyer@example.com", "coren39-buyer-password")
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
      const campaign = (identifier: string, extra: Record<string, unknown> = {}) =>
        promotionModule.createCampaigns({
          name: identifier,
          campaign_identifier: identifier,
          starts_at: new Date(Date.now() - HOUR),
          ends_at: new Date(Date.now() + HOUR),
          ...extra,
        })

      // แฟลชจริง: campaign active + FlashSaleConfig + exclusivity rule (แบบ FS-5)
      const flashCampaign = await campaign("N39-FLASH")
      await flashSale.createFlashSaleConfigs({
        campaign_id: flashCampaign.id,
        per_customer_limit: null,
        total_cap: null,
        units_sold: 0,
      })
      const spentBudget = await campaign("N39-BUDGET", { budget: { type: "usage", limit: 1, used: 1 } })

      const percentOrder = { type: "percentage" as const, target_type: "order" as const, allocation: "across" as const, value: 10 }
      const manual = (code: string, extra: Record<string, unknown> = {}) => ({
        code,
        type: "standard" as const,
        status: "active" as const,
        is_automatic: false,
        application_method: percentOrder,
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
        // ยอดไม่ถึงขั้นต่ำ (rule ของ promotion — ไม่ผ่าน areRulesValidForContext)
        manual(MIN_TOTAL, { rules: [{ attribute: "item_total", operator: "gte", values: ["100000000"] }] }),
        // currency ไม่ตรงกับ cart (THB)
        manual(CURRENCY, { application_method: { type: "fixed", target_type: "order", allocation: "across", value: 50, currency_code: "usd" } }),
        // ใช้ครบ limit → PROMOTION_LIMIT_EXCEEDED
        manual(LIMIT, { limit: 1, used: 1 }),
        // งบ campaign หมด → CAMPAIGN_BUDGET_EXCEEDED
        manual(BUDGET, { campaign_id: spentBudget.id }),
        // ส่งฟรีแต่ cart ยังไม่มี shipping method → ไม่มี target ให้ลด
        manual(SHIPPING, {
          application_method: { type: "percentage", target_type: "shipping_methods", allocation: "across", value: 100 },
        }),
        manual(INACTIVE, { status: "inactive" }),
        manual(VALID),
        manual(GB_CODE),
      ])
    })

    afterEach(() => jest.restoreAllMocks())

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

    it.each([
      ["ยอดไม่ถึงขั้นต่ำ (rule)", MIN_TOTAL],
      ["currency ไม่ตรงกับ cart", CURRENCY],
      ["ใช้ครบ limit", LIMIT],
      ["งบ campaign หมด", BUDGET],
      ["ส่งฟรีแต่ยังไม่มี shipping method", SHIPPING],
    ])("โค้ด active ที่ %s → 200, โค้ดไม่อยู่ใน promotions และแฟลชคงอยู่ (item_total เท่าเดิม)", async (_label, code) => {
      const cart = await createFlashCart()
      expect(adjustmentCodes(cart)).toEqual([FLASH])

      const res = await applyCodes(cart.id, [code])
      expect(res.status).toEqual(200)
      expect(res.cart.promotions.map((p) => p.code)).not.toContain(code)

      const after = await getCart(cart.id)
      expect(promoCodes(after)).toEqual([FLASH])
      expect(adjustmentCodes(after)).toEqual([FLASH])
      expect(after.item_total).toEqual(cart.item_total)
    })

    it("โค้ดที่ใช้ได้จริงยังชนะแฟลช (ADR-009) — แฟลชหลุด", async () => {
      const cart = await createFlashCart()
      await applyCodes(cart.id, [VALID])

      const after = await getCart(cart.id)
      expect(promoCodes(after)).toEqual([VALID])
      expect(adjustmentCodes(after)).toEqual([VALID])
    })

    it("โค้ดใช้ได้ + โค้ดที่ไม่ผ่าน rule ในคำขอเดียว → โค้ดที่ใช้ได้ชนะ แฟลชหลุด", async () => {
      const cart = await createFlashCart()
      await applyCodes(cart.id, [MIN_TOTAL, VALID])

      const after = await getCart(cart.id)
      expect(promoCodes(after)).toEqual([VALID])
      expect(adjustmentCodes(after)).toEqual([VALID])
    })

    it("GB-* ที่ active ยังชนะแฟลช และ GB-* + โค้ดที่ active ยัง 409 (ไม่เปลี่ยน)", async () => {
      const cart = await createFlashCart()
      await applyCodes(cart.id, [GB_CODE])
      expect(promoCodes(await getCart(cart.id))).toEqual([GB_CODE])

      const res = await failure(api.post(`/store/carts/${cart.id}/promotions`, { promo_codes: [VALID] }, headers))
      expect(res).toEqual({
        status: 409,
        data: { type: "conflict", code: PROMOTION_NOT_COMBINABLE, message: expect.stringMatching(/\S/) },
      })
      expect(promoCodes(await getCart(cart.id))).toEqual([GB_CODE])
    })

    it("performance: dry run 1 ครั้งเฉพาะ call ที่มีโค้ด manual active — ไม่มีโค้ด/โค้ดไม่ active ไม่ dry run", async () => {
      const dryRun = jest.spyOn(exclusivityDryRun, "computeActions")
      const cart = await createFlashCart()
      expect(dryRun).not.toHaveBeenCalled()

      await applyCodes(cart.id, [INACTIVE])
      expect(dryRun).not.toHaveBeenCalled()

      await applyCodes(cart.id, [MIN_TOTAL])
      expect(dryRun).toHaveBeenCalledTimes(1)

      await applyCodes(cart.id, [VALID])
      expect(dryRun).toHaveBeenCalledTimes(2)
    })
  },
})
