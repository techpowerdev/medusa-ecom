// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// EV-29a (spec 02 กฎข้อ 44, AC-308): `product-row` ของ `/cart` (full) และ preview มี `data-line-id` + `data-requires-shipping`
// render `Item` ของจริง — mock เฉพาะ server action/รูป/ลิงก์
vi.mock("@lib/data/cart", () => ({ updateLineItem: vi.fn(), deleteLineItem: vi.fn() }))
vi.mock("@lib/util/cart-events", () => ({ notifyCartUpdated: vi.fn() }))
vi.mock("@modules/products/components/thumbnail", () => ({ default: () => null }))
vi.mock("@modules/common/components/localized-client-link", () => ({
  default: ({ children, href: _href, ...rest }: Record<string, unknown>) =>
    createElement("a", rest, children as never),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const line = (id: string, requires_shipping: boolean) => ({
  id,
  product_title: "สินค้าทดสอบ",
  product_handle: "test",
  title: "สินค้าทดสอบ",
  variant: { title: "M" },
  created_at: "2026-12-08T00:00:00Z",
  unit_price: 1000,
  quantity: 1,
  requires_shipping,
  is_tax_inclusive: false,
  tax_lines: [],
  adjustments: [],
})

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  document.body.innerHTML = ""
})

async function render(type: "full" | "preview", items: ReturnType<typeof line>[]) {
  const { default: Item } = await import("@modules/cart/components/item")
  await act(async () => {
    root.render(
      createElement(
        "table",
        null,
        createElement(
          "tbody",
          null,
          items.map((item) => createElement(Item, { key: item.id, item: item as never, type, currencyCode: "thb" }))
        )
      )
    )
  })
  return [...document.querySelectorAll<HTMLElement>('[data-testid="product-row"]')]
}

describe.each(["full", "preview"] as const)("Item type=%s (กฎข้อ 44)", (type) => {
  it("product-row มี data-line-id และ data-requires-shipping ตาม line", async () => {
    const rows = await render(type, [line("item_ship", true), line("item_voucher", false)])
    expect(rows).toHaveLength(2)
    expect(rows.map((r) => r.getAttribute("data-line-id"))).toEqual(["item_ship", "item_voucher"])
    expect(rows.map((r) => r.getAttribute("data-requires-shipping"))).toEqual(["true", "false"])
  })
})
