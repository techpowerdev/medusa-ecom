import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { FLASH_SALE_MODULE } from "../../../modules/flash_sale"
import { checkFlashSaleForCart, flashCampaignsForCart } from "../flash-sale-reservation"

// PAY-38a2 (spec 06 กฎข้อ 38a2, ADR-047 F1): หา campaign/units/customer ร่วมกับ reserve เดิม แล้วตรวจแบบ dry-run
// (previewReserveForCart) โดยไม่ถือ lock และไม่เรียก reserveForCart
describe("flashCampaignsForCart / checkFlashSaleForCart (PAY-38a2)", () => {
  const flashLine = { id: "item_1", quantity: 2, adjustments: [{ promotion_id: "promo_1" }] }

  function setup({
    configs = [{ campaign_id: "camp_1" }],
    preview = async () => [] as unknown[],
    reservations = [] as unknown[],
  } = {}) {
    const flashSale = {
      listFlashSaleReservations: jest.fn(async (..._args: unknown[]) => reservations),
      listFlashSaleConfigs: jest.fn(async () => configs),
      listFlashSaleCartAllocations: jest.fn(async () => [
        { line_item_id: "item_1", campaign_id: "camp_1", quantity: 2, units: 1 },
      ]),
      reserveForCart: jest.fn(),
      previewReserveForCart: jest.fn(preview),
    }
    const locking = { execute: jest.fn() }
    const query = { graph: jest.fn(async () => ({ data: [{ id: "promo_1", campaign_id: "camp_1" }] })) }
    const deps: Record<string, unknown> = {
      [ContainerRegistrationKeys.QUERY]: query,
      [ContainerRegistrationKeys.LOGGER]: { shouldLog: () => false },
      [Modules.LOCKING]: locking,
      [FLASH_SALE_MODULE]: flashSale,
    }
    const container = { resolve: (key: string) => deps[key] } as unknown as MedusaContainer
    return { container, flashSale, locking, query }
  }

  it("flashCampaignsForCart: units จาก allocation + customer ของ cart", async () => {
    const { container } = setup()
    await expect(
      flashCampaignsForCart(container, { id: "cart_1", customer_id: "cus_1", items: [flashLine] })
    ).resolves.toEqual({ customer_id: "cus_1", campaigns: [{ campaign_id: "camp_1", units: 1 }] })
  })

  it("flashCampaignsForCart: ไม่มี adjustment / campaign ไม่มี config → undefined", async () => {
    const { container } = setup({ configs: [] })
    await expect(flashCampaignsForCart(container, { id: "cart_1", customer_id: "cus_1", items: [] })).resolves.toBeUndefined()
    await expect(
      flashCampaignsForCart(container, { id: "cart_1", customer_id: "cus_1", items: [flashLine] })
    ).resolves.toBeUndefined()
  })

  it("flashCampaignsForCart: มี flash แต่ไม่มี customer → NOT_ALLOWED เดิม", async () => {
    const { container } = setup()
    await expect(flashCampaignsForCart(container, { id: "cart_1", items: [flashLine] })).rejects.toMatchObject({
      type: MedusaError.Types.NOT_ALLOWED,
    })
  })

  it("checkFlashSaleForCart: เรียก previewReserveForCart อาร์กิวเมนต์เดียว (ไม่ส่ง context) ไม่ถือ lock ไม่เรียก reserveForCart", async () => {
    const { container, flashSale, locking } = setup()
    await checkFlashSaleForCart(container, { id: "cart_1", customer: { id: "cus_1" }, items: [flashLine] })

    expect(flashSale.previewReserveForCart).toHaveBeenCalledTimes(1)
    expect(flashSale.previewReserveForCart.mock.calls[0]).toEqual([
      { cart_id: "cart_1", customer_id: "cus_1", campaigns: [{ campaign_id: "camp_1", units: 1 }] },
    ])
    expect(locking.execute).not.toHaveBeenCalled()
    expect(flashSale.reserveForCart).not.toHaveBeenCalled()
  })

  it("checkFlashSaleForCart: ไม่มี flash → ไม่เรียก preview; error ของ preview ส่งต่อ", async () => {
    const none = setup({ configs: [] })
    await checkFlashSaleForCart(none.container, { id: "cart_1", customer_id: "cus_1", items: [flashLine] })
    expect(none.flashSale.previewReserveForCart).not.toHaveBeenCalled()

    const soldOut = new MedusaError(MedusaError.Types.CONFLICT, "This flash sale is sold out", "FLASH_SOLD_OUT")
    const failing = setup({
      preview: async () => {
        throw soldOut
      },
    })
    await expect(
      checkFlashSaleForCart(failing.container, { id: "cart_1", customer_id: "cus_1", items: [flashLine] })
    ).rejects.toBe(soldOut)
  })

  // PAY-N1 (spec 06 กฎข้อ 39a): cart ที่มี reservation อยู่ = กำลัง complete → ข้ามด่าน flash
  it("checkFlashSaleForCart: cart มี reservation ที่ยังไม่ release → ไม่เรียก preview (อ่านแค่ released_at null)", async () => {
    const { container, flashSale, query } = setup({ reservations: [{ id: "fsres_1" }] })
    await checkFlashSaleForCart(container, { id: "cart_1", customer_id: "cus_1", items: [flashLine] })

    expect(flashSale.listFlashSaleReservations).toHaveBeenCalledWith(
      { cart_id: "cart_1", released_at: null },
      expect.objectContaining({ take: 1 })
    )
    expect(flashSale.previewReserveForCart).not.toHaveBeenCalled()
    expect(query.graph).not.toHaveBeenCalled()
  })
})
