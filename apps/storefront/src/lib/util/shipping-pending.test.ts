import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { SHIPPING_PENDING_TEXT, isShippingPending } from "./shipping-pending"

// EV-29b (spec 02 กฎข้อ 45, AC-309 (1)): method ค้างที่ `shippingOptionsForCart` กรองออก (Digital บน cart ผสม) = ยังไม่เลือก
// → แถวค่าจัดส่ง "คำนวณในขั้นถัดไป" ไม่ใช่ "฿0"; ไม่ส่ง options → สูตรเดิม (`shipping_methods.length`)

const STANDARD = { id: "so_standard" }
const DIGITAL = { id: "so_digital" }

const line = (requires_shipping: boolean) => ({ requires_shipping })
const method = (shipping_option_id: string) => ({ shipping_option_id, amount: 0, total: 0, subtotal: 0, tax_total: 0 })

const MIXED_DIGITAL_METHOD = {
  id: "cart_mixed",
  items: [line(true), line(false)],
  shipping_methods: [method(DIGITAL.id)],
}
const MIXED_STANDARD_METHOD = { ...MIXED_DIGITAL_METHOD, shipping_methods: [method(STANDARD.id)] }
const DIGITAL_ONLY = { id: "cart_digital", items: [line(false)], shipping_methods: [method(DIGITAL.id)] }

describe("isShippingPending(cart, options) (กฎข้อ 45)", () => {
  it("cart ผสม + method เดียวคือ Digital + options = [Standard] → pending", () => {
    expect(isShippingPending(MIXED_DIGITAL_METHOD, [STANDARD])).toBe(true)
  })

  it("cart ผสม + method Standard → ไม่ pending", () => {
    expect(isShippingPending(MIXED_STANDARD_METHOD, [STANDARD])).toBe(false)
  })

  it("ไม่ส่ง options → สูตรเดิม (มี method ใดก็ได้ = ไม่ pending)", () => {
    expect(isShippingPending(MIXED_DIGITAL_METHOD)).toBe(false)
    expect(isShippingPending({ ...MIXED_DIGITAL_METHOD, shipping_methods: [] })).toBe(true)
  })

  it("digital-only → ไม่ pending (ส่งหรือไม่ส่ง options)", () => {
    expect(isShippingPending(DIGITAL_ONLY, [STANDARD])).toBe(false)
    expect(isShippingPending(DIGITAL_ONLY)).toBe(false)
  })
})

describe("Summary ของ /cart ส่ง options ให้ isShippingPending (กฎข้อ 45)", () => {
  const renderSummary = async (shippingOptions?: { id: string }[]) => {
    vi.resetModules()
    vi.doMock("@modules/checkout/components/discount-code", () => ({ default: () => null }))
    vi.doMock("@modules/common/components/localized-client-link", () => ({ default: () => null }))
    const { default: Summary } = await import("@modules/cart/templates/summary")
    const cart = { ...MIXED_DIGITAL_METHOD, currency_code: "thb", total: 1090, subtotal: 1090, item_subtotal: 1090 }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- fixture ไม่ใช่ StoreCart เต็ม
    return renderToStaticMarkup(createElement(Summary, { cart: cart as any, shippingOptions }))
  }
  const shippingRow = (html: string) => html.match(/<[^>]*data-testid="cart-shipping"[^>]*>([^<]*)</)

  it("cart ผสม method Digital + options [Standard] → cart-shipping data-pending=true ข้อความ SHIPPING_PENDING_TEXT", async () => {
    const row = shippingRow(await renderSummary([STANDARD]))
    expect(row?.[0]).toContain('data-pending="true"')
    expect(row?.[1]).toBe(SHIPPING_PENDING_TEXT)
  })

  it("ไม่ส่ง options → สูตรเดิม (ไม่ pending)", async () => {
    expect(shippingRow(await renderSummary())?.[0]).not.toContain("data-pending")
  })
})

describe("pendingShippingOptions: ขอ option เฉพาะ cart ไม่ใช่ digital-only ที่มี shipping method (กฎข้อ 45)", () => {
  const listCartShippingMethods = vi.fn()

  beforeEach(() => {
    vi.resetModules()
    listCartShippingMethods.mockReset()
    vi.doMock("server-only", () => ({}))
    vi.doMock("@lib/data/fulfillment", () => ({ listCartShippingMethods }))
  })

  const load = async () => (await import("@lib/data/shipping-pending-options")).pendingShippingOptions

  it("cart ผสมที่มี method → ขอ option ของ cart แล้วคืนเฉพาะ id ที่ผ่าน shippingOptionsForCart", async () => {
    listCartShippingMethods.mockResolvedValue([
      { id: STANDARD.id, type: { code: "standard" } },
      { id: DIGITAL.id, type: { code: "digital-delivery" } },
    ])
    const pendingShippingOptions = await load()
    expect(await pendingShippingOptions(MIXED_DIGITAL_METHOD)).toEqual([{ id: STANDARD.id }])
    expect(listCartShippingMethods).toHaveBeenCalledWith(MIXED_DIGITAL_METHOD.id)
  })

  it("ไม่มี shipping method / digital-only → ไม่ยิง request คืน undefined", async () => {
    const pendingShippingOptions = await load()
    expect(await pendingShippingOptions({ ...MIXED_DIGITAL_METHOD, shipping_methods: [] })).toBeUndefined()
    expect(await pendingShippingOptions(DIGITAL_ONLY)).toBeUndefined()
    expect(listCartShippingMethods).not.toHaveBeenCalled()
  })

  it("อ่าน option ล้ม (null) → undefined (สูตรเดิม)", async () => {
    listCartShippingMethods.mockResolvedValue(null)
    const pendingShippingOptions = await load()
    expect(await pendingShippingOptions(MIXED_DIGITAL_METHOD)).toBeUndefined()
  })
})
