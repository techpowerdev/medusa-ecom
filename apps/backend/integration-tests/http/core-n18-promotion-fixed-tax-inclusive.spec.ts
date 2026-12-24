import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createProductsWorkflow, createPromotionsWorkflow } from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import promotionFixedTaxInclusive from "../../src/migration-scripts/promotion-fixed-tax-inclusive"
import { GROUP_PROMOTION_LOCKED_MESSAGE } from "../../src/api/admin/promotions/group-buy-lock"
import { setGroupBuyCampaignStatusWorkflow } from "../../src/workflows/group-buy/campaign-status"
import { createGroupWorkflow } from "../../src/workflows/group-buy/create-group"
import { createAdminUser } from "../helpers/admin"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"

jest.setTimeout(180 * 1000)

// CORE-N18 (spec 01 กฎข้อ 198, AC-566–567, ADR-011 ภาคผนวก r73): promotion fixed (items/order/buy-get) ของสกุลที่รวมภาษี (THB ของ seed)
// ที่สร้าง/แก้ผ่าน route ของ Medusa บันทึก is_tax_inclusive: true เสมอ + migration script แก้ของเดิม (ยกเว้น GB-*)
// fixture เดียวกับ core-64-promotion-tax-inclusive.spec.ts: สินค้า ฿1,070 qty 1
const SHIPPING_ADDRESS = {
  first_name: "Somchai",
  last_name: "Jaidee",
  address_1: "1 Sukhumvit Rd",
  city: "Bangkok",
  postal_code: "10110",
  country_code: "th",
}
const HOUR = 60 * 60 * 1000

type Method = {
  type: "fixed" | "percentage"
  target_type: "items" | "order"
  allocation: "each" | "across"
  value: number
}
const FIXED_ITEMS: Method = { type: "fixed", target_type: "items", allocation: "each", value: 100 }
const FIXED_ORDER: Method = { type: "fixed", target_type: "order", allocation: "across", value: 100 }
const PERCENT_ITEMS: Method = { type: "percentage", target_type: "items", allocation: "each", value: 10 }

// รูป body ของฟอร์มสร้าง (core-64) — is_tax_inclusive: undefined = ไม่ส่ง key
const promotionBody = (code: string, method: Method, is_tax_inclusive?: boolean) => ({
  code,
  type: "standard",
  status: "active",
  is_automatic: false,
  rules: [],
  ...(is_tax_inclusive === undefined ? {} : { is_tax_inclusive }),
  application_method: {
    ...method,
    currency_code: "thb",
    max_quantity: method.allocation === "each" ? 1 : null,
    target_rules: [],
    buy_rules: [],
  },
})

// รูป body ของฟอร์มแก้ของ dashboard 2.23.1 (`promotion-edit-details-*.mjs:104-112`) — ไม่มี currency_code/target_type
const editFormBody = (code: string, status = "active") => ({
  code,
  status,
  is_automatic: false,
  is_tax_inclusive: false,
  application_method: { value: 100, type: "fixed", allocation: "each", max_quantity: 1 },
})

