// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  CHECKOUT_CONFLICTS,
  FLASH_LIMIT_EXCEEDED_MESSAGE,
  FLASH_REFUNDED_NOTICE,
  FLASH_SOLD_OUT_MESSAGE,
  OUT_OF_STOCK,
  PROMOTION_ENDED,
  PROMOTION_ENDED_MESSAGE,
  REFUNDED_NOTICE,
  checkoutConflictMessage,
  recalculatedConflict,
} from "@lib/util/checkout-error"
import {
  type CartFlashAllocations,
  FLASH_ALLOCATION_CHANGED_NOTICE,
  flashAllocationRefreshOutcome,
  flashAllocationSignature,
  mayHaveFlashAllocation,
} from "@lib/util/flash-sale"
import { checkoutNotice } from "@lib/util/place-order-outcome"

// FS-35 (spec 03 กฎข้อ 40, AC-42 unit): FLASH_* ตอน complete → ข้อความใหม่ + ทาง manual ให้ Medusa คำนวณ cart ใหม่ (แบบ PROMOTION_ENDED),
// ทางที่ตัดเงินแล้วไม่คำนวณใหม่; allocation `stale` → คำนวณใหม่ครั้งเดียว + notice เฉพาะเมื่อ allocation เปลี่ยน
const router = { replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }
const placeOrder = vi.fn()
const applyPromotions = vi.fn()
const getCartFlashAllocations = vi.fn()
const confirmPayment = vi.fn()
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
vi.mock("@lib/data/flash-sales", () => ({
  getCartFlashAllocations: (...a: unknown[]) => getCartFlashAllocations(...a),
}))
vi.mock("@lib/util/checkout-affiliate", () => ({
  syncAffiliateBefore: (_cart: unknown, step: () => Promise<unknown>) => step(),
}))
vi.mock("@stripe/react-stripe-js", () => ({
  useStripe: () => ({ confirmPayment: (...a: unknown[]) => confirmPayment(...a) }),
  useElements: () => ({}),
}))
vi.mock("@modules/checkout/components/promptpay-payment", () => ({ default: () => null }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const THAI = /[฀-๿]/
const FALLBACK = "ยืนยันคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
const FLASH_CODES = ["FLASH_LIMIT_EXCEEDED", "FLASH_SOLD_OUT"] as const

describe("FS-35 (กฎข้อ 40a): ข้อความของ 409 FLASH_* ตอน complete", () => {
  it("map สอง code → ข้อความใหม่จาก constant ต่างกัน ไม่เท่า fallback อักษรไทยไม่มีละติน", () => {
    expect(checkoutConflictMessage({ code: "FLASH_LIMIT_EXCEEDED" })).toBe(FLASH_LIMIT_EXCEEDED_MESSAGE)
    expect(checkoutConflictMessage({ code: "FLASH_SOLD_OUT" })).toBe(FLASH_SOLD_OUT_MESSAGE)
    expect(FLASH_LIMIT_EXCEEDED_MESSAGE).not.toBe(FLASH_SOLD_OUT_MESSAGE)
    for (const text of [FLASH_LIMIT_EXCEEDED_MESSAGE, FLASH_SOLD_OUT_MESSAGE]) {
      expect(text).toMatch(THAI)
      expect(text).not.toMatch(/[A-Za-z]/)
      expect(text).not.toBe(FALLBACK)
      // กฎข้อ 40a: ส่วนที่เกินคิดราคาปกติ — ไม่บอกให้ลบสินค้า/ลดจำนวนแบบเดิม
      expect(text).toContain("ระบบปรับราคาส่วนที่เกินเป็นราคาปกติ")
    }
  })

  it("code ที่ต้องคำนวณ cart ใหม่ทาง manual = FLASH_* และ PROMOTION_ENDED (ข้อความล้มต่างจากข้อความปรับแล้ว); อื่นๆ → null", () => {
    for (const code of [...FLASH_CODES, PROMOTION_ENDED]) {
      const r = recalculatedConflict(code)!
      expect(r.text).toBe(CHECKOUT_CONFLICTS.find((c) => c.code === code)!.text)
      expect(r.failedText).toMatch(THAI)
      expect(r.failedText).not.toBe(r.text)
      expect(r.failedText).toContain("ปรับราคาไม่สำเร็จ กรุณากดยืนยันคำสั่งซื้ออีกครั้ง")
    }
    expect(recalculatedConflict("PROMOTION_NOT_COMBINABLE")).toBeNull()
    expect(recalculatedConflict(OUT_OF_STOCK)).toBeNull()
  })

  it("กฎข้อ 40c: ตัดเงินแล้ว + FLASH_* → notice คืนเงินที่บอกว่าราคาจะปรับตามสิทธิ์ที่เหลือ; สต็อกไม่พอคงประโยคเดิม", () => {
    for (const code of FLASH_CODES) {
      expect(checkoutNotice({ kind: "refunded", code }, true)).toEqual({ kind: "refunded", text: FLASH_REFUNDED_NOTICE })
    }
    expect(FLASH_REFUNDED_NOTICE).toContain("ราคาในตะกร้าจะปรับตามสิทธิ์ที่เหลือ กรุณาตรวจสอบยอดแล้วสั่งใหม่")
    expect(FLASH_REFUNDED_NOTICE).not.toContain("กรุณาปรับตะกร้าแล้วสั่งใหม่")
    expect(FLASH_REFUNDED_NOTICE).toContain("คืนเงิน")
    expect(FLASH_REFUNDED_NOTICE).not.toMatch(/[A-Za-z]/)
    expect(checkoutNotice({ kind: "refunded", code: OUT_OF_STOCK }, true)).toEqual({ kind: "refunded", text: REFUNDED_NOTICE })
    expect(REFUNDED_NOTICE).toContain("กรุณาปรับตะกร้าแล้วสั่งใหม่")
  })
})

describe("FS-35 (กฎข้อ 40d): ลายเซ็นของ allocation และผลของการคำนวณใหม่", () => {
  const line = (line_item_id: string, flash_units: number, quantity = 3, campaign_id = "camp_1") => ({
    line_item_id,
    variant_id: `variant_${line_item_id}`,
    campaign_id,
    quantity,
    flash_units,
  })
  const alloc = (lines: ReturnType<typeof line>[], stale = false): CartFlashAllocations => ({ lines, stale })

  it("ลายเซ็นไม่ขึ้นกับลำดับแถว และเปลี่ยนเมื่อ flash_units/quantity/campaign เปลี่ยน", () => {
    const a = flashAllocationSignature([line("l1", 2), line("l2", 1)])
    expect(flashAllocationSignature([line("l2", 1), line("l1", 2)])).toBe(a)
    expect(flashAllocationSignature([line("l1", 1), line("l2", 1)])).not.toBe(a)
    expect(flashAllocationSignature([line("l1", 2, 4), line("l2", 1)])).not.toBe(a)
    expect(flashAllocationSignature([line("l1", 2, 3, "camp_2"), line("l2", 1)])).not.toBe(a)
    expect(flashAllocationSignature([])).toBe("")
  })

  it("สำเร็จ + allocation เปลี่ยน → จำ + notice; ไม่เปลี่ยน → จำ ไม่ notice; อ่านหลังคำนวณล้ม → จำ ไม่ notice", () => {
    const before = flashAllocationSignature([line("l1", 2)])
    expect(flashAllocationRefreshOutcome({ ok: true }, before, alloc([line("l1", 1)]))).toEqual({
      remember: true,
      notice: true,
    })
    expect(flashAllocationRefreshOutcome({ ok: true }, before, alloc([line("l1", 2)]))).toEqual({
      remember: true,
      notice: false,
    })
    expect(flashAllocationRefreshOutcome({ ok: true }, before, null)).toEqual({ remember: true, notice: false })
  })

  it("ล้มทุกแบบ (409 PAYMENT_ALREADY_COMPLETED, failed, unauthorized) → ไม่จำ ไม่ notice", () => {
    for (const error of ["PAYMENT_ALREADY_COMPLETED", "failed", "unauthorized"]) {
      expect(flashAllocationRefreshOutcome({ error }, "x", alloc([]))).toEqual({ remember: false, notice: false })
    }
  })

  it("ขอ allocation เฉพาะ cart ที่มี line ได้ส่วนลดจาก promotion อัตโนมัติที่ไม่ใช่ GB-", () => {
    const promotions = [
      { id: "p_flash", code: "FS-FLASH", is_automatic: true },
      { id: "p_gb", code: "GB-1", is_automatic: true },
      { id: "p_code", code: "SAVE10", is_automatic: false },
    ]
    const item = (...ids: string[]) => ({ id: "l", quantity: 1, adjustments: ids.map((promotion_id) => ({ promotion_id })) })
    expect(mayHaveFlashAllocation([item("p_flash")], promotions)).toBe(true)
    expect(mayHaveFlashAllocation([item("p_gb", "p_code")], promotions)).toBe(false)
    expect(mayHaveFlashAllocation([item()], promotions)).toBe(false)
    expect(mayHaveFlashAllocation([], promotions)).toBe(false)
  })
})

const mount = () => {
  const container = document.createElement("div")
  document.body.appendChild(container)
  return { container, root: createRoot(container) }
}

describe("FS-35 (กฎข้อ 40a): ขั้น review", () => {
  let container: HTMLDivElement
  let root: Root
  const byTestId = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
  const cart = (sessions: unknown[]) => ({
    id: "cart_1",
    email: "a@example.com",
    shipping_address: { first_name: "ก" },
    billing_address: { first_name: "ก", last_name: "ข" },
    promotions: [
      { id: "promo_flash", code: "FS35-FLASH-1", is_automatic: true },
      { id: "promo_code", code: "SAVE50", is_automatic: false },
    ],
    payment_collection: { payment_sessions: sessions },
  })
  const manual = { id: "ps_1", provider_id: "pp_system_default", status: "pending", data: {} }
  const card = { id: "ps_2", provider_id: "pp_stripe_stripe", status: "pending", data: {} }
  const render = async (sessions: unknown[]) => {
    const { default: PaymentButton } = await import("@modules/checkout/components/payment-button")
    await act(async () => {
      root.render(
        createElement(PaymentButton, {
          cart: cart(sessions) as never,
          deliveryDone: true,
          lastProviderId: (sessions[0] as { provider_id?: string } | undefined)?.provider_id ?? "pp_system_default",
          "data-testid": "submit-order-button",
        })
      )
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    ;({ container, root } = mount())
    confirmPayment.mockResolvedValue({ paymentIntent: { status: "succeeded" } })
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  it.each(FLASH_CODES)(
    "manual: %s → ข้อความใหม่, applyPromotions(โค้ดของลูกค้า) 1 ครั้ง + refresh; session ถูกลบ → ข้อความยังอยู่คู่ reset notice",
    async (code) => {
      placeOrder.mockResolvedValue({ kind: "refunded", code })
      applyPromotions.mockResolvedValue({ ok: true, codes: ["SAVE50"] })
      await render([manual])
      await act(async () => byTestId("submit-order-button")!.click())

      const text = checkoutConflictMessage({ code })
      expect(byTestId("manual-payment-error-message")?.textContent).toBe(text)
      expect(container.querySelectorAll('[data-testid="manual-payment-error-message"]')).toHaveLength(1)
      expect(applyPromotions).toHaveBeenCalledTimes(1)
      expect(applyPromotions).toHaveBeenCalledWith(["SAVE50"])
      expect(router.refresh).toHaveBeenCalled()

      await render([])
      expect(byTestId("manual-payment-error-message")?.textContent).toBe(text)
      expect(byTestId("review-payment-reset-notice")).not.toBeNull()
      expect(applyPromotions).toHaveBeenCalledTimes(1)
    }
  )

  // FS-40 (review #674 nit 1): race รอบสองใน mount เดียวกันหลังคำนวณใหม่สำเร็จ → FLASH_* คำนวณใหม่อีกครั้ง (สิทธิ์ลดได้อีก);
  // PROMOTION_ENDED คงครั้งเดียวต่อ mount (promotion หายแล้วไม่เกิดซ้ำ — กฎข้อ 33a)
  it.each(FLASH_CODES)("manual: %s ซ้ำหลังคำนวณใหม่สำเร็จแล้ว → คำนวณใหม่อีกครั้ง + refresh", async (code) => {
    placeOrder.mockResolvedValue({ kind: "refunded", code })
    applyPromotions.mockResolvedValue({ ok: true, codes: ["SAVE50"] })
    await render([manual])
    await act(async () => byTestId("submit-order-button")!.click())
    await act(async () => byTestId("submit-order-button")!.click())
    expect(applyPromotions).toHaveBeenCalledTimes(2)
    expect(router.refresh).toHaveBeenCalledTimes(2)
    expect(byTestId("manual-payment-error-message")?.textContent).toBe(checkoutConflictMessage({ code }))
  })

  it("manual: PROMOTION_ENDED ซ้ำหลังคำนวณใหม่สำเร็จแล้ว → ไม่คำนวณซ้ำ (ครั้งเดียวต่อ mount เดิม)", async () => {
    placeOrder.mockResolvedValue({ kind: "refunded", code: PROMOTION_ENDED })
    applyPromotions.mockResolvedValue({ ok: true, codes: ["SAVE50"] })
    await render([manual])
    await act(async () => byTestId("submit-order-button")!.click())
    await act(async () => byTestId("submit-order-button")!.click())
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    expect(byTestId("checkout-promotion-ended")?.textContent).toBe(PROMOTION_ENDED_MESSAGE)
  })

  it("manual: PROMOTION_ENDED ยังคำนวณใหม่และใช้ checkout-promotion-ended เดิม", async () => {
    placeOrder.mockResolvedValue({ kind: "refunded", code: PROMOTION_ENDED })
    applyPromotions.mockResolvedValue({ ok: true, codes: ["SAVE50"] })
    await render([manual])
    await act(async () => byTestId("submit-order-button")!.click())
    expect(byTestId("checkout-promotion-ended")?.textContent).toBe(PROMOTION_ENDED_MESSAGE)
    expect(applyPromotions).toHaveBeenCalledTimes(1)
  })

  it("manual: คำนวณใหม่ล้ม → ข้อความปรับราคาไม่สำเร็จของ code ไม่ refresh; กดอีกครั้งคำนวณใหม่อีกครั้ง", async () => {
    placeOrder.mockResolvedValue({ kind: "refunded", code: "FLASH_LIMIT_EXCEEDED" })
    applyPromotions.mockResolvedValueOnce({ error: "failed" })
    await render([manual])
    await act(async () => byTestId("submit-order-button")!.click())
    expect(byTestId("manual-payment-error-message")?.textContent).toBe(recalculatedConflict("FLASH_LIMIT_EXCEEDED")!.failedText)
    expect(router.refresh).not.toHaveBeenCalled()

    applyPromotions.mockResolvedValueOnce({ ok: true, codes: ["SAVE50"] })
    await act(async () => byTestId("submit-order-button")!.click())
    expect(applyPromotions).toHaveBeenCalledTimes(2)
    expect(byTestId("manual-payment-error-message")?.textContent).toBe(FLASH_LIMIT_EXCEEDED_MESSAGE)
    expect(router.refresh).toHaveBeenCalled()
  })

  it.each(FLASH_CODES)("บัตร (ตัดเงินแล้ว): %s → checkout-refunded-notice ของกฎข้อ 40c และไม่เรียก applyPromotions", async (code) => {
    placeOrder.mockResolvedValue({ kind: "refunded", code })
    await render([card])
    await act(async () => byTestId("submit-order-button")!.click())
    expect(byTestId("checkout-refunded-notice")?.textContent).toBe(FLASH_REFUNDED_NOTICE)
    expect(applyPromotions).not.toHaveBeenCalled()
  })
})

describe("FS-35 (กฎข้อ 40b): FlashEndedRefresh เมื่อ allocation stale", () => {
  let container: HTMLDivElement
  let root: Root
  const NOTICE = '[data-testid="cart-flash-allocation-changed-notice"]'
  const stale: CartFlashAllocations = {
    stale: true,
    lines: [{ line_item_id: "l1", variant_id: "v1", campaign_id: "camp_1", quantity: 2, flash_units: 2 }],
  }
  const props = (allocation: CartFlashAllocations | null) => ({
    cartId: "cart_1",
    stale: [],
    promotions: [{ id: "promo_flash", code: "FS35-FLASH-1", is_automatic: true }] as never,
    allocation,
  })
  const renderRefresh = async (allocation: CartFlashAllocations | null) => {
    const { default: FlashEndedRefresh } = await import("@modules/cart/components/flash-ended-refresh")
    await act(async () => root.render(createElement(FlashEndedRefresh, props(allocation))))
  }

  beforeEach(() => {
    vi.clearAllMocks()
    window.sessionStorage.clear()
    ;({ container, root } = mount())
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  it("allocation เปลี่ยนหลังคำนวณ → notice role=status ข้อความไทยจาก constant; mount ใหม่ไม่คำนวณซ้ำ (sessionStorage)", async () => {
    applyPromotions.mockResolvedValue({ ok: true, codes: [] })
    getCartFlashAllocations.mockResolvedValue({ stale: false, lines: [{ ...stale.lines[0], flash_units: 1 }] })
    await renderRefresh(stale)

    expect(applyPromotions).toHaveBeenCalledTimes(1)
    expect(applyPromotions).toHaveBeenCalledWith([])
    expect(getCartFlashAllocations).toHaveBeenCalledWith("cart_1")
    expect(router.refresh).toHaveBeenCalledTimes(1)
    const notice = container.querySelector(NOTICE)!
    expect(notice.textContent).toBe(FLASH_ALLOCATION_CHANGED_NOTICE)
    expect(notice.getAttribute("role")).toBe("status")
    expect(FLASH_ALLOCATION_CHANGED_NOTICE).toMatch(THAI)
    expect(FLASH_ALLOCATION_CHANGED_NOTICE).not.toMatch(/[A-Za-z]/)

    act(() => root.unmount())
    ;({ container, root } = mount())
    await renderRefresh(stale)
    expect(applyPromotions).toHaveBeenCalledTimes(1)
  })

  it("allocation ไม่เปลี่ยนหลังคำนวณ → ไม่มี notice", async () => {
    applyPromotions.mockResolvedValue({ ok: true, codes: [] })
    getCartFlashAllocations.mockResolvedValue(stale)
    await renderRefresh(stale)
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    expect(container.querySelector(NOTICE)).toBeNull()
  })

  it("คำนวณใหม่ล้ม (409 PAYMENT_ALREADY_COMPLETED) → ไม่มี notice ไม่จำ (mount ใหม่ลองอีก)", async () => {
    applyPromotions.mockResolvedValue({ error: "PAYMENT_ALREADY_COMPLETED" })
    await renderRefresh(stale)
    expect(container.querySelector(NOTICE)).toBeNull()
    expect(getCartFlashAllocations).not.toHaveBeenCalled()

    act(() => root.unmount())
    ;({ container, root } = mount())
    await renderRefresh(stale)
    expect(applyPromotions).toHaveBeenCalledTimes(2)
  })

  it("ไม่ stale / ไม่มีข้อมูล (route ล้ม) → ไม่คำนวณใหม่", async () => {
    await renderRefresh({ ...stale, stale: false })
    await renderRefresh(null)
    expect(applyPromotions).not.toHaveBeenCalled()
  })
})
