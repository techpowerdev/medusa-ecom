// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  PROMOTION_ENDED,
  PROMOTION_ENDED_MESSAGE,
  PROMOTION_ENDED_RECALC_FAILED_MESSAGE,
  checkoutConflictMessage,
} from "@lib/util/checkout-error"
import { flashEndedAfterRefresh, flashMaybeEnded, flashRefreshOutcome, type ActiveFlashSales } from "@lib/util/flash-sale"
import { checkoutNotice, placeOrderOutcome } from "@lib/util/place-order-outcome"
import { promptPayFinishAction } from "@lib/util/promptpay-finish"

// FS-28 (spec 03 กฎข้อ 33, AC-35 unit): ข้อความของ PROMOTION_ENDED, ทางที่ตัดเงินแล้ว = รู้เหตุ, helper "อาจค้าง"/"หายไปหลังคำนวณ"
// และแขนง manual ของขั้น review (ข้อความอยู่รอดเมื่อ PAY-27 แทนแขนง manual ด้วย notice ของกฎข้อ 29e)
const router = { replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }
const placeOrder = vi.fn()
const applyPromotions = vi.fn()
// PAY-38b1 (spec 06 กฎข้อ 38): ตรวจสต็อกก่อนตัดเงินผ่านเสมอใน test นี้ — พฤติกรรมของการตรวจอยู่ใน pay-38-stock-check-before-charge.test.tsx
vi.mock("@lib/data/cart-inventory", () => ({ checkCartInventory: async () => ({ kind: "available" }) }))
vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th/checkout",
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams("step=review"),
}))
vi.mock("@lib/data/cart", () => ({
  placeOrder: (...a: unknown[]) => placeOrder(...a),
  applyPromotions: (...a: unknown[]) => applyPromotions(...a),
}))
// FS-35: FlashEndedRefresh อ่าน allocation หลังคำนวณใหม่ (server action) — test นี้ไม่มี allocation
vi.mock("@lib/data/flash-sales", () => ({ getCartFlashAllocations: vi.fn().mockResolvedValue(null) }))
vi.mock("@stripe/react-stripe-js", () => ({ useStripe: () => null, useElements: () => null }))
vi.mock("@modules/checkout/components/promptpay-payment", () => ({ default: () => null }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const THAI = /[฀-๿]/
const FALLBACK = "ยืนยันคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
const ended = { status: 409, code: PROMOTION_ENDED }

describe("FS-28 (กฎข้อ 33a): 409 PROMOTION_ENDED ตอน complete", () => {
  it("map เป็นข้อความไทยของกฎ (ค่าจาก constant จริง ไม่เท่าข้อความ fallback)", () => {
    expect(PROMOTION_ENDED_MESSAGE).toMatch(THAI)
    expect(checkoutConflictMessage(ended)).toBe(PROMOTION_ENDED_MESSAGE)
    expect(PROMOTION_ENDED_MESSAGE).not.toBe(FALLBACK)
  })

  it("manual (ไม่ได้ตัดเงิน) → ข้อความของกฎ; บัตรที่ตัดเงินแล้ว → refunded (checkout-refunded-notice ของกฎข้อ 27)", () => {
    const outcome = placeOrderOutcome(ended)
    expect(outcome).toEqual({ kind: "refunded", code: PROMOTION_ENDED })
    expect(checkoutNotice(outcome as never, false)).toEqual({ kind: "error", text: PROMOTION_ENDED_MESSAGE })
    expect(checkoutNotice(outcome as never, true).kind).toBe("refunded")
  })

  it("promptPayFinishAction นับเป็นรู้เหตุ → promptpay-go-to-cart (spec 06 กฎข้อ 17)", () => {
    const action = promptPayFinishAction(placeOrderOutcome(ended))
    expect(action).toMatchObject({ kind: "refunded", goToCart: true })
  })
})

describe("FS-28 (กฎข้อ 33b/c): flash ที่อาจค้างใน cart", () => {
  const now = Date.parse("2026-11-29T12:00:00Z")
  const flash = { id: "promo_flash", code: "FS28-FLASH-1", is_automatic: true }
  const other = { id: "promo_auto", code: "FREESHIP", is_automatic: true }
  const gb = { id: "promo_gb", code: "GB-ABC", is_automatic: true }
  const customer = { id: "promo_code", code: "SAVE50", is_automatic: false }
  const line = (variant_id: string, ...promotionIds: string[]) => ({
    id: `line_${variant_id}`,
    variant_id,
    quantity: 1,
    adjustments: promotionIds.map((promotion_id) => ({ promotion_id })),
  })
  const offer = (variant_id: string, ends_at = "2026-11-29T13:00:00Z"): ActiveFlashSales => ({
    flash_sales: [
      {
        id: "camp_1",
        name: "FS",
        starts_at: null,
        ends_at,
        banner_text: null,
        show_countdown: false,
        show_remaining: false,
        sold_out: false,
        remaining_units: null,
        per_customer_limit: null,
      },
    ],
    variants: [{ variant_id, currency_code: "thb", original_price: 1000, flash_price: 800, campaign_id: "camp_1" }],
  })
  const noOffers: ActiveFlashSales = { flash_sales: [], variants: [] }
  const promotions = [flash, other, gb, customer]

  it("line มี adjustment ของ promotion อัตโนมัติแต่ variant ไม่มี offer → อาจค้าง (id + code)", () => {
    expect(flashMaybeEnded([line("v1", flash.id)], promotions, noOffers, now)).toEqual([{ id: flash.id, code: flash.code }])
  })

  it("variant ยังมี offer ที่ไม่เลย ends_at → ไม่ค้าง; offer เลย ends_at ตามนาฬิกา → ค้าง", () => {
    expect(flashMaybeEnded([line("v1", flash.id)], promotions, offer("v1"), now)).toEqual([])
    expect(flashMaybeEnded([line("v1", flash.id)], promotions, offer("v1", "2026-11-29T11:59:00Z"), now)).toEqual([
      { id: flash.id, code: flash.code },
    ])
  })

  it("GB-* และโค้ดของลูกค้า (is_automatic=false) → ไม่นับ", () => {
    expect(flashMaybeEnded([line("v1", gb.id, customer.id)], promotions, noOffers, now)).toEqual([])
  })

  it("ข้อมูล FS-4 = null (request ล้ม) → ไม่ตัดสิน (null)", () => {
    expect(flashMaybeEnded([line("v1", flash.id)], promotions, null, now)).toBeNull()
  })

  it("หลายรายการ promotion เดียวกัน → id ไม่ซ้ำ เรียงคงที่", () => {
    const got = flashMaybeEnded([line("v1", other.id, flash.id), line("v2", flash.id)], promotions, noOffers, now)
    expect(got).toEqual([
      { id: other.id, code: other.code },
      { id: flash.id, code: flash.code },
    ].sort((a, b) => a.id.localeCompare(b.id)))
  })

  it("หายไปหลังคำนวณ: code ที่อาจค้างไม่อยู่ใน cart ที่ action คืน → true; promotion อัตโนมัติที่ไม่ใช่ flash ยังอยู่ → false", () => {
    expect(flashEndedAfterRefresh([flash.code], [customer.code])).toBe(true)
    expect(flashEndedAfterRefresh([other.code], [other.code, customer.code])).toBe(false)
  })

  // CI #659 (e2e d): ระหว่าง webhook คืนเงิน Medusa ถือ lock ของ cart → POST /store/carts/:id ตอบ 409 "Failed to acquire lock" (ไม่มี code)
  // = "failed" ถ้าจำไว้ reload หลังคืนเงินจะไม่คำนวณใหม่อีก ลูกค้าเห็นราคา flash ค้าง → จำเฉพาะเมื่อสำเร็จ (ล้มทุกแบบ = โหลดหน้าครั้งถัดไปลองใหม่)
  it("ผลของ action: ok → จำว่าลองแล้ว + notice เมื่อหาย; ล้มทุกแบบ (409 PAYMENT_ALREADY_COMPLETED, lock, 5xx/network) → ไม่จำ ไม่มี notice", () => {
    expect(flashRefreshOutcome({ ok: true, codes: [] }, [flash.code])).toEqual({ remember: true, notice: true })
    expect(flashRefreshOutcome({ ok: true, codes: [other.code] }, [other.code])).toEqual({ remember: true, notice: false })
    expect(flashRefreshOutcome({ error: "PAYMENT_ALREADY_COMPLETED" }, [flash.code])).toEqual({ remember: false, notice: false })
    expect(flashRefreshOutcome({ error: "failed" }, [flash.code])).toEqual({ remember: false, notice: false })
    expect(flashRefreshOutcome({ error: "unauthorized" }, [flash.code])).toEqual({ remember: false, notice: false })
  })
})

describe("FS-28 (กฎข้อ 33a): แขนง manual ของขั้น review", () => {
  let container: HTMLDivElement
  let root: Root
  const byTestId = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
  const cart = (sessions: unknown[]) => ({
    id: "cart_1",
    email: "a@example.com",
    total: 800,
    shipping_address: { first_name: "ก" },
    billing_address: { first_name: "ก", last_name: "ข" },
    promotions: [
      { id: "promo_flash", code: "FS28-FLASH-1", is_automatic: true },
      { id: "promo_code", code: "SAVE50", is_automatic: false },
    ],
    payment_collection: { payment_sessions: sessions },
  })
  const manual = { id: "ps_1", provider_id: "pp_system_default", status: "pending", data: {} }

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

  it("complete ได้ PROMOTION_ENDED → ข้อความกฎ, applyPromotions(โค้ดของลูกค้า) 1 ครั้ง + refresh; session ถูกลบ → ข้อความยังอยู่คู่ reset notice", async () => {
    const { default: PaymentButton } = await import("@modules/checkout/components/payment-button")
    const render = async (sessions: unknown[]) => {
      await act(async () => {
        root.render(
          createElement(PaymentButton, {
            cart: cart(sessions) as never,
            deliveryDone: true,
            lastProviderId: "pp_system_default",
            "data-testid": "submit-order-button",
          })
        )
      })
    }
    placeOrder.mockResolvedValue({ kind: "refunded", code: PROMOTION_ENDED })
    applyPromotions.mockResolvedValue({ ok: true, codes: ["SAVE50"] })
    await render([manual])
    await act(async () => byTestId("submit-order-button")!.click())

    expect(byTestId("checkout-promotion-ended")?.textContent).toBe(PROMOTION_ENDED_MESSAGE)
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    expect(applyPromotions).toHaveBeenCalledWith(["SAVE50"])
    expect(router.refresh).toHaveBeenCalled()
    // ข้อความไม่ซ้ำสองที่ (ไม่แสดงใน error ของปุ่ม manual อีก)
    expect(byTestId("manual-payment-error-message")?.textContent ?? "").not.toContain(PROMOTION_ENDED_MESSAGE)

    await render([])
    expect(byTestId("checkout-promotion-ended")?.textContent).toBe(PROMOTION_ENDED_MESSAGE)
    expect(byTestId("review-payment-reset-notice")).not.toBeNull()
    expect(applyPromotions).toHaveBeenCalledTimes(1)
  })

  const renderManual = async () => {
    const { default: PaymentButton } = await import("@modules/checkout/components/payment-button")
    await act(async () => {
      root.render(
        createElement(PaymentButton, {
          cart: cart([manual]) as never,
          deliveryDone: true,
          lastProviderId: "pp_system_default",
          "data-testid": "submit-order-button",
        })
      )
    })
  }

  // review #658 nit 1: กันกดซ้ำ — ปุ่มยืนยัน disabled จน applyPromotions (คำนวณ cart ใหม่) เสร็จ
  it("ระหว่างคำนวณ cart ใหม่หลัง PROMOTION_ENDED → ปุ่มยืนยัน disabled กดซ้ำไม่ complete ซ้ำ", async () => {
    placeOrder.mockResolvedValue({ kind: "refunded", code: PROMOTION_ENDED })
    let finish: (v: unknown) => void = () => {}
    applyPromotions.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    await renderManual()
    await act(async () => byTestId("submit-order-button")!.click())

    expect((byTestId("submit-order-button") as HTMLButtonElement).disabled).toBe(true)
    await act(async () => byTestId("submit-order-button")!.click())
    expect(placeOrder).toHaveBeenCalledTimes(1)

    await act(async () => finish({ ok: true, codes: ["SAVE50"] }))
    expect((byTestId("submit-order-button") as HTMLButtonElement).disabled).toBe(false)
    expect(byTestId("checkout-promotion-ended")?.textContent).toBe(PROMOTION_ENDED_MESSAGE)
  })

  // review #658 nit 1: คำนวณใหม่ล้ม → ไม่อ้างว่า "ปรับราคาแล้ว" และกดยืนยันอีกครั้งได้ (คำนวณใหม่อีกครั้ง)
  it("applyPromotions ล้ม → ข้อความว่าปรับราคาไม่สำเร็จ (ไม่ใช่ข้อความปรับแล้ว) และกดยืนยันอีกครั้งแล้วคำนวณใหม่อีกครั้ง", async () => {
    placeOrder.mockResolvedValue({ kind: "refunded", code: PROMOTION_ENDED })
    applyPromotions.mockResolvedValueOnce({ error: "failed" })
    await renderManual()
    await act(async () => byTestId("submit-order-button")!.click())

    const notice = byTestId("checkout-promotion-ended")?.textContent
    expect(notice).toBe(PROMOTION_ENDED_RECALC_FAILED_MESSAGE)
    expect(notice).toMatch(THAI)
    expect(notice).not.toBe(PROMOTION_ENDED_MESSAGE)
    expect(router.refresh).not.toHaveBeenCalled()

    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["SAVE50"] })
    await act(async () => byTestId("submit-order-button")!.click())
    expect(applyPromotions).toHaveBeenCalledTimes(2)
    expect(byTestId("checkout-promotion-ended")?.textContent).toBe(PROMOTION_ENDED_MESSAGE)
    expect(router.refresh).toHaveBeenCalled()
  })
})

