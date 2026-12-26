// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { prerenderToNodeStream } from "react-dom/static"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  type ActiveFlashSales,
  type FlashSale,
  campaignCardPrice,
  cardFlashPrices,
  FLASH_ITEM_QUOTA_FULL_TEXT,
} from "@lib/util/flash-sale"

// FS-N5 (spec 03 กฎข้อ 57 a–d, f–g, i, AC-604): การ์ดแคมเปญแฟลชหน้าแรก + หน้า "ดูทั้งหมด" แบบ Shopee — ชิ้นที่สิทธิ์หมดยังแสดงราคาแฟลช (สี muted)
// + "สิทธิ์หมดแล้ว" ต่อชิ้น, การ์ดจางทั้งใบ (รูป opacity, ข้อความสี token — ไม่มี opacity บนข้อความ) แต่ยังเป็นลิงก์ที่คลิกได้; ไม่มีป้ายระดับแคมเปญ
// — entry สิทธิ์หมดสร้างจากข้อมูลแคมเปญ `sold_out: true` ผ่าน `cardFlashPrices` (ไม่ใช้ literal) แล้ว render component ของจริง
type Cards = { data: ActiveFlashSales | null; complete: boolean }

const { cards, products, flashState } = vi.hoisted(() => ({
  cards: { value: null as Cards | null },
  products: { value: [] as unknown[] },
  flashState: { value: { ready: true, prices: {}, sales: {} } as unknown },
}))

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: vi.fn() } } }))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th/flash-sales/fs_f",
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("@lib/data/flash-sales", () => ({
  getActiveFlashSalesForCards: () => Promise.resolve(cards.value),
  getActiveFlashSales: vi.fn(),
  getProductFlash: vi.fn(),
}))
vi.mock("@lib/data/flash-card-prices", () => ({ getCardFlashPrices: async () => flashState.value }))
vi.mock("@lib/data/products", () => ({
  listProductsWithSort: async () => ({ response: { products: products.value, count: products.value.length } }),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: async () => ({ id: "reg_th" }) }))
// `PreviewPrice` เป็น async server component — createRoot ฝั่ง client render ไม่ได้ จึงแทนด้วยราคาปกติแบบ sync (ไม่เกี่ยวกับสิ่งที่ตรวจ)
vi.mock("@modules/products/components/product-preview/price", () => ({
  default: () => createElement("span", { "data-testid": "price" }, "฿1,000"),
}))
// รูปจริงใช้ next/image — แทนด้วย div ที่มี testid เดิม (ตรวจ wrapper ของรูป ไม่ใช่ตัวรูป)
vi.mock("@modules/products/components/thumbnail", () => ({
  default: (props: { "data-testid"?: string }) => createElement("div", { "data-testid": props["data-testid"] ?? "thumbnail" }),
}))
// RefinementList ของหน้า "ดูทั้งหมด" ไม่เกี่ยวกับสิ่งที่ตรวจ
vi.mock("@modules/store/components/refinement-list", () => ({ default: () => null }))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const NOW = Date.parse("2026-12-25T00:00:00Z")
// ends_at ต้องอยู่ในอนาคตเทียบนาฬิกาจริง (การ์ดหน้าแรกซ่อนแคมเปญที่จบแล้วด้วย Date.now) — ค่าตายตัวเดิม 2026-12-26 หมดอายุแล้ว CI แดง (CORE-N37)
const ENDS = new Date(Date.now() + 7 * 86_400_000).toISOString()
const sale = (sold_out: boolean, id = "fs_f"): FlashSale => ({
  id,
  name: "แฟลช F",
  starts_at: null,
  ends_at: ENDS,
  banner_text: null,
  show_countdown: true,
  show_remaining: true,
  sold_out,
  remaining_units: sold_out ? 0 : 3,
  per_customer_limit: null,
})
const variantPrice = (variant_id: string, flash_price: number, campaign_id = "fs_f") => ({
  variant_id,
  currency_code: "thb",
  original_price: 1000,
  flash_price,
  campaign_id,
})
// สินค้า p1 มี 2 variant ราคาแฟลช 800/700; p2 มี variant เดียว 700
const flashData = (sold_out: boolean): ActiveFlashSales => ({
  flash_sales: [sale(sold_out)],
  variants: [variantPrice("var_1a", 800), variantPrice("var_1b", 700), variantPrice("var_2", 700)],
})
const BY_PRODUCT = { p1: ["var_1a", "var_1b"], p2: ["var_2"] }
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

