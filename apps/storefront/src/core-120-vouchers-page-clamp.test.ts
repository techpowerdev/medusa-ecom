import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

// CORE-120 (spec 01 กฎข้อ 181, AC-305): /account/vouchers?page= เกินหน้าสุดท้าย → redirect ไปหน้าสุดท้าย แบบ orders (กฎข้อ 126)
const listCustomerEvouchers = vi.fn()
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT ${url}`)
})

vi.mock("@lib/data/evouchers", () => ({
  listCustomerEvouchers: (...a: unknown[]) => listCustomerEvouchers(...a),
}))
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }))

const voucher = (i: number) => ({
  id: `evc_${i}`,
  code: `CODE-${i}`,
  pin: null,
  expires_at: null,
  delivered_at: null,
  order_id: "order_1",
  pool: { name: "Pool", face_value: 500, validity_note: null, how_to_use: "แสดง code" },
  partner: { name: "Partner", logo_url: null, terms_url: null, support_contact: null },
})

const renderPage = async (page: string) => {
  const { default: Vouchers } = await import("./app/[countryCode]/(main)/account/@dashboard/vouchers/page")
  return renderToStaticMarkup(
    await Vouchers({
      params: Promise.resolve({ countryCode: "th" }),
      searchParams: Promise.resolve({ page }),
    })
  )
}

// หน้าที่เกินจำนวน API คืนรายการว่างแต่ count จริง
const mockList = (count: number, length = 0) =>
  listCustomerEvouchers.mockResolvedValue({
    evouchers: Array.from({ length }, (_, i) => voucher(i)),
    count,
  })

describe("vouchers ?page= เกินหน้าสุดท้าย (กฎข้อ 181)", () => {
  beforeEach(() => {
    listCustomerEvouchers.mockReset()
    redirect.mockClear()
  })

  it("count 21 (2 หน้า) + ?page=99 → redirect ไป ?page=2", async () => {
    mockList(21)
    await expect(renderPage("99")).rejects.toThrow("REDIRECT /th/account/vouchers?page=2")
    expect(redirect).toHaveBeenCalledTimes(1)
    expect(listCustomerEvouchers).toHaveBeenCalledTimes(1)
  })

  it("count 5 + ?page=3 → /th/account/vouchers (หน้าสุดท้าย = 1 ไม่มี query)", async () => {
    mockList(5)
    await expect(renderPage("3")).rejects.toThrow("REDIRECT /th/account/vouchers")
    expect(redirect).toHaveBeenCalledWith("/th/account/vouchers")
  })

  it("count 0 + ?page=2 → /th/account/vouchers", async () => {
    mockList(0)
    await expect(renderPage("2")).rejects.toThrow()
    expect(redirect).toHaveBeenCalledWith("/th/account/vouchers")
  })

  it("count 21 + ?page=2 → ไม่ redirect", async () => {
    mockList(21, 1)
    const html = await renderPage("2")
    expect(redirect).not.toHaveBeenCalled()
    expect(html).toContain('data-testid="voucher-card"')
  })

  // CORE-N7 (กฎข้อ 188 แทนท่อน URL ของกฎข้อ 136d): ?page= ผิดรูป → redirect URL ที่ไม่มี page ก่อนอ่าน backend
  it("?page=abc → redirect /th/account/vouchers ไม่เรียก listCustomerEvouchers", async () => {
    mockList(21, 20)
    await expect(renderPage("abc")).rejects.toThrow("REDIRECT /th/account/vouchers")
    expect(redirect).toHaveBeenCalledWith("/th/account/vouchers")
    expect(listCustomerEvouchers).not.toHaveBeenCalled()
  })
})
