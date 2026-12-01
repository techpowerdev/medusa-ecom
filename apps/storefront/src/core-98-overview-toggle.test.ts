import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

// CORE-98 (spec 01 กฎข้อ 154a/b/d, AC-195): overview เมื่อ GB-8 อ่านล้ม/มีแต่กลุ่ม และจำนวนของ toggle "เฉพาะสินค้าลดราคา"
// ส่วน focus ของ `SearchPagination` (กฎข้อ 154c) อยู่ใน e2e `core-98-search-pagination-focus.spec.ts`

const retrieveCustomer = vi.fn()
const listOrders = vi.fn()
const listGroupBuyMemberships = vi.fn()
const useToggleRefinement = vi.fn()

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("notFound")
  },
  redirect: () => {
    throw new Error("redirect")
  },
  useParams: () => ({ countryCode: "th" }),
}))
vi.mock("@lib/data/customer", () => ({
  retrieveCustomer: () => retrieveCustomer(),
}))
vi.mock("@lib/data/orders", () => ({
  listOrders: (...a: unknown[]) => listOrders(...a),
}))
vi.mock("@lib/data/group-buy", () => ({
  listGroupBuyMemberships: (...a: unknown[]) => listGroupBuyMemberships(...a),
}))
vi.mock("@modules/account/components/add-variant-error", () => ({
  default: () => null,
}))
vi.mock("@lib/config", () => ({ sdk: {} }))
vi.mock("react-instantsearch", () => ({
  useToggleRefinement: (...a: unknown[]) => useToggleRefinement(...a),
}))

const count = (html: string, testId: string) =>
  html.match(new RegExp(`data-testid="${testId}"`, "g"))?.length ?? 0

/** `<ul>` ที่ไม่มี `<li>` อยู่ข้างใน (รวม `<ul>` ที่มีลูกเป็น element อื่นล้วน) */
const emptyLists = (html: string) =>
  (html.match(/<ul\b[^>]*>[\s\S]*?<\/ul>/g) ?? []).filter((ul) => !/<li\b/.test(ul))

const renderOverview = async () => {
  const { default: OverviewTemplate } = await import(
    "./app/[countryCode]/(main)/account/@dashboard/page"
  )
  return renderToStaticMarkup(
    await OverviewTemplate({
      params: Promise.resolve({ countryCode: "th" }),
      searchParams: Promise.resolve({}),
    })
  )
}

const order = {
  id: "order_1",
  display_id: 7,
  created_at: "2026-11-30T10:00:00.000Z",
  total: 100,
  currency_code: "thb",
}

describe("overview ของบัญชี (กฎข้อ 154a/154b)", () => {
  beforeEach(() => {
    retrieveCustomer.mockReset().mockResolvedValue({
      id: "cus_1",
      first_name: "ก",
      email: "a@b.c",
      addresses: [],
    })
    listOrders.mockReset()
    listGroupBuyMemberships.mockReset()
  })

  it("GB-8 อ่านล้ม + ไม่มี order → ไม่บอกว่า ยังไม่มีคำสั่งซื้อ และไม่มี ul ว่าง (แบบหน้า orders — spec 04 กฎข้อ 32e1)", async () => {
    listOrders.mockResolvedValue({ orders: [], count: 0 })
    listGroupBuyMemberships.mockResolvedValue(null)
    const html = await renderOverview()
    expect(count(html, "no-orders-message")).toBe(0)
    expect(emptyLists(html)).toEqual([])
  })

  it("มีแต่ membership กลุ่ม → ไม่มี ul ที่ไม่มี li และไม่มี no-orders-message", async () => {
    listOrders.mockResolvedValue({ orders: [], count: 0 })
    listGroupBuyMemberships.mockResolvedValue({ memberships: [{ id: "m_1" }], count: 1 })
    const html = await renderOverview()
    expect(count(html, "orders-wrapper")).toBe(0)
    expect(emptyLists(html)).toEqual([])
    expect(count(html, "no-orders-message")).toBe(0)
    expect(count(html, "overview-orders-view-all")).toBe(1)
  })

  it("ไม่มีทั้ง order และ membership → no-orders-message ไม่อยู่ใน ul", async () => {
    listOrders.mockResolvedValue({ orders: [], count: 0 })
    listGroupBuyMemberships.mockResolvedValue({ memberships: [], count: 0 })
    const html = await renderOverview()
    expect(count(html, "no-orders-message")).toBe(1)
    expect(emptyLists(html)).toEqual([])
  })

  it("มี order → orders-wrapper มี li ของ order และไม่มี no-orders-message (ไม่ว่า GB-8 จะล้มหรือไม่)", async () => {
    listOrders.mockResolvedValue({ orders: [order], count: 1 })
    listGroupBuyMemberships.mockResolvedValue(null)
    const html = await renderOverview()
    expect(html).toMatch(/<ul[^>]*data-testid="orders-wrapper"[^>]*><li[^>]*data-testid="order-wrapper"/)
    expect(count(html, "order-wrapper")).toBe(1)
    expect(count(html, "no-orders-message")).toBe(0)
    expect(count(html, "overview-orders-view-all")).toBe(1)
  })
})

describe("toggle เฉพาะสินค้าลดราคา (กฎข้อ 154d)", () => {
  const renderToggle = async (value: Record<string, unknown>) => {
    useToggleRefinement.mockReturnValue({ value, refine: vi.fn(), canRefine: true })
    const { default: OnSaleToggle } = await import(
      "@modules/store/components/store-refinements/on-sale-toggle"
    )
    return renderToStaticMarkup(createElement(OnSaleToggle, { currencyCode: "thb" }))
  }

  // connector: `value.count` = จำนวนของสถานะถัดไป → ตอนเปิดอยู่ value.count = จำนวนเมื่อปิด (2) ต่างจาก onFacetValue.count (1)
  it("เปิดอยู่: แสดงจำนวนของสถานะเปิด (onFacetValue.count = 1) ไม่ใช่ value.count (2)", async () => {
    const html = await renderToggle({
      name: "on_sale_thb",
      isRefined: true,
      count: 2,
      onFacetValue: { isRefined: true, count: 1 },
      offFacetValue: { isRefined: false, count: 2 },
    })
    expect(html).toContain("(1)")
    expect(html).not.toContain("(2)")
  })

  // สถานะปิด: connector ให้ value.count = จำนวนของสถานะเปิด (ถัดไป) = onFacetValue.count
  it("ปิดอยู่: แสดงจำนวนของสถานะเปิด (1)", async () => {
    const html = await renderToggle({
      name: "on_sale_thb",
      isRefined: false,
      count: 1,
      onFacetValue: { isRefined: false, count: 1 },
      offFacetValue: { isRefined: false, count: 2 },
    })
    expect(html).toContain("(1)")
    expect(html).not.toContain("(2)")
  })
})