describe("(1) cardFlashPrices เก็บราคาใน entry สิทธิ์หมด (กฎ 57a)", () => {
  it("แคมเปญ F sold out → { sold_out: true, price } ของ variant ราคาแฟลชต่ำสุด (700) campaign F", () => {
    const prices = cardFlashPrices(flashData(true), { p1: BY_PRODUCT.p1 }, NOW)
    expect(prices.p1).toEqual({ sold_out: true, price: variantPrice("var_1b", 700) })
  })
  it("F ยังขาย → ราคาเดิม; ไม่มีแคมเปญ → ไม่มี key", () => {
    expect(cardFlashPrices(flashData(false), { p1: BY_PRODUCT.p1 }, NOW).p1).toEqual(variantPrice("var_1b", 700))
    expect(cardFlashPrices(null, { p1: BY_PRODUCT.p1 }, NOW)).toEqual({})
    expect(cardFlashPrices(flashData(true), { px: ["var_none"] }, NOW)).toEqual({})
  })
})

describe("(2) campaignCardPrice (กฎ 57b)", () => {
  it("ราคาของ F ยังขาย → quotaFull false; entry สิทธิ์หมดของ F → quotaFull true", () => {
    const live = cardFlashPrices(flashData(false), BY_PRODUCT, NOW).p1
    const full = cardFlashPrices(flashData(true), BY_PRODUCT, NOW).p1
    expect(campaignCardPrice(live, "fs_f")).toEqual({ price: variantPrice("var_1b", 700), quotaFull: false })
    expect(campaignCardPrice(full, "fs_f")).toEqual({ price: variantPrice("var_1b", 700), quotaFull: true })
  })
  it("entry ของแคมเปญอื่น / ไม่มีข้อมูล → null", () => {
    const full = cardFlashPrices(flashData(true), BY_PRODUCT, NOW).p1
    const live = cardFlashPrices(flashData(false), BY_PRODUCT, NOW).p1
    expect(campaignCardPrice(full, "fs_other")).toBeNull()
    expect(campaignCardPrice(live, "fs_other")).toBeNull()
    expect(campaignCardPrice(undefined, "fs_f")).toBeNull()
    expect(campaignCardPrice(null, "fs_f")).toBeNull()
  })
})

it("FLASH_ITEM_QUOTA_FULL_TEXT = สิทธิ์หมดแล้ว (owner 2026-12-25)", () => {
  expect(FLASH_ITEM_QUOTA_FULL_TEXT).toBe("สิทธิ์หมดแล้ว")
})

/** ตรวจชิ้นที่สิทธิ์หมด (กฎ 57c, i) — `item` = element ที่มี `data-quota-full`, `link` = ลิงก์ของชิ้น, `image` = testid ของรูป */
function expectQuotaFullItem(item: Element, link: HTMLAnchorElement, image: string, handle: string) {
  expect(item.getAttribute("data-quota-full")).toBe("true")
  const flash = item.querySelector('[data-testid="flash-price"]')!
  expect(flash, "มีราคาแฟลช").not.toBeNull()
  expect(item.querySelector('[data-testid="flash-original-price"]')).not.toBeNull()
  expect(flash.className).toContain("text-muted-foreground")
  expect(flash.className).not.toContain("text-primary")
  const note = item.querySelector('[data-testid="flash-campaign-item-quota-full"]')!
  expect(note?.textContent).toBe(FLASH_ITEM_QUOTA_FULL_TEXT)
  expect(note.className).not.toContain("text-muted-foreground")
  expect(item.querySelector('[data-testid="price"]'), "ไม่ใช่ราคาปกติ").toBeNull()
  expect(item.querySelector('[data-testid="product-title"]')!.className).toContain("text-muted-foreground")
  // จางด้วย opacity ที่ wrapper ของรูปเท่านั้น — ไม่มี opacity บน element ข้อความ/บรรพบุรุษของข้อความ
  const faded = [item, ...item.querySelectorAll("*")].filter((el) => /(^|\s)opacity-/.test(el.getAttribute("class") ?? ""))
  expect(faded).toHaveLength(1)
  expect(faded[0].className).toContain("opacity-50")
  expect(faded[0].querySelector(`[data-testid="${image}"]`), "wrapper ครอบรูป").not.toBeNull()
  expect(faded[0].textContent, "ไม่มีข้อความใน wrapper ที่จาง").toBe("")
  // ยังเป็นลิงก์ที่คลิกได้
  expect(link.getAttribute("href")).toMatch(new RegExp(`/products/${handle}$`))
  for (const attr of ["aria-disabled", "disabled", "tabindex"]) expect(link.hasAttribute(attr)).toBe(false)
  expect([link, ...link.querySelectorAll("*")].some((el) => (el.getAttribute("class") ?? "").includes("pointer-events-none"))).toBe(false)
}

