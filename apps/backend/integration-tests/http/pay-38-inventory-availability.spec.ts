import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { createInventoryLevelsWorkflow, createProductsWorkflow } from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"
import { createAdminUser } from "../helpers/admin"
import { STORE_RESOURCE_NOT_FOUND } from "../../src/lib/store-ownership"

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
    let container: MedusaContainer
    let pk: string
    let regionId: string
    let salesChannelId: string
    let locationId: string
    let owner: { headers: Record<string, string> }
    let other: { headers: Record<string, string> }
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
  },
})
