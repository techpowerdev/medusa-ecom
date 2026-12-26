// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { ActiveFlashSales, CardFlashState } from "@lib/util/flash-sale"

// FS-N3 (spec 03 กฎข้อ 55 a–d, AC-590): การ์ดรู้ว่า "ข้อมูลแฟลชพร้อม" หรือไม่ — ฝั่ง server (`getCardFlashPrices`) และฝั่ง client
// (`CardFlashPricesProvider` → `useCardFlashState().ready` — FS-N9 กฎ 61 ลบ `useCardFlashReady()`) + helper `flashPriceAbsent` ที่ใช้ตัดสิน "ไม่มีราคาแฟลชให้ซื้อ" ที่เดียว (สิทธิ์หมด = ไม่มีราคา)
type Cards = { data: ActiveFlashSales | null; complete: boolean }
type Deferred = {
  args: unknown[]
  resolve: (value: Cards) => void
  reject: (reason: unknown) => void
}

const { fetch, cardCalls, cardsMock } = vi.hoisted(() => ({
  fetch: vi.fn(),
  cardCalls: [] as Deferred[],
  // ตั้งค่า → action ของ client เป็น deferred (ข้อ 3); ไม่ตั้ง → ใช้ของจริง (ข้อ 1–2)
  cardsMock: { on: false },
}))

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  sdk: { client: { fetch: (...a: unknown[]) => fetch(...a) } },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: vi.fn().mockResolvedValue({}),
  getCacheOptions: vi.fn().mockResolvedValue({}),
}))
vi.mock("@lib/data/cart", () => ({ retrieveCart: vi.fn() }))
vi.mock("@lib/data/flash-sales", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@lib/data/flash-sales")>()
  return {
    ...actual,
    getActiveFlashSalesForCards: (...args: unknown[]) =>
      cardsMock.on
        ? new Promise<Cards>((resolve, reject) =>
            cardCalls.push({ args, resolve, reject })
          )
        : (actual.getActiveFlashSalesForCards as (...a: unknown[]) => Promise<Cards>)(...args),
  }
})
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const REGION = "reg_th"
const variantIds = (n: number) => Array.from({ length: n }, (_, i) => `var_${i}`)
const sale = {
  id: "fs_1",
  name: "แคมเปญ",
  starts_at: null,
  ends_at: null,
  banner_text: null,
  show_countdown: false,
  show_remaining: false,
  sold_out: false,
  remaining_units: null,
  per_customer_limit: null,
}
const variantPrice = (id: string) => ({
  variant_id: id,
  currency_code: "thb",
  original_price: 1000,
  flash_price: 800,
  campaign_id: "fs_1",
})
// ตอบตาม variant_ids ที่ขอ — ทุก variant อยู่ในแคมเปญ
const answer = (query: { variant_ids: string[] }): ActiveFlashSales => ({
  flash_sales: [sale],
  variants: query.variant_ids.map(variantPrice),
})
const queryOf = (call: unknown[]) => (call[1] as { query: { variant_ids: string[] } }).query

beforeEach(() => {
  fetch.mockReset()
  cardCalls.length = 0
  cardsMock.on = false
})

