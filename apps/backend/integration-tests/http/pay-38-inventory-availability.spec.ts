import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import {
  addShippingMethodToCartWorkflow,
  createCartWorkflow,
  createInventoryLevelsWorkflow,
  createPaymentCollectionForCartWorkflow,
  createPaymentSessionsWorkflow,
  createProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"
import { createAdminUser } from "../helpers/admin"
import { STORE_RESOURCE_NOT_FOUND } from "../../src/lib/store-ownership"
import { FLASH_SALE_MODULE } from "../../src/modules/flash_sale"
import type FlashSaleModuleService from "../../src/modules/flash_sale/service"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

type Res = { status: number; data: any }
// ห่อ error ของ axios เป็นค่าธรรมดา (object ของ axios มี circular reference — CLAUDE.md)
const settle = (request: Promise<any>): Promise<Res> =>
  request.then(
    (r) => ({ status: r.status, data: r.data }),
    (e) => ({ status: e.response?.status, data: e.response?.data })
  )
const must = <T,>(request: Promise<T>): Promise<unknown extends T ? any : T> =>
  request.catch((e) => {
    throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data ?? e.message)}`)
  })

// PAY-38a1 (spec 06 กฎข้อ 38a, AC-315, ADR-047): route อ่านอย่างเดียว ตรวจสต็อกทุก line ของ cart ก่อนตัดเงิน
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let container: MedusaContainer
    let pk: string
    let regionId: string
    let salesChannelId: string
    let locationId: string
    let owner: { headers: Record<string, string> }
    let other: { headers: Record<string, string> }
    let ownerId: string
    let otherId: string
    let admin: { headers: Record<string, string> }
    let seq = 0

    // สร้างใน beforeAll ระดับบนสุด — runner snapshot DB หลัง beforeAll แล้ว restore ก่อนทุก test
    beforeAll(async () => {
      container = getContainer()
      await seedThailand({ container, args: [] })
      pk = await getPublishableKey(container)
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data: regions } = await query.graph({ entity: "region", fields: ["id"] })
      regionId = regions[0].id
      const { data: keys } = await query.graph({
        entity: "api_key",
        fields: ["sales_channels.id"],
        filters: { token: pk },
      })
      salesChannelId = keys[0].sales_channels[0].id
      const { data: channels } = await query.graph({
        entity: "sales_channel",
        fields: ["stock_locations.id"],
        filters: { id: salesChannelId },
      })
      locationId = channels[0].stock_locations[0].id
      const a = await must(registerCustomer(api, pk, "pay38a1-a@example.com", "pay38a1-password-a"))
      const b = await must(registerCustomer(api, pk, "pay38a1-b@example.com", "pay38a1-password-b"))
      owner = storeHeadersFor(pk, a.token)
      other = storeHeadersFor(pk, b.token)
      ownerId = a.customerId
      otherId = b.customerId
      admin = { headers: (await createAdminUser(container, "pay38a1-admin@example.com")).headers }
    })

    const query = () => container.resolve(ContainerRegistrationKeys.QUERY)

    // สินค้า 1 variant ใน sales channel ของ publishable key; manage_inventory = true → มี inventory item + level ที่ location ของ channel
    async function product(
      stock: number,
      opts: { manage_inventory?: boolean; allow_backorder?: boolean } = {}
    ): Promise<{ variantId: string; inventoryItemId: string | null }> {
      seq += 1
      const manage = opts.manage_inventory ?? true
      const { result } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: `PAY-38a1 product ${seq}`,
              status: "published",
              sales_channels: [{ id: salesChannelId }],
              options: [{ title: "Size", values: ["One"] }],
              variants: [
                {
                  title: "One",
                  options: { Size: "One" },
                  manage_inventory: manage,
                  allow_backorder: opts.allow_backorder ?? false,
                  prices: [{ currency_code: "thb", amount: 100 }],
                },
              ],
            },
          ],
        },
      })
      const variantId = result[0].variants[0].id
      if (!manage) {
        return { variantId, inventoryItemId: null }
      }
      const { data } = await query().graph({
        entity: "product_variant",
        fields: ["inventory_items.inventory_item_id"],
        filters: { id: variantId },
      })
      const inventoryItemId = data[0].inventory_items![0]!.inventory_item_id
      await createInventoryLevelsWorkflow(container).run({
        input: { inventory_levels: [{ inventory_item_id: inventoryItemId, location_id: locationId, stocked_quantity: stock }] },
      })
      return { variantId, inventoryItemId }
    }

    async function cart(lines: { variantId: string; quantity: number }[]): Promise<string> {
      const { data } = await must(
        api.post(
          "/store/carts",
          { region_id: regionId, items: lines.map((l) => ({ variant_id: l.variantId, quantity: l.quantity })) },
          owner
        )
      )
      return data.cart.id
    }

    const setStock = (inventoryItemId: string, stocked_quantity: number) =>
      must(api.post(`/admin/inventory-items/${inventoryItemId}/location-levels/${locationId}`, { stocked_quantity }, admin))

    const check = (cartId: string, headers: { headers: Record<string, string> } = owner) =>
      settle(api.get(`/store/carts/${cartId}/inventory-availability`, headers))

    const INSUFFICIENT = { status: 200, data: { available: false, code: "INSUFFICIENT_INVENTORY" } }
    const AVAILABLE = { status: 200, data: { available: true } }

    // spec 06 "Non-functional (รอบ 59)": available false → log ระดับ info พร้อม cart_id (ไม่มี PII) + type/code ของ error
    const unavailableLogs = (info: jest.SpyInstance) =>
      info.mock.calls.map((args) => String(args[0])).filter((line) => line.startsWith("inventory-availability: unavailable"))
    afterEach(() => {
      jest.restoreAllMocks()
    })

    it("(1) สต็อกพอ → available true; (2) admin ลด stocked_quantity เหลือ 1 → INSUFFICIENT_INVENTORY", async () => {
      const p = await product(2)
      const cartId = await cart([{ variantId: p.variantId, quantity: 2 }])

      const info = jest.spyOn(container.resolve(ContainerRegistrationKeys.LOGGER), "info")
      expect(await check(cartId)).toEqual(AVAILABLE)
      expect(unavailableLogs(info)).toEqual([])

      await setStock(p.inventoryItemId!, 1)
      expect(await check(cartId)).toEqual(INSUFFICIENT)
      expect(unavailableLogs(info)).toEqual([
        `inventory-availability: unavailable ${JSON.stringify({ cart_id: cartId, type: "not_allowed", code: "insufficient_inventory" })}`,
      ])
    })

    it("(3) cart สองสินค้า ตัวหนึ่งพอ อีกตัวไม่พอ → INSUFFICIENT_INVENTORY", async () => {
      const enough = await product(2)
      const short = await product(2)
      const cartId = await cart([
        { variantId: enough.variantId, quantity: 2 },
        { variantId: short.variantId, quantity: 2 },
      ])
      await setStock(short.inventoryItemId!, 1)

      expect(await check(cartId)).toEqual(INSUFFICIENT)
    })

    it("(4) variant manage_inventory false และ variant allow_backorder true ที่ stock 0 → available true", async () => {
      const unmanaged = await product(0, { manage_inventory: false })
      const backorder = await product(0, { allow_backorder: true })
      const cartId = await cart([
        { variantId: unmanaged.variantId, quantity: 3 },
        { variantId: backorder.variantId, quantity: 3 },
      ])

      expect(await check(cartId)).toEqual(AVAILABLE)
    })

    it("sales channel ไม่มี stock location แล้ว (invalid_data ของ Medusa — complete ก็ล้มแบบเดียวกัน) → INSUFFICIENT_INVENTORY", async () => {
      const p = await product(2)
      const cartId = await cart([{ variantId: p.variantId, quantity: 1 }])
      await must(api.post(`/admin/stock-locations/${locationId}/sales-channels`, { remove: [salesChannelId] }, admin))
      const info = jest.spyOn(container.resolve(ContainerRegistrationKeys.LOGGER), "info")

      expect(await check(cartId)).toEqual(INSUFFICIENT)
      expect(unavailableLogs(info)).toEqual([
        `inventory-availability: unavailable ${JSON.stringify({ cart_id: cartId, type: "invalid_data" })}`,
      ])
    })

    it("(5) ไม่มี token → 401; token ของ customer B → 404 (ownership ADR-013)", async () => {
      const p = await product(2)
      const cartId = await cart([{ variantId: p.variantId, quantity: 1 }])

      expect((await check(cartId, storeHeadersFor(pk))).status).toBe(401)
      expect(await check(cartId, other)).toMatchObject({
        status: 404,
        data: { type: "not_found", message: STORE_RESOURCE_NOT_FOUND },
      })
    })

    it("(6) ไม่สร้าง reservation และไม่แก้ cart (updated_at คงเดิม) ทั้งกรณีพอและไม่พอ", async () => {
      const p = await product(2)
      const cartId = await cart([{ variantId: p.variantId, quantity: 2 }])
      const snapshot = async () => {
        const { data: reservations } = await query().graph({
          entity: "reservation",
          fields: ["id"],
          filters: { inventory_item_id: p.inventoryItemId! },
        })
        const { data: carts } = await query().graph({
          entity: "cart",
          fields: ["updated_at", "items.quantity"],
          filters: { id: cartId },
        })
        return { reservations: reservations.length, cart: JSON.stringify(carts[0]) }
      }
      const before = await snapshot()

      expect(await check(cartId)).toEqual(AVAILABLE)
      expect(await snapshot()).toEqual(before)

      await setStock(p.inventoryItemId!, 1)
      expect(await check(cartId)).toEqual(INSUFFICIENT)
      expect(await snapshot()).toEqual(before)
    })

    it("(7) cart ไม่มี line → available true; cart ที่ complete แล้ว → available true (ทาง complete เดิมจัดการ)", async () => {
      const emptyCartId = await cart([])
      expect(await check(emptyCartId)).toEqual(AVAILABLE)

      const p = await product(2)
      const cartId = await cart([{ variantId: p.variantId, quantity: 2 }])
      await setStock(p.inventoryItemId!, 0)
      await container.resolve(Modules.CART).updateCarts(cartId, { completed_at: new Date() })
      expect(await check(cartId)).toEqual(AVAILABLE)
    })

    // PAY-38a2 (spec 06 กฎข้อ 38a2, AC-318 (1), ADR-047 F1): ด่าน flash ของ validate hook ก่อน inventory — ลำดับเดียวกับตอน complete
    // (PROMOTION_ENDED → cap/สิทธิ์ต่อคนแบบ dry-run → inventory) และไม่นับ usage/units_sold/reservation
    describe("flash", () => {
      const HOUR = 60 * 60 * 1000
      let flashSale: FlashSaleModuleService
      let flashVariantId: string
      let flashInventoryItemId: string
      let shippingOptionId: string

      // อ่าน id ของข้อมูลจาก seed เท่านั้น (อยู่ใน snapshot ของ runner) — ข้อมูลของ test สร้างใน test เอง
      beforeAll(async () => {
        flashSale = container.resolve(FLASH_SALE_MODULE)
        const { data: products } = await query().graph({
          entity: "product",
          fields: ["variants.id", "variants.title", "variants.inventory_items.inventory_item_id"],
          filters: { handle: "t-shirt" },
        })
        const variant = products[0].variants.find((v) => v?.title === "L")!
        flashVariantId = variant.id
        flashInventoryItemId = variant.inventory_items![0]!.inventory_item_id
        const { data: options } = await query().graph({
          entity: "shipping_option",
          fields: ["id"],
          filters: { name: "Standard" },
        })
        shippingOptionId = options[0].id
      })

      // แคมเปญ flash (helper แบบเดียวกับ integration flash sale FS-3/FS-27): promotion อัตโนมัติลด 20% ของ variant + FlashSaleConfig; stock 10
      async function setupFlash(config: { per_customer_limit?: number | null; total_cap?: number | null }) {
        seq += 1
        const promotionModule = container.resolve(Modules.PROMOTION)
        const campaign = await promotionModule.createCampaigns({
          name: `PAY-38a2 flash ${seq}`,
          campaign_identifier: `PAY38A2-${seq}`,
          starts_at: new Date(Date.now() - HOUR),
          ends_at: new Date(Date.now() + HOUR),
        })
        await promotionModule.createPromotions([
          {
            code: `PAY38A2FLASH${seq}`,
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
        await flashSale.createFlashSaleConfigs({
          campaign_id: campaign.id,
          per_customer_limit: config.per_customer_limit ?? null,
          total_cap: config.total_cap ?? null,
          units_sold: 0,
        })
        await setStock(flashInventoryItemId, 10)
        return campaign.id
      }

      // cart ของลูกค้า 1 หน่วยราคา flash + shipping + payment session (manual) → พร้อม complete
      async function readyCart(customerId: string): Promise<string> {
        const { result } = await createCartWorkflow(container).run({
          input: {
            region_id: regionId,
            customer_id: customerId,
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
        await addShippingMethodToCartWorkflow(container).run({
          input: { cart_id: result.id, options: [{ id: shippingOptionId }] },
        })
        const { result: collection } = await createPaymentCollectionForCartWorkflow(container).run({
          input: { cart_id: result.id },
        })
        await createPaymentSessionsWorkflow(container).run({
          input: { payment_collection_id: collection.id, provider_id: "pp_system_default" },
        })
        return result.id
      }

      const completeOrder = async (cartId: string, headers: { headers: Record<string, string> }) => {
        const { data } = await must(api.post(`/store/carts/${cartId}/complete`, {}, headers))
        expect(data.type).toBe("order")
      }

      // cart ของ A มีราคา flash และ allocation ของ FS-29 ถูกบันทึกแล้ว
      async function flashCartOfOwner(campaignId: string) {
        const cartId = await readyCart(ownerId)
        const { data } = await must(api.get(`/store/carts/${cartId}?fields=*items.adjustments`, owner))
        expect(data.cart.items[0].adjustments.length).toBeGreaterThan(0)
        expect(await flashSale.listFlashSaleCartAllocations({ cart_id: cartId, campaign_id: campaignId })).toEqual([
          expect.objectContaining({ units: 1 }),
        ])
        return cartId
      }

      const flashState = async (campaignId: string, cartId: string) => ({
        units_sold: (await flashSale.listFlashSaleConfigs({ campaign_id: campaignId }))[0].units_sold,
        usage: (await flashSale.listFlashSaleUsages({ campaign_id: campaignId, customer_id: ownerId })).map((u) => u.units),
        reservations: (await flashSale.listFlashSaleReservations({ cart_id: cartId })).map((r) => r.units),
      })

      const blocked = (code: string) => ({ status: 200, data: { available: false, code } })

      it("(ก) total_cap 1 และลูกค้า B complete flash 1 หน่วยแล้ว → FLASH_SOLD_OUT", async () => {
        const campaignId = await setupFlash({ total_cap: 1 })
        const cartId = await flashCartOfOwner(campaignId)
        await completeOrder(await readyCart(otherId), other)
        const info = jest.spyOn(container.resolve(ContainerRegistrationKeys.LOGGER), "info")

        expect(await check(cartId)).toEqual(blocked("FLASH_SOLD_OUT"))
        // log เดิมของ PAY-38a1 ใช้กับ code ใหม่ด้วย
        expect(unavailableLogs(info)).toEqual([
          `inventory-availability: unavailable ${JSON.stringify({ cart_id: cartId, type: "conflict", code: "FLASH_SOLD_OUT" })}`,
        ])
      })

      it("(ข) per_customer_limit 1 และ A complete flash อีก cart 1 หน่วยแล้ว → FLASH_LIMIT_EXCEEDED", async () => {
        const campaignId = await setupFlash({ per_customer_limit: 1 })
        const cartId = await flashCartOfOwner(campaignId)
        await completeOrder(await readyCart(ownerId), owner)

        expect(await check(cartId)).toEqual(blocked("FLASH_LIMIT_EXCEEDED"))
      })

      it("(ค) แคมเปญ ends_at ผ่านไปแล้ว (cart ยังมี adjustment) → PROMOTION_ENDED", async () => {
        const campaignId = await setupFlash({})
        const cartId = await flashCartOfOwner(campaignId)
        await container
          .resolve(Modules.PROMOTION)
          .updateCampaigns({ id: campaignId, ends_at: new Date(Date.now() - 60 * 1000) })

        expect(await check(cartId)).toEqual(blocked("PROMOTION_ENDED"))
      })

      it("(ง) flash ขายหมด + สต็อกไม่พอพร้อมกัน → code ของ flash (ลำดับเดียวกับ complete)", async () => {
        const campaignId = await setupFlash({ total_cap: 1 })
        const cartId = await flashCartOfOwner(campaignId)
        await completeOrder(await readyCart(otherId), other)
        await setStock(flashInventoryItemId, 0)

        expect(await check(cartId)).toEqual(blocked("FLASH_SOLD_OUT"))
      })

      it("(จ) ยังอยู่ในสิทธิ์ → true; เรียก 3 ครั้งไม่นับ usage/units_sold/reservation; complete ต่อนับเพิ่ม 1 เท่านั้น", async () => {
        const campaignId = await setupFlash({ per_customer_limit: 2, total_cap: 5 })
        const cartId = await flashCartOfOwner(campaignId)
        await completeOrder(await readyCart(ownerId), owner) // A มี usage 1 แล้ว — preview ต้องไม่บวกเพิ่มบนแถวเดิม
        const before = await flashState(campaignId, cartId)
        expect(before).toEqual({ units_sold: 1, usage: [1], reservations: [] })
        const preview = jest.spyOn(flashSale, "previewReserveForCart")

        for (let i = 0; i < 3; i++) {
          expect(await check(cartId)).toEqual(AVAILABLE)
        }

        // ด่าน flash ทำงานจริง (dry-run) ทุกครั้ง แต่ไม่มีอะไรถูกบันทึก
        expect(preview).toHaveBeenCalledTimes(3)
        expect(await flashState(campaignId, cartId)).toEqual(before)

        await completeOrder(cartId, owner)
        expect(await flashState(campaignId, cartId)).toEqual({ units_sold: 2, usage: [2], reservations: [1] })
      })

      // PAY-N1 (spec 06 กฎข้อ 39a, AC-485 (1)): cart ที่มี reservation อยู่ (กำลัง complete) → ข้ามด่าน flash
      const reserveFor = (cartId: string, campaignId: string) =>
        flashSale.reserveForCart({ cart_id: cartId, customer_id: ownerId, campaigns: [{ campaign_id: campaignId, units: 1 }] })

      it("(ฉ) PAY-N1 total_cap 1 และ cart ของ A จองไว้แล้ว (กำลัง complete) → true ไม่นับซ้ำ; release แล้วด่าน flash ยังกัน cart ของ B", async () => {
        const campaignId = await setupFlash({ total_cap: 1 })
        const cartId = await flashCartOfOwner(campaignId)
        const otherCartId = await readyCart(otherId)
        await reserveFor(cartId, campaignId)
        const before = await flashState(campaignId, cartId)
        expect(before).toEqual({ units_sold: 1, usage: [1], reservations: [1] })

        expect(await check(cartId)).toEqual(AVAILABLE)
        expect(await flashState(campaignId, cartId)).toEqual(before)

        // PAY-N3 (กฎข้อ 41b, AC-496 (2)): ระหว่าง A ถือ reservation การข้ามด่าน flash ผูกกับ cart ของ A เท่านั้น — cart ของ B ยังถูกกัน
        expect(await check(otherCartId, other)).toEqual(blocked("FLASH_SOLD_OUT"))
        expect(await flashState(campaignId, cartId)).toEqual(before)

        // ไม่มี reservation แล้ว → ด่าน flash กลับมาทำงาน: cap เต็มจาก order อื่นของ A → cart ของ B ได้ FLASH_SOLD_OUT
        await flashSale.releaseCartReservations(cartId)
        await completeOrder(await readyCart(ownerId), owner)
        expect(await check(otherCartId, other)).toEqual(blocked("FLASH_SOLD_OUT"))
      })

      it("(ช) PAY-N1 total_cap 2 และ cart ของ A จองไว้แล้ว (preview เดิมชน unique) → true ไม่นับซ้ำ", async () => {
        const campaignId = await setupFlash({ total_cap: 2 })
        const cartId = await flashCartOfOwner(campaignId)
        await reserveFor(cartId, campaignId)
        const before = await flashState(campaignId, cartId)
        expect(before).toEqual({ units_sold: 1, usage: [1], reservations: [1] })

        expect(await check(cartId)).toEqual(AVAILABLE)
        expect(await flashState(campaignId, cartId)).toEqual(before)
      })
    })
  },
})
