// @vitest-environment jsdom
import { act, createElement, type ReactNode, Suspense } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  type ActiveFlashSales,
  cardFlashPrices,
  FLASH_CARD_SOLD_OUT_TEXT,
  flashPriceAbsent,
} from "@lib/util/flash-sale"

// FS-N4 (spec 03 กฎข้อ 56 a–c, AC-602): การ์ดสินค้าของแคมเปญที่สิทธิ์แฟลชหมดแสดงเหมือนสินค้าไม่มีแฟลช (ราคาปกติ ไม่มีป้าย)
// — entry สิทธิ์หมดสร้างจากข้อมูลแคมเปญ `sold_out: true` ผ่าน `cardFlashPrices` (ไม่ใช้ literal) แล้ว render component ของจริง
type Cards = { data: ActiveFlashSales | null; complete: boolean }
type Deferred<T> = { args: unknown[]; resolve: (value: T) => void }

const { cards, listCalls, flashCalls, hits, deferredCall } = vi.hoisted(() => ({
  cards: { value: null as Cards | null },
  listCalls: [] as Deferred<Record<string, string[]>>[],
  flashCalls: [] as Deferred<ActiveFlashSales | null>[],
  hits: { value: [] as { objectID: string }[] },
  deferredCall:
    <T,>(calls: Deferred<T>[]) =>
    (...args: unknown[]) =>
      new Promise<T>((resolve) => calls.push({ args, resolve })),
}))

