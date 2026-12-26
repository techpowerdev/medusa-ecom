import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { IPromotionModuleService } from "@medusajs/framework/types"
import { createProductsWorkflow, createRegionsWorkflow } from "@medusajs/medusa/core-flows"
import { createAdminUser } from "../helpers/admin"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import {
  createGroupBuyCampaignWorkflow,
  type CreateGroupBuyCampaignInput,
} from "../../src/workflows/group-buy/campaign"
import { setGroupBuyCampaignStatusWorkflow } from "../../src/workflows/group-buy/campaign-status"
import { createGroupWorkflow } from "../../src/workflows/group-buy/create-group"
import { GROUP_PROMOTION_LOCKED_MESSAGE } from "../../src/api/admin/promotions/group-buy-lock"
import { STOREFRONT_PUBLIC_MESSAGES } from "../../src/api/admin/promotions/storefront-public"

jest.setTimeout(180 * 1000)

// CORE-N30 (spec 01 กฎข้อ 211, AC-643, ADR-056): guard metadata.storefront_public บน POST /admin/promotions(/:id)

const HOUR = 60 * 60 * 1000
type Res = { status: number; data: any }
// error ของ axios มี req/res วนกัน — jest worker serialize ไม่ได้ ห่อเหลือ status/body
const settle = (p: Promise<{ status: number; data: unknown }>): Promise<Res> =>
  p.then(
    (r) => ({ status: r.status, data: r.data }),
    (e) => {
      if (!e?.response) {
        throw new Error(`request failed without response: ${e?.message}`)
      }
      return { status: e.response.status, data: e.response.data }
    }
  )

const percentItems = { type: "percentage", target_type: "items", allocation: "across", value: 10 } as const
type PromotionInput = Parameters<IPromotionModuleService["createPromotions"]>[0] & { [k: string]: unknown }
const promo = (code: string, over: Record<string, unknown> = {}): PromotionInput =>
  ({ code, type: "standard", status: "active", is_automatic: false, application_method: percentItems, ...over }) as PromotionInput

