import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules, PromotionActions } from "@medusajs/framework/utils"
import {
  addShippingMethodToCartWorkflow,
  completeCartWorkflow,
  createCartWorkflow,
  createPaymentCollectionForCartWorkflow,
  createPaymentSessionsWorkflow,
  updateCartPromotionsWorkflow,
} from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import exclusivityRuleEqFalse from "../../src/migration-scripts/exclusivity-rule-eq-false"
import { EXCLUSIVITY_CODE_APPLIED_ATTRIBUTE, exclusiveAutomaticRule } from "../../src/lib/promotion-exclusivity"

jest.setTimeout(180 * 1000)

// OPS-47 (spec 07, ภาคผนวก ADR-009 — owner 2026-12-01): Medusa 2.23 ไม่ตัด rule `ne` ที่ attribute ไม่อยู่ใน context
// → rule exclusivity เป็น `eq "false"` ให้ flow ที่ไม่มี context ตัด flash (F) ทิ้งเหมือน 2.22.7:
// draft order ของ admin ที่มี code และ order edit ของ order ที่มี code ต้องไม่ได้ F; order edit ของ order ที่ได้ F (ไม่มี code)
// ยังได้ F เหมือน 2.22.7 (spec 03 กฎข้อ 6g) และ migration แปลง rule เดิม `ne "true"`

const ADMIN_EMAIL = "ops47-admin@example.com"
const ADMIN_PASSWORD = "ops47-test-password"
const F_CODE = "OPS47-FLASH"
const SAVE10 = "OPS47-SAVE10"