// error ของ axios มี req/res วนกัน — jest worker serialize ไม่ได้ ห่อเหลือ status/body
const plain = (what: string) => (e: { response?: { status?: number; data?: unknown } }) => {
  throw new Error(`${what}: ${e.response?.status} ${JSON.stringify(e.response?.data)}`)
}
type Res = { status: number; data: any }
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

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let pk: string
    let regionId: string
    let productId: string
    let variantId: string
    let adminHeaders: { headers: Record<string, string> }

    beforeAll(async () => {
      await seedThailand({ container: getContainer(), args: [] })
    })

    // runner reset DB ก่อนทุก test — สร้าง admin, สินค้า ฿1,070 ใหม่ในแต่ละ test
    beforeEach(async () => {
      const container = getContainer()
      pk = await getPublishableKey(container)
      const admin = await createAdminUser(container, `coren18-${Date.now()}@example.com`)
      adminHeaders = { headers: admin.headers }

      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data: regions } = await query.graph({ entity: "region", fields: ["id"] })
      regionId = regions[0].id
      const { data: channels } = await query.graph({ entity: "sales_channel", fields: ["id"] })
      const { result } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: "CORE-N18 Tee 1070",
              handle: `core-n18-tee-1070-${Date.now()}`,
              status: "published",
              options: [{ title: "Size", values: ["One"] }],
              variants: [
                {
                  title: "One",
                  manage_inventory: false,
                  options: { Size: "One" },
                  prices: [{ currency_code: "thb", amount: 1070 }],
                },
              ],
              sales_channels: channels.map((c) => ({ id: c.id })),
            },
          ],
        },
      })
      productId = result[0].id
      variantId = result[0].variants![0].id
    })

    const graphPromotion = async (id: string) => {
      const { data } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "promotion", fields: ["id", "is_tax_inclusive"], filters: { id } })
      return data[0] as { id: string; is_tax_inclusive: boolean }
    }

    const fetchedTaxInclusive = async (id: string) => {
      const { data } = await api.get(`/admin/promotions/${id}`, adminHeaders).catch(plain("get promotion"))
      // ค่าจาก DB ตรงกับที่ route ตอบ (handler ของ Medusa อ่าน req.validatedBody)
      expect((await graphPromotion(id)).is_tax_inclusive).toBe(data.promotion.is_tax_inclusive)
      return data.promotion.is_tax_inclusive as boolean
    }

    /** ใช้โค้ดกับ cart ใหม่ของลูกค้าเจ้าของ cart คืน discount_total */
    const discountOf = async (code: string) => {
      const email = `coren18+${Date.now()}${Math.random()}@example.com`
      const { token } = await registerCustomer(api, pk, email, "coren18-password").catch(plain("register"))
      const store = storeHeadersFor(pk, token)
      const { data: before } = await api
        .post(
          "/store/carts",
          { region_id: regionId, shipping_address: SHIPPING_ADDRESS, items: [{ variant_id: variantId, quantity: 1 }] },
          store
        )
        .catch(plain("create cart"))
      const { data: after } = await api
        .post(`/store/carts/${before.cart.id}/promotions`, { promo_codes: [code] }, store)
        .catch(plain("apply promotion"))
      expect(after.cart.promotions.map((p: { code: string }) => p.code)).toEqual([code])
      return Number(after.cart.discount_total)
    }

    const createViaRoute = async (method: Method, is_tax_inclusive?: boolean) => {
      const code = `CN18-${method.type}-${method.target_type}-${String(is_tax_inclusive)}`.toUpperCase()
      const { data } = await api
        .post("/admin/promotions", promotionBody(code, method, is_tax_inclusive), adminHeaders)
        .catch(plain("create promotion"))
      return { id: data.promotion.id as string, code }
    }

    /** promotion fixed ที่เป็น false แบบของเดิม — สร้างด้วย workflow ตรง (ไม่ผ่าน route) */
    const createLegacyFixed = async (code: string) => {
      const { result } = await createPromotionsWorkflow(getContainer()).run({
        input: {
          promotionsData: [
            {
              code,
              type: "standard",
              status: "active",
              is_automatic: false,
              is_tax_inclusive: false,
              application_method: { ...FIXED_ITEMS, max_quantity: 1, currency_code: "thb" },
            },
          ],
        },
      })
      return result[0].id
    }

    const createCampaignViaApi = async () => {
      const { data } = await api
        .post(
          "/admin/group-buy/campaigns",
          {
            name: "CORE-N18 GB",
            target_type: "orders",
            target_value: 3,
            group_mode: "pool",
            starts_at: new Date(Date.now() - HOUR).toISOString(),
            ends_at: new Date(Date.now() + 10 * HOUR).toISOString(),
            is_tax_inclusive: false,
            application_method: {
              type: "fixed",
              target_type: "items",
              allocation: "each",
              max_quantity: 1,
              value: 100,
              currency_code: "thb",
              target_rules: [{ attribute: "items.product.id", operator: "in", values: [productId] }],
            },
          },
          adminHeaders
        )
        .catch(plain("create campaign"))
      const { data: graph } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "group_buy_campaign", fields: ["id", "promotion.id"], filters: { id: data.campaign.id } })
      return { id: data.campaign.id as string, templateId: graph[0].promotion!.id as string }
    }

    /** โค้ดกลุ่ม GB-* ที่ผูก group_buy_group (คัดลอก is_tax_inclusive: false ของต้นแบบ) */
    const createGroupPromotion = async () => {
      const container = getContainer()
      const campaign = await createCampaignViaApi()
      await setGroupBuyCampaignStatusWorkflow(container).run({ input: { id: campaign.id, status: "active" } })
      const { result } = await createGroupWorkflow(container).run({ input: { campaign_id: campaign.id, kind: "pool" } })
      const { data } = await container
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "group_buy_group", fields: ["id", "promotion.id", "promotion.code"], filters: { id: result.id } })
      return data[0].promotion! as { id: string; code: string }
    }

    describe("AC-566: route ของ Medusa บันทึก fixed ของ THB เป็น is_tax_inclusive: true (กฎข้อ 198 a/b)", () => {
      it("(1) สร้าง fixed items/each ฿100 ที่ส่ง false → true และ discount_total = 100", async () => {
        const p = await createViaRoute(FIXED_ITEMS, false)
        expect(await fetchedTaxInclusive(p.id)).toBe(true)
        expect(await discountOf(p.code)).toBeCloseTo(100, 2)
      })

      it("(2) สร้าง fixed items/each ฿100 ที่ไม่ส่ง key → true และ discount_total = 100", async () => {
        const p = await createViaRoute(FIXED_ITEMS)
        expect(await fetchedTaxInclusive(p.id)).toBe(true)
        expect(await discountOf(p.code)).toBeCloseTo(100, 2)
      })

      it("(3) สร้าง fixed order/across ฿100 ที่ส่ง false → true และ discount_total = 100", async () => {
        const p = await createViaRoute(FIXED_ORDER, false)
        expect(await fetchedTaxInclusive(p.id)).toBe(true)
        expect(await discountOf(p.code)).toBeCloseTo(100, 2)
      })

      it("(4) percentage 10% ไม่ถูกแตะ: false คง false, true คง true — discount 107 เท่ากัน", async () => {
        const off = await createViaRoute(PERCENT_ITEMS, false)
        expect(await fetchedTaxInclusive(off.id)).toBe(false)
        expect(await discountOf(off.code)).toBeCloseTo(107, 2)
        const on = await createViaRoute(PERCENT_ITEMS, true)
        expect(await fetchedTaxInclusive(on.id)).toBe(true)
        expect(await discountOf(on.code)).toBeCloseTo(107, 2)
      })

      it("(5) fixed เดิมที่เป็น false → แก้ { is_tax_inclusive: false, code } → true", async () => {
        const id = await createLegacyFixed("CN18-LEGACY-5")
        expect((await graphPromotion(id)).is_tax_inclusive).toBe(false)
        await api
          .post(`/admin/promotions/${id}`, { is_tax_inclusive: false, code: "CN18-LEGACY-5" }, adminHeaders)
          .catch(plain("update promotion"))
        expect(await fetchedTaxInclusive(id)).toBe(true)
      })

      it("(5b) body รูปฟอร์มแก้ของ dashboard (ไม่มี currency_code/target_type) → true และ discount 100", async () => {
        const id = await createLegacyFixed("CN18-LEGACY-5B")
        await api
          .post(`/admin/promotions/${id}`, editFormBody("CN18-LEGACY-5B"), adminHeaders)
          .catch(plain("update promotion"))
        expect(await fetchedTaxInclusive(id)).toBe(true)
        expect(await discountOf("CN18-LEGACY-5B")).toBeCloseTo(100, 2)
      })

      it("(5c) buy-get ที่ application_method.type = fixed สร้างผ่าน route ส่ง false → true", async () => {
        const productRule = [{ attribute: "items.product.id", operator: "in", values: [productId] }]
        const { data } = await api
          .post(
            "/admin/promotions",
            {
              code: "CN18-BUYGET",
              type: "buyget",
              status: "active",
              is_automatic: false,
              is_tax_inclusive: false,
              rules: [],
              application_method: {
                type: "fixed",
                target_type: "items",
                allocation: "each",
                value: 100,
                max_quantity: 1,
                apply_to_quantity: 1,
                buy_rules_min_quantity: 1,
                currency_code: "thb",
                target_rules: productRule,
                buy_rules: productRule,
              },
            },
            adminHeaders
          )
          .catch(plain("create buyget"))
        expect(await fetchedTaxInclusive(data.promotion.id)).toBe(true)
      })

      it("(6) GB-* ที่ผูกกลุ่ม → error locked เดิม (กฎข้อ 48 spec 04) และค่าไม่เปลี่ยน", async () => {
        const promo = await createGroupPromotion()
        const res = await settle(api.post(`/admin/promotions/${promo.id}`, editFormBody(promo.code), adminHeaders))
        expect(res.status).toEqual(400)
        expect(res.data.type).toEqual("not_allowed")
        expect(res.data.message).toEqual(GROUP_PROMOTION_LOCKED_MESSAGE)
        expect((await graphPromotion(promo.id)).is_tax_inclusive).toBe(false)
      })

      it("(7) GBT-* จาก API group buy ที่ false คง false; แก้ผ่าน route แบบ (5b) → true", async () => {
        const campaign = await createCampaignViaApi()
        expect((await graphPromotion(campaign.templateId)).is_tax_inclusive).toBe(false)
        const { data } = await api.get(`/admin/promotions/${campaign.templateId}`, adminHeaders).catch(plain("get"))
        // ต้นแบบคง draft — guardTemplateStatus ปฏิเสธ active (กฎข้อ 56 spec 04)
        await api
          .post(`/admin/promotions/${campaign.templateId}`, editFormBody(data.promotion.code, "draft"), adminHeaders)
          .catch(plain("update template"))
        expect(await fetchedTaxInclusive(campaign.templateId)).toBe(true)
      })
    })

    describe("AC-567: migration script promotion-fixed-tax-inclusive (กฎข้อ 198 c)", () => {
      it("แก้ fixed false → true, ไม่แตะ GB-* และ percentage; รันซ้ำไม่เปลี่ยนอะไร", async () => {
        const container = getContainer()
        const legacyId = await createLegacyFixed("CN18-MIG-FIXED")
        const group = await createGroupPromotion()
        const { result } = await createPromotionsWorkflow(container).run({
          input: {
            promotionsData: [
              {
                code: "CN18-MIG-PERCENT",
                type: "standard",
                status: "active",
                is_automatic: false,
                is_tax_inclusive: false,
                application_method: { ...PERCENT_ITEMS, max_quantity: 1 },
              },
            ],
          },
        })
        const percentId = result[0].id

        await promotionFixedTaxInclusive({ container })
        expect((await graphPromotion(legacyId)).is_tax_inclusive).toBe(true)
        expect((await graphPromotion(group.id)).is_tax_inclusive).toBe(false)
        expect((await graphPromotion(percentId)).is_tax_inclusive).toBe(false)

        const { data: before } = await container
          .resolve(ContainerRegistrationKeys.QUERY)
          .graph({ entity: "promotion", fields: ["id", "is_tax_inclusive", "updated_at"] })
        await promotionFixedTaxInclusive({ container })
        const { data: after } = await container
          .resolve(ContainerRegistrationKeys.QUERY)
          .graph({ entity: "promotion", fields: ["id", "is_tax_inclusive", "updated_at"] })
        const key = (rows: typeof before) =>
          rows
            .map((p) => `${p.id}:${p.is_tax_inclusive}:${new Date(p.updated_at as string | Date).toISOString()}`)
            .sort()
        expect(key(after)).toEqual(key(before))
      })
    })
  },
})
