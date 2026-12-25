import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { HttpTypes } from "@medusajs/types"

import OrderCard from "@modules/account/components/order-card"
import OrderItemsPreview from "@modules/common/components/order-items-preview"
import Thumbnail from "@modules/products/components/thumbnail"

// CORE-N27 (spec 01 กฎข้อ 207 a–d, AC-584): render ของจริง (ไม่ mock `Item`/`Thumbnail`) — แถวรูป 64px สูงสุด 3 line + "+N" ใต้ grid
vi.mock("next/navigation", () => ({ useParams: () => ({ countryCode: "th" }) }))

const IMG = "https://medusa-public-images.s3.eu-west-1.amazonaws.com/tee-black-front.png"
const line = (n: number, thumbnail: string | null = IMG) => ({ id: `item_${n}`, title: `สินค้า ${n}`, thumbnail, quantity: n })

const count = (html: string, testid: string) => html.split(`data-testid="${testid}"`).length - 1
const preview = (items: ReturnType<typeof line>[]) => renderToStaticMarkup(createElement(OrderItemsPreview, { items }))

// HTML ของ `order-item-thumbnail` แต่ละตัว: tag เปิดของ ItemMedia จนถึง ItemContent ที่ตามมา
const thumbnails = (html: string) =>
  [...html.matchAll(/<div[^>]*data-testid="order-item-thumbnail"[^>]*>[\s\S]*?(?=<div data-slot="item-content")/g)].map((m) => m[0])

describe("OrderItemsPreview (CORE-N27)", () => {
  it("4 line → order-item 3 ตัว + order-card-more-count = 1 ใต้ grid", () => {
    const html = preview([1, 2, 3, 4].map((n) => line(n)))
    expect(count(html, "order-items-preview")).toBe(1)
    expect(count(html, "order-item")).toBe(3)
    expect(html).toMatch(/data-testid="order-card-more-count">1</)
    // "+N รายการ" อยู่นอก container ของ grid (บรรทัดข้อความใต้ grid ไม่ใช่ cell)
    const grid = html.split('data-testid="order-items-preview"')[1]
    expect(grid.indexOf("order-card-more-count")).toBeGreaterThan(grid.lastIndexOf('data-testid="order-item"'))
    expect(html).toContain("รายการ")
  })

  it("3 line → ไม่มี order-card-more-count", () => {
    const html = preview([1, 2, 3].map((n) => line(n)))
    expect(count(html, "order-item")).toBe(3)
    expect(count(html, "order-card-more-count")).toBe(0)
  })

  it("container เป็น grid 1 คอลัมน์ / 3 คอลัมน์ที่ small", () => {
    const html = preview([line(1)])
    expect(html).toMatch(/class="grid grid-cols-1 small:grid-cols-3 gap-3 my-4" data-testid="order-items-preview"|data-testid="order-items-preview"[^>]*class="grid grid-cols-1 small:grid-cols-3 gap-3 my-4"/)
  })

  it("ทุก order-item-thumbnail มี size-16 และ img มี sizes=64px; ชื่อ + จำนวนแสดง", () => {
    const html = preview([1, 2].map((n) => line(n)))
    const thumbs = thumbnails(html)
    expect(thumbs).toHaveLength(2)
    for (const t of thumbs) {
      expect(t).toMatch(/^<div[^>]*class="[^"]*\bsize-16\b/)
      expect(t).toMatch(/<img[^>]*sizes="64px"/)
      expect(t).toMatch(/<img[^>]*alt=""/)
    }
    expect(html).toMatch(/data-testid="item-title"[^>]*>สินค้า 1</)
    expect(html).toMatch(/data-testid="item-quantity"[^>]*>2</)
  })

  // sfui-19 (spec 09 กฎ 79) วัดทุก `[data-variant][data-size]` เป็นปุ่ม (Button ที่ถูก Slot ทับ data-slot) — แถว Item ไม่ใช่ปุ่ม
  // จึงต้องไม่มีคู่ attribute นี้ (CI #1082: order-item สูง 66px ถูกนับเป็นปุ่มผิดขนาด)
  it("order-item ไม่มีคู่ data-variant + data-size (ไม่ถูกนับเป็นปุ่มของกฎ 79)", () => {
    const tags = [...preview([1, 2].map((n) => line(n))).matchAll(/<div[^>]*data-testid="order-item"[^>]*>/g)].map((m) => m[0])
    expect(tags).toHaveLength(2)
    for (const tag of tags) {
      expect(tag).toContain('data-slot="item"')
      expect(tag).not.toMatch(/data-variant=/)
      expect(tag).not.toMatch(/data-size=/)
    }
  })

  it("line ไม่มี thumbnail → placeholder (ไม่มี img)", () => {
    const [t] = thumbnails(preview([line(1, null)]))
    expect(t).not.toContain("<img")
    expect(t).toContain("<svg")
  })
})

describe("OrderCard ใช้ OrderItemsPreview (CORE-N27)", () => {
  it("มี order-items-preview และไม่มี aspect-[9/16] ในการ์ด", () => {
    const html = renderToStaticMarkup(
      createElement(OrderCard, {
        order: {
          id: "order_1",
          display_id: 12,
          status: "pending",
          fulfillment_status: "not_fulfilled",
          created_at: "2026-12-01T00:00:00Z",
          total: 100,
          currency_code: "thb",
          items: [line(1), line(2, null)],
          metadata: null,
        } as unknown as HttpTypes.StoreOrder,
      })
    )
    expect(count(html, "order-items-preview")).toBe(1)
    expect(count(html, "order-item")).toBe(2)
    expect(html).not.toContain("aspect-[9/16]")
    expect(html).toContain('data-testid="order-card-status"')
  })
})

describe("Thumbnail prop sizes (CORE-N27 กฎ 207d)", () => {
  it("ไม่ส่ง sizes → ค่าเดิม", () => {
    const html = renderToStaticMarkup(createElement(Thumbnail, { thumbnail: IMG, size: "square" }))
    expect(html).toContain(
      'sizes="(max-width: 576px) 280px, (max-width: 768px) 360px, (max-width: 992px) 480px, 800px"'
    )
  })

  it("ส่ง sizes → ใช้ค่าที่ส่ง", () => {
    const html = renderToStaticMarkup(createElement(Thumbnail, { thumbnail: IMG, size: "square", sizes: "64px" }))
    expect(html).toContain('sizes="64px"')
  })
})
