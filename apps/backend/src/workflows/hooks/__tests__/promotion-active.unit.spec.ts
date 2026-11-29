import { MedusaError, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { PROMOTION_ENDED, assertPromotionsActive } from "../promotion-active"

// FS-27 (spec 03 กฎข้อ 32, AC-34 e): complete ได้เฉพาะเมื่อทุก promotion ของ adjustment ยัง active ตามนิยามของ Medusa
function setup(activeIds: string[]) {
  const listActivePromotions = jest.fn(async (filters: { id: string[] }) =>
    filters.id.filter((id) => activeIds.includes(id)).map((id) => ({ id }))
  )
  const container = {
    resolve: (key: string) => (key === Modules.PROMOTION ? { listActivePromotions } : undefined),
  } as unknown as MedusaContainer
  return { container, listActivePromotions }
}

const line = (...promotionIds: (string | null | undefined)[]) => ({
  adjustments: promotionIds.map((promotion_id) => ({ promotion_id })),
})

describe("assertPromotionsActive (FS-27)", () => {
  it("ไม่มี adjustment → ผ่านโดยไม่เรียก module", async () => {
    const { container, listActivePromotions } = setup([])

    await assertPromotionsActive(container, { items: [{ adjustments: [] }, null], shipping_methods: null })

    expect(listActivePromotions).not.toHaveBeenCalled()
  })

  it("adjustment ที่ promotion_id เป็น null/ว่าง ถูกข้าม (กฎ 32a) → ไม่เรียก module", async () => {
    const { container, listActivePromotions } = setup([])

    await assertPromotionsActive(container, { items: [line(null, "", undefined)] })

    expect(listActivePromotions).not.toHaveBeenCalled()
  })

  it("ทุก id active → ผ่าน และเรียก listActivePromotions ครั้งเดียวด้วย id ไม่ซ้ำจาก items + shipping_methods", async () => {
    const { container, listActivePromotions } = setup(["promo_a", "promo_b"])

    await assertPromotionsActive(container, {
      items: [line("promo_a"), line("promo_a", null)],
      shipping_methods: [line("promo_b")],
    })

    expect(listActivePromotions).toHaveBeenCalledTimes(1)
    expect(listActivePromotions.mock.calls[0][0]).toEqual({ id: ["promo_a", "promo_b"] })
  })

  it("มี id ที่ไม่ active (เช่นใน shipping_methods) → throw CONFLICT code PROMOTION_ENDED", async () => {
    const { container } = setup(["promo_a"])

    const error = await assertPromotionsActive(container, {
      items: [line("promo_a")],
      shipping_methods: [line("promo_gone")],
    }).catch((e) => e)

    expect(error).toBeInstanceOf(MedusaError)
    expect(error).toMatchObject({ type: MedusaError.Types.CONFLICT, code: PROMOTION_ENDED })
    expect(error.message).toMatch(/\S/)
  })
})
