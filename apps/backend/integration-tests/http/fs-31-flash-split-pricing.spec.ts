import { TestEventUtils, medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import {
  addShippingMethodToCartWorkflow,
  cancelOrderWorkflow,
  createCartWorkflow,
  createPaymentCollectionForCartWorkflow,
  createPaymentSessionsWorkflow,
} from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { exclusiveAutomaticRule } from "../../src/lib/promotion-exclusivity"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"
import { FLASH_SALE_MODULE } from "../../src/modules/flash_sale"
import { FLASH_LIMIT_EXCEEDED, FLASH_SOLD_OUT } from "../../src/modules/flash_sale/errors"
import FlashSaleModuleService from "../../src/modules/flash_sale/service"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(300 * 1000)

// FS-31: spec 03 กฎข้อ 35, 36, 10 — AC-38 (a)–(i); ส่วนที่เกินสิทธิ์ flash คิดราคาปกติในแถวเดียว (ADR-038 ทาง A)
// ค่าที่คาดของ adjustment มาจาก cart อ้างอิงของลูกค้าที่มีสิทธิ์เต็ม qty k ของ variant เดียวกันที่ Medusa คำนวณ — ไม่คำนวณเงินใน test

type Headers = { headers: Record<string, string> }
type Order = { id: string; discount_total: number; total: number }
type CompleteResult =
  | { ok: true; order: Order }
  | { ok: false; status?: number; type?: string; code?: string; message?: string }
type Line = {
  id: string
  variant_id: string
  quantity: number
  adjustments?: { promotion_id: string; amount: number }[]
}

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
    const headersOfCart = new Map<string, Headers>()
    let regionId: string
    let variantA: string
    let variantB: string
    let variantC: string
    let shippingOptionId: string
    const promotionIds: string[] = []
    let seq = 0

    beforeAll(async () => {
      container = getContainer()
      process.env.SEED_ADMIN_EMAIL = "fs31-admin@example.com"
      process.env.SEED_ADMIN_PASSWORD = "fs31-test-password"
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
      await container
        .resolve(Modules.PROMOTION)
        .updatePromotions(promotionIds.splice(0).map((id) => ({ id, status: "inactive" as const })))
    })

    // flash campaign (−20% `each`, exclusive ตาม ADR-009) + FlashSaleConfig
    const setupFlashSale = async ({
      per_customer_limit = null,
      total_cap = null,
      units_sold = 0,
      max_quantity = 10,
      variants = [variantA],
    }: {
      per_customer_limit?: number | null
      total_cap?: number | null
      units_sold?: number
      max_quantity?: number
      variants?: string[]
    }) => {
      const promotionModule = container.resolve(Modules.PROMOTION)
      seq += 1
      const campaign = await promotionModule.createCampaigns({ name: `FS-31 flash ${seq}`, campaign_identifier: `FS31-${seq}` })
      const [promotion] = await promotionModule.createPromotions([
        {
          code: `FS31FLASH${seq}`,
          type: "standard",
          status: "active",
          is_automatic: true,
          campaign_id: campaign.id,
          rules: [exclusiveAutomaticRule()],
          application_method: {
            type: "percentage",
            target_type: "items",
            allocation: "each",
            max_quantity,
            value: 20,
            target_rules: [{ attribute: "items.variant_id", operator: "in", values: variants }],
          },
        },
      ])
      promotionIds.push(promotion.id)
      await flashSale.createFlashSaleConfigs({ campaign_id: campaign.id, per_customer_limit, total_cap, units_sold })
      return { campaignId: campaign.id, promotionId: promotion.id }
    }

    // promotion ที่ไม่ใช่ flash (ไม่มี FlashSaleConfig): อัตโนมัติ หรือโค้ด
    const setupPlainPromotion = async ({ automatic, variants }: { automatic: boolean; variants: string[] }) => {
      seq += 1
      const code = `FS31${automatic ? "AUTO" : "SAVE"}${seq}`
      const [promotion] = await container.resolve(Modules.PROMOTION).createPromotions([
        {
          code,
          type: "standard",
          status: "active",
          is_automatic: automatic,
          application_method: {
            type: "percentage",
            target_type: "items",
            allocation: "each",
            max_quantity: 10,
            value: 10,
            target_rules: [{ attribute: "items.variant_id", operator: "in", values: variants }],
          },
        },
      ])
      promotionIds.push(promotion.id)
      return { code, promotionId: promotion.id }
    }

    const createCustomer = async () => {
      seq += 1
      const customer = await registerCustomer(api, publishableKey, `fs31-${seq}@example.com`, "fs31-buyer-password")
      return { id: customer.customerId, headers: storeHeadersFor(publishableKey, customer.token) }
    }

    const wrap = (e: { response?: { status: number; data?: unknown } }) =>
      new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)

    // สร้าง payment session ใหม่ (การคำนวณ promotion ใหม่ผ่าน store route ทำให้ Medusa refresh payment collection)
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

    // cart ของลูกค้าที่ล็อกอิน (เจ้าของ cart — CORE-12) + shipping + payment session (manual) → พร้อม complete
    const createReadyCart = async (customer: { id: string; headers: Headers }, items: { variant_id: string; quantity: number }[]) => {
      const { result: cart } = await createCartWorkflow(container).run({
        input: {
          region_id: regionId,
          customer_id: customer.id,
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
      headersOfCart.set(cart.id, customer.headers)
      await addShippingMethodToCartWorkflow(container).run({ input: { cart_id: cart.id, options: [{ id: shippingOptionId }] } })
      await pay(cart.id)
      return cart.id
    }

    const linesOf = async (cartId: string): Promise<Line[]> => {
      const { data } = await api
        .get(`/store/carts/${cartId}?fields=*items,*items.adjustments`, headersOfCart.get(cartId))
        .catch((e) => Promise.reject(wrap(e)))
      return data.cart.items
    }

    const cartTotals = async (cartId: string) => {
      const { data } = await api.get(`/store/carts/${cartId}`, headersOfCart.get(cartId)).catch((e) => Promise.reject(wrap(e)))
      return { discount_total: data.cart.discount_total as number, total: data.cart.total as number }
    }

    const lineOf = async (cartId: string, variantId: string) => (await linesOf(cartId)).find((l) => l.variant_id === variantId)!

    // จำนวนเงินส่วนลดของ promotion บน line (ไม่มี → null)
    const discountOf = (line: Line | undefined, promotionId: string) => {
      const adjustments = (line?.adjustments ?? []).filter((a) => a.promotion_id === promotionId)
      return adjustments.length ? adjustments.map((a) => Number(a.amount)) : null
    }

    // cart อ้างอิงของลูกค้าใหม่ที่มีสิทธิ์เต็ม qty k — ส่วนลดที่ Medusa คำนวณให้ k หน่วย (ไม่ complete)
    const referenceDiscount = async (variantId: string, k: number, promotionId: string) => {
      const cartId = await createReadyCart(await createCustomer(), [{ variant_id: variantId, quantity: k }])
      const discount = discountOf(await lineOf(cartId, variantId), promotionId)
      expect(discount).not.toBeNull()
      return discount
    }

    const allocationsOf = async (cartId: string) =>
      (await flashSale.listFlashSaleCartAllocations({ cart_id: cartId })).map(({ line_item_id, variant_id, campaign_id, quantity, units }) => ({
        line_item_id,
        variant_id,
        campaign_id,
        quantity,
        units,
      }))

    const applyCodes = (cartId: string, promo_codes: string[]) =>
      api.post(`/store/carts/${cartId}/promotions`, { promo_codes }, headersOfCart.get(cartId)).catch((e) => Promise.reject(wrap(e)))

    const removeCodes = (cartId: string, promo_codes: string[]) =>
      api
        .delete(`/store/carts/${cartId}/promotions`, { ...headersOfCart.get(cartId), data: { promo_codes } })
        .catch((e) => Promise.reject(wrap(e)))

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

    const completed = async (cartId: string) => {
      const result = await complete(cartId)
      expect(result).toEqual({ ok: true, order: expect.objectContaining({ id: expect.any(String) }) })
      return (result as { order: Order }).order
    }

    const state = async (campaignId: string, customerId: string) => {
      const [config] = await flashSale.listFlashSaleConfigs({ campaign_id: campaignId })
      const [usage] = await flashSale.listFlashSaleUsages({ campaign_id: campaignId, customer_id: customerId })
      return { units_sold: config.units_sold, usage: usage?.units ?? 0 }
    }

    const reservationUnits = async (cartId: string) =>
      (await flashSale.listFlashSaleReservations({ cart_id: cartId })).map((r) => r.units)

    const orderOfCart = async (cartId: string) => {
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({ entity: "cart", fields: ["id", "order.id"], filters: { id: cartId } })
      return (data[0] as { order?: { id: string } | null }).order?.id ?? null
    }

    it("(a) limit 2 already used → a new cart has no flash adjustment, full price, completes without booking", async () => {
      const { campaignId, promotionId } = await setupFlashSale({ per_customer_limit: 2 })
      const customer = await createCustomer()
      await completed(await createReadyCart(customer, [{ variant_id: variantA, quantity: 2 }]))
      expect(await state(campaignId, customer.id)).toEqual({ units_sold: 2, usage: 2 })

      const cartId = await createReadyCart(customer, [{ variant_id: variantA, quantity: 1 }])
      const line = await lineOf(cartId, variantA)

      expect(discountOf(line, promotionId)).toBeNull()
      expect((await cartTotals(cartId)).discount_total).toBe(0)
      const order = await completed(cartId)
      expect(order.discount_total).toBe(0)
      expect(await state(campaignId, customer.id)).toEqual({ units_sold: 2, usage: 2 })
      expect(await reservationUnits(cartId)).toEqual([])
      expect(await allocationsOf(cartId)).toEqual([
        { line_item_id: line.id, variant_id: variantA, campaign_id: campaignId, quantity: 1, units: 0 },
      ])
    })

    it("(b) limit 2 used 1 → qty 3 gets the discount of 1 unit; complete books 1 unit", async () => {
      const { campaignId, promotionId } = await setupFlashSale({ per_customer_limit: 2 })
      const customer = await createCustomer()
      await completed(await createReadyCart(customer, [{ variant_id: variantA, quantity: 1 }]))
      const expected = await referenceDiscount(variantA, 1, promotionId)

      const cartId = await createReadyCart(customer, [{ variant_id: variantA, quantity: 3 }])
      const line = await lineOf(cartId, variantA)

      expect(discountOf(line, promotionId)).toEqual(expected)
      expect(await allocationsOf(cartId)).toEqual([
        { line_item_id: line.id, variant_id: variantA, campaign_id: campaignId, quantity: 3, units: 1 },
      ])
      await completed(cartId)
      expect(await reservationUnits(cartId)).toEqual([1])
      expect(await state(campaignId, customer.id)).toEqual({ units_sold: 2, usage: 2 })
    })

    it("(c) total_cap=3, units_sold=2 → qty 2 discounted for 1 unit; cap full → a new cart is full price and completes", async () => {
      const { campaignId, promotionId } = await setupFlashSale({ total_cap: 3, units_sold: 2 })
      const expected = await referenceDiscount(variantA, 1, promotionId)
      const customer = await createCustomer()
      const cartId = await createReadyCart(customer, [{ variant_id: variantA, quantity: 2 }])

      expect(discountOf(await lineOf(cartId, variantA), promotionId)).toEqual(expected)
      await completed(cartId)
      expect(await state(campaignId, customer.id)).toEqual({ units_sold: 3, usage: 1 })

      const late = await createCustomer()
      const lateCartId = await createReadyCart(late, [{ variant_id: variantA, quantity: 1 }])
      expect(discountOf(await lineOf(lateCartId, variantA), promotionId)).toBeNull()
      const order = await completed(lateCartId)
      expect(order.discount_total).toBe(0)
      expect(await state(campaignId, late.id)).toEqual({ units_sold: 3, usage: 0 })
    })

    it("(d) max_quantity=1, limit 2, qty 3 → 1 unit discounted, completes, usage 1", async () => {
      const { campaignId, promotionId } = await setupFlashSale({ per_customer_limit: 2, max_quantity: 1 })
      const expected = await referenceDiscount(variantA, 1, promotionId)
      const customer = await createCustomer()
      const cartId = await createReadyCart(customer, [{ variant_id: variantA, quantity: 3 }])

      expect(discountOf(await lineOf(cartId, variantA), promotionId)).toEqual(expected)
      await completed(cartId)
      expect(await reservationUnits(cartId)).toEqual([1])
      expect(await state(campaignId, customer.id)).toEqual({ units_sold: 1, usage: 1 })
    })

    it("(e) A qty 1 added first + B qty 2 in one campaign, limit 2 → A 1, B 1; B discounted like a 1-unit reference", async () => {
      const { campaignId, promotionId } = await setupFlashSale({ per_customer_limit: 2, variants: [variantA, variantB] })
      const expectedB = await referenceDiscount(variantB, 1, promotionId)
      const customer = await createCustomer()
      const cartId = await createReadyCart(customer, [{ variant_id: variantA, quantity: 1 }])
      await api
        .post(`/store/carts/${cartId}/line-items`, { variant_id: variantB, quantity: 2 }, headersOfCart.get(cartId))
        .catch((e) => Promise.reject(wrap(e)))

      const lineA = await lineOf(cartId, variantA)
      const lineB = await lineOf(cartId, variantB)
      expect(discountOf(lineB, promotionId)).toEqual(expectedB)
      expect(await allocationsOf(cartId)).toEqual(
        expect.arrayContaining([
          { line_item_id: lineA.id, variant_id: variantA, campaign_id: campaignId, quantity: 1, units: 1 },
          { line_item_id: lineB.id, variant_id: variantB, campaign_id: campaignId, quantity: 2, units: 1 },
        ])
      )
      expect(await allocationsOf(cartId)).toHaveLength(2)
    })

    it("(f) a code wins over flash: no flash adjustment and no allocation; removing the code brings them back", async () => {
      const { campaignId, promotionId } = await setupFlashSale({ per_customer_limit: 2 })
      const { code } = await setupPlainPromotion({ automatic: false, variants: [variantA] })
      const customer = await createCustomer()
      const cartId = await createReadyCart(customer, [{ variant_id: variantA, quantity: 3 }])
      expect(await allocationsOf(cartId)).toHaveLength(1)

      await applyCodes(cartId, [code])
      expect(discountOf(await lineOf(cartId, variantA), promotionId)).toBeNull()
      expect(await allocationsOf(cartId)).toEqual([])

      await removeCodes(cartId, [code])
      const line = await lineOf(cartId, variantA)
      expect(discountOf(line, promotionId)).not.toBeNull()
      expect(await allocationsOf(cartId)).toEqual([
        { line_item_id: line.id, variant_id: variantA, campaign_id: campaignId, quantity: 3, units: 2 },
      ])
    })

    it("(d2) a non-flash line discounted by another automatic promotion keeps the same adjustment", async () => {
      const { promotionId: flashId } = await setupFlashSale({ per_customer_limit: 1 })
      const { promotionId: plainId } = await setupPlainPromotion({ automatic: true, variants: [variantC] })
      const reference = await createReadyCart(await createCustomer(), [{ variant_id: variantC, quantity: 1 }])
      const expectedC = discountOf(await lineOf(reference, variantC), plainId)
      expect(expectedC).not.toBeNull()
      const expectedA = await referenceDiscount(variantA, 1, flashId)

      const cartId = await createReadyCart(await createCustomer(), [
        { variant_id: variantA, quantity: 3 },
        { variant_id: variantC, quantity: 1 },
      ])

      expect(discountOf(await lineOf(cartId, variantA), flashId)).toEqual(expectedA)
      expect(discountOf(await lineOf(cartId, variantC), plainId)).toEqual(expectedC)
    })

    it("(g) race on the limit → FLASH_LIMIT_EXCEEDED; recomputing gives 1 discounted unit and completes", async () => {
      const { campaignId, promotionId } = await setupFlashSale({ per_customer_limit: 2 })
      const expected = await referenceDiscount(variantA, 1, promotionId)
      const customer = await createCustomer()
      const cartX = await createReadyCart(customer, [{ variant_id: variantA, quantity: 2 }])
      expect((await allocationsOf(cartX))[0].units).toBe(2)
      await completed(await createReadyCart(customer, [{ variant_id: variantA, quantity: 1 }]))

      expect(await complete(cartX)).toEqual(conflict(FLASH_LIMIT_EXCEEDED))
      expect(await orderOfCart(cartX)).toBeNull()
      expect(await state(campaignId, customer.id)).toEqual({ units_sold: 1, usage: 1 })

      await applyCodes(cartX, [])
      expect((await allocationsOf(cartX))[0].units).toBe(1)
      expect(discountOf(await lineOf(cartX, variantA), promotionId)).toEqual(expected)
      await pay(cartX)
      await completed(cartX)
      expect(await reservationUnits(cartX)).toEqual([1])
      expect(await state(campaignId, customer.id)).toEqual({ units_sold: 2, usage: 2 })
    })

    it("(g) race on the cap → FLASH_SOLD_OUT; recomputing gives the regular price and completes", async () => {
      const { campaignId, promotionId } = await setupFlashSale({ total_cap: 1 })
      const customer = await createCustomer()
      const cartX = await createReadyCart(customer, [{ variant_id: variantA, quantity: 1 }])
      expect(discountOf(await lineOf(cartX, variantA), promotionId)).not.toBeNull()
      await completed(await createReadyCart(await createCustomer(), [{ variant_id: variantA, quantity: 1 }]))

      expect(await complete(cartX)).toEqual(conflict(FLASH_SOLD_OUT))
      expect(await orderOfCart(cartX)).toBeNull()

      await applyCodes(cartX, [])
      expect(discountOf(await lineOf(cartX, variantA), promotionId)).toBeNull()
      await pay(cartX)
      const order = await completed(cartX)
      expect(order.discount_total).toBe(0)
      expect(await state(campaignId, customer.id)).toEqual({ units_sold: 1, usage: 0 })
    })

    it("(h) quantity update and line removal follow the allocation; a failure after the hook restores the previous set", async () => {
      const { campaignId } = await setupFlashSale({ per_customer_limit: 2 })
      const customer = await createCustomer()
      const cartId = await createReadyCart(customer, [
        { variant_id: variantA, quantity: 3 },
        { variant_id: variantC, quantity: 1 },
      ])
      const line = await lineOf(cartId, variantA)
      const row = (quantity: number, units: number) => ({
        line_item_id: line.id,
        variant_id: variantA,
        campaign_id: campaignId,
        quantity,
        units,
      })
      expect(await allocationsOf(cartId)).toEqual([row(3, 2)])

      // สิทธิ์ลดลงเหลือ 1 แล้ว step หลัง hook ล้ม (โค้ดที่ไม่มีอยู่จริง — getPromotionCodesToApply โยนหลัง setPromotionContext)
      await flashSale.createFlashSaleUsages({ campaign_id: campaignId, customer_id: customer.id, units: 1 })
      const failed = await api
        .post(`/store/carts/${cartId}/promotions`, { promo_codes: ["FS31-NO-SUCH-CODE"] }, headersOfCart.get(cartId))
        .then(
          () => null,
          (e: { response?: { status: number } }) => e.response?.status
        )
      expect(failed).toBe(400)
      expect(await allocationsOf(cartId)).toEqual([row(3, 2)])

      await api
        .post(`/store/carts/${cartId}/line-items/${line.id}`, { quantity: 2 }, headersOfCart.get(cartId))
        .catch((e) => Promise.reject(wrap(e)))
      expect(await allocationsOf(cartId)).toEqual([row(2, 1)])

      await api.delete(`/store/carts/${cartId}/line-items/${line.id}`, headersOfCart.get(cartId)).catch((e) => Promise.reject(wrap(e)))
      expect(await allocationsOf(cartId)).toEqual([])
    })

    it("(i) cancelling the order of (b) returns only the flash-priced unit", async () => {
      const { campaignId } = await setupFlashSale({ per_customer_limit: 2 })
      const customer = await createCustomer()
      await completed(await createReadyCart(customer, [{ variant_id: variantA, quantity: 1 }]))
      const cartId = await createReadyCart(customer, [{ variant_id: variantA, quantity: 3 }])
      const order = await completed(cartId)
      expect(await state(campaignId, customer.id)).toEqual({ units_sold: 2, usage: 2 })

      const done = TestEventUtils.waitSubscribersExecution("order.canceled", container.resolve(Modules.EVENT_BUS))
      await cancelOrderWorkflow(container).run({ input: { order_id: order.id } })
      await done

      expect(await state(campaignId, customer.id)).toEqual({ units_sold: 1, usage: 1 })
    })
  },
})
