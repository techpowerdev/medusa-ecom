// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { FlashAllowance } from "@lib/util/flash-allowance"
import { FLASH_REFUNDED_NOTICE, FLASH_REFUND_RECALC_TAIL, OUT_OF_STOCK } from "@lib/util/checkout-error"
import {
  type ActiveFlashSales,
  type FlashSale,
  FLASH_CARD_SOLD_OUT_TEXT,
  FLASH_LIMIT_IN_CART_TEXT,
  FLASH_LIMIT_USED_TEXT,
  FLASH_SOLD_OUT_TEXT,
  flashNoRightsText,
} from "@lib/util/flash-sale"
import {
  PROMPTPAY_FLASH_REFUNDED_NOTICE,
  PROMPTPAY_REFUNDED_NOTICE,
  promptPayFinishAction,
} from "@lib/util/promptpay-finish"
// OPS-N5 (spec 07 กฎข้อ 36): component import ระดับ module (`vi.mock` ถูก hoist ก่อน) — เวลาโหลดอยู่ช่วง collect ไม่ใช่ใน timeout
// ของ test แรก (เดิม `await import` ของ ProductActions ใน `it` ใช้ ~1.1–3.7 วินาทีตอนเครื่องมีโหลด จน timeout 5000ms)
import LineItemUnitPrice, { FLASH_PRICE_LABEL, REGULAR_PRICE_LABEL } from "@modules/common/components/line-item-unit-price"
import FlashQtySplit from "@modules/products/components/flash-sale/qty-split"
import ProductActions from "@modules/products/components/product-actions"

