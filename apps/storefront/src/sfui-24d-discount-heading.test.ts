import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

// SFUI-24d (spec 01 กฎข้อ 161, AC-204): หัวข้อรายการ "โค้ดส่วนลดที่ใช้:" 14px/24px/600 (ไม่ใช่ text-2xl) + testid — render component ของจริง

// CORE-N34: DiscountCode import server action ของโค้ดที่รอใช้ (ไฟล์ server ใช้ `server-only`) — test นี้ไม่ส่ง `pendingPromo`
vi.mock("@lib/data/pending-promo", () => ({ applyPendingPromotion: vi.fn(), dismissPendingPromotion: vi.fn() }))
vi.mock("@lib/data/cart", () => ({ applyPromotions: vi.fn() }))

async function render(promotions: unknown[]) {
  const { default: DiscountCode } = await import("@modules/checkout/components/discount-code")
  return renderToStaticMarkup(createElement(DiscountCode, { cart: { id: "cart_1", promotions } as never }))
}

const heading = (html: string) => html.match(/<h2[^>]*data-testid="discount-codes-heading"[^>]*>|<h2[^>]*>(?=[^<]*โค้ดส่วนลดที่ใช้)/)?.[0]

describe("DiscountCode: หัวข้อรายการโค้ด (กฎข้อ 161, AC-204)", () => {
  it("มีโค้ด SAVE50 → หัวข้อมี testid และ class text-sm leading-6 font-semibold ไม่มี text-2xl", async () => {
    const html = await render([{ id: "p1", code: "SAVE50", is_automatic: false }])
    const tag = heading(html)
    expect(tag, "มีหัวข้อ").toBeTruthy()
    expect(tag).toContain('data-testid="discount-codes-heading"')
    expect(tag).not.toMatch(/text-2xl/)
    for (const cls of ["text-sm", "leading-6", "font-semibold", "mb-2"]) expect(tag).toMatch(new RegExp(`\\b${cls}\\b`))
    expect(html).toContain("โค้ดส่วนลดที่ใช้:")
  })

  it("มีแต่ promotion อัตโนมัติ → ไม่มีหัวข้อ (กฎข้อ 160)", async () => {
    const html = await render([{ id: "p1", code: "FLASH-SWEATER", is_automatic: true }])
    expect(html).not.toContain("discount-codes-heading")
    expect(html).not.toContain("โค้ดส่วนลดที่ใช้")
  })
})
