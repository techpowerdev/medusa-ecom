// @vitest-environment jsdom
import { execSync } from "node:child_process"
import path from "node:path"
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { FlashAllowance, FlashCartLine } from "@lib/util/flash-allowance"
import {
  type ActiveFlashSales,
  type FlashOffer,
  type FlashSale,
  FLASH_CARD_SOLD_OUT_TEXT,
  FLASH_LIMIT_IN_CART_TEXT,
  FLASH_LIMIT_USED_TEXT,
  FLASH_SOLD_OUT_TEXT,
  flashQtySplit,
  flashQtySplitText,
  pdpFlashRights,
} from "@lib/util/flash-sale"

// FS-33 (spec 03 กฎข้อ 38, AC-40 unit): PDP/การ์ดไม่ปิดปุ่มเพราะสิทธิ์/cap flash — ค่า S (สิทธิ์ราคา flash ที่เหลือที่ PDP รู้),
// ข้อความตามเหตุ (สร้างค่าที่คาดจาก constant), `flash-qty-split` เมื่อ 0 < S < n; render ProductActions/การ์ดของจริง
const getProductFlash = vi.fn()
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/th/products/fs33",
  useParams: () => ({ countryCode: "th" }),
}))
vi.mock("@lib/data/cart", () => ({ addToCart: vi.fn() }))
vi.mock("@lib/hooks/use-in-view", () => ({ useIntersection: () => false }))
vi.mock("@lib/data/flash-sales", () => ({
  getProductFlash: (...a: unknown[]) => getProductFlash(...a),
  getActiveFlashSales: vi.fn().mockResolvedValue(null),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const THAI = /[฀-๿]/

const sale = (over: Partial<FlashSale> = {}): FlashSale => ({
  id: "camp_1",
  name: "FS33",
  starts_at: null,
  ends_at: null,
  banner_text: null,
  show_countdown: false,
  show_remaining: false,
  sold_out: false,
  remaining_units: null,
  per_customer_limit: null,
  ...over,
})
const price = { variant_id: "variant_1", currency_code: "thb", original_price: 1000, flash_price: 800, campaign_id: "camp_1" }
const offer = (over: Partial<FlashSale> = {}): FlashOffer => ({ sale: sale(over), price })
const limit = (remaining: number | null, in_cart = 0, remaining_units: number | null = null) => ({
  limit: 2,
  remaining,
  max: remaining == null ? null : Math.min(remaining, remaining_units ?? Infinity),
  in_cart,
  before_cart: remaining == null ? null : remaining + in_cart,
})

describe("pdpFlashRights — ค่า S และเหตุ (กฎข้อ 38)", () => {
  it("login: S = สิทธิ์ที่เหลือหักของในตะกร้า รวม min กับ remaining_units", () => {
    expect(pdpFlashRights(offer(), limit(2))).toEqual({ units: 2, reason: null })
    expect(pdpFlashRights(offer({ remaining_units: 1 }), limit(2, 0, 1))).toEqual({ units: 1, reason: null })
  })

  it("login ใช้สิทธิ์ครบจาก order → 0 เหตุ used; ครบเพราะของในตะกร้า → 0 เหตุ in_cart", () => {
    expect(pdpFlashRights(offer(), limit(0))).toEqual({ units: 0, reason: "used" })
    expect(pdpFlashRights(offer(), limit(0, 2))).toEqual({ units: 0, reason: "in_cart" })
  })

  // review #676 blocker: ใช้สิทธิ์ครบจาก order แล้วเพิ่มสินค้าราคาปกติลงตะกร้า → เหตุยังเป็น used (ตัดสินจากสิทธิ์ก่อนหักตะกร้า)
  it("สิทธิ์ก่อนหักตะกร้า = 0 และตะกร้ามีของราคาปกติ → เหตุ used ไม่ใช่ in_cart", () => {
    const used = { limit: 1, remaining: 0, max: 0, in_cart: 1, before_cart: 0 }
    expect(pdpFlashRights(offer(), used)).toEqual({ units: 0, reason: "used" })
  })

  it("pdpCustomerLimit คืนสิทธิ์ก่อนหักตะกร้า (before_cart)", async () => {
    const { pdpCustomerLimit } = await import("@lib/util/flash-allowance")
    const a = { variant_id: "variant_1", campaign_id: "camp_1", per_customer_limit: 1, used_units: 1, remaining_for_customer: 0 }
    expect(pdpCustomerLimit(offer({ per_customer_limit: 1 }), [a], "variant_1", [{ variant_id: "variant_1", quantity: 1 }])).toEqual({
      limit: 1,
      remaining: 0,
      max: 0,
      in_cart: 1,
      before_cart: 0,
    })
  })

  it("ไม่ login: remaining_units หรือไม่จำกัด (null); sold_out → 0 เหตุ sold_out", () => {
    expect(pdpFlashRights(offer({ remaining_units: 3 }), limit(null))).toEqual({ units: 3, reason: null })
    expect(pdpFlashRights(offer(), null)).toEqual({ units: null, reason: null })
    expect(pdpFlashRights(offer({ sold_out: true, remaining_units: 0 }), limit(2))).toEqual({ units: 0, reason: "sold_out" })
  })

  it("ไม่มี offer → null", () => {
    expect(pdpFlashRights(null, null)).toBeNull()
  })
})

describe("flashQtySplit + ข้อความ (กฎข้อ 38c)", () => {
  it("0 < S < n → { flash: S, regular: n − S }; n ≤ S, S = 0 หรือไม่จำกัด → null", () => {
    expect(flashQtySplit(1, 3)).toEqual({ flash: 1, regular: 2 })
    expect(flashQtySplit(2, 2)).toBeNull()
    expect(flashQtySplit(3, 1)).toBeNull()
    expect(flashQtySplit(0, 3)).toBeNull()
    expect(flashQtySplit(null, 3)).toBeNull()
  })

  it("ข้อความ split มีเลข S และ n − S; ทุกข้อความเป็นไทยไม่มีอักษรละติน (CORE-4b1)", () => {
    expect(flashQtySplitText({ flash: 1, regular: 2 })).toBe("ราคาแฟลชเซล 1 ชิ้น อีก 2 ชิ้นคิดราคาปกติ")
    for (const text of [
      FLASH_SOLD_OUT_TEXT,
      FLASH_LIMIT_USED_TEXT,
      FLASH_LIMIT_IN_CART_TEXT,
      FLASH_CARD_SOLD_OUT_TEXT,
      flashQtySplitText({ flash: 1, regular: 2 }),
    ]) {
      expect(text).toMatch(THAI)
      expect(text).not.toMatch(/[A-Za-z]/)
    }
    expect(new Set([FLASH_SOLD_OUT_TEXT, FLASH_LIMIT_USED_TEXT, FLASH_LIMIT_IN_CART_TEXT]).size).toBe(3)
  })

  it("FlashQtySplit เป็น FieldError (กฎของ SFUI-21e) testid flash-qty-split", async () => {
    const { default: FlashQtySplit } = await import("@modules/products/components/flash-sale/qty-split")
    const html = renderToStaticMarkup(createElement(FlashQtySplit, { split: { flash: 1, regular: 2 } }))
    expect(html).toContain('data-testid="flash-qty-split"')
    expect(html).toContain('data-slot="field-error"')
    expect(html).toContain(flashQtySplitText({ flash: 1, regular: 2 }))
    expect(renderToStaticMarkup(createElement(FlashQtySplit, { split: null }))).toBe("")
  })
})

describe("การ์ด PLP (กฎข้อ 38d → FS-N4 กฎข้อ 56)", () => {
  // FS-N4 (กฎข้อ 56a): สิทธิ์แฟลชหมด → ได้ fallback (ราคาปกติ) อย่างเดียว ไม่มีป้าย
  it("แคมเปญ sold_out → ราคาปกติ (fallback) ไม่มีป้ายสิทธิ์หมด", async () => {
    const { CardFlashView } = await import("@modules/products/components/flash-sale")
    const fallback = createElement("span", null, "฿1,000")
    const html = renderToStaticMarkup(createElement(CardFlashView, {
        flash: { sold_out: true, price: { variant_id: "v1", currency_code: "thb", original_price: 1000, flash_price: 800, campaign_id: "c1" } },
        fallback,
      }))
    expect(html).toBe(renderToStaticMarkup(fallback))
    expect(html).not.toContain(FLASH_CARD_SOLD_OUT_TEXT)
  })
})

describe("ProductActions (กฎข้อ 38a, b, e)", () => {
  let container: HTMLDivElement
  let root: Root
  const product = {
    id: "prod_fs33",
    title: "สินค้า",
    options: [{ id: "opt_size", title: "Size", values: [{ value: "M" }] }],
    variants: [
      {
        id: "variant_1",
        manage_inventory: false,
        options: [{ option_id: "opt_size", value: "M" }],
        calculated_price: {
          calculated_amount: 1000,
          original_amount: 1000,
          currency_code: "thb",
          calculated_price: { price_list_type: null },
        },
      },
    ],
  } as never
  const q = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
  const flashResult = (over: Partial<FlashSale>, allowances: FlashAllowance[] = [], cartLines: FlashCartLine[] = []) => ({
    data: { flash_sales: [sale(over)], variants: [price] } as ActiveFlashSales,
    allowances,
    cartLines,
  })
  const allowance = (remaining_for_customer: number): FlashAllowance => ({
    variant_id: "variant_1",
    campaign_id: "camp_1",
    per_customer_limit: 2,
    used_units: 2 - remaining_for_customer,
    remaining_for_customer,
  })
  const render = async () => {
    const { default: ProductActions } = await import("@modules/products/components/product-actions")
    await act(async () => {
      root.render(createElement(ProductActions, { product, region: { id: "reg_th" } as never }))
    })
  }
  const expectBuyable = () => {
    expect((q("add-product-button") as HTMLButtonElement).disabled).toBe(false)
    expect((q("mobile-cart-button") as HTMLButtonElement).disabled).toBe(false)
  }
  const expectRegularPrice = () => {
    expect(q("flash-price")).toBeNull()
    expect(q("flash-original-price")).toBeNull()
    expect(q("product-price")!.className).not.toContain("line-through")
  }

  beforeEach(() => {
    vi.clearAllMocks()
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  it("(a) login ใช้สิทธิ์ครบ → ปุ่มกดได้, ราคาปกติไม่ขีดฆ่า, flash-customer-limit-reached ข้อความ used", async () => {
    getProductFlash.mockResolvedValue(flashResult({ per_customer_limit: 2 }, [allowance(0)]))
    await render()
    expectBuyable()
    expectRegularPrice()
    expect(q("flash-customer-limit-reached")!.textContent).toBe(FLASH_LIMIT_USED_TEXT)
  })

  it("(a) ตะกร้ามีครบสิทธิ์แล้ว → ปุ่มกดได้ + ข้อความ in_cart", async () => {
    getProductFlash.mockResolvedValue(flashResult({ per_customer_limit: 2 }, [allowance(2)], [{ variant_id: "variant_1", quantity: 2 }]))
    await render()
    expectBuyable()
    expectRegularPrice()
    expect(q("flash-customer-limit-reached")!.textContent).toBe(FLASH_LIMIT_IN_CART_TEXT)
  })

  it("(a) ใช้สิทธิ์ครบจาก order แล้วตะกร้ามีชิ้นราคาปกติ → ข้อความยังเป็น used (ไม่ใช่ 'อยู่ในตะกร้าแล้ว')", async () => {
    getProductFlash.mockResolvedValue(flashResult({ per_customer_limit: 2 }, [allowance(0)], [{ variant_id: "variant_1", quantity: 1 }]))
    await render()
    expectBuyable()
    expectRegularPrice()
    expect(q("flash-customer-limit-reached")!.textContent).toBe(FLASH_LIMIT_USED_TEXT)
  })

  it("nit review #676: remaining_units = 0 แต่ sold_out=false → flash-sold-out ข้อความของกฎข้อ 38b (ไม่ซ่อนราคาเงียบ)", async () => {
    getProductFlash.mockResolvedValue(flashResult({ sold_out: false, remaining_units: 0, show_remaining: true }))
    await render()
    expectBuyable()
    expectRegularPrice()
    expect(q("flash-sold-out")!.textContent).toBe(FLASH_SOLD_OUT_TEXT)
  })

  it("(b) แคมเปญ sold_out + สต็อกมี → flash-sold-out ข้อความใหม่, ปุ่มกดได้, ราคาปกติ", async () => {
    getProductFlash.mockResolvedValue(flashResult({ sold_out: true, remaining_units: 0, show_remaining: true }))
    await render()
    expectBuyable()
    expectRegularPrice()
    expect(q("flash-sold-out")!.textContent).toBe(FLASH_SOLD_OUT_TEXT)
    expect(q("add-product-button")!.textContent).toBe("เพิ่มลงตะกร้า")
  })

  it("(d)(e) ไม่ login → เห็น flash-price และ flash-customer-limit ตามเดิม, product-price ขีดฆ่า", async () => {
    getProductFlash.mockResolvedValue(flashResult({ per_customer_limit: 2 }))
    await render()
    expect(q("flash-price")).not.toBeNull()
    expect(q("flash-customer-limit")!.textContent).toContain("2")
    expect(q("product-price")!.className).toContain("line-through")
    expect(q("flash-customer-limit-reached")).toBeNull()
    expectBuyable()
  })
})

describe("กฎข้อ 38c: ไม่มี testid flash-qty-exceeds-remaining ใน src (grep)", () => {
  it("ไม่พบใน src/**", () => {
    const src = path.resolve(__dirname)
    const out = execSync(`grep -rl --include=*.ts --include=*.tsx 'flash-qty-exceeds-remaining' ${JSON.stringify(src)} || true`).toString()
    const found = out.split("\n").filter((f) => f && !f.endsWith("fs-33-pdp-regular-price.test.ts"))
    expect(found).toEqual([])
  })
})
