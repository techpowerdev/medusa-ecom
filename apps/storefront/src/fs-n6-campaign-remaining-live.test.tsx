// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { prerenderToNodeStream } from "react-dom/static"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { ActiveFlashSales, CardFlashState, FlashSale } from "@lib/util/flash-sale"

// FS-N6 (spec 03 กฎข้อ 58, AC-662/664): "เหลือ N ชิ้น" ของการ์ดแคมเปญแฟลชหน้าแรก + หน้า "ดูทั้งหมด" อ่านจาก response สดเดิม
// (`flash_sales` ของ `getActiveFlashSalesForCards`/`getCardFlashPrices`) — ข้อมูลสดยังไม่มา/ล้ม/ไม่มีแคมเปญนี้ → ค่าจาก server (cache)
type Cards = { data: ActiveFlashSales | null; complete: boolean }
type Deferred = { resolve: (value: Cards) => void; reject: (reason: unknown) => void }

const { cardCalls, cardFlash, products } = vi.hoisted(() => ({
  cardCalls: [] as Deferred[],
  cardFlash: { value: null as unknown, calls: 0 },
  products: { value: [] as unknown[] },
}))

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: vi.fn() } } }))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th",
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("@lib/data/flash-sales", () => ({
  getActiveFlashSalesForCards: () =>
    new Promise<Cards>((resolve, reject) => cardCalls.push({ resolve, reject })),
  getActiveFlashSales: vi.fn(),
  getProductFlash: vi.fn(),
}))
vi.mock("@lib/data/flash-card-prices", () => ({
  getCardFlashPrices: async () => {
    cardFlash.calls++
    return cardFlash.value
  },
}))
vi.mock("@lib/data/products", () => ({
  listProductsWithSort: async () => ({ response: { products: products.value, count: products.value.length } }),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: async () => ({ id: "reg_th" }) }))
vi.mock("@lib/data/group-buy", () => ({ listActiveGroupBuyCampaigns: async () => [] }))
vi.mock("@modules/products/components/product-preview/price", () => ({
  default: () => createElement("span", { "data-testid": "price" }, "฿1,000"),
}))
vi.mock("@modules/products/components/thumbnail", () => ({
  default: (props: { "data-testid"?: string }) => createElement("div", { "data-testid": props["data-testid"] ?? "thumbnail" }),
}))
vi.mock("@modules/store/components/refinement-list", () => ({ default: () => null }))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const NOW = Date.now()
const ENDS = new Date(NOW + 86_400_000).toISOString()
const sale = (over: Partial<FlashSale> = {}): FlashSale => ({
  id: "fs_f",
  name: "แฟลช F",
  starts_at: null,
  ends_at: ENDS,
  banner_text: null,
  show_countdown: false,
  show_remaining: true,
  sold_out: false,
  remaining_units: 5,
  per_customer_limit: null,
  ...over,
})
const variantPrice = (variant_id: string) => ({
  variant_id,
  currency_code: "thb",
  original_price: 1000,
  flash_price: 700,
  campaign_id: "fs_f",
})
const BY_PRODUCT = { p1: ["var_1"], p2: ["var_2"] }
const live = (f: Partial<FlashSale> | null): ActiveFlashSales => ({
  flash_sales: f ? [sale(f)] : [sale({ id: "fs_other" })],
  variants: [variantPrice("var_1"), variantPrice("var_2")],
})
const product = (id: string) => ({
  id,
  handle: `h-${id}`,
  title: `สินค้า ${id}`,
  thumbnail: null,
  images: [],
  variants: BY_PRODUCT[id as keyof typeof BY_PRODUCT].map((vid) => ({
    id: vid,
    calculated_price: { calculated_amount: 1000, original_amount: 1000, currency_code: "thb", calculated_price: { price_list_type: null } },
  })),
})
const THAI = /[฀-๿]/

