import { beforeEach, describe, expect, it, vi } from "vitest"

// GB-34 (spec 04 กฎข้อ 60, AC-234): หน้า /<cc>/account/orders/details/<id> ของ draft order กลุ่ม (ไม่อยู่ใน store orders)
// → redirect ไปหน้าจ่ายเงินของ order (PAY-3b); order ที่ไม่ใช่ของลูกค้า/ไม่มี/อ่านล้ม → 404 ตามเดิม
const retrieveOrder = vi.fn()
const retrieveGroupBuyOrder = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/data/orders", () => ({ retrieveOrder: (...a: unknown[]) => retrieveOrder(...a) }))
vi.mock("@lib/data/group-buy", () => ({ retrieveGroupBuyOrder: (...a: unknown[]) => retrieveGroupBuyOrder(...a) }))
vi.mock("@lib/data/returns", () => ({ retrieveReturnWindowDays: vi.fn().mockResolvedValue(null) }))
vi.mock("@lib/data/flash-sales", () => ({ getOrderFlashAllocations: vi.fn().mockResolvedValue(null) }))
vi.mock("@modules/order/templates/order-details-template", () => ({ default: () => null }))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`)
  },
  notFound: () => {
    throw new Error("NOT_FOUND")
  },
}))

const PAGE = "./app/[countryCode]/(main)/account/@dashboard/orders/details/[id]/page"
const props = (id: string, countryCode = "th") => ({ params: Promise.resolve({ countryCode, id }) })

beforeEach(() => {
  retrieveOrder.mockReset()
  retrieveGroupBuyOrder.mockReset()
})

describe("OrderDetailPage (กฎข้อ 60)", () => {
  it("(a) order ปกติ → template เดิม และไม่เรียก retrieveGroupBuyOrder", async () => {
    retrieveOrder.mockResolvedValue({ id: "order_1", display_id: 7, region_id: "reg_1", items: [] })
    const { default: Page } = await import(PAGE)
    const el = await Page(props("order_1"))
    expect(el.props.order.id).toBe("order_1")
    expect(retrieveGroupBuyOrder).not.toHaveBeenCalled()
  })

  it("(b) retrieveOrder null + GB-8 คืน draft order → redirect หน้าจ่ายเงินของ order (country จาก params)", async () => {
    retrieveOrder.mockResolvedValue(null)
    retrieveGroupBuyOrder.mockResolvedValue({ order: { id: "order_draft" } })
    const { default: Page } = await import(PAGE)
    await expect(Page(props("order_draft"))).rejects.toThrow("REDIRECT /th/account/orders/order_draft/pay")
    expect(retrieveGroupBuyOrder).toHaveBeenCalledWith("order_draft")
    retrieveGroupBuyOrder.mockClear()
    await expect(Page(props("order_draft", "la"))).rejects.toThrow("REDIRECT /la/account/orders/order_draft/pay")
  })

  it("(b) retrieveOrder ล้ม (throw) + GB-8 คืน draft order → redirect", async () => {
    retrieveOrder.mockRejectedValue(new Error("404"))
    retrieveGroupBuyOrder.mockResolvedValue({ order: { id: "order_draft" } })
    const { default: Page } = await import(PAGE)
    await expect(Page(props("order_draft"))).rejects.toThrow("REDIRECT /th/account/orders/order_draft/pay")
  })

  it("(b) GB-8 null (ไม่ใช่ของลูกค้า/ไม่มี) → notFound ไม่ redirect", async () => {
    retrieveOrder.mockResolvedValue(null)
    retrieveGroupBuyOrder.mockResolvedValue(null)
    const { default: Page } = await import(PAGE)
    await expect(Page(props("order_other"))).rejects.toThrow("NOT_FOUND")
  })

  it("(b) GB-8 throw (อ่านล้ม) → notFound", async () => {
    retrieveOrder.mockResolvedValue(null)
    retrieveGroupBuyOrder.mockRejectedValue(new Error("500"))
    const { default: Page } = await import(PAGE)
    await expect(Page(props("order_x"))).rejects.toThrow("NOT_FOUND")
  })
})

describe("generateMetadata (กฎข้อ 60c)", () => {
  it("order พบ → title มีเลขคำสั่งซื้อตามเดิม", async () => {
    retrieveOrder.mockResolvedValue({ id: "order_1", display_id: 7 })
    const { generateMetadata } = await import(PAGE)
    await expect(generateMetadata(props("order_1"))).resolves.toMatchObject({ title: "คำสั่งซื้อ #7" })
  })

  it("id ที่ไม่พบไม่ throw notFound → metadata ทั่วไป และไม่ยิง GB-8", async () => {
    retrieveOrder.mockResolvedValue(null)
    const { generateMetadata } = await import(PAGE)
    await expect(generateMetadata(props("order_draft"))).resolves.toMatchObject({ title: "คำสั่งซื้อ" })
    retrieveOrder.mockRejectedValue(new Error("404"))
    await expect(generateMetadata(props("order_draft"))).resolves.toMatchObject({ title: "คำสั่งซื้อ" })
    expect(retrieveGroupBuyOrder).not.toHaveBeenCalled()
  })
})