describe("(1) getActiveFlashSalesForCards (กฎ 55a)", () => {
  it("30 variant (2 ชุด) สำเร็จทั้งสอง → complete: true และมีทุก variant", async () => {
    const { getActiveFlashSalesForCards } = await import("@lib/data/flash-sales")
    fetch.mockImplementation((_url: string, opts: { query: { variant_ids: string[] } }) =>
      Promise.resolve(answer(opts.query))
    )
    const res = await getActiveFlashSalesForCards(REGION, variantIds(30))
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch.mock.calls.map((c) => queryOf(c).variant_ids.length)).toEqual([24, 6])
    expect(res.complete).toBe(true)
    expect(res.data?.variants.map((v) => v.variant_id)).toEqual(variantIds(30))
  })

  it("ชุดที่ 2 reject → complete: false และ data มี variant ของชุดแรก", async () => {
    const { getActiveFlashSalesForCards } = await import("@lib/data/flash-sales")
    fetch.mockImplementation((_url: string, opts: { query: { variant_ids: string[] } }) =>
      opts.query.variant_ids.includes("var_29")
        ? Promise.reject(new Error("500"))
        : Promise.resolve(answer(opts.query))
    )
    const res = await getActiveFlashSalesForCards(REGION, variantIds(30))
    expect(res.complete).toBe(false)
    expect(res.data?.variants.map((v) => v.variant_id)).toEqual(variantIds(24))
  })

  it("[] → ไม่เรียก fetch, { data: null, complete: true }", async () => {
    const { getActiveFlashSalesForCards } = await import("@lib/data/flash-sales")
    expect(await getActiveFlashSalesForCards(REGION, [])).toEqual({ data: null, complete: true })
    expect(fetch).not.toHaveBeenCalled()
  })

  it("getActiveFlashSales คืนผลเท่าเดิม: ล้มบางชุด → ข้อมูลส่วนที่สำเร็จ, ล้มทุกชุด → null", async () => {
    const { getActiveFlashSales } = await import("@lib/data/flash-sales")
    fetch.mockImplementation((_url: string, opts: { query: { variant_ids: string[] } }) =>
      opts.query.variant_ids.includes("var_29")
        ? Promise.reject(new Error("500"))
        : Promise.resolve(answer(opts.query))
    )
    const partial = await getActiveFlashSales(REGION, variantIds(30))
    expect(partial).toEqual({ flash_sales: [sale], variants: variantIds(24).map(variantPrice) })

    fetch.mockReset()
    fetch.mockRejectedValue(new Error("500"))
    expect(await getActiveFlashSales(REGION, variantIds(30))).toBeNull()

    fetch.mockReset()
    expect(await getActiveFlashSales(REGION, [])).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe("(2) getCardFlashPrices (กฎ 55c)", () => {
  const products = Array.from({ length: 30 }, (_, i) => ({
    id: `prod_${i}`,
    variants: [{ id: `var_${i}` }],
  })) as never

  it("ทุกชุดสำเร็จ → ready: true + ราคาต่อสินค้า", async () => {
    const { getCardFlashPrices } = await import("@lib/data/flash-card-prices")
    fetch.mockImplementation((_url: string, opts: { query: { variant_ids: string[] } }) =>
      Promise.resolve(answer(opts.query))
    )
    const state = await getCardFlashPrices(REGION, products)
    expect(state.ready).toBe(true)
    expect(Object.keys(state.prices)).toHaveLength(30)
    expect(state.prices.prod_0).toMatchObject({ flash_price: 800, original_price: 1000 })
  })

  it("ล้มบางชุด → ready: false (ราคาของชุดที่สำเร็จยังอยู่)", async () => {
    const { getCardFlashPrices } = await import("@lib/data/flash-card-prices")
    fetch.mockImplementation((_url: string, opts: { query: { variant_ids: string[] } }) =>
      opts.query.variant_ids.includes("var_29")
        ? Promise.reject(new Error("500"))
        : Promise.resolve(answer(opts.query))
    )
    const state = await getCardFlashPrices(REGION, products)
    expect(state.ready).toBe(false)
    expect(Object.keys(state.prices)).toHaveLength(24)
  })
})

describe("(3) CardFlashPricesProvider → useCardFlashState().ready (กฎ 55d, FS-N9 กฎ 61)", () => {
  let container: HTMLDivElement
  let root: Root
  const unhandled: unknown[] = []
  const onUnhandled = (reason: unknown) => unhandled.push(reason)

  beforeEach(() => {
    cardsMock.on = true
    unhandled.length = 0
    process.on("unhandledRejection", onUnhandled)
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    process.off("unhandledRejection", onUnhandled)
  })

  const show = async (variantIdsByProduct: Record<string, string[]>) => {
    const { CardFlashPricesProvider, useCardFlashPrice, useCardFlashState } = await import(
      "@modules/products/components/flash-sale"
    )
    const Consumer = () => {
      const { ready } = useCardFlashState()
      const price = useCardFlashPrice("prod_a")
      return createElement(
        "span",
        { "data-testid": "probe" },
        `${ready}|${price && "flash_price" in price ? price.flash_price : "-"}`
      )
    }
    await act(async () => {
      root.render(
        <CardFlashPricesProvider regionId={REGION} variantIdsByProduct={variantIdsByProduct}>
          <Consumer />
        </CardFlashPricesProvider>
      )
    })
  }
  const probe = () => container.querySelector('[data-testid="probe"]')!.textContent
  const flush = () =>
    act(async () => {
      await new Promise((r) => setTimeout(r, 0))
    })
  const data: ActiveFlashSales = { flash_sales: [sale], variants: [variantPrice("var_a")] }
  const BY_PRODUCT = { prod_a: ["var_a"], prod_b: ["var_b"] }

  it("ก่อน resolve → false; resolve complete: true → true", async () => {
    await show(BY_PRODUCT)
    expect(cardCalls).toHaveLength(1)
    expect(cardCalls[0].args).toEqual([REGION, ["var_a", "var_b"]])
    expect(probe()).toBe("false|-")
    await act(async () => cardCalls[0].resolve({ data, complete: true }))
    expect(probe()).toBe("true|800")
  })

  it("resolve complete: false → false (ราคาของชุดที่สำเร็จยังแสดง)", async () => {
    await show(BY_PRODUCT)
    await act(async () => cardCalls[0].resolve({ data, complete: false }))
    expect(probe()).toBe("false|800")
  })

  it('reject TypeError("Failed to fetch") → false และไม่มี unhandled rejection', async () => {
    await show(BY_PRODUCT)
    await act(async () => cardCalls[0].reject(new TypeError("Failed to fetch")))
    await flush()
    expect(probe()).toBe("false|-")
    expect(unhandled).toEqual([])
  })

  it("variantIdsByProduct = {} → true โดยไม่เรียก action", async () => {
    await show({})
    await flush()
    expect(cardCalls).toHaveLength(0)
    expect(probe()).toBe("true|-")
  })

  it("เปลี่ยน key → ไม่คืน ready/prices ของ key ก่อนหน้า", async () => {
    await show(BY_PRODUCT)
    await act(async () => cardCalls[0].resolve({ data, complete: true }))
    expect(probe()).toBe("true|800")
    await show({ prod_a: ["var_a"], prod_c: ["var_c"] })
    expect(cardCalls).toHaveLength(2)
    expect(probe()).toBe("false|-")
  })

  it("FS-N9 (กฎ 61): ไม่มี export useCardFlashReady (ไม่คง alias) และไม่มี Provider → useCardFlashState().ready = false", async () => {
    const mod = await import("@modules/products/components/flash-sale")
    expect("useCardFlashReady" in mod).toBe(false)
    const Bare = () => createElement("span", { "data-testid": "probe" }, String(mod.useCardFlashState().ready))
    await act(async () => root.render(<Bare />))
    expect(probe()).toBe("false")
  })
})

describe("(4) flashPriceAbsent (กฎ 55b)", () => {
  const price = variantPrice("var_a")
  const state = (ready: boolean, prices: CardFlashState["prices"]): CardFlashState => ({ ready, prices, sales: {} })

  it("ไม่ ready → false; ready + มีราคา → false; ready + sold_out → true; ready + ไม่มี key → true; ไม่ ready + sold_out → false", async () => {
    const { flashPriceAbsent } = await import("@lib/util/flash-sale")
    expect(flashPriceAbsent(state(false, {}), "prod_a")).toBe(false)
    expect(flashPriceAbsent(state(true, { prod_a: price }), "prod_a")).toBe(false)
    expect(flashPriceAbsent(state(true, { prod_a: { sold_out: true, price } }), "prod_a")).toBe(true)
    expect(flashPriceAbsent(state(true, { prod_b: price }), "prod_a")).toBe(true)
    expect(flashPriceAbsent(state(false, { prod_a: { sold_out: true, price } }), "prod_a")).toBe(false)
  })

  it("ไม่มี export ชื่อเดิม flashConfirmedAbsent (ไม่คง alias)", async () => {
    const util = await import("@lib/util/flash-sale")
    expect("flashConfirmedAbsent" in util).toBe(false)
  })
})