describe("(9) flashRemainingText (กฎ 58c)", () => {
  it.each([
    ["ปกติ", {}, "เหลือ 5 ชิ้น"],
    ["sold out", { sold_out: true, remaining_units: 0 }, null],
    ["ไม่ show_remaining", { show_remaining: false }, null],
    ["remaining_units null", { remaining_units: null }, null],
    ["เหลือ 0 แต่ยังไม่ sold out", { remaining_units: 0 }, "เหลือ 0 ชิ้น"],
  ])("%s", async (_name, over, expected) => {
    const { flashRemainingText } = await import("@lib/util/flash-sale")
    const text = flashRemainingText(sale(over as Partial<FlashSale>))
    expect(text).toBe(expected)
    if (text) expect(text).toMatch(THAI)
  })
})

describe("AC-662 หัวการ์ดแคมเปญหน้าแรก: FlashCampaignCard ใน CardFlashPricesProvider ของจริง (กฎ 58a, b, d, e, f)", () => {
  let container: HTMLDivElement
  let root: Root
  const unhandled: unknown[] = []
  const onUnhandled = (reason: unknown) => unhandled.push(reason)

  beforeEach(() => {
    cardCalls.length = 0
    unhandled.length = 0
    process.on("unhandledRejection", onUnhandled)
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    process.off("unhandledRejection", onUnhandled)
  })

  const render = async (server: FlashSale = sale()) => {
    const { CardFlashPricesProvider } = await import("@modules/products/components/flash-sale")
    const { default: FlashCampaignCard } = await import("@modules/home/components/campaigns/flash-campaign-card")
    await act(async () => {
      root.render(
        <CardFlashPricesProvider regionId="reg_th" variantIdsByProduct={BY_PRODUCT}>
          <FlashCampaignCard sale={server} now={NOW} products={["p1", "p2"].map(product) as never} count={2} />
        </CardFlashPricesProvider>
      )
    })
  }
  const respond = (value: Cards) => act(async () => cardCalls[0].resolve(value))
  const remaining = () => container.querySelector('[data-testid="flash-campaign-remaining"]')

  it("(1) ก่อน resolve → ค่าจาก server เหลือ 5 ชิ้น (class เดิม); (8) เรียก action 1 ครั้ง", async () => {
    await render()
    expect(remaining()?.textContent).toBe("เหลือ 5 ชิ้น")
    expect(remaining()?.tagName).toBe("P")
    expect(remaining()?.className).toBe("text-xs leading-5 font-normal")
    expect(cardCalls).toHaveLength(1)
  })

  it("(2) ข้อมูลสด remaining_units: 2 → เหลือ 2 ชิ้น", async () => {
    await render()
    await respond({ data: live({ remaining_units: 2 }), complete: true })
    expect(remaining()?.textContent).toBe("เหลือ 2 ชิ้น")
    expect(cardCalls).toHaveLength(1)
  })

  it("(3) ข้อมูลสด sold out → ไม่มี flash-campaign-remaining และทุกชิ้น data-quota-full=true", async () => {
    await render()
    await respond({ data: live({ sold_out: true, remaining_units: 0 }), complete: true })
    expect(remaining()).toBeNull()
    const items = container.querySelectorAll('[data-testid="flash-campaign-product"]')
    expect(items).toHaveLength(2)
    for (const item of items) expect(item.getAttribute("data-quota-full")).toBe("true")
  })

  it("(4) reject → เหลือ 5 ชิ้น ไม่มี unhandled rejection", async () => {
    await render()
    await act(async () => cardCalls[0].reject(new TypeError("Failed to fetch")))
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0))
    })
    expect(remaining()?.textContent).toBe("เหลือ 5 ชิ้น")
    expect(unhandled).toEqual([])
  })

  it("(5) complete: false แต่ชุดที่สำเร็จมี F remaining_units: 3 → เหลือ 3 ชิ้น", async () => {
    await render()
    await respond({ data: live({ remaining_units: 3 }), complete: false })
    expect(remaining()?.textContent).toBe("เหลือ 3 ชิ้น")
  })

  it("(6) response ไม่มี F ใน flash_sales → เหลือ 5 ชิ้น", async () => {
    await render()
    await respond({ data: live(null), complete: true })
    expect(remaining()?.textContent).toBe("เหลือ 5 ชิ้น")
  })

  it("(7) show_remaining: false → ไม่มี flash-campaign-remaining ทั้งก่อนและหลังข้อมูลสด", async () => {
    await render(sale({ show_remaining: false }))
    expect(remaining()).toBeNull()
    await respond({ data: live({ show_remaining: false, remaining_units: 2 }), complete: true })
    expect(remaining()).toBeNull()
  })
})

