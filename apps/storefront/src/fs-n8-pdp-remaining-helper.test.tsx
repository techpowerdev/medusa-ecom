// @vitest-environment jsdom
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import { type FlashOffer, type FlashSale as FlashSaleData, flashRemainingText } from "@lib/util/flash-sale"
import FlashSale from "@modules/products/components/flash-sale"

// FS-N8 (spec 03 กฎข้อ 59, AC-712): "เหลือ N ชิ้น" บน PDP (`flash-remaining`) ใช้ `flashRemainingText` ตัวเดียวกับการ์ด/หน้าแคมเปญ (FS-N6 กฎ 58c)
vi.mock("@lib/data/flash-sales", () => ({
  getActiveFlashSalesForCards: vi.fn(),
  getProductFlash: vi.fn(),
}))

const sale = (over: Partial<FlashSaleData> = {}): FlashSaleData => ({
  id: "fs_1",
  name: "F",
  starts_at: null,
  ends_at: null,
  banner_text: null,
  show_countdown: false,
  show_remaining: true,
  sold_out: false,
  remaining_units: 4,
  per_customer_limit: null,
  ...over,
})

const offerOf = (s: FlashSaleData): FlashOffer => ({
  sale: s,
  price: { variant_id: "v1", currency_code: "thb", original_price: 200, flash_price: 100, campaign_id: s.id },
})

const remainingOf = (s: FlashSaleData): string | null => {
  const html = renderToStaticMarkup(createElement(FlashSale, { offer: offerOf(s), now: Date.now() }))
  const doc = new DOMParser().parseFromString(html, "text/html")
  return doc.querySelector('[data-testid="flash-remaining"]')?.textContent ?? null
}

describe("FS-N8 PDP flash-remaining ใช้ flashRemainingText (กฎ 59, AC-712)", () => {
  const cases: [string, FlashSaleData][] = [
    ["ปกติ (show_remaining + remaining_units)", sale()],
    ["show_remaining: false แม้มี remaining_units", sale({ show_remaining: false, remaining_units: 3 })],
    ["remaining_units: null", sale({ remaining_units: null })],
    ["remaining_units: 0 ยังไม่ sold_out", sale({ remaining_units: 0 })],
  ]

  it.each(cases)("%s → ข้อความเท่ากับ helper", (_, s) => {
    expect(remainingOf(s)).toBe(flashRemainingText(s))
  })

  it("show_remaining: false → ไม่มี flash-remaining (เดิม PDP ไม่ดู show_remaining)", () => {
    expect(remainingOf(sale({ show_remaining: false, remaining_units: 3 }))).toBeNull()
  })

  it("ปกติ → เหลือ 4 ชิ้น (อักษรไทย)", () => {
    expect(remainingOf(sale())).toBe("เหลือ 4 ชิ้น")
    expect(remainingOf(sale())).toMatch(/[฀-๿]/)
  })
})