vi.mock("server-only", () => ({}))
vi.mock("@lib/data/products", () => ({
  listVariantIdsByProduct: deferredCall(listCalls),
}))
vi.mock("@lib/data/flash-sales", () => ({
  // GB-N15 (spec 03 กฎข้อ 55f): `StoreHits` เรียก `getActiveFlashSalesForCards` แล้ว — `cards.value = null` → คำตอบแบบ deferred ของ `flashCalls`
  getActiveFlashSalesForCards: (...args: unknown[]) =>
    cards.value
      ? Promise.resolve(cards.value)
      : deferredCall(flashCalls)(...args).then((data) => ({ data, complete: true })),
  getProductFlash: vi.fn(),
}))
vi.mock("react-instantsearch", () => ({
  useHits: () => ({ items: hits.value }),
  useInstantSearch: () => ({ status: "idle", indexUiState: {} }),
}))
vi.mock("@lib/hooks/use-search-settled", () => {
  const settled = () => ({ isSearching: false, hasNoResultsYet: false })
  return { default: settled, useSearchSettled: settled }
})
vi.mock("@modules/common/components/localized-client-link", () => ({
  default: ({ children }: { children: ReactNode }) => createElement("a", null, children),
}))
vi.mock("@modules/products/components/thumbnail", () => ({
  default: () => null,
}))
vi.mock("@modules/store/components/store-hits/pagination", () => ({
  default: () => null,
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const REGION = "reg_th"
const NOW = Date.parse("2026-12-25T00:00:00Z")
const sale = (sold_out: boolean) => ({
  id: "fs_1",
  name: "แคมเปญ",
  starts_at: null,
  ends_at: null,
  banner_text: null,
  show_countdown: false,
  show_remaining: false,
  sold_out,
  remaining_units: sold_out ? 0 : null,
  per_customer_limit: null,
})
const flashData = (sold_out: boolean): ActiveFlashSales => ({
  flash_sales: [sale(sold_out)],
  variants: [
    {
      variant_id: "var_x",
      currency_code: "thb",
      original_price: 1290,
      flash_price: 990,
      campaign_id: "fs_1",
    },
  ],
})
const BY_PRODUCT = { prod_x: ["var_x"] }
const soldOutEntry = () => cardFlashPrices(flashData(true), BY_PRODUCT, NOW).prod_x
const fallback = createElement("p", { "data-testid": "price" }, "฿1,290")

/** attribute `data-testid` ที่ขึ้นต้น `flash-` ใน HTML */
const flashTestIds = (html: string) => html.match(/data-testid="flash-[^"]*"/g) ?? []

describe("(1) CardFlashView (กฎ 56a)", () => {
  it("entry สิทธิ์หมดจาก cardFlashPrices → HTML เท่ากับ fallback อย่างเดียว", async () => {
    const { CardFlashView } = await import("@modules/products/components/flash-sale")
    const entry = soldOutEntry()
    expect(entry, "ข้อมูลแคมเปญ sold out ยังให้ entry (คงไว้ให้ FS-N5/flashPriceAbsent)").toBeDefined()
    expect(renderToStaticMarkup(createElement(CardFlashView, { flash: entry, fallback }))).toBe(
      renderToStaticMarkup(fallback)
    )
  })

  it("ราคาแฟลชที่ยังซื้อได้ → flash-price เหมือนเดิม", async () => {
    const { CardFlashView } = await import("@modules/products/components/flash-sale")
    const entry = cardFlashPrices(flashData(false), BY_PRODUCT, NOW).prod_x
    const html = renderToStaticMarkup(createElement(CardFlashView, { flash: entry, fallback }))
    expect(html).toContain('data-testid="flash-price"')
    expect(html).toContain("฿990")
    expect(html).not.toContain('data-testid="price"')
  })
})

describe("(2) การ์ดจริง: ProductPreview (liveFlash) และ StoreHits (กฎ 56a)", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    listCalls.length = 0
    flashCalls.length = 0
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  const flush = () =>
    act(async () => {
      await new Promise((r) => setTimeout(r, 0))
    })
  const card = () => container.querySelector('[data-testid="product-wrapper"]')!
  const expectRegularCard = () => {
    const html = card().outerHTML
    expect(card().querySelector('[data-testid="price"], [data-testid="product-price"]')).not.toBeNull()
    expect(flashTestIds(html)).toEqual([])
    expect(card().textContent).not.toContain(FLASH_CARD_SOLD_OUT_TEXT)
  }

  it("ProductPreview ใน CardFlashPricesProvider + action ตอบแคมเปญ sold out (complete) → price, ไม่มี flash-*", async () => {
    const { CardFlashPricesProvider } = await import("@modules/products/components/flash-sale")
    const { default: ProductPreview } = await import("@modules/products/components/product-preview")
    cards.value = { data: flashData(true), complete: true }
    const product = {
      id: "prod_x",
      title: "สินค้า X",
      handle: "x",
      thumbnail: null,
      images: [],
      variants: [
        {
          id: "var_x",
          calculated_price: {
            calculated_amount: 1290,
            original_amount: 1290,
            currency_code: "thb",
            calculated_price: { price_list_type: null },
          },
        },
      ],
    } as never
    const preview = await ProductPreview({ product, region: { id: REGION } as never, liveFlash: true })
    await act(async () => {
      root.render(
        <CardFlashPricesProvider regionId={REGION} variantIdsByProduct={BY_PRODUCT}>
          <Suspense fallback={null}>{preview}</Suspense>
        </CardFlashPricesProvider>
      )
    })
    await flush()
    expect(card().querySelector('[data-testid="price"]')?.textContent).toBe("฿1,290")
    expectRegularCard()
  })

  it("StoreHits ด้วยข้อมูลเดียวกัน → ผลเดียวกัน", async () => {
    const { default: StoreHits } = await import("@modules/store/components/store-hits")
    cards.value = null
    hits.value = [
      { objectID: "prod_x", title: "สินค้า X", handle: "x", thumbnail: null, min_price_thb: 1290, max_price_thb: 1290 } as never,
    ]
    await act(async () => {
      root.render(createElement(StoreHits, { hitsPerPage: 12, currencyCode: "thb", regionId: REGION }))
    })
    await act(async () => listCalls[0].resolve(BY_PRODUCT))
    await act(async () => flashCalls[0].resolve(flashData(true)))
    expectRegularCard()
  })
})

describe("(3) flashPriceAbsent กับข้อมูลจริงของกรณีสิทธิ์หมด (กฎ 56a, AC-590 (4))", () => {
  it("ready + entry จาก cardFlashPrices(sold out) → true; ไม่ ready → false", () => {
    const prices = cardFlashPrices(flashData(true), BY_PRODUCT, NOW)
    expect(flashPriceAbsent({ ready: true, prices }, "prod_x")).toBe(true)
    expect(flashPriceAbsent({ ready: false, prices }, "prod_x")).toBe(false)
  })
})
