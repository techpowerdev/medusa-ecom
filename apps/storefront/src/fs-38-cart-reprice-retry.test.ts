// @vitest-environment jsdom
import { StrictMode, act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  type CartFlashAllocations,
  FLASH_ALLOCATION_CHANGED_NOTICE,
  FLASH_REFRESH_RETRY_DELAYS_MS,
  isTransientRefreshError,
  retryTransientRefresh,
} from "@lib/util/flash-sale"

// FS-38 (spec 03 กฎข้อ 43, AC-45 unit): คำนวณใหม่ของ flash-ended-refresh ได้ผลล้มชั่วคราว (409 PAYMENT_ALREADY_COMPLETED / failed)
// → ลองใหม่ตาม backoff จำกัด จนสำเร็จ; ไม่ชั่วคราว → หยุดทันที; ล้มครบ → ไม่จำ ไม่ notice ไม่ loop; unmount → ไม่เรียกต่อ
const router = { replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }
const applyPromotions = vi.fn()
const getCartFlashAllocations = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => router }))
vi.mock("@lib/data/cart", () => ({ applyPromotions: (...a: unknown[]) => applyPromotions(...a) }))
vi.mock("@lib/data/flash-sales", () => ({ getCartFlashAllocations: (...a: unknown[]) => getCartFlashAllocations(...a) }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const PAC = { error: "PAYMENT_ALREADY_COMPLETED" } as const
const OK = { ok: true as const, codes: [] as string[] }

describe("นโยบาย retry (กฎข้อ 43)", () => {
  it("ผลชั่วคราว = PAYMENT_ALREADY_COMPLETED และ failed; unauthorized / PROMOTION_NOT_COMBINABLE / สำเร็จ ไม่ใช่", () => {
    expect(isTransientRefreshError(PAC)).toBe(true)
    expect(isTransientRefreshError({ error: "failed" })).toBe(true)
    expect(isTransientRefreshError({ error: "unauthorized" })).toBe(false)
    expect(isTransientRefreshError({ error: "PROMOTION_NOT_COMBINABLE" })).toBe(false)
    expect(isTransientRefreshError(OK)).toBe(false)
  })

  it("backoff 1, 2, 3, 4, 4 วินาที — สูงสุด 5 ครั้งหลังครั้งแรก รวม ≤ 14 วินาที", () => {
    expect(FLASH_REFRESH_RETRY_DELAYS_MS).toEqual([1000, 2000, 3000, 4000, 4000])
    expect(FLASH_REFRESH_RETRY_DELAYS_MS.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(14_000)
  })

  const waits: number[] = []
  const wait = async (ms: number) => {
    waits.push(ms)
  }
  beforeEach(() => {
    waits.length = 0
  })

  it("ชั่วคราวสองครั้งแล้วสำเร็จ → เรียก 3 ครั้ง รอ 1, 2 วินาที คืนผลสำเร็จ", async () => {
    const run = vi.fn().mockResolvedValueOnce(PAC).mockResolvedValueOnce({ error: "failed" }).mockResolvedValueOnce(OK)
    expect(await retryTransientRefresh(run, { wait })).toEqual(OK)
    expect(run).toHaveBeenCalledTimes(3)
    expect(waits).toEqual([1000, 2000])
  })

  it("ไม่ชั่วคราว (unauthorized) → เรียกครั้งเดียว ไม่รอ", async () => {
    const run = vi.fn().mockResolvedValue({ error: "unauthorized" })
    expect(await retryTransientRefresh(run, { wait })).toEqual({ error: "unauthorized" })
    expect(run).toHaveBeenCalledTimes(1)
    expect(waits).toEqual([])
  })

  it("ชั่วคราวทุกครั้ง → หยุดหลัง 6 ครั้ง (ไม่ loop) คืนผลล้มสุดท้าย", async () => {
    const run = vi.fn().mockResolvedValue(PAC)
    expect(await retryTransientRefresh(run, { wait })).toEqual(PAC)
    expect(run).toHaveBeenCalledTimes(1 + FLASH_REFRESH_RETRY_DELAYS_MS.length)
    expect(waits).toEqual(FLASH_REFRESH_RETRY_DELAYS_MS)
  })

  it("ยกเลิกระหว่างรอ → คืน null ไม่เรียกต่อ", async () => {
    let cancelled = false
    const run = vi.fn().mockResolvedValue(PAC)
    const result = await retryTransientRefresh(run, {
      wait: async () => {
        cancelled = true
      },
      cancelled: () => cancelled,
    })
    expect(result).toBeNull()
    expect(run).toHaveBeenCalledTimes(1)
  })
})

describe("FlashEndedRefresh: allocation stale + คำนวณใหม่ได้ผลชั่วคราว (กฎข้อ 43)", () => {
  let container: HTMLDivElement
  let root: Root
  const NOTICE = '[data-testid="cart-flash-allocation-changed-notice"]'
  const stale: CartFlashAllocations = {
    stale: true,
    lines: [{ line_item_id: "l1", variant_id: "v1", campaign_id: "camp_1", quantity: 2, flash_units: 2 }],
  }
  const changed: CartFlashAllocations = { stale: false, lines: [{ ...stale.lines[0], flash_units: 1 }] }
  const render = async (allocation: CartFlashAllocations = stale) => {
    const { default: FlashEndedRefresh } = await import("@modules/cart/components/flash-ended-refresh")
    await act(async () =>
      root.render(
        createElement(FlashEndedRefresh, {
          cartId: "cart_1",
          stale: [],
          promotions: [{ id: "promo_flash", code: "FS38-FLASH-1", is_automatic: true }] as never,
          allocation,
        })
      )
    )
  }
  const advance = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms)
    })
  }
  const remembered = () => Object.keys(window.sessionStorage).some((k) => k.startsWith("fs35-flash-allocation:cart_1:"))

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    window.sessionStorage.clear()
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.useRealTimers()
  })

  it("PAYMENT_ALREADY_COMPLETED สองครั้งแล้วสำเร็จ → notice + refresh ครั้งเดียว + จำ", async () => {
    applyPromotions.mockResolvedValueOnce(PAC).mockResolvedValueOnce(PAC).mockResolvedValueOnce(OK)
    getCartFlashAllocations.mockResolvedValue(changed)
    await render()
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    expect(container.querySelector(NOTICE)).toBeNull()
    expect(router.refresh).not.toHaveBeenCalled()
    await advance(1000)
    expect(applyPromotions).toHaveBeenCalledTimes(2)
    await advance(2000)
    expect(applyPromotions).toHaveBeenCalledTimes(3)
    expect(container.querySelector(NOTICE)!.textContent).toBe(FLASH_ALLOCATION_CHANGED_NOTICE)
    expect(router.refresh).toHaveBeenCalledTimes(1)
    expect(remembered()).toBe(true)
    await advance(20_000)
    expect(applyPromotions).toHaveBeenCalledTimes(3)
  })

  it("ล้มชั่วคราวทุกครั้ง → หยุดหลัง 6 ครั้ง ไม่ notice ไม่จำ refresh ครั้งเดียว", async () => {
    applyPromotions.mockResolvedValue(PAC)
    await render()
    await advance(30_000)
    expect(applyPromotions).toHaveBeenCalledTimes(1 + FLASH_REFRESH_RETRY_DELAYS_MS.length)
    expect(getCartFlashAllocations).not.toHaveBeenCalled()
    expect(container.querySelector(NOTICE)).toBeNull()
    expect(remembered()).toBe(false)
    expect(router.refresh).toHaveBeenCalledTimes(1)
    await advance(60_000)
    expect(applyPromotions).toHaveBeenCalledTimes(1 + FLASH_REFRESH_RETRY_DELAYS_MS.length)
  })

  // FS-40 (review #679 nit 1): unmount ระหว่างที่ applyPromotions ครั้งสุดท้ายยังรออยู่ → ไม่อ่าน allocation ไม่จำ ไม่ refresh
  it("unmount ระหว่างที่ applyPromotions ยังรอผล → ไม่ทำต่อหลังได้ผล", async () => {
    let resolve!: (v: typeof OK) => void
    applyPromotions.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    getCartFlashAllocations.mockResolvedValue(changed)
    await render()
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    act(() => root.unmount())
    await act(async () => resolve(OK))
    await advance(30_000)
    expect(getCartFlashAllocations).not.toHaveBeenCalled()
    expect(remembered()).toBe(false)
    expect(router.refresh).not.toHaveBeenCalled()
    root = createRoot(container)
  })

  // FS-40 (review #682 nit 1): unmount ระหว่างรอ route allocation หลังคำนวณใหม่สำเร็จ → ไม่จำ ไม่ notice ไม่ refresh
  it("unmount ระหว่างที่ getCartFlashAllocations ยังรอผล → ไม่ทำต่อหลังได้ผล", async () => {
    let resolve!: (v: CartFlashAllocations) => void
    applyPromotions.mockResolvedValue(OK)
    getCartFlashAllocations.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    await render()
    expect(getCartFlashAllocations).toHaveBeenCalledTimes(1)
    act(() => root.unmount())
    await act(async () => resolve(changed))
    expect(remembered()).toBe(false)
    expect(router.refresh).not.toHaveBeenCalled()
    root = createRoot(container)
  })

  // FS-40 (review #679 nit 2): key เปลี่ยนระหว่าง retry → loop เดิมถูกยกเลิก เหลือ loop ของ key ใหม่ตัวเดียว
  it("allocation key เปลี่ยนระหว่างรอ retry → loop เดิมหยุด ไม่ลองซ้ำ ไม่ refresh ซ้อน", async () => {
    applyPromotions.mockResolvedValueOnce(PAC).mockResolvedValue(OK)
    getCartFlashAllocations.mockResolvedValue(changed)
    await render()
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    await render({ stale: true, lines: [{ ...stale.lines[0], quantity: 3 }] })
    expect(applyPromotions).toHaveBeenCalledTimes(2)
    await advance(30_000)
    expect(applyPromotions).toHaveBeenCalledTimes(2)
    expect(router.refresh).toHaveBeenCalledTimes(1)
  })

  // FS-40 (qa #682 D-1): key หมด (allocation ไม่ stale แล้ว เช่นแก้จำนวนใน cart) ระหว่างรอ retry → loop เดิมหยุด
  it("allocation key กลายเป็น null ระหว่างรอ retry → loop เดิมหยุด ไม่จำ key เก่า ไม่ notice ไม่ refresh", async () => {
    applyPromotions.mockResolvedValueOnce(PAC).mockResolvedValue(OK)
    getCartFlashAllocations.mockResolvedValue(changed)
    await render()
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    await render({ stale: false, lines: stale.lines })
    await advance(30_000)
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    expect(remembered()).toBe(false)
    expect(container.querySelector(NOTICE)).toBeNull()
    expect(router.refresh).not.toHaveBeenCalled()
  })

  // StrictMode เรียก effect ซ้ำด้วย key เดิม → ต้องไม่ยกเลิก loop ของตัวเอง
  it("StrictMode: effect ซ้ำด้วย key เดิมไม่ยกเลิก loop — retry จนสำเร็จ + notice", async () => {
    applyPromotions.mockResolvedValueOnce(PAC).mockResolvedValue(OK)
    getCartFlashAllocations.mockResolvedValue(changed)
    const { default: FlashEndedRefresh } = await import("@modules/cart/components/flash-ended-refresh")
    await act(async () =>
      root.render(
        createElement(StrictMode, null,
          createElement(FlashEndedRefresh, {
            cartId: "cart_1",
            stale: [],
            promotions: [{ id: "promo_flash", code: "FS38-FLASH-1", is_automatic: true }] as never,
            allocation: stale,
          })
        )
      )
    )
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    await advance(1000)
    expect(applyPromotions).toHaveBeenCalledTimes(2)
    expect(container.querySelector(NOTICE)!.textContent).toBe(FLASH_ALLOCATION_CHANGED_NOTICE)
    expect(router.refresh).toHaveBeenCalledTimes(1)
  })

  it("unmount ระหว่างรอ → ไม่เรียก applyPromotions ต่อ", async () => {
    applyPromotions.mockResolvedValue(PAC)
    await render()
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    act(() => root.unmount())
    await advance(30_000)
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    root = createRoot(container)
  })
})
