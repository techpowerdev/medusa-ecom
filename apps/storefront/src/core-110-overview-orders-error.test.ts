import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

// CORE-110 (spec 01 กฎข้อ 171, AC-242): overview ของบัญชีเมื่อ `listOrders` หรือ GB-8 อ่านล้ม
// ไม่บอกว่า "ยังไม่มีคำสั่งซื้อ" และไม่ปล่อยส่วน "คำสั่งซื้อล่าสุด" ว่างเงียบ (แบบกฎข้อ 154a)

const retrieveCustomer = vi.fn()
const listOrders = vi.fn()
const listGroupBuyMemberships = vi.fn()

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

const ORDERS_ERROR = "โหลดคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
// ข้อความเดียวกับ `group-orders-error` ของหน้า orders (account-group-orders)
const GROUP_ORDERS_ERROR = "โหลดคำสั่งซื้อแบบกลุ่มไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
const THAI = /[฀-๿]/

const count = (html: string, testId: string) =>
  html.match(new RegExp(`data-testid="${testId}"`, "g"))?.length ?? 0

/** ข้อความภายใน element ที่มี testid นี้ (element แรก) */
const textOf = (html: string, testId: string) => {
  const m = html.match(
    new RegExp(`<(\\w+)[^>]*data-testid="${testId}"[^>]*>([\\s\\S]*?)</\\1>`)
  )
  return m ? m[2].replace(/<[^>]+>/g, "") : null
}

const classOf = (html: string, testId: string) =>
  html.match(new RegExp(`<\\w+[^>]*class="([^"]*)"[^>]*data-testid="${testId}"`))?.[1] ??
  html.match(new RegExp(`<\\w+[^>]*data-testid="${testId}"[^>]*class="([^"]*)"`))?.[1] ??
  null

const renderPage = async () => {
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

describe("overview ของบัญชีเมื่อ listOrders/GB-8 อ่านล้ม (กฎข้อ 171)", () => {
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

  it("(ก) listOrders ล้ม + GB-8 = 0 → ไม่มี no-orders-message และแสดง overview-orders-error ข้อความโหลดคำสั่งซื้อไม่สำเร็จ", async () => {
    listOrders.mockRejectedValue(new Error("500"))
    listGroupBuyMemberships.mockResolvedValue({ memberships: [], count: 0 })
    const html = await renderPage()
    expect(count(html, "no-orders-message")).toBe(0)
    expect(count(html, "overview-orders-error")).toBe(1)
    expect(textOf(html, "overview-orders-error")).toBe(ORDERS_ERROR)
    expect(classOf(html, "overview-orders-error")).toContain("text-destructive")
  })

  it.each([
    ["GB-8 ล้ม", null],
    ["มี membership", { memberships: [{ id: "m_1" }], count: 1 }],
  ])("(ก) listOrders ล้ม + %s → ข้อความ (ก) เสมอ", async (_label, gb8) => {
    listOrders.mockRejectedValue(new Error("500"))
    listGroupBuyMemberships.mockResolvedValue(gb8)
    const html = await renderPage()
    expect(count(html, "no-orders-message")).toBe(0)
    expect(count(html, "overview-orders-error")).toBe(1)
    expect(textOf(html, "overview-orders-error")).toBe(ORDERS_ERROR)
  })

  it("(ข) ไม่มี order + GB-8 ล้ม → overview-orders-error ข้อความกลุ่ม + ลิงก์ ดูทั้งหมด", async () => {
    listOrders.mockResolvedValue({ orders: [], count: 0 })
    listGroupBuyMemberships.mockResolvedValue(null)
    const html = await renderPage()
    expect(count(html, "no-orders-message")).toBe(0)
    expect(count(html, "overview-orders-error")).toBe(1)
    expect(textOf(html, "overview-orders-error")).toBe(GROUP_ORDERS_ERROR)
    expect(classOf(html, "overview-orders-error")).toContain("text-destructive")
    expect(count(html, "overview-orders-view-all")).toBe(1)
  })

  it("(ค) มี order + GB-8 ล้ม → รายการ order ไม่มี error", async () => {
    listOrders.mockResolvedValue({ orders: [order], count: 1 })
    listGroupBuyMemberships.mockResolvedValue(null)
    const html = await renderPage()
    expect(count(html, "order-wrapper")).toBe(1)
    expect(count(html, "overview-orders-error")).toBe(0)
    expect(count(html, "no-orders-message")).toBe(0)
  })

  it("(ง) ไม่มี order + GB-8 = 0 → no-orders-message เดิม ไม่มี error", async () => {
    listOrders.mockResolvedValue({ orders: [], count: 0 })
    listGroupBuyMemberships.mockResolvedValue({ memberships: [], count: 0 })
    const html = await renderPage()
    expect(count(html, "no-orders-message")).toBe(1)
    expect(count(html, "overview-orders-error")).toBe(0)
  })

  it("render Overview ตรง: orders = null → ข้อความ (ก)", async () => {
    const { default: Overview } = await import("@modules/account/components/overview")
    const html = renderToStaticMarkup(
      createElement(Overview, { customer: null, orders: null, hasGroupOrders: false })
    )
    expect(textOf(html, "overview-orders-error")).toBe(ORDERS_ERROR)
    expect(count(html, "no-orders-message")).toBe(0)
  })

  it("ข้อความทั้งสองมีอักษรไทย", () => {
    expect(ORDERS_ERROR).toMatch(THAI)
    expect(GROUP_ORDERS_ERROR).toMatch(THAI)
  })
})
