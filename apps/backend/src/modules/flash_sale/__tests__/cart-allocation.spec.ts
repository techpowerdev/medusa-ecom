import { moduleIntegrationTestRunner } from "@medusajs/test-utils"
import { FLASH_SALE_MODULE } from ".."
import FlashSaleCartAllocation from "../models/flash-sale-cart-allocation"
import FlashSaleConfig from "../models/flash-sale-config"
import FlashSaleReservation from "../models/flash-sale-reservation"
import FlashSaleUsage from "../models/flash-sale-usage"
import FlashSaleModuleService from "../service"

jest.setTimeout(60 * 1000)

// FS-29 (spec 03 รอบ 52 "Data model" + "Workflows / hooks", AC-36): allocation ต่อ line ของ cart
moduleIntegrationTestRunner<FlashSaleModuleService>({
  moduleName: FLASH_SALE_MODULE,
  moduleModels: [FlashSaleConfig, FlashSaleUsage, FlashSaleReservation, FlashSaleCartAllocation],
  resolve: "./src/modules/flash_sale",
  testSuite: ({ service }) => {
    const row = (over: Record<string, unknown> = {}) => ({
      line_item_id: "item_1",
      variant_id: "variant_1",
      campaign_id: "camp_1",
      quantity: 3,
      units: 1,
      ...over,
    })

    const rowsOf = async (cart_id: string) =>
      (await service.listFlashSaleCartAllocations({ cart_id }, { order: { line_item_id: "ASC", campaign_id: "ASC" } })).map(
        ({ cart_id, line_item_id, variant_id, campaign_id, quantity, units }) => ({
          cart_id,
          line_item_id,
          variant_id,
          campaign_id,
          quantity,
          units,
        })
      )

    describe("replaceCartAllocations", () => {
      it("inserts the rows of a cart and returns the previous set (empty at first)", async () => {
        const previous = await service.replaceCartAllocations("cart_1", [
          row(),
          row({ line_item_id: "item_2", variant_id: "variant_2", quantity: 2, units: 0 }),
        ])

        expect(previous).toEqual([])
        expect(await rowsOf("cart_1")).toEqual([
          { cart_id: "cart_1", ...row() },
          { cart_id: "cart_1", ...row({ line_item_id: "item_2", variant_id: "variant_2", quantity: 2, units: 0 }) },
        ])
        const [first] = await service.listFlashSaleCartAllocations({ cart_id: "cart_1" })
        expect(first.id).toMatch(/^fsalloc_/)
      })

      it("replaces the whole set of the cart and returns the old rows; other carts untouched", async () => {
        await service.replaceCartAllocations("cart_1", [row(), row({ line_item_id: "item_2" })])
        await service.replaceCartAllocations("cart_2", [row({ units: 2 })])

        const previous = await service.replaceCartAllocations("cart_1", [row({ quantity: 4, units: 2 })])

        expect(previous).toEqual(
          expect.arrayContaining([
            expect.objectContaining(row()),
            expect.objectContaining(row({ line_item_id: "item_2" })),
          ])
        )
        expect(previous).toHaveLength(2)
        expect(await rowsOf("cart_1")).toEqual([{ cart_id: "cart_1", ...row({ quantity: 4, units: 2 }) }])
        expect(await rowsOf("cart_2")).toEqual([{ cart_id: "cart_2", ...row({ units: 2 }) }])
      })

      it("an empty set clears the cart", async () => {
        await service.replaceCartAllocations("cart_1", [row()])
        await service.replaceCartAllocations("cart_1", [])
        expect(await rowsOf("cart_1")).toEqual([])
      })

      it("rejects units > quantity and keeps the previous set (single transaction)", async () => {
        await service.replaceCartAllocations("cart_1", [row()])

        await expect(
          service.replaceCartAllocations("cart_1", [row({ line_item_id: "item_2" }), row({ quantity: 1, units: 2 })])
        ).rejects.toThrow()

        expect(await rowsOf("cart_1")).toEqual([{ cart_id: "cart_1", ...row() }])
      })

      it("rejects negative units", async () => {
        await expect(service.replaceCartAllocations("cart_1", [row({ units: -1 })])).rejects.toThrow()
        expect(await rowsOf("cart_1")).toEqual([])
      })

      it("rejects a duplicate (cart, line, campaign) but allows one line in two campaigns", async () => {
        await expect(service.replaceCartAllocations("cart_1", [row(), row()])).rejects.toThrow()

        await service.replaceCartAllocations("cart_1", [row(), row({ campaign_id: "camp_2" })])
        expect(await rowsOf("cart_1")).toHaveLength(2)
      })
    })

    describe("restoreCartAllocations", () => {
      it("puts back the previous set and is idempotent", async () => {
        await service.replaceCartAllocations("cart_1", [row()])
        const previous = await service.replaceCartAllocations("cart_1", [row({ quantity: 5, units: 2 })])

        await service.restoreCartAllocations("cart_1", previous)
        await service.restoreCartAllocations("cart_1", previous)

        expect(await rowsOf("cart_1")).toEqual([{ cart_id: "cart_1", ...row() }])
      })

      it("restoring an empty previous set clears the cart", async () => {
        const previous = await service.replaceCartAllocations("cart_1", [row()])
        await service.restoreCartAllocations("cart_1", previous)
        expect(await rowsOf("cart_1")).toEqual([])
      })
    })
  },
})