// FS-37 (spec 03 กฎข้อ 42, AC-44 unit): (1) ข้อความ "สั่งซื้อได้ในราคาปกติ"/"ชิ้นที่เพิ่มคิดราคาปกติ" เฉพาะเมื่อ variant ยังซื้อได้ (สถานะสต็อกเดิมของ PDP)
// (2) notice คืนเงินพร้อมเพย์เหตุ FLASH_* ใช้ประโยคท้ายเดียวกับบัตร (กฎข้อ 40c) (4) ข้อความ PDP ที่ยังซื้อได้ไม่ใช่สี destructive
const getProductFlash = vi.fn()
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/th/products/fs37",
  useParams: () => ({ countryCode: "th" }),
}))
vi.mock("@lib/data/cart", () => ({ addToCart: vi.fn() }))
vi.mock("@lib/hooks/use-in-view", () => ({ useIntersection: () => false }))
vi.mock("@lib/data/flash-sales", () => ({
  getProductFlash: (...a: unknown[]) => getProductFlash(...a),
  getActiveFlashSales: vi.fn().mockResolvedValue(null),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const REGULAR = /ราคาปกติ/

describe("flashNoRightsText (กฎข้อ 42a)", () => {
  it("variant ยังซื้อได้ → ข้อความเดิมของกฎข้อ 38b", () => {
    expect(flashNoRightsText("sold_out", true)).toBe(FLASH_SOLD_OUT_TEXT)
    expect(flashNoRightsText("used", true)).toBe(FLASH_LIMIT_USED_TEXT)
    expect(flashNoRightsText("in_cart", true)).toBe(FLASH_LIMIT_IN_CART_TEXT)
  })

  it("สต็อกหมด → เฉพาะส่วนแรก ไม่มีคำว่าราคาปกติ และเป็นคำนำหน้าของข้อความเดิม", () => {
    for (const reason of ["sold_out", "used", "in_cart"] as const) {
      const text = flashNoRightsText(reason, false)
      expect(text).not.toMatch(REGULAR)
      expect(text.length).toBeGreaterThan(0)
      expect(flashNoRightsText(reason, true).startsWith(`${text} `)).toBe(true)
    }
    expect(flashNoRightsText("sold_out", false)).toBe(FLASH_CARD_SOLD_OUT_TEXT)
  })
})

describe("notice คืนเงินพร้อมเพย์ (กฎข้อ 42b)", () => {
  it.each(["FLASH_SOLD_OUT", "FLASH_LIMIT_EXCEEDED"])("%s → ประโยคท้ายเดียวกับบัตร ไม่บอกให้ปรับตะกร้า", (code) => {
    const action = promptPayFinishAction({ kind: "refunded", code })
    expect(action).toEqual({ kind: "refunded", text: PROMPTPAY_FLASH_REFUNDED_NOTICE, goToCart: true })
    expect(PROMPTPAY_FLASH_REFUNDED_NOTICE.endsWith(FLASH_REFUND_RECALC_TAIL)).toBe(true)
    expect(FLASH_REFUNDED_NOTICE.endsWith(FLASH_REFUND_RECALC_TAIL)).toBe(true)
    expect(PROMPTPAY_FLASH_REFUNDED_NOTICE).not.toMatch(/ปรับตะกร้า/)
    expect(PROMPTPAY_FLASH_REFUNDED_NOTICE).toMatch(/ตรวจอีเมล/)
    expect(PROMPTPAY_FLASH_REFUNDED_NOTICE).not.toMatch(/[A-Za-z]/)
  })

  it("สต็อกไม่พอ (OUT_OF_STOCK) คงข้อความเดิม (ปรับตะกร้า)", () => {
    expect(promptPayFinishAction({ kind: "refunded", code: OUT_OF_STOCK })).toEqual({
      kind: "refunded",
      text: PROMPTPAY_REFUNDED_NOTICE,
      goToCart: true,
    })
    expect(PROMPTPAY_REFUNDED_NOTICE).not.toBe(PROMPTPAY_FLASH_REFUNDED_NOTICE)
  })
})

describe("ProductActions: สต็อกหมด + ไม่มีสิทธิ์ราคาแฟลชเซล (กฎข้อ 42a, 42d)", () => {
  let container: HTMLDivElement
  let root: Root
  const product = (inventory: number) =>
    ({
      id: "prod_fs37",
      title: "สินค้า",
      options: [{ id: "opt_size", title: "Size", values: [{ value: "M" }] }],
      variants: [
        {
          id: "variant_1",
          manage_inventory: true,
          allow_backorder: false,
          inventory_quantity: inventory,
          options: [{ option_id: "opt_size", value: "M" }],
          calculated_price: {
            calculated_amount: 1000,
            original_amount: 1000,
            currency_code: "thb",
            calculated_price: { price_list_type: null },
          },
        },
      ],
    }) as never
  const sale = (over: Partial<FlashSale>): FlashSale => ({
    id: "camp_1",
    name: "FS37",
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
  const used: FlashAllowance = { variant_id: "variant_1", campaign_id: "camp_1", per_customer_limit: 1, used_units: 1, remaining_for_customer: 0 }
  const q = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
  const render = async (inventory: number, over: Partial<FlashSale>, allowances: FlashAllowance[] = []) => {
    getProductFlash.mockResolvedValue({ data: { flash_sales: [sale(over)], variants: [price] } as ActiveFlashSales, allowances, cartLines: [] })
    await act(async () => {
      root.render(createElement(ProductActions, { product: product(inventory), region: { id: "reg_th" } as never }))
    })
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

  it("cap ครบ + สต็อกหมด → flash-sold-out ไม่มี 'สั่งซื้อได้ในราคาปกติ' คู่กับสินค้าหมด", async () => {
    await render(0, { sold_out: true, remaining_units: 0 })
    expect(q("flash-sold-out")!.textContent).toBe(flashNoRightsText("sold_out", false))
    expect(q("product-availability")!.textContent).toBe("สินค้าหมด")
    expect((q("add-product-button") as HTMLButtonElement).disabled).toBe(true)
  })

  it("cap ครบ + สต็อกมี → ข้อความเดิม (สั่งซื้อได้ในราคาปกติ)", async () => {
    await render(5, { sold_out: true, remaining_units: 0 })
    expect(q("flash-sold-out")!.textContent).toBe(FLASH_SOLD_OUT_TEXT)
  })

  it("ใช้สิทธิ์ครบ + สต็อกหมด → flash-customer-limit-reached ไม่มีคำว่าราคาปกติ", async () => {
    await render(0, { per_customer_limit: 1 }, [used])
    expect(q("flash-customer-limit-reached")!.textContent).toBe(flashNoRightsText("used", false))
  })

  it("กฎข้อ 42d: flash-sold-out และ flash-customer-limit-reached สี muted ไม่ใช่ destructive / FieldError", async () => {
    await render(5, { sold_out: true, remaining_units: 0 })
    const soldOut = q("flash-sold-out")!
    expect(soldOut.className).not.toContain("text-destructive")
    expect(soldOut.className).toContain("text-muted-foreground")
    await render(5, { per_customer_limit: 1 }, [used])
    const reached = q("flash-customer-limit-reached")!
    expect(reached.className).not.toContain("text-destructive")
    expect(reached.className).toContain("text-muted-foreground")
    expect(reached.getAttribute("data-slot")).not.toBe("field-error")
    expect(reached.getAttribute("role")).not.toBe("alert")
  })

  it("กฎข้อ 42d: flash-qty-split คงเป็น FieldError (กฎข้อ 38c)", async () => {
    expect(renderToStaticMarkup(createElement(FlashQtySplit, { split: { flash: 1, regular: 2 } }))).toContain('data-slot="field-error"')
  })
})

describe("ป้ายราคาแฟลชเซลในแถวแยก (กฎข้อ 42c)", () => {
  it("ป้ายทั้งสองบรรทัดเป็น whitespace-nowrap", async () => {
    const item = { id: "li_1", quantity: 3, unit_price: 1000, subtotal: 3000, total: 2800, original_total: 3000, adjustments: [{ promotion_id: "promo_1", amount: 200 }] }
    const html = renderToStaticMarkup(
      createElement(LineItemUnitPrice, {
        item: item as never,
        promotions: [{ id: "promo_1", code: "FLASH", is_automatic: true }] as never,
        currencyCode: "thb",
        flashUnits: 1,
      })
    )
    expect(html).toContain('data-testid="product-unit-price-flash"')
    for (const label of [FLASH_PRICE_LABEL, REGULAR_PRICE_LABEL]) {
      expect(html).toMatch(new RegExp(`<span class="[^"]*whitespace-nowrap[^"]*">${label}</span>`))
    }
  })
})
