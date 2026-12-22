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
import { FLASH_SALE_MODULE } from "../../src/modules/flash_sale"
import type FlashSaleModuleService from "../../src/modules/flash_sale/service"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(240 * 1000)

// OPS-47 (spec 07 กฎ 27m, ภาคผนวก ADR-009 — owner 2026-12-01): Medusa 2.23 ไม่ตัด rule `ne` ที่ attribute ไม่อยู่ใน context
// → rule exclusivity เป็น `eq "false"`: draft order ของ admin ที่มี code ไม่ได้ flash และ migration แปลง rule เดิม `ne "true"`
// order edit (carry over promotions → computeAdjustmentsForPreviewWorkflow): ผลต้องเท่า baseline ที่วัดบน develop 8c8441fe (2.22.7)
// ทุกเคส ยกเว้นเคส 4 ที่ owner ยอมรับ (2026-12-01 ข้อ a) — ผลวัด: docs/evidence/medusa-upgrade/OPS-47-tests.txt

const ADMIN_EMAIL = "ops47-admin@example.com"
const ADMIN_PASSWORD = "ops47-test-password"
const FA = "OPS47-FA" // flash บนเสื้อ S
const FB = "OPS47-FB" // flash บนเสื้อ M (แคมเปญอื่น)
const FC = "OPS47-FC" // flash บนเสื้อ L ที่มี FlashSaleConfig per_customer_limit 2
const N = "OPS47-N" // automatic ไม่มี exclusivity rule บน sweatshirt M
const SAVE10 = "OPS47-SAVE10"

