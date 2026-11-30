// @vitest-environment jsdom
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { flashUnitsByLine } from "@lib/util/flash-sale"
import { lineAmount, splitLinePrice } from "@lib/util/price-breakdown"

// FS-34 (spec 03 กฎข้อ 39, AC-41 unit): line ที่ได้ราคาแฟลชเซลไม่ครบทุกชิ้น = แถวเดียวสองบรรทัดย่อย
// "ราคาแฟลชเซล ฿F × k / ราคาปกติ ฿P × (n−k)" (Σ = ยอดของ line) — render component ของจริง (cart full/preview, order, dropdown)
const getCartFlashAllocations = vi.fn()
vi.mock("@lib/data/cart", () => ({ updateLineItem: vi.fn(), deleteLineItem: vi.fn(), retrieveCart: vi.fn() }))
vi.mock("@lib/data/flash-sales", () => ({
  getCartFlashAllocations: (...a: unknown[]) => getCartFlashAllocations(...a),
}))
vi.mock("next/navigation", () => ({ usePathname: () => "/th/store" }))
vi.mock("@modules/products/components/thumbnail", () => ({ default: () => null }))
vi.mock("@modules/common/components/localized-client-link", () => ({
  default: ({ children, href: _href, passHref: _p, ...rest }: Record<string, unknown>) =>
    createElement("a", rest, children as never),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const THAI = /[฀-๿]/
const FLASH_PROMO = { id: "promo_flash", code: "FS34-FLASH", is_automatic: true }

/** −20% `each` ของ unit 1,000 บน k ชิ้น (Medusa คำนวณบนมุมมองหน่วยที่มีสิทธิ์ — กฎข้อ 35): adjustment = 200 × k */
const flashLine = (quantity: number, k: number, extra: Record<string, unknown> = {}) => ({
  id: "item_1",
  product_title: "สินค้าทดสอบ",
  product_handle: "test",
  title: "สินค้าทดสอบ",
  variant: { title: "M" },
  created_at: "2026-11-30T00:00:00Z",
  unit_price: 1000,
  quantity,
  is_tax_inclusive: false,
  tax_lines: [],
  adjustments: [{ code: FLASH_PROMO.code, promotion_id: FLASH_PROMO.id, amount: 200 * k, is_tax_inclusive: false }],
  ...extra,
})

describe("splitLinePrice (กฎข้อ 39a–c — สูตร Medusa ของกฎข้อ 158c)", () => {
  it("−20% unit 1,000 qty 3 k 1 → F 800 × 1, P 1,000 × 2, Σ = L", () => {
    const item = flashLine(3, 1)
    const split = splitLinePrice(item, [FLASH_PROMO], 1)!
    expect(split).toEqual({ flash: { unit: 800, quantity: 1 }, regular: { unit: 1000, quantity: 2 } })
    expect(split.flash.unit * split.flash.quantity + split.regular.unit * split.regular.quantity).toBeCloseTo(
      lineAmount(item, [FLASH_PROMO]),
      6
    )
  })

  it("tax-inclusive: unit 1,070 รวม VAT 7% adjustment รวม VAT 214 → F 856, P 1,070", () => {
    const item = flashLine(3, 1, {
      unit_price: 1070,
      is_tax_inclusive: true,
      tax_lines: [{ rate: 7 }],
      adjustments: [{ code: FLASH_PROMO.code, amount: 214, is_tax_inclusive: true }],
    })
    const split = splitLinePrice(item, [FLASH_PROMO], 1)!
    expect(split.flash.unit).toBeCloseTo(856, 6)
    expect(split.regular).toEqual({ unit: 1070, quantity: 2 })
    expect(split.flash.unit + split.regular.unit * 2).toBeCloseTo(lineAmount(item, [FLASH_PROMO]), 6)
  })

  it("fixed: ลด 150 ต่อชิ้น qty 4 k 2 → F 850 × 2, P 1,000 × 2", () => {
    const item = flashLine(4, 2, { adjustments: [{ code: FLASH_PROMO.code, amount: 300, is_tax_inclusive: false }] })
    expect(splitLinePrice(item, [FLASH_PROMO], 2)).toEqual({ flash: { unit: 850, quantity: 2 }, regular: { unit: 1000, quantity: 2 } })
  })

  it("k = n / k = 0 / ไม่มี allocation → ไม่แยก (แบบกฎข้อ 159 เดิม)", () => {
    expect(splitLinePrice(flashLine(3, 3), [FLASH_PROMO], 3)).toBeNull()
    expect(splitLinePrice(flashLine(3, 0, { adjustments: [] }), [FLASH_PROMO], 0)).toBeNull()
    expect(splitLinePrice(flashLine(3, 1), [FLASH_PROMO], undefined)).toBeNull()
  })

  it("โค้ดของลูกค้าไม่ลดราคาในแถว (กฎข้อ 158b): F คิดจากส่วนลดอัตโนมัติเท่านั้น", () => {
    const item = flashLine(3, 1, {
      adjustments: [
        { code: FLASH_PROMO.code, amount: 200, is_tax_inclusive: false },
        { code: "SAVE10", amount: 280, is_tax_inclusive: false },
      ],
    })
    expect(splitLinePrice(item, [FLASH_PROMO, { code: "SAVE10", is_automatic: false }], 1)?.flash.unit).toBeCloseTo(800, 6)
  })
})

describe("flashUnitsByLine", () => {
  it("line หลายแคมเปญ → ค่าต่ำสุด; ไม่มีข้อมูล → {}", () => {
    const row = (line_item_id: string, campaign_id: string, flash_units: number) => ({
      line_item_id,
      variant_id: null,
      campaign_id,
      quantity: 3,
      flash_units,
    })
    expect(flashUnitsByLine({ stale: false, lines: [row("a", "c1", 2), row("a", "c2", 1), row("b", "c1", 3)] })).toEqual({ a: 1, b: 3 })
    expect(flashUnitsByLine(null)).toEqual({})
    expect(flashUnitsByLine(undefined)).toEqual({})
  })
})

const count = (html: string, testId: string) => html.split(`data-testid="${testId}"`).length - 1
const attr = (html: string, testId: string, name: string) =>
  html.match(new RegExp(`data-testid="${testId}"[^>]*${name}="([^"]*)"`))?.[1]
/** ส่วนของ html ตั้งแต่ element ที่มี testid จนถึงก่อน testid ถัดไปของ sibling (ใช้ตรวจว่าราคาขีดฆ่าอยู่บรรทัดไหน) */
const section = (html: string, from: string, to: string) => html.slice(html.indexOf(`data-testid="${from}"`), html.indexOf(`data-testid="${to}"`))

const table = (child: unknown) => createElement("table", null, createElement("tbody", null, child as never))

async function renderRow(kind: "full" | "preview" | "order", flashUnits: number | undefined) {
  const item = flashLine(3, 1)
  if (kind === "order") {
    const { default: Item } = await import("@modules/order/components/item")
    return renderToStaticMarkup(table(createElement(Item, { item: item as never, currencyCode: "thb", promotions: [FLASH_PROMO], flashUnits })))
  }
  const { default: Item } = await import("@modules/cart/components/item")
  return renderToStaticMarkup(
    table(createElement(Item, { item: item as never, type: kind, currencyCode: "thb", promotions: [FLASH_PROMO], flashUnits }))
  )
}

describe("แถวจริง (cart full + preview, order): สองบรรทัดย่อยเมื่อ 0 < k < n", () => {
  it.each(["full", "preview", "order"] as const)("%s: product-unit-price-flash × 1 + product-unit-price-regular × 2, Σ = L", async (kind) => {
    const html = await renderRow(kind, 1)
    expect(count(html, "product-unit-price-flash")).toBe(1)
    expect(count(html, "product-unit-price-regular")).toBe(1)
    expect(count(html, "product-unit-price")).toBe(0)
    const f = Number(attr(html, "product-unit-price-flash", "data-value"))
    const p = Number(attr(html, "product-unit-price-regular", "data-value"))
    expect(f).toBeCloseTo(800, 6)
    expect(p).toBe(1000)
    expect(Number(attr(html, "product-unit-price-flash", "data-quantity"))).toBe(1)
    expect(Number(attr(html, "product-unit-price-regular", "data-quantity"))).toBe(2)
    expect(f * 1 + p * 2).toBeCloseTo(2800, 6)
    // ป้ายไทยของสองบรรทัด และราคาขีดฆ่าอยู่บรรทัด flash เท่านั้น
    expect(section(html, "product-unit-price-flash", "product-unit-price-regular")).toMatch(THAI)
    expect(html.slice(html.indexOf('data-testid="product-unit-price-regular"'))).toMatch(THAI)
    expect(count(html, "product-unit-original-price")).toBe(1)
    expect(section(html, "product-unit-price-flash", "product-unit-price-regular")).toContain('data-testid="product-unit-original-price"')
    expect(html).toContain("× 1")
    expect(html).toContain("× 2")
  })

  it.each(["full", "preview", "order"] as const)("%s: ไม่มี allocation → แถวแบบกฎข้อ 159 เดิม (product-unit-price ตัวเดียว)", async (kind) => {
    const html = await renderRow(kind, undefined)
    expect(count(html, "product-unit-price")).toBe(1)
    expect(count(html, "product-unit-price-flash")).toBe(0)
    expect(count(html, "product-unit-price-regular")).toBe(0)
  })

  it("/cart ไม่มีคำเตือนเกินสิทธิ์ (กฎข้อ 39d)", async () => {
    const html = await renderRow("full", 1)
    expect(html).not.toContain("cart-flash-exceeds")
  })
})

describe("กฎข้อ 39d: ลบคำเตือน/ด่านเกินสิทธิ์", () => {
  const read = (file: string) => readFileSync(path.join(__dirname, file), "utf8")
  it("ไม่มี component flash-exceeds-remaining, testid review-flash-exceeds-customer-limit และ cartFlashExceeded", () => {
    expect(existsSync(path.join(__dirname, "modules/cart/components/flash-exceeds-remaining/index.tsx"))).toBe(false)
    expect(read("modules/checkout/components/review/index.tsx")).not.toContain("review-flash-exceeds-customer-limit")
    expect(read("modules/checkout/components/review/index.tsx")).not.toContain("blocked=")
    expect(read("lib/util/flash-sale.ts")).not.toContain("export function cartFlashExceeded")
  })
})

describe("กฎข้อ 39c2: dropdown ตะกร้า", () => {
  let container: HTMLDivElement
  let root: Root
  const cart = (withFlash: boolean) =>
    ({
      id: "cart_1",
      currency_code: "thb",
      items: [withFlash ? flashLine(3, 1) : flashLine(3, 0, { adjustments: [] })],
      promotions: withFlash ? [FLASH_PROMO] : [],
    }) as never
  const dropdown = () => document.querySelector<HTMLElement>('[data-testid="nav-cart-dropdown"]')
  const hover = async () => {
    await act(async () => {
      document
        .querySelector('[data-testid="nav-cart-link"]')!
        .dispatchEvent(new MouseEvent("mouseover", { bubbles: true, relatedTarget: document.body }))
    })
  }
  const leave = async () => {
    await act(async () => {
      container.firstElementChild!.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body }))
    })
  }
  const render = async (withFlash: boolean) => {
    const { default: CartDropdown } = await import("@modules/layout/components/cart-dropdown")
    await act(async () => root.render(createElement(CartDropdown, { cart: cart(withFlash) })))
  }

  beforeEach(() => {
    vi.clearAllMocks()
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  it("cart มี line flash → เปิด dropdown ขอ allocation 1 ครั้งต่อการเปิด แล้วแถวแยกสองบรรทัด", async () => {
    getCartFlashAllocations.mockResolvedValue({
      stale: false,
      lines: [{ line_item_id: "item_1", variant_id: null, campaign_id: "c1", quantity: 3, flash_units: 1 }],
    })
    await render(true)
    await hover()
    expect(getCartFlashAllocations).toHaveBeenCalledTimes(1)
    expect(getCartFlashAllocations).toHaveBeenCalledWith("cart_1")
    expect(dropdown()!.querySelector('[data-testid="product-unit-price-flash"]')?.getAttribute("data-quantity")).toBe("1")
    expect(dropdown()!.querySelector('[data-testid="product-unit-price-regular"]')?.getAttribute("data-quantity")).toBe("2")
    // Σ = cart-subtotal ของ dropdown
    const f = Number(dropdown()!.querySelector('[data-testid="product-unit-price-flash"]')!.getAttribute("data-value"))
    const p = Number(dropdown()!.querySelector('[data-testid="product-unit-price-regular"]')!.getAttribute("data-value"))
    const subtotal = Number(dropdown()!.querySelector('[data-testid="cart-subtotal"]')!.getAttribute("data-value"))
    expect(f + p * 2).toBeCloseTo(subtotal, 2)
    await hover()
    expect(getCartFlashAllocations).toHaveBeenCalledTimes(1)
    await leave()
    await hover()
    expect(getCartFlashAllocations).toHaveBeenCalledTimes(2)
  })

  it("route ล้ม (null) → แถวแบบเดิม ไม่ค้าง", async () => {
    getCartFlashAllocations.mockResolvedValue(null)
    await render(true)
    await hover()
    expect(dropdown()!.querySelector('[data-testid="product-unit-price"]')).not.toBeNull()
    expect(dropdown()!.querySelector('[data-testid="product-unit-price-flash"]')).toBeNull()
  })

  it("cart ไม่มี line flash → ไม่ขอ allocation", async () => {
    await render(false)
    await hover()
    expect(dropdown()).not.toBeNull()
    expect(getCartFlashAllocations).not.toHaveBeenCalled()
  })
})