describe("(3) FlashCampaignCard หน้าแรก (กฎ 57c, d, g, i)", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  const render = async (soldOut: boolean) => {
    const { CardFlashPricesProvider } = await import("@modules/products/components/flash-sale")
    const { default: FlashCampaignCard } = await import("@modules/home/components/campaigns/flash-campaign-card")
    cards.value = { data: flashData(soldOut), complete: true }
    await act(async () => {
      root.render(
        <CardFlashPricesProvider regionId="reg_th" variantIdsByProduct={BY_PRODUCT}>
          <FlashCampaignCard sale={sale(soldOut)} now={NOW} products={["p1", "p2"].map(product) as never} count={2} />
        </CardFlashPricesProvider>
      )
    })
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0))
    })
    return container.querySelector('[data-testid="flash-campaign-card"]')!
  }

  it("แคมเปญ sold out → ไม่มีป้ายระดับแคมเปญ; ทุกชิ้นราคาแฟลช muted + สิทธิ์หมดแล้ว, จางเฉพาะรูป, ลิงก์ไม่ถูกปิด", async () => {
    const card = await render(true)
    expect(card.querySelector('[data-testid="flash-campaign-sold-out"]')).toBeNull()
    expect(card.querySelector('[data-testid="flash-campaign-countdown"]')).not.toBeNull()
    const items = card.querySelectorAll('[data-testid="flash-campaign-product"]')
    expect(items).toHaveLength(2)
    for (const item of items) {
      const id = item.getAttribute("data-product-id")!
      expectQuotaFullItem(item, item.querySelector("a")!, "flash-campaign-product-thumbnail", `h-${id}`)
    }
  })

  it("แคมเปญยังขาย → ไม่มีสิทธิ์หมดแล้ว/data-quota-full, flash-price สี primary, มีนับถอยหลัง", async () => {
    const card = await render(false)
    expect(card.querySelector('[data-testid="flash-campaign-countdown"]')).not.toBeNull()
    expect(card.querySelector('[data-testid="flash-campaign-item-quota-full"]')).toBeNull()
    expect(card.querySelector("[data-quota-full]")).toBeNull()
    const flash = card.querySelectorAll('[data-testid="flash-price"]')
    expect(flash).toHaveLength(2)
    for (const el of flash) expect(el.className).toContain("text-primary")
    expect(card.querySelector(".opacity-50")).toBeNull()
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

describe("(4) หน้า ดูทั้งหมด: FlashCampaignTemplate + PaginatedProducts ของจริง (กฎ 57c, d, f, i)", () => {
  beforeEach(() => {
    products.value = ["p1", "p2"].map(product)
  })

  it("แคมเปญ sold out → ไม่มี flash-campaign-page-sold-out; การ์ดจาง + ราคาแฟลช + สิทธิ์หมดแล้ว, ลิงก์ไม่ถูกปิด", async () => {
    flashState.value = { ready: true, prices: cardFlashPrices(flashData(true), BY_PRODUCT, NOW), sales: {} }
    const { default: FlashCampaignTemplate } = await import("@modules/store/templates/flash-campaign")
    const host = await renderServer(
      createElement(FlashCampaignTemplate, { sale: sale(true), productIds: ["p1", "p2"], countryCode: "th", now: NOW })
    )
    expect(host.querySelector('[data-testid="flash-campaign-page-sold-out"]')).toBeNull()
    const cardsEls = host.querySelectorAll('[data-testid="product-wrapper"]')
    expect(cardsEls).toHaveLength(2)
    for (const [i, card] of [...cardsEls].entries()) {
      expectQuotaFullItem(card, card.closest("a")!, "thumbnail", `h-p${i + 1}`)
    }
  })

  it("แคมเปญยังขาย → ราคาแฟลชสี primary ไม่มี data-quota-full", async () => {
    flashState.value = { ready: true, prices: cardFlashPrices(flashData(false), BY_PRODUCT, NOW), sales: {} }
    const { default: FlashCampaignTemplate } = await import("@modules/store/templates/flash-campaign")
    const host = await renderServer(
      createElement(FlashCampaignTemplate, { sale: sale(false), productIds: ["p1", "p2"], countryCode: "th", now: NOW })
    )
    expect(host.querySelector("[data-quota-full]")).toBeNull()
    expect(host.querySelector('[data-testid="flash-campaign-item-quota-full"]')).toBeNull()
    expect(host.querySelectorAll('[data-testid="flash-price"].text-primary')).toHaveLength(2)
  })

  it("ProductPreview ไม่ส่ง flashCampaignId → markup เดิม (ราคาปกติตาม FS-N4, ไม่มี wrapper รูป/data-quota-full)", async () => {
    const { default: ProductPreview } = await import("@modules/products/components/product-preview")
    const entry = cardFlashPrices(flashData(true), BY_PRODUCT, NOW).p1
    const host = await renderServer(
      await ProductPreview({ product: product("p1") as never, region: { id: "reg_th" } as never, flashPrice: entry })
    )
    const wrapper = host.querySelector('[data-testid="product-wrapper"]')!
    expect(wrapper.hasAttribute("data-quota-full")).toBe(false)
    expect(wrapper.firstElementChild?.getAttribute("data-testid"), "รูปเป็นลูกตัวแรกของ product-wrapper ตรงๆ").toBe("thumbnail")
    expect(wrapper.querySelector('[data-testid="price"]')).not.toBeNull()
    expect(wrapper.innerHTML).not.toMatch(/data-testid="flash-/)
    expect(wrapper.innerHTML).not.toContain("opacity-")
  })
})