type Adjusted = { adjustments?: ({ code?: string | null } | null)[] | null }
const codesOf = (items: (Adjusted | null)[] | null | undefined) =>
  [...new Set((items ?? []).flatMap((i) => (i?.adjustments ?? []).map((a) => a?.code)))].filter(Boolean).sort()

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let admin: { headers: Record<string, string> }
    let regionId: string
    let flashVariantId: string
    let otherVariantId: string
    let shippingOptionId: string
    let flashPromotionId: string
    let seq = 0

    const query = () => getContainer().resolve(ContainerRegistrationKeys.QUERY)
    const ok = async (p: Promise<unknown>): Promise<{ data: any }> =>
      (await p.catch((e: { response?: { status?: number; data?: unknown } }) => {
        throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)
      })) as { data: any }

    beforeEach(async () => {
      process.env.SEED_ADMIN_EMAIL = ADMIN_EMAIL
      process.env.SEED_ADMIN_PASSWORD = ADMIN_PASSWORD
      const container = getContainer()
      await seedThailand({ container, args: [] })
      const { data: auth } = await api.post("/auth/user/emailpass", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
      admin = { headers: { authorization: `Bearer ${auth.token}` } }
      regionId = (await query().graph({ entity: "region", fields: ["id"] })).data[0].id
      const { data: products } = await query().graph({
        entity: "product",
        fields: ["handle", "variants.id", "variants.title", "shipping_profile.id"],
        filters: { handle: "t-shirt" },
      })
      const variants = (products[0] as any).variants as { id: string; title: string }[]
      flashVariantId = variants.find((v) => v.title === "S")!.id
      otherVariantId = variants.find((v) => v.title === "M")!.id
      // option ที่ profile ตรงกับสินค้า (2.23.1 #17936 — validateShippingStep)
      const profileId = (products[0] as any).shipping_profile.id
      shippingOptionId = (
        await query().graph({ entity: "shipping_option", fields: ["id"], filters: { shipping_profile_id: profileId } })
      ).data[0].id
      const promotions = container.resolve(Modules.PROMOTION)
      const created = await promotions.createPromotions([
        {
          code: F_CODE,
          type: "standard",
          status: "active",
          is_automatic: true,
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
        {
          code: SAVE10,
          type: "standard",
          status: "active",
          is_automatic: false,
          application_method: { type: "percentage", target_type: "order", allocation: "across", value: 10 },
        },
      ] as any)
      // ลำดับที่ createPromotions คืนไม่รับประกันตามลำดับ input → หาด้วย code
      flashPromotionId = created.find((p) => p.code === F_CODE)!.id
    })

    // order จริงจาก cart (manual payment) — code ใน cart ตัด F ทิ้งตาม hook ของ PROMO-1
    const placeOrder = async (codes: string[]) => {
      const container = getContainer()
      const customer = await container
        .resolve(Modules.CUSTOMER)
        .createCustomers({ email: `ops47-${++seq}@example.com`, has_account: true })
      const { result: cart } = await createCartWorkflow(container).run({
        input: {
          region_id: regionId,
          customer_id: customer.id,
          email: customer.email,
          shipping_address: {
            first_name: "Somchai",
            last_name: "Jaidee",
            address_1: "1 Sukhumvit",
            city: "Bangkok",
            postal_code: "10110",
            country_code: "th",
          },
          items: [{ variant_id: flashVariantId, quantity: 1 }],
        },
      })
      if (codes.length) {
        await updateCartPromotionsWorkflow(container).run({
          input: { cart_id: cart.id, promo_codes: codes, action: PromotionActions.ADD },
        })
      }
      await addShippingMethodToCartWorkflow(container).run({
        input: { cart_id: cart.id, options: [{ id: shippingOptionId }] },
      })
      const { result: collection } = await createPaymentCollectionForCartWorkflow(container).run({
        input: { cart_id: cart.id },
      })
      await createPaymentSessionsWorkflow(container).run({
        input: { payment_collection_id: collection.id, provider_id: "pp_system_default" },
      })
      const { result: order } = await completeCartWorkflow(container).run({ input: { id: cart.id } })
      const { data } = await query().graph({
        entity: "order",
        fields: ["id", "version", "promotions.code", "items.adjustments.code", "items.adjustments.version"],
        filters: { id: order.id },
      })
      return data[0] as any
    }

    // order edit + carry_over_promotions → computeAdjustmentsForPreviewWorkflow คำนวณ promotion ใหม่ของ preview
    const editAddingFlashItem = async (orderId: string) => {
      const { data: edit } = await ok(api.post("/admin/order-edits", { order_id: orderId }, admin))
      await ok(api.post(`/admin/order-changes/${edit.order_change.id}`, { carry_over_promotions: true }, admin))
      await ok(
        api.post(`/admin/order-edits/${orderId}/items`, { items: [{ variant_id: flashVariantId, quantity: 1 }] }, admin)
      )
      const { data } = await ok(api.get(`/admin/orders/${orderId}/preview`, admin))
      return codesOf(data.order.items)
    }

    it("admin draft order with a code → no flash adjustment (only the code)", async () => {
      const { data } = await ok(
        api.post(
          "/admin/draft-orders",
          {
            region_id: regionId,
            email: "ops47-draft@example.com",
            items: [{ variant_id: flashVariantId, quantity: 1 }],
            promo_codes: [SAVE10],
          },
          admin
        )
      )
      // select `version` → adjustment ของ version ปัจจุบันเท่านั้น
      const { data: orders } = await query().graph({
        entity: "order",
        fields: ["id", "version", "items.adjustments.code", "items.adjustments.version"],
        filters: { id: data.draft_order.id },
      })
      expect(codesOf((orders[0] as any).items)).toEqual([SAVE10])
    })

    it("order edit (carry over promotions) of an order with a code → no flash adjustment", async () => {
      const order = await placeOrder([SAVE10])
      expect(codesOf(order.items)).toEqual([SAVE10])
      expect(await editAddingFlashItem(order.id)).toEqual([SAVE10])
    })

    it("order edit (carry over promotions) of a flash order without a code → flash kept as on 2.22.7 (spec 03 กฎ 6g)", async () => {
      const order = await placeOrder([])
      expect(codesOf(order.items)).toEqual([F_CODE])
      expect(await editAddingFlashItem(order.id)).toEqual([F_CODE])
    })

    it("migration converts the legacy 'ne true' rule to 'eq false' (idempotent); cart gets flash without a code and drops it with one", async () => {
      const promotions = getContainer().resolve(Modules.PROMOTION)
      const exclusivityRules = async () => {
        const [p] = await promotions.listPromotions({ id: flashPromotionId }, { relations: ["rules", "rules.values"] })
        return (p.rules ?? []).filter((r) => r.attribute === EXCLUSIVITY_CODE_APPLIED_ATTRIBUTE)
      }
      const ruleOf = async () =>
        (await exclusivityRules()).map((r) => ({ operator: r.operator, values: (r.values ?? []).map((v) => v.value) }))
      // จำลองข้อมูลก่อน OPS-47: rule เดิม `ne "true"` (rule ของ promotion นี้ — DB อาจมี promotion ของ test อื่น)
      const [rule] = await exclusivityRules()
      await promotions.updatePromotionRules([{ id: rule.id, operator: "ne", values: ["true"] }] as any)
      expect(await ruleOf()).toEqual([{ operator: "ne", values: ["true"] }])

      await exclusivityRuleEqFalse({ container: getContainer() })
      expect(await ruleOf()).toEqual([{ operator: "eq", values: ["false"] }])
      await exclusivityRuleEqFalse({ container: getContainer() })
      expect(await ruleOf()).toEqual([{ operator: "eq", values: ["false"] }])

      const withFlash = await placeOrder([])
      expect(codesOf(withFlash.items)).toEqual([F_CODE])
      const withCode = await placeOrder([SAVE10])
      expect(codesOf(withCode.items)).toEqual([SAVE10])
    })
  },
})
