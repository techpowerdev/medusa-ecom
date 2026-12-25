import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// SFUI-N9 (spec 09 กฎ 123a, AC-513): หน้า /search เริ่มค้น (`searchProductIds`) ก่อนแล้วจึงรอ `getRegion` — ทำงานพร้อมกัน;
// ไม่มี region → `notFound()` (404) เสมอไม่ว่าการค้นจะเป็นอย่างไร และ promise การค้นที่ทิ้งไว้ไม่เป็น unhandled rejection
const getRegion = vi.fn()
const searchProductIds = vi.fn()
const listProducts = vi.fn()
const getCardFlashPrices = vi.fn()
const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND")
})

vi.mock("@lib/data/regions", () => ({ getRegion: (...a: unknown[]) => getRegion(...a) }))
// promise ที่ vi.fn คืนถูก Vitest ผูก handler ไว้ (เก็บ settledResults) จึงไม่มีทางเป็น unhandled rejection — ข้อที่ตรวจ unhandled rejection
// ตั้ง `searchRaw` ให้คืน promise ที่ vi.fn ไม่ได้ track (vi.fn ยังใช้นับการเรียก)
let searchRaw: (() => Promise<unknown>) | undefined
vi.mock("@lib/search-client", () => ({
  searchProductIds: (...a: unknown[]) => {
    const tracked = searchProductIds(...a)
    return searchRaw ? searchRaw() : tracked
  },
}))
vi.mock("@lib/data/products", () => ({ listProducts: (...a: unknown[]) => listProducts(...a) }))
vi.mock("@lib/data/flash-card-prices", () => ({ getCardFlashPrices: (...a: unknown[]) => getCardFlashPrices(...a) }))
// GB-N12 (spec 04 กฎข้อ 65f): /search ดึงแคมเปญกลุ่มพร้อมราคา flash
vi.mock("@lib/data/group-buy", () => ({ listActiveGroupBuyCampaigns: async () => [] }))
vi.mock("next/navigation", () => ({ notFound: () => notFound() }))
// ProductPreview เป็น async server component และ SearchForm เป็น client component (useRouter) — render แทนด้วยของง่ายเพื่อตรวจเฉพาะ page
vi.mock("@modules/products/components/product-preview", () => ({
  default: ({ product }: { product: { id: string } }) => createElement("span", { "data-testid": "preview" }, product.id),
}))
vi.mock("@modules/search/components/search-form", () => ({ default: () => null }))

const REGION = { id: "reg_th" }

type Page = typeof import("./app/[countryCode]/(main)/search/page").default
let SearchPage: Page

// โหลด module ก่อน — การเรียก page ใน test เริ่มทันที (ไม่มี dynamic import คั่น) จึงวัดลำดับการเรียกได้และไม่ค้างข้าม test
beforeAll(async () => {
  SearchPage = (await import("./app/[countryCode]/(main)/search/page")).default
})

const callPage = (q: string) =>
  SearchPage({
    params: Promise.resolve({ countryCode: "th" }),
    searchParams: Promise.resolve({ q }),
  })

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe("SearchPage ค้นขนานกับ getRegion (กฎ 123a)", () => {
  const unhandled = vi.fn()

  beforeEach(() => {
    for (const fn of [getRegion, searchProductIds, listProducts, getCardFlashPrices]) fn.mockReset()
    notFound.mockClear()
    unhandled.mockReset()
    searchRaw = undefined
    process.on("unhandledRejection", unhandled)
    // FS-N3 (spec 03 กฎข้อ 55c): getCardFlashPrices คืน CardFlashState
    getCardFlashPrices.mockResolvedValue({ ready: true, prices: {}, sales: {} })
  })

  afterEach(() => {
    process.off("unhandledRejection", unhandled)
  })

  it("getRegion ยังไม่ resolve → searchProductIds ถูกเรียกแล้ว", async () => {
    let resolveRegion!: (value: unknown) => void
    getRegion.mockReturnValue(new Promise((resolve) => (resolveRegion = resolve)))
    searchProductIds.mockResolvedValue({ ids: [], count: 0 })

    const pending = callPage("shirt")
    await flush()
    expect(getRegion).toHaveBeenCalledWith("th")
    expect(searchProductIds).toHaveBeenCalledWith("shirt", 24)

    resolveRegion(REGION)
    await pending
  })

  it("region = null → notFound", async () => {
    getRegion.mockResolvedValue(null)
    searchProductIds.mockResolvedValue({ ids: ["p1"], count: 1 })
    await expect(callPage("shirt")).rejects.toThrow("NEXT_NOT_FOUND")
    expect(notFound).toHaveBeenCalledTimes(1)
    expect(listProducts).not.toHaveBeenCalled()
  })

  it("region = null + searchProductIds reject → notFound (ไม่ใช่ error ของการค้น) และไม่มี unhandled rejection", async () => {
    getRegion.mockResolvedValue(null)
    searchRaw = () => Promise.reject(new Error("SEARCH_DOWN"))
    await expect(callPage("shirt")).rejects.toThrow("NEXT_NOT_FOUND")
    expect(searchProductIds).toHaveBeenCalledTimes(1)
    expect(notFound).toHaveBeenCalledTimes(1)
    await flush()
    await flush()
    expect(unhandled).not.toHaveBeenCalled()
  })

  it("region มี + การค้น reject → throw error ของการค้นตามเดิม", async () => {
    getRegion.mockResolvedValue(REGION)
    searchRaw = () => Promise.reject(new Error("SEARCH_DOWN"))
    await expect(callPage("shirt")).rejects.toThrow("SEARCH_DOWN")
    expect(notFound).not.toHaveBeenCalled()
  })

  it("?q= ว่าง → ไม่เรียก searchProductIds/listProducts", async () => {
    getRegion.mockResolvedValue(REGION)
    renderToStaticMarkup(await callPage(""))
    expect(searchProductIds).not.toHaveBeenCalled()
    expect(listProducts).not.toHaveBeenCalled()
  })

  it("ids ว่าง → ไม่เรียก listProducts", async () => {
    getRegion.mockResolvedValue(REGION)
    searchProductIds.mockResolvedValue({ ids: [], count: 0 })
    const html = renderToStaticMarkup(await callPage("zzz"))
    expect(listProducts).not.toHaveBeenCalled()
    expect(html).toContain('data-testid="search-no-results"')
  })

  it("ผลเรียงตามลำดับ ids และราคา flash ใช้ region.id", async () => {
    getRegion.mockResolvedValue(REGION)
    searchProductIds.mockResolvedValue({ ids: ["p2", "p1", "p3"], count: 3 })
    listProducts.mockResolvedValue({ response: { products: [{ id: "p1" }, { id: "p3" }, { id: "p2" }] } })
    const html = renderToStaticMarkup(await callPage("shirt"))
    expect(listProducts).toHaveBeenCalledWith({ countryCode: "th", queryParams: { id: ["p2", "p1", "p3"], limit: 3 } })
    expect(getCardFlashPrices).toHaveBeenCalledWith("reg_th", [{ id: "p2" }, { id: "p1" }, { id: "p3" }])
    expect([...html.matchAll(/data-testid="preview">(\w+)</g)].map((m) => m[1])).toEqual(["p2", "p1", "p3"])
    expect(html).toContain("พบสินค้า 3 รายการ")
  })
})