const FLAG_ON = { metadata: { storefront_public: true } }
const FLAG_OFF = { metadata: { storefront_public: false } }

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let headers: { headers: Record<string, string> }

    // runner reset DB ก่อนทุก test — สร้าง admin ในแต่ละ test
    beforeEach(async () => {
      const admin = await createAdminUser(getContainer(), `coren30-${Date.now()}@example.com`)
      headers = { headers: admin.headers }
    })

    const createPromotion = async (code: string, over: Record<string, unknown> = {}) => {
      const [p] = await getContainer()
        .resolve<IPromotionModuleService>(Modules.PROMOTION)
        .createPromotions([promo(code, over)])
      return p.id
    }
    const createAffiliate = (code: string) =>
      getContainer()
        .resolve<AffiliateModuleService>(AFFILIATE_MODULE)
        .createAffiliates({ email: `${code}@example.com`, name: code, code, status: "active" })
    const update = (id: string, body: Record<string, unknown>) =>
      settle(api.post(`/admin/promotions/${id}`, body, headers))
    const getPromotion = async (id: string) =>
      (await settle(api.get(`/admin/promotions/${id}?fields=code,metadata`, headers))).data.promotion
    const expectRejected = (res: Res, reason: keyof typeof STOREFRONT_PUBLIC_MESSAGES) => {
      expect(res.status).toEqual(400)
      expect(res.data.type).toEqual("not_allowed")
      expect(res.data.message).toEqual(STOREFRONT_PUBLIC_MESSAGES[reason])
    }

    const createGroupBuyCampaign = async () => {
      const container = getContainer()
      const { result: products } = await createProductsWorkflow(container).run({
        input: {
          products: [
            { title: "CORE-N30 shirt", options: [{ title: "Size", values: ["S"] }], variants: [{ title: "S", options: { Size: "S" } }] },
          ],
        },
      })
      const { result } = await createGroupBuyCampaignWorkflow(container).run({
        input: {
          name: "CORE-N30",
          target_type: "orders",
          target_value: 3,
          group_mode: "pool",
          starts_at: new Date(Date.now() - HOUR).toISOString(),
          ends_at: new Date(Date.now() + 10 * HOUR).toISOString(),
          application_method: {
            type: "percentage",
            target_type: "items",
            allocation: "each",
            max_quantity: 10,
            value: 30,
            target_rules: [{ attribute: "items.product.id", operator: "in", values: [products[0].id] }],
          },
          rules: [{ attribute: "currency_code", operator: "in", values: ["thb"] }],
        } as CreateGroupBuyCampaignInput,
      })
      const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
        entity: "group_buy_campaign",
        fields: ["id", "promotion.id", "promotion.code"],
        filters: { id: result.id },
      })
      return { id: result.id, template: data[0].promotion! as { id: string; code: string } }
    }

    it("(1) percentage ปกติ → 200; GET ได้ธง true และ metadata key เดิมยังอยู่", async () => {
      const id = await createPromotion("PUBN30", { metadata: { note: "x" } })
      const res = await update(id, FLAG_ON)
      expect(res.status).toEqual(200)
      expect((await getPromotion(id)).metadata).toEqual({ note: "x", storefront_public: true })
    })

    it("(2)(3)(6)(7) customer rule / affiliate code / automatic → 400 ตามเหตุผล; ส่ง false → 200", async () => {
      const cust = await createPromotion("CUSTN30", {
        rules: [{ attribute: "customer.groups.id", operator: "in", values: ["cusgroup_x"] }],
      })
      await createAffiliate("affn30")
      const aff = await createPromotion("AFFN30")
      const auto = await createPromotion("AUTON30", { is_automatic: true })

      expectRejected(await update(cust, FLAG_ON), "customer_specific")
      expectRejected(await update(aff, FLAG_ON), "affiliate")
      expectRejected(await update(auto, FLAG_ON), "automatic")
      for (const id of [cust, aff, auto]) {
        expect((await getPromotion(id)).metadata?.storefront_public).toBeUndefined()
        expect((await update(id, FLAG_OFF)).status).toEqual(200)
        expect((await getPromotion(id)).metadata?.storefront_public).toEqual(false)
      }
    })

    it("(4)(5)(7) GBT-* ของแคมเปญ → 400 group_buy (false → 200); GB-* ของกลุ่ม → ข้อความ locked เดิม", async () => {
      const campaign = await createGroupBuyCampaign()
      expect(campaign.template.code).toMatch(/^GBT-/)
      expectRejected(await update(campaign.template.id, FLAG_ON), "group_buy")
      expect((await update(campaign.template.id, FLAG_OFF)).status).toEqual(200)

      await setGroupBuyCampaignStatusWorkflow(getContainer()).run({ input: { id: campaign.id, status: "active" } })
      const { result } = await createGroupWorkflow(getContainer()).run({ input: { campaign_id: campaign.id, kind: "pool" } })
      const { data } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "group_buy_group", fields: ["promotion.id", "promotion.code"], filters: { id: result.id } })
      const group = data[0].promotion! as { id: string; code: string }
      expect(group.code).toMatch(/^GB-/)
      const res = await update(group.id, FLAG_ON)
      expect(res.status).toEqual(400)
      expect(res.data.message).toEqual(GROUP_PROMOTION_LOCKED_MESSAGE)
    })

    it("(8) POST /admin/promotions พร้อมธง + rule customer.groups.id → 400 และไม่มี promotion ถูกสร้าง", async () => {
      const res = await settle(
        api.post(
          "/admin/promotions",
          {
            code: "NEWN30",
            type: "standard",
            status: "active",
            is_automatic: false,
            ...FLAG_ON,
            rules: [{ attribute: "customer.groups.id", operator: "in", values: ["cusgroup_x"] }],
            application_method: { ...percentItems, target_rules: [], buy_rules: [] },
          },
          headers
        )
      )
      expectRejected(res, "customer_specific")
      const { data } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "promotion", fields: ["id"], filters: { code: "NEWN30" } })
      expect(data).toHaveLength(0)
    })

    // CORE-N41 (กฎข้อ 223c, AC-686): rule context / สกุลเงินที่ไม่ใช่ของ region → 400 context_specific
    it("(11) rule region/sales channel หรือ fixed USD ในร้าน THB → 400 context_specific; fixed THB → 200", async () => {
      await createRegionsWorkflow(getContainer()).run({
        input: { regions: [{ name: "Thailand", currency_code: "thb", countries: ["th"] }] },
      })
      const fixed = (currency_code: string) => ({
        application_method: { type: "fixed", target_type: "order", allocation: "across", value: 50, currency_code },
      })
      const region = await createPromotion("REGN41", { rules: [{ attribute: "region.id", operator: "in", values: ["reg_x"] }] })
      const usd = await createPromotion("USDN41", fixed("usd"))
      const thb = await createPromotion("THBN41", fixed("thb"))

      expectRejected(await update(region, FLAG_ON), "context_specific")
      expectRejected(await update(usd, FLAG_ON), "context_specific")
      expect((await getPromotion(region)).metadata?.storefront_public).toBeUndefined()
      expect((await update(thb, FLAG_ON)).status).toEqual(200)
      expect((await getPromotion(thb)).metadata?.storefront_public).toEqual(true)

      const created = await settle(
        api.post(
          "/admin/promotions",
          {
            code: "NEWN41",
            type: "standard",
            status: "active",
            is_automatic: false,
            ...FLAG_ON,
            rules: [{ attribute: "sales_channel_id", operator: "in", values: ["sc_x"] }],
            application_method: { ...percentItems, target_rules: [], buy_rules: [] },
          },
          headers
        )
      )
      expectRejected(created, "context_specific")
    })

    // CORE-N48 (กฎข้อ 227a, c, AC-720): rules/batch ของโค้ดที่เปิดธงอยู่ผ่าน guard; attribute นอก allow-list (เช่น shipping_address.province) ก็ปฏิเสธ
    it("(12) rules/batch ของโค้ดที่เปิดธง: create region_id/customer.* → 400 และ rule ไม่ถูกเพิ่ม; item_total → 200; ไม่มีธง → 200", async () => {
      const id = await createPromotion("BATN48", FLAG_ON)
      const batch = (promotionId: string, body: Record<string, unknown>) =>
        settle(api.post(`/admin/promotions/${promotionId}/rules/batch`, body, headers))
      const rulesOf = async (promotionId: string) =>
        (await settle(api.get(`/admin/promotions/${promotionId}?fields=rules.attribute`, headers))).data.promotion.rules.map(
          (r: { attribute: string }) => r.attribute
        )

      expectRejected(
        await batch(id, { create: [{ attribute: "shipping_address.province", operator: "eq", values: ["bkk"] }] }),
        "context_specific"
      )
      expectRejected(await batch(id, { create: [{ attribute: "region_id", operator: "in", values: ["reg_x"] }] }), "context_specific")
      expectRejected(
        await batch(id, { create: [{ attribute: "customer.groups.id", operator: "in", values: ["cusgroup_x"] }] }),
        "customer_specific"
      )
      expect(await rulesOf(id)).toEqual([])

      const ok = await batch(id, { create: [{ attribute: "item_total", operator: "gte", values: ["500"] }] })
      expect(ok.status).toEqual(200)
      expect(await rulesOf(id)).toEqual(["item_total"])

      const off = await createPromotion("OFFN48")
      expect((await batch(off, { create: [{ attribute: "region.id", operator: "in", values: ["reg_x"] }] })).status).toEqual(200)
    })

    it("(9) โค้ดที่เปิดธงแล้ว แก้ code เป็นค่าที่ตรง affiliate → 400 และ code เดิมไม่เปลี่ยน", async () => {
      await createAffiliate("affn30b")
      const id = await createPromotion("PUB2N30", { metadata: { storefront_public: true } })
      expectRejected(await update(id, { code: "AFFN30B" }), "affiliate")
      expect((await getPromotion(id)).code).toEqual("PUB2N30")
    })
  },
})