type Adjusted = { variant_id?: string | null; adjustments?: ({ code?: string | null } | null)[] | null }
const codesOf = (items: (Adjusted | null)[] | null | undefined) =>
  [...new Set((items ?? []).flatMap((i) => (i?.adjustments ?? []).map((a) => a?.code)))].filter(Boolean).sort()

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let admin: { headers: Record<string, string> }
    let regionId: string
    const variant: Record<"tS" | "tM" | "tL" | "swM", string> = { tS: "", tM: "", tL: "", swM: "" }
    const option: Record<"t" | "sw", string> = { t: "", sw: "" }
    let faPromotionId: string
    let seq = 0

    const query = () => getContainer().resolve(ContainerRegistrationKeys.QUERY)
    const ok = async (p: Promise<unknown>): Promise<{ data: any }> =>
      (await p.catch((e: { response?: { status?: number; data?: unknown } }) => {
        throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)
      })) as { data: any }

    const automatic = (code: string, variantId: string, rules: unknown[]) => ({
      code,
      type: "standard",
      status: "active",
      is_automatic: true,
      rules,
      application_method: {
        type: "percentage",
        target_type: "items",
        allocation: "each",
        max_quantity: 10,
        value: 20,
        target_rules: [{ attribute: "items.variant_id", operator: "in", values: [variantId] }],
      },
    })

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
        filters: { handle: ["t-shirt", "sweatshirt"] },
      })
      const byHandle = Object.fromEntries((products as any[]).map((p) => [p.handle, p]))
      const v = (handle: string, title: string) => byHandle[handle].variants.find((x: any) => x.title === title).id
      variant.tS = v("t-shirt", "S")
      variant.tM = v("t-shirt", "M")
      variant.tL = v("t-shirt", "L")
      variant.swM = v("sweatshirt", "M")
      // option ที่ profile ตรงกับสินค้า (2.23.1 #17936 — validateShippingStep)
      const optionFor = async (handle: string) =>
        (
          await query().graph({
            entity: "shipping_option",
            fields: ["id"],
            filters: { shipping_profile_id: byHandle[handle].shipping_profile.id },
          })
        ).data[0].id
      option.t = await optionFor("t-shirt")
      option.sw = await optionFor("sweatshirt")

      const promotions = container.resolve(Modules.PROMOTION)
      const campaign = await promotions.createCampaigns({ name: "OPS47 FC", campaign_identifier: `OPS47-FC-${Date.now()}` })
      const created = await promotions.createPromotions([
        automatic(FA, variant.tS, [exclusiveAutomaticRule()]),
        automatic(FB, variant.tM, [exclusiveAutomaticRule()]),
        { ...automatic(FC, variant.tL, [exclusiveAutomaticRule()]), campaign_id: campaign.id },
        automatic(N, variant.swM, []),
        {
          code: SAVE10,
          type: "standard",
          status: "active",
          is_automatic: false,
          application_method: { type: "percentage", target_type: "order", allocation: "across", value: 10 },
        },
      ] as any)
      // ลำดับที่ createPromotions คืนไม่รับประกันตามลำดับ input → หาด้วย code
      faPromotionId = created.find((p) => p.code === FA)!.id
      await container.resolve<FlashSaleModuleService>(FLASH_SALE_MODULE).createFlashSaleConfigs({
        campaign_id: campaign.id,
        per_customer_limit: 2,
        total_cap: null,
        units_sold: 0,
      } as any)
    })

    // order จริงจาก cart (manual payment) — code ใน cart ตัด flash ทิ้งตาม hook ของ PROMO-1
    const placeOrder = async (variantId: string, opts: { codes?: string[]; quantity?: number; option?: string } = {}) => {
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
          items: [{ variant_id: variantId, quantity: opts.quantity ?? 1 }],
        },
      })
      if (opts.codes?.length) {
        await updateCartPromotionsWorkflow(container).run({
          input: { cart_id: cart.id, promo_codes: opts.codes, action: PromotionActions.ADD },
        })
      }
      await addShippingMethodToCartWorkflow(container).run({
        input: { cart_id: cart.id, options: [{ id: opts.option ?? option.t }] },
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
        fields: ["id", "version", "promotions.code", "items.variant_id", "items.adjustments.code", "items.adjustments.version"],
        filters: { id: order.id },
      })
      return data[0] as any
    }

    // order edit + carry_over_promotions → computeAdjustmentsForPreviewWorkflow คำนวณ promotion ของ preview ใหม่
    // คืน code ของ adjustment ต่อ item ของ preview (เรียงตาม variant) และจำนวนหน่วยที่ได้ส่วนลด
    const editAdding = async (orderId: string, variantId: string, quantity = 1) => {
      const { data: edit } = await ok(api.post("/admin/order-edits", { order_id: orderId }, admin))
      await ok(api.post(`/admin/order-changes/${edit.order_change.id}`, { carry_over_promotions: true }, admin))
      await ok(api.post(`/admin/order-edits/${orderId}/items`, { items: [{ variant_id: variantId, quantity }] }, admin))
      const { data } = await ok(api.get(`/admin/orders/${orderId}/preview`, admin))
      const name = Object.fromEntries(Object.entries(variant).map(([k, id]) => [id, k]))
      return (data.order.items as any[])
        .map((i) => `${name[i.variant_id]}x${i.quantity}:[${codesOf([i]).join(",")}]`)
        .sort()
    }

    it("admin draft order with a code → no flash adjustment (only the code)", async () => {
      const { data } = await ok(
        api.post(
          "/admin/draft-orders",
          {
            region_id: regionId,
            email: "ops47-draft@example.com",
            items: [{ variant_id: variant.tS, quantity: 1 }],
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

    describe("order edit (carry over promotions) เท่า baseline 2.22.7", () => {
      it("1: order with a code + add a flash item → no flash", async () => {
        const order = await placeOrder(variant.tS, { codes: [SAVE10] })
        expect(codesOf(order.items)).toEqual([SAVE10])
        expect(await editAdding(order.id, variant.tS)).toEqual([`tSx1:[${SAVE10}]`, `tSx1:[${SAVE10}]`])
      })

      it("2: flash order (no code) + add the same flash item → flash kept on both (spec 03 กฎ 6g)", async () => {
        const order = await placeOrder(variant.tS)
        expect(codesOf(order.items)).toEqual([FA])
        expect(await editAdding(order.id, variant.tS)).toEqual([`tSx1:[${FA}]`, `tSx1:[${FA}]`])
      })

      it("3: order with only a non-flash automatic + add a flash item → no flash", async () => {
        const order = await placeOrder(variant.swM, { option: option.sw })
        expect(codesOf(order.items)).toEqual([N])
        expect(await editAdding(order.id, variant.tS)).toEqual([`swMx1:[${N}]`, "tSx1:[]"])
      })

      it("5: flash order + add an item of a non-flash automatic → both kept", async () => {
        const order = await placeOrder(variant.tS)
        expect(await editAdding(order.id, variant.swM)).toEqual([`swMx1:[${N}]`, `tSx1:[${FA}]`])
      })

      // characterization — ต่างจาก 2.22.7 (ที่ tM ไม่ได้ FB) โดยเจตนา: owner ตัดสิน 2026-12-01 ข้อ a (ภาคผนวก ADR-009 ข้อ 3)
      // context เดียวต่อการคำนวณแยก "flash ที่ order มีอยู่แล้ว" กับ "flash แคมเปญอื่น" ไม่ได้ — แอดมินต้องตรวจยอดใน preview
      it("4 (characterization, owner 2026-12-01): flash A order + add an item of flash B → gets flash B", async () => {
        const order = await placeOrder(variant.tS)
        expect(await editAdding(order.id, variant.tM)).toEqual([`tMx1:[${FB}]`, `tSx1:[${FA}]`])
      })

      // characterization — เท่า 2.22.7: order edit ไม่ผ่าน allocation ของ FS-31 (hook อยู่ที่ cart) จึงไม่บังคับ per_customer_limit
      it("6 (characterization = 2.22.7): flash order at per_customer_limit + add 2 more → flash on all units", async () => {
        const order = await placeOrder(variant.tL, { quantity: 2 })
        expect(codesOf(order.items)).toEqual([FC])
        expect(await editAdding(order.id, variant.tL, 2)).toEqual([`tLx2:[${FC}]`, `tLx2:[${FC}]`])
      })
    })

    it("migration converts the legacy 'ne true' rule to 'eq false' (idempotent); cart gets flash without a code and drops it with one", async () => {
      const promotions = getContainer().resolve(Modules.PROMOTION)
      const exclusivityRules = async () => {
        const [p] = await promotions.listPromotions({ id: faPromotionId }, { relations: ["rules", "rules.values"] })
        return (p.rules ?? []).filter((r) => r.attribute === EXCLUSIVITY_CODE_APPLIED_ATTRIBUTE)
      }
      const ruleOf = async () =>
        (await exclusivityRules()).map((r) => ({ operator: r.operator, values: (r.values ?? []).map((v) => v.value) }))
      // จำลองข้อมูลก่อน OPS-47: rule เดิม `ne "true"` (rule ของ promotion นี้ — DB มี flash หลายตัว)
      const [rule] = await exclusivityRules()
      await promotions.updatePromotionRules([{ id: rule.id, operator: "ne", values: ["true"] }] as any)
      expect(await ruleOf()).toEqual([{ operator: "ne", values: ["true"] }])

      await exclusivityRuleEqFalse({ container: getContainer() })
      expect(await ruleOf()).toEqual([{ operator: "eq", values: ["false"] }])
      await exclusivityRuleEqFalse({ container: getContainer() })
      expect(await ruleOf()).toEqual([{ operator: "eq", values: ["false"] }])

      const withFlash = await placeOrder(variant.tS)
      expect(codesOf(withFlash.items)).toEqual([FA])
      const withCode = await placeOrder(variant.tS, { codes: [SAVE10] })
      expect(codesOf(withCode.items)).toEqual([SAVE10])
    })
  },
})
