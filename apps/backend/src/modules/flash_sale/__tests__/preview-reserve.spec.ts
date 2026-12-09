import { moduleIntegrationTestRunner } from "@medusajs/test-utils"
import { FLASH_SALE_MODULE } from ".."
import { FLASH_LIMIT_EXCEEDED, FLASH_SOLD_OUT } from "../errors"
import FlashSaleConfig from "../models/flash-sale-config"
import FlashSaleReservation from "../models/flash-sale-reservation"
import FlashSaleUsage from "../models/flash-sale-usage"
import FlashSaleModuleService from "../service"

jest.setTimeout(60 * 1000)

// PAY-38a2 (spec 06 กฎข้อ 38a2, AC-318 (2), ADR-047 F1): dry-run ของ reserveForCart — ผลเดียวกัน (ผ่าน/FLASH_SOLD_OUT/FLASH_LIMIT_EXCEEDED)
// แต่ transaction rollback เสมอ: usage, units_sold และ reservation ไม่เปลี่ยน
moduleIntegrationTestRunner<FlashSaleModuleService>({
  moduleName: FLASH_SALE_MODULE,
  moduleModels: [FlashSaleConfig, FlashSaleUsage, FlashSaleReservation],
  resolve: "./src/modules/flash_sale",
  testSuite: ({ service }) => {
    const state = async (campaign_id: string) => ({
      units_sold: (await service.listFlashSaleConfigs({ campaign_id }))[0].units_sold,
      usages: (await service.listFlashSaleUsages({ campaign_id })).map((u) => [u.customer_id, u.units]),
      reservations: (await service.listFlashSaleReservations({ campaign_id })).map((r) => [r.cart_id, r.units]),
    })

    const rejectionCode = (promise: Promise<unknown>) =>
      promise.then(
        () => "resolved",
        (e: { code?: string }) => e.code
      )

    const input = (units: number, customer_id = "cus_1") => ({
      cart_id: "cart_preview",
      customer_id,
      campaigns: [{ campaign_id: "camp_1", units }],
    })

    describe("previewReserveForCart", () => {
      it("ยังอยู่ในสิทธิ์ → คืนรายการเดียวกับ reserveForCart แต่ไม่มีแถว/ตัวนับเปลี่ยน (เรียกซ้ำ 3 ครั้ง)", async () => {
        await service.createFlashSaleConfigs({ campaign_id: "camp_1", per_customer_limit: 2, total_cap: 5 })
        await service.reserveForCart({ cart_id: "cart_prev", customer_id: "cus_1", campaigns: [{ campaign_id: "camp_1", units: 1 }] })
        const before = await state("camp_1")

        for (let i = 0; i < 3; i++) {
          await expect(service.previewReserveForCart(input(1))).resolves.toEqual([{ campaign_id: "camp_1", units: 1 }])
        }

        expect(await state("camp_1")).toEqual(before)
        expect(before).toEqual({ units_sold: 1, usages: [["cus_1", 1]], reservations: [["cart_prev", 1]] })
      })

      it("ลูกค้าใหม่ (ยังไม่มีแถว usage) → ไม่มีแถว usage ถูกสร้าง", async () => {
        await service.createFlashSaleConfigs({ campaign_id: "camp_1", per_customer_limit: 2, total_cap: 5 })

        await expect(service.previewReserveForCart(input(2, "cus_new"))).resolves.toEqual([{ campaign_id: "camp_1", units: 2 }])

        expect(await state("camp_1")).toEqual({ units_sold: 0, usages: [], reservations: [] })
      })

      it("เกิน total_cap → FLASH_SOLD_OUT และไม่มีอะไรเปลี่ยน", async () => {
        await service.createFlashSaleConfigs({ campaign_id: "camp_1", total_cap: 1 })
        await service.reserveForCart({ cart_id: "cart_b", customer_id: "cus_b", campaigns: [{ campaign_id: "camp_1", units: 1 }] })
        const before = await state("camp_1")

        expect(await rejectionCode(service.previewReserveForCart(input(1)))).toBe(FLASH_SOLD_OUT)
        expect(await state("camp_1")).toEqual(before)
      })

      it("เกิน per_customer_limit → FLASH_LIMIT_EXCEEDED และไม่มีอะไรเปลี่ยน", async () => {
        await service.createFlashSaleConfigs({ campaign_id: "camp_1", per_customer_limit: 1 })
        await service.reserveForCart({ cart_id: "cart_a1", customer_id: "cus_1", campaigns: [{ campaign_id: "camp_1", units: 1 }] })
        const before = await state("camp_1")

        expect(await rejectionCode(service.previewReserveForCart(input(1)))).toBe(FLASH_LIMIT_EXCEEDED)
        expect(await state("camp_1")).toEqual(before)
      })

      it("reserveForCart หลัง preview ยังจองได้ตามปกติ (นับเพิ่มครั้งเดียว)", async () => {
        await service.createFlashSaleConfigs({ campaign_id: "camp_1", per_customer_limit: 1, total_cap: 1 })

        await service.previewReserveForCart(input(1))
        await service.previewReserveForCart(input(1))
        await expect(service.reserveForCart(input(1))).resolves.toEqual([{ campaign_id: "camp_1", units: 1 }])

        expect(await state("camp_1")).toEqual({ units_sold: 1, usages: [["cus_1", 1]], reservations: [["cart_preview", 1]] })
      })
    })
  },
})