/** render server component (async) เป็น HTML ด้วย Fizz แล้ว parse เป็น DOM */
async function renderServer(node: ReactNode) {
  const { prelude } = await prerenderToNodeStream(node)
  let html = ""
  for await (const chunk of prelude) html += chunk
  const host = document.createElement("div")
  host.innerHTML = html
  return host
}

describe("AC-664 หน้า ดูทั้งหมด: FlashCampaignTemplate + PaginatedProducts ของจริง (กฎ 58g)", () => {
  beforeEach(() => {
    products.value = ["p1", "p2"].map(product)
    cardFlash.calls = 0
  })

  const flashState = async (data: ActiveFlashSales): Promise<CardFlashState> => {
    const { cardFlashPrices } = await import("@lib/util/flash-sale")
    return {
      ready: true,
      prices: cardFlashPrices(data, BY_PRODUCT, NOW),
      sales: Object.fromEntries(data.flash_sales.map((s) => [s.id, s])),
    }
  }
  const renderPage = async () => {
    const { default: FlashCampaignTemplate } = await import("@modules/store/templates/flash-campaign")
    return renderServer(
      createElement(FlashCampaignTemplate, { sale: sale(), productIds: ["p1", "p2"], countryCode: "th", now: NOW })
    )
  }
  const pageRemaining = (host: Element) => host.querySelector('[data-testid="flash-campaign-page-remaining"]')

  it("cache บอก 5 + ข้อมูลสดบอก 2 → เหลือ 2 ชิ้น ก่อน grid; หัวหน้าไม่มี เหลือ; getCardFlashPrices 1 ครั้ง", async () => {
    cardFlash.value = await flashState(live({ remaining_units: 2 }))
    const host = await renderPage()
    const line = pageRemaining(host)!
    expect(line?.textContent).toBe("เหลือ 2 ชิ้น")
    expect(line.tagName).toBe("P")
    // class เดิมของบรรทัดในหัวหน้า + ระยะห่างจาก grid (mb-4)
    expect(line.className).toBe("mb-4 text-sm leading-6 font-normal")
    const grid = host.querySelector('[data-testid="products-list"]')!
    expect(line.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(host.querySelector('[data-testid="flash-campaign-page-header"]')!.textContent).not.toMatch(/เหลือ \d+ ชิ้น/)
    expect(cardFlash.calls).toBe(1)
  })

  it("ข้อมูลสด sold out → ไม่มี flash-campaign-page-remaining และการ์ด data-quota-full=true", async () => {
    cardFlash.value = await flashState(live({ sold_out: true, remaining_units: 0 }))
    const host = await renderPage()
    expect(pageRemaining(host)).toBeNull()
    const cards = host.querySelectorAll('[data-testid="product-wrapper"]')
    expect(cards).toHaveLength(2)
    for (const card of cards) expect(card.getAttribute("data-quota-full")).toBe("true")
  })

  it("sales ไม่มี F → เหลือ 5 ชิ้น (ค่าจาก cache)", async () => {
    cardFlash.value = await flashState(live(null))
    const host = await renderPage()
    expect(pageRemaining(host)?.textContent).toBe("เหลือ 5 ชิ้น")
  })

  it("PaginatedProducts ไม่มี flashCampaignId → ไม่มี flash-campaign-page-remaining", async () => {
    cardFlash.value = await flashState(live({ remaining_units: 2 }))
    const { default: PaginatedProducts } = await import("@modules/store/templates/paginated-products")
    const host = await renderServer(await PaginatedProducts({ page: 1, countryCode: "th", collectionId: "c" }))
    expect(host.querySelectorAll('[data-testid="product-wrapper"]')).toHaveLength(2)
    expect(pageRemaining(host)).toBeNull()
  })
})
