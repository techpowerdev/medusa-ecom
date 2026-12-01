import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import {
  type CardFlash,
  type FlashSale,
  FLASH_CAMPAIGN_CARD_LIMIT,
  FLASH_CARD_SOLD_OUT_TEXT,
  campaignCardPrice,
  orderByIds,
  showFlashViewAll,
} from "@lib/util/flash-sale"

// FS-44 (spec 03 กฎข้อ 49b–d, 52, AC-222): การ์ดแคมเปญ flash หน้าแรก — helper pure + โครงการ์ด (แถวสินค้า/ดูทั้งหมด/ป้าย sold out ระดับแคมเปญ)
vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: vi.fn() } } }))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useParams: () => ({ countryCode: "th" }) }))
vi.mock("@lib/data/flash-sales", () => ({ getActiveFlashSales: vi.fn().mockResolvedValue(null), getProductFlash: vi.fn() }))

const price = (campaign_id: string | null, flash_price: number | null = 800): CardFlash => ({
  variant_id: "variant_1",
  currency_code: "thb",
  original_price: 1000,
  flash_price,
  campaign_id,
})

describe("campaignCardPrice (AC-222 a)", () => {
  it("ราคา flash ของแคมเปญนี้ → คืนราคา", () => {
    expect(campaignCardPrice(price("camp_1"), "camp_1")).toEqual(price("camp_1"))
  })
  it("แคมเปญอื่น → null (ราคาปกติ)", () => {
    expect(campaignCardPrice(price("camp_2"), "camp_1")).toBeNull()
  })
  it("sold out / ไม่มีข้อมูล / ไม่มีราคา flash → null", () => {
    expect(campaignCardPrice({ sold_out: true }, "camp_1")).toBeNull()
    expect(campaignCardPrice(undefined, "camp_1")).toBeNull()
    expect(campaignCardPrice(null, "camp_1")).toBeNull()
    expect(campaignCardPrice(price("camp_1", null), "camp_1")).toBeNull()
  })
})

describe("showFlashViewAll (AC-222 b)", () => {
  it("count > 4 เท่านั้นที่มีลิงก์ดูทั้งหมด", () => {
    expect(FLASH_CAMPAIGN_CARD_LIMIT).toBe(4)
    expect(showFlashViewAll(0)).toBe(false)
    expect(showFlashViewAll(4)).toBe(false)
    expect(showFlashViewAll(5)).toBe(true)
  })
})

describe("orderByIds (AC-222 c)", () => {
  it("เรียงตาม ids และตัดสินค้าที่ไม่มีในรายการ", () => {
    const products = [{ id: "p1" }, { id: "p2" }, { id: "p3" }]
    expect(orderByIds(products, ["p3", "pX", "p1"])).toEqual([{ id: "p3" }, { id: "p1" }])
    expect(orderByIds(products, [])).toEqual([])
  })
})

const sale = (over: Partial<FlashSale> = {}): FlashSale => ({
  id: "camp_1",
  name: "แฟลช",
  starts_at: null,
  ends_at: null,
  banner_text: null,
  show_countdown: false,
  show_remaining: true,
  sold_out: false,
  remaining_units: 3,
  per_customer_limit: null,
  ...over,
})

const product = (id: string) => ({ id, handle: `h-${id}`, title: `สินค้า ${id}`, thumbnail: null, images: [], variants: [] })

const render = async (s: FlashSale, ids: string[], count: number) => {
  const { default: FlashCampaignCard } = await import("@modules/home/components/campaigns/flash-campaign-card")
  return renderToStaticMarkup(
    createElement(FlashCampaignCard, {
      sale: s,
      now: 0,
      products: ids.map(product) as never,
      count,
    })
  )
}

const occurrences = (html: string, needle: string) => html.split(needle).length - 1

describe("FlashCampaignCard (กฎข้อ 49b, d, e, 52)", () => {
  it("5 ชิ้น → แถวสินค้า 4 ชิ้นตามลำดับ + ลิงก์ดูทั้งหมด + การ์ดเต็มแถว", async () => {
    const html = await render(sale(), ["p1", "p2", "p3", "p4"], 5)
    expect(html).toContain('data-testid="flash-campaign-products"')
    expect(occurrences(html, 'data-testid="flash-campaign-product"')).toBe(4)
    expect(html.indexOf('data-product-id="p1"')).toBeLessThan(html.indexOf('data-product-id="p4"'))
    expect(html).toContain('data-testid="flash-campaign-product-thumbnail"')
    expect(html).toContain('href="/th/products/h-p1"')
    expect(html).toMatch(/data-testid="flash-campaign-view-all"[^>]*href="\/th\/flash-sales\/camp_1"|href="\/th\/flash-sales\/camp_1"[^>]*data-testid="flash-campaign-view-all"/)
    expect(html).toContain("col-span-full")
  })

  it("≤ 4 ชิ้น → ไม่มีลิงก์ดูทั้งหมด", async () => {
    const html = await render(sale(), ["p1"], 1)
    expect(occurrences(html, 'data-testid="flash-campaign-product"')).toBe(1)
    expect(html).not.toContain("flash-campaign-view-all")
  })

  it("0 ชิ้น → การ์ดเดิม ไม่มีแถวสินค้า/ลิงก์ และไม่กินเต็มแถว", async () => {
    const html = await render(sale(), [], 0)
    expect(html).not.toContain("flash-campaign-products")
    expect(html).not.toContain("flash-campaign-view-all")
    expect(html).not.toContain("col-span-full")
    expect(html).toContain("เหลือ 3 ชิ้น")
  })

  it("sold out → ป้าย flash-campaign-sold-out ข้อความเดียวกับการ์ดสินค้า สี muted (ไม่ใช่ destructive) ไม่มีป้ายต่อชิ้น", async () => {
    const html = await render(sale({ sold_out: true }), ["p1"], 1)
    expect(html).toMatch(new RegExp(`data-testid="flash-campaign-sold-out"[^>]*>${FLASH_CARD_SOLD_OUT_TEXT}<`))
    expect(html).toContain("text-muted-foreground")
    expect(html).not.toContain("text-destructive")
    expect(html).not.toContain("flash-card-sold-out")
  })
})
