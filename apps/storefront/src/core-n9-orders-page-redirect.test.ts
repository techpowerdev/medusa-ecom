import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

// CORE-N9 (spec 01 กฎข้อ 189a, AC-507 (1)): /account/orders ?page= ผิดรูป → redirect URL ที่ไม่มี page (คง query อื่น)
// ก่อนอ่าน backend (`listOrders`/`listGroupBuyMemberships`) — แบบเดียวกับ vouchers (`core-120`); render page ของจริง
const listOrders = vi.fn()
const listGroupBuyMemberships = vi.fn()
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT ${url}`)
})

vi.mock("@lib/data/orders", () => ({
  listOrders: (...a: unknown[]) => listOrders(...a),
}))
vi.mock("@lib/data/group-buy", () => ({
  listGroupBuyMemberships: (...a: unknown[]) => listGroupBuyMemberships(...a),
}))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirect(url),
  notFound: () => {
    throw new Error("notFound")
  },
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th/account/orders",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
}))

type Query = Record<string, string | string[] | undefined>

const renderPage = async (searchParams: Query) => {
  const { default: Orders } = await import("./app/[countryCode]/(main)/account/@dashboard/orders/page")
  return renderToStaticMarkup(
    await Orders({
      params: Promise.resolve({ countryCode: "th" }),
      searchParams: Promise.resolve(searchParams),
    })
  )
}

describe("orders ?page= ผิดรูป → redirect ก่อนอ่าน backend (กฎข้อ 189a)", () => {
  beforeEach(() => {
    listOrders.mockReset().mockResolvedValue({ orders: [], count: 0 })
    listGroupBuyMemberships.mockReset().mockResolvedValue({ memberships: [], count: 0 })
    redirect.mockClear()
  })

  it.each(["abc", "0", "02"])(
    "?page=%s → redirect /th/account/orders ไม่เรียก listOrders/listGroupBuyMemberships",
    async (page) => {
      await expect(renderPage({ page })).rejects.toThrow("REDIRECT /th/account/orders")
      expect(redirect).toHaveBeenCalledTimes(1)
      expect(redirect).toHaveBeenCalledWith("/th/account/orders")
      expect(listOrders).not.toHaveBeenCalled()
      expect(listGroupBuyMemberships).not.toHaveBeenCalled()
    }
  )

  it("?page=abc&foo=1 → redirect คง foo=1 ไม่มี page", async () => {
    await expect(renderPage({ page: "abc", foo: "1" })).rejects.toThrow("REDIRECT")
    expect(redirect).toHaveBeenCalledTimes(1)
    const url = new URL(redirect.mock.calls[0][0], "http://localhost")
    expect(url.pathname).toBe("/th/account/orders")
    expect(url.searchParams.get("foo")).toBe("1")
    expect(url.searchParams.has("page")).toBe(false)
    expect(listOrders).not.toHaveBeenCalled()
    expect(listGroupBuyMemberships).not.toHaveBeenCalled()
  })

  it("?page=1 → ไม่ redirect และ listOrders(10, 0)", async () => {
    const html = await renderPage({ page: "1" })
    expect(redirect).not.toHaveBeenCalled()
    expect(listOrders).toHaveBeenCalledTimes(1)
    expect(listOrders).toHaveBeenCalledWith(10, 0)
    expect(html).toContain('data-testid="orders-page-wrapper"')
  })
})