// review #658 nit 2: sessionStorage อาจ throw (browser ปิด storage) → ไม่พังหน้า cart ยังคำนวณใหม่ได้ครั้งเดียวต่อ mount
describe("FS-28 (กฎข้อ 33b): FlashEndedRefresh เมื่อ sessionStorage ใช้ไม่ได้", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    vi.clearAllMocks()
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.restoreAllMocks()
  })

  it("getItem/setItem throw → ไม่ throw, applyPromotions 1 ครั้งต่อ mount, ยังแสดง notice เมื่อ flash หาย", async () => {
    const denied = () => {
      throw new DOMException("denied", "SecurityError")
    }
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(denied)
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(denied)
    applyPromotions.mockResolvedValue({ ok: true, codes: [] })
    const { default: FlashEndedRefresh } = await import("@modules/cart/components/flash-ended-refresh")
    const props = {
      cartId: "cart_1",
      stale: [{ id: "promo_flash", code: "FS28-FLASH-1" }],
      promotions: [{ id: "promo_flash", code: "FS28-FLASH-1", is_automatic: true }] as never,
    }
    await act(async () => root.render(createElement(FlashEndedRefresh, props)))
    await act(async () => root.render(createElement(FlashEndedRefresh, { ...props })))

    expect(applyPromotions).toHaveBeenCalledTimes(1)
    expect(router.refresh).toHaveBeenCalledTimes(1)
    expect(container.querySelector('[data-testid="cart-flash-ended-notice"]')).not.toBeNull()
  })
})
