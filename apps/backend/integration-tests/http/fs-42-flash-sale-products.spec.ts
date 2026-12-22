import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import {
  createCollectionsWorkflow,
  createProductCategoriesWorkflow,
  createProductTagsWorkflow,
  createProductTypesWorkflow,
  createProductsWorkflow,
  createSalesChannelsWorkflow,
} from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { exclusiveAutomaticRule } from "../../src/lib/promotion-exclusivity"
import { FLASH_SALE_MODULE } from "../../src/modules/flash_sale"
import type FlashSaleModuleService from "../../src/modules/flash_sale/service"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(300 * 1000)

// FS-42: spec 03 กฎข้อ 47–48 — AC-216 (route + กรอง/เรียง/แบ่งหน้า/404/400/สาธารณะ), AC-217 (ตรงกับ preview ของ Medusa ทุก attribute + rule `ne`)
// ข้อมูลของแต่ละ test สร้างใน beforeEach (runner restore DB ก่อนทุก test — snapshot หลัง seed ใน beforeAll)

const DAY = 24 * 60 * 60 * 1000

type Rule = { attribute: string; operator: "in" | "eq" | "ne"; values: string[] }
type Res = { status: number; data: any }

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let container: MedusaContainer
    let storeHeaders: { headers: Record<string, string> }
    let regionId: string
    let salesChannelId: string
    let shippingProfileId: string
    let seq = 0

    beforeAll(async () => {
      container = getContainer()
      process.env.SEED_ADMIN_EMAIL = "fs42-admin@example.com"
      process.env.SEED_ADMIN_PASSWORD = "fs42-test-password"
      await seedThailand({ container, args: [] })
      // มีแค่ publishable key ไม่มี Authorization (AC-216 e)
      storeHeaders = { headers: { "x-publishable-api-key": await getPublishableKey(container) } }

      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data: regions } = await query.graph({ entity: "region", fields: ["id"] })
      regionId = regions[0].id
      const { data: channels } = await query.graph({
        entity: "sales_channel",
        fields: ["id"],
        filters: { name: "Default Sales Channel" },
      })
      salesChannelId = channels[0].id
      const { data: options } = await query.graph({ entity: "shipping_option", fields: ["shipping_profile_id"] })
      shippingProfileId = options[0].shipping_profile_id
    })

    afterEach(() => jest.restoreAllMocks())

    // อย่าปล่อย error ของ axios หลุด (circular) — คืนเฉพาะ status/body
    const get = (url: string): Promise<Res> =>
      api.get(url, storeHeaders).then(
        (r) => ({ status: r.status, data: r.data }),
        (e: { response?: { status: number; data?: unknown } }) => ({ status: e.response?.status ?? 0, data: e.response?.data })
      )

    const createProduct = async (
      opts: {
        status?: ProductStatus
        sales_channel_id?: string
        collection_id?: string
        category_ids?: string[]
        tag_ids?: string[]
        type_id?: string
      } = {}
    ) => {
      seq += 1
      const { result } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: `FS-42 product ${seq}`,
              handle: `fs42-product-${seq}`,
              status: opts.status ?? ProductStatus.PUBLISHED,
              shipping_profile_id: shippingProfileId,
              collection_id: opts.collection_id,
              category_ids: opts.category_ids,
              tag_ids: opts.tag_ids,
              type_id: opts.type_id,
              options: [{ title: "Size", values: ["M"] }],
              variants: [
                {
                  title: "M",
                  sku: `FS42-${seq}`,
                  options: { Size: "M" },
                  manage_inventory: false,
                  prices: [{ currency_code: "thb", amount: 1000 }],
                },
              ],
              sales_channels: [{ id: opts.sales_channel_id ?? salesChannelId }],
            },
          ],
        },
      })
      const product = result[0]
      return { id: product.id, variantId: product.variants[0].id }
    }

    const createCollection = async () => {
      seq += 1
      const { result } = await createCollectionsWorkflow(container).run({
        input: { collections: [{ title: `FS-42 collection ${seq}`, handle: `fs42-collection-${seq}` }] },
      })
      return result[0].id
    }

    const createPromotion = async (campaignId: string, target_rules: Rule[]) => {
      seq += 1
      const [promotion] = await container.resolve(Modules.PROMOTION).createPromotions([
        {
          code: `FS42FLASH${seq}`,
          type: "standard",
          status: "active",
          is_automatic: true,
          campaign_id: campaignId,
          rules: [exclusiveAutomaticRule()],
          application_method: {
            type: "percentage",
            target_type: "items",
            allocation: "each",
            max_quantity: 10,
            value: 20,
            target_rules,
          },
        },
      ])
      return promotion.id
    }

    const createFlashSale = async (
      target_rules: Rule[],
      { ends_at = new Date(Date.now() + DAY), withConfig = true }: { ends_at?: Date; withConfig?: boolean } = {}
    ) => {
      seq += 1
      const campaign = await container.resolve(Modules.PROMOTION).createCampaigns({
        name: `FS-42 flash ${seq}`,
        campaign_identifier: `FS42-${seq}`,
        starts_at: new Date(Date.now() - 2 * DAY),
        ends_at,
      })
      const promotionId = await createPromotion(campaign.id, target_rules)
      if (withConfig) {
        await container.resolve<FlashSaleModuleService>(FLASH_SALE_MODULE).createFlashSaleConfigs({ campaign_id: campaign.id })
      }
      return { campaignId: campaign.id, promotionId }
    }

    describe("AC-216 route GET /store/flash-sales/:campaign_id/products", () => {
      let collectionId: string
      let inC: string[] // published ใน channel ของ key ตามลำดับที่สร้าง (เก่า → ใหม่)
      let draftInC: string
      let otherChannelInC: string
      let outsideC: string
      let campaignId: string

      beforeEach(async () => {
        collectionId = await createCollection()
        const otherChannel = (
          await createSalesChannelsWorkflow(container).run({ input: { salesChannelsData: [{ name: `FS-42 other ${seq}` }] } })
        ).result[0].id
        inC = []
        for (let i = 0; i < 6; i++) {
          inC.push((await createProduct({ collection_id: collectionId })).id)
        }
        draftInC = (await createProduct({ collection_id: collectionId, status: ProductStatus.DRAFT })).id
        otherChannelInC = (await createProduct({ collection_id: collectionId, sales_channel_id: otherChannel })).id
        outsideC = (await createProduct()).id
        ;({ campaignId } = await createFlashSale([
          { attribute: "items.product.collection_id", operator: "in", values: [collectionId] },
        ]))
      })

      it("(a)(e) pages published in-channel products of the campaign newest first, publicly with only the publishable key", async () => {
        const newestFirst = [...inC].reverse()

        const page1 = await get(`/store/flash-sales/${campaignId}/products?limit=4`)
        expect(page1.status).toBe(200)
        expect(page1.data).toEqual({ product_ids: newestFirst.slice(0, 4), count: 6, limit: 4, offset: 0 })

        const page2 = await get(`/store/flash-sales/${campaignId}/products?limit=4&offset=4`)
        expect(page2.status).toBe(200)
        expect(page2.data).toEqual({ product_ids: newestFirst.slice(4), count: 6, limit: 4, offset: 4 })

        const all = [...page1.data.product_ids, ...page2.data.product_ids]
        expect(all).not.toContain(draftInC)
        expect(all).not.toContain(otherChannelInC)
        expect(all).not.toContain(outsideC)
      })

      it("defaults to limit 12 / offset 0", async () => {
        const res = await get(`/store/flash-sales/${campaignId}/products`)
        expect(res.status).toBe(200)
        expect(res.data).toEqual({ product_ids: [...inC].reverse(), count: 6, limit: 12, offset: 0 })
      })

      it("(b) unions products of every convertible promotion of the campaign without duplicates", async () => {
        await createPromotion(campaignId, [{ attribute: "items.product.id", operator: "in", values: [outsideC, inC[0]] }])

        const res = await get(`/store/flash-sales/${campaignId}/products?limit=100`)
        expect(res.status).toBe(200)
        expect(res.data.count).toBe(7)
        expect(res.data.product_ids).toHaveLength(7)
        expect(new Set(res.data.product_ids).size).toBe(7)
        expect(res.data.product_ids[0]).toBe(outsideC) // สร้างล่าสุด → ใหม่ก่อน
        expect(res.data.product_ids).toEqual(expect.arrayContaining(inC))
      })

      it("(b) ANDs two rules on the same key of one promotion ($and in query.graph — not last-rule-wins)", async () => {
        const extra = (await createProduct()).id
        await createPromotion(campaignId, [
          { attribute: "items.product.id", operator: "in", values: [outsideC] },
          { attribute: "items.product_id", operator: "in", values: [outsideC, extra] },
        ])

        const res = await get(`/store/flash-sales/${campaignId}/products?limit=100`)
        expect(res.status).toBe(200)
        expect(res.data.count).toBe(7)
        expect(res.data.product_ids).toContain(outsideC)
        expect(res.data.product_ids).not.toContain(extra)
      })

      it("(c) still answers 200 with the same products when the campaign is sold out", async () => {
        const flashSale: FlashSaleModuleService = container.resolve(FLASH_SALE_MODULE)
        const [config] = await flashSale.listFlashSaleConfigs({ campaign_id: campaignId }, { select: ["id"] })
        await flashSale.updateFlashSaleConfigs({ id: config.id, total_cap: 1, units_sold: 1 })

        const sold = await get(`/store/flash-sales/${campaignId}/products?limit=4`)
        expect(sold.status).toBe(200)
        expect(sold.data).toEqual({ product_ids: [...inC].reverse().slice(0, 4), count: 6, limit: 4, offset: 0 })
        const active = await get("/store/flash-sales/active")
        expect(active.data.flash_sales.find((f: { id: string }) => f.id === campaignId)?.sold_out).toBe(true)
      })

      it("(d) 404 not_found for unknown, ended and config-less campaigns; 400 for out-of-range limit/offset", async () => {
        const ended = await createFlashSale(
          [{ attribute: "items.product.collection_id", operator: "in", values: [collectionId] }],
          { ends_at: new Date(Date.now() - DAY) }
        )
        const noConfig = await createFlashSale(
          [{ attribute: "items.product.collection_id", operator: "in", values: [collectionId] }],
          { withConfig: false }
        )
        for (const id of ["procamp_does_not_exist", ended.campaignId, noConfig.campaignId]) {
          const res = await get(`/store/flash-sales/${id}/products`)
          expect({ id, status: res.status, type: res.data?.type }).toEqual({ id, status: 404, type: "not_found" })
        }
        for (const q of ["limit=0", "limit=101", "offset=-1", "limit=abc"]) {
          const res = await get(`/store/flash-sales/${campaignId}/products?${q}`)
          expect({ q, status: res.status }).toEqual({ q, status: 400 })
        }
      })
    })

    describe("AC-217 product_ids match Medusa's flash preview for every attribute", () => {
      let x: { id: string; variantId: string }
      let y: { id: string; variantId: string }
      const valueOf: Record<string, () => string> = {}

      beforeEach(async () => {
        seq += 1
        const collectionId = await createCollection()
        const categoryId = (
          await createProductCategoriesWorkflow(container).run({
            input: { product_categories: [{ name: `FS-42 cat ${seq}`, handle: `fs42-cat-${seq}`, is_active: true }] },
          })
        ).result[0].id
        const tagId = (await createProductTagsWorkflow(container).run({ input: { product_tags: [{ value: `fs42-tag-${seq}` }] } }))
          .result[0].id
        const typeId = (
          await createProductTypesWorkflow(container).run({ input: { product_types: [{ value: `fs42-type-${seq}` }] } })
        ).result[0].id
        x = await createProduct({ collection_id: collectionId, category_ids: [categoryId], tag_ids: [tagId], type_id: typeId })
        y = await createProduct()
        Object.assign(valueOf, {
          "items.product.id": () => x.id,
          "items.product_id": () => x.id,
          "items.variant_id": () => x.variantId,
          "items.product.collection_id": () => collectionId,
          "items.product.categories.id": () => categoryId,
          "items.product.tags.id": () => tagId,
          "items.product.type_id": () => typeId,
        })
      })

      it.each([
        "items.product.id",
        "items.product_id",
        "items.variant_id",
        "items.product.collection_id",
        "items.product.categories.id",
        "items.product.tags.id",
        "items.product.type_id",
      ])("%s: X in product_ids ⇔ preview gives a flash price for X; Y in neither", async (attribute) => {
        const { campaignId } = await createFlashSale([{ attribute, operator: "in", values: [valueOf[attribute]()] }])

        const products = await get(`/store/flash-sales/${campaignId}/products?limit=100`)
        expect(products.status).toBe(200)
        expect(products.data.product_ids).toContain(x.id)
        expect(products.data.product_ids).not.toContain(y.id)

        const preview = await get(
          `/store/flash-sales/active?region_id=${regionId}&variant_ids=${x.variantId}&variant_ids=${y.variantId}`
        )
        expect(preview.status).toBe(200)
        const byVariant = new Map(
          (preview.data.variants as { variant_id: string; flash_price: number | null; campaign_id: string | null }[]).map(
            (v) => [v.variant_id, v]
          )
        )
        expect(byVariant.get(x.variantId)).toEqual(
          expect.objectContaining({ flash_price: expect.any(Number), campaign_id: campaignId })
        )
        expect(byVariant.get(y.variantId)).toEqual(expect.objectContaining({ flash_price: null, campaign_id: null }))
      })

      it("a promotion with an `ne` rule is not convertible: 200 empty list + one logger.warn with the promotion id", async () => {
        const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
        const warn = jest.spyOn(logger, "warn")
        const { campaignId, promotionId } = await createFlashSale([
          { attribute: "items.product.collection_id", operator: "ne", values: [valueOf["items.product.collection_id"]()] },
        ])

        const res = await get(`/store/flash-sales/${campaignId}/products`)
        expect(res.status).toBe(200)
        expect(res.data).toEqual({ product_ids: [], count: 0, limit: 12, offset: 0 })
        const calls = warn.mock.calls.filter((c) => String(c[0]).includes(promotionId))
        expect(calls).toHaveLength(1)
      })
    })
  },
})
