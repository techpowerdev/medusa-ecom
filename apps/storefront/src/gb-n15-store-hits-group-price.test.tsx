// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { ActiveFlashSales } from "@lib/util/flash-sale"
import type { ActiveGroupBuyCampaign } from "@lib/util/home-campaigns"
import StoreHits from "@modules/store/components/store-hits"

// GB-N15 (spec 04 กฎข้อ 68 + spec 03 กฎข้อ 55f, AC-600): ป้าย/ราคาซื้อแบบกลุ่มบนการ์ด `/store` — render `StoreHits` ของจริง
// mock เฉพาะ InstantSearch และ server action (promise ที่ test resolve/reject เอง แบบ `fs-n1-store-hits-flash-keep.test.tsx`)
type Deferred<T> = {
  args: unknown[]
  resolve: (value: T) => void
  reject: (reason: unknown) => void
}
type Cards = { data: ActiveFlashSales | null; complete: boolean }

const { listCalls, flashCalls, hits, deferredCall } = vi.hoisted(() => ({
  listCalls: [] as Deferred<Record<string, string[]> | null>[],
  flashCalls: [] as Deferred<Cards>[],
  hits: { value: [] as Record<string, unknown>[] },
  deferredCall:
    <T,>(calls: Deferred<T>[]) =>
    (...args: unknown[]) =>
      new Promise<T>((resolve, reject) => calls.push({ args, resolve, reject })),
}))

vi.mock("server-only", () => ({}))
vi.mock("@lib/data/products", () => ({
  listVariantIdsByProduct: deferredCall(listCalls),
}))
vi.mock("@lib/data/flash-sales", () => ({
  getActiveFlashSalesForCards: deferredCall(flashCalls),
  getProductFlash: vi.fn(),
}))
vi.mock("react-instantsearch", () => ({
  useHits: () => ({ items: hits.value }),
  useInstantSearch: () => ({ status: "idle", indexUiState: {} }),
}))
vi.mock("@lib/hooks/use-search-settled", () => {
  const settled = () => ({ isSearching: false, hasNoResultsYet: false })
  return { default: settled, useSearchSettled: settled }
})
vi.mock("@modules/common/components/localized-client-link", () => ({
  default: ({ children }: { children: ReactNode }) => createElement("a", null, children),
}))
vi.mock("@modules/products/components/thumbnail", () => ({
  default: () => createElement("div", { "data-testid": "thumbnail" }),
}))
vi.mock("@modules/store/components/store-hits/pagination", () => ({
  default: () => null,
}))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const REGION = "reg_th"
const HOUR = 3_600_000

const hit = (id: string, over: Record<string, unknown> = {}) => ({
  objectID: id,
  title: `สินค้า ${id}`,
  handle: id,
  thumbnail: null,
  min_price_thb: 1000,
  max_price_thb: 1000,
  ...over,
})
const variantsOf = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, [`var_${id}`]]))

const groupCampaign = (productId: string): ActiveGroupBuyCampaign => ({
  id: `gbc_${productId}`,
  sold_out: false, // GB-N22 (กฎ 75): field บังคับ
  name: "กลุ่ม",
  starts_at: null,
  ends_at: new Date(Date.now() + HOUR).toISOString(),
  target_type: "people",
  target_value: 5,
  group_mode: "team",
  max_people_per_group: null,
  max_units_per_person: null,
  team_duration_hours: 24,
  pay_within_hours: 24,
  discount: { type: "percentage", value: 10, currency_code: null },
  product_id: productId,
  pool_groups: [],
})

// ข้อมูลของ action: แคมเปญแฟลช fs_1 (ขายได้) ครอบ `live`, แคมเปญ fs_2 (sold out) ครอบ `soldOut`
const flashData = ({ live = [], soldOut = [] }: { live?: string[]; soldOut?: string[] }): ActiveFlashSales => {
  const sale = (id: string, sold_out: boolean) => ({
    id,
    name: "แคมเปญ",
    starts_at: null,
    ends_at: null,
    banner_text: null,
    show_countdown: false,
    show_remaining: false,
    sold_out,
    remaining_units: sold_out ? 0 : null,
    per_customer_limit: null,
  })
  const variant = (id: string, campaign_id: string) => ({
    variant_id: `var_${id}`,
    currency_code: "thb",
    original_price: 1000,
    flash_price: 800,
    campaign_id,
  })
  return {
    flash_sales: [sale("fs_1", false), sale("fs_2", true)],
    variants: [...live.map((id) => variant(id, "fs_1")), ...soldOut.map((id) => variant(id, "fs_2"))],
  }
}
const complete = (data: ActiveFlashSales | null): Cards => ({ data, complete: true })

let container: HTMLDivElement
let root: Root

const show = async (items: Record<string, unknown>[], groupCampaigns = [groupCampaign("p1")]) => {
  hits.value = items
  await act(async () => {
    root.render(createElement(StoreHits, { hitsPerPage: 12, currencyCode: "thb", regionId: REGION, groupCampaigns }))
  })
}
const showIds = (ids: string[]) => show(ids.map((id) => hit(id)))
const settle = async <T,>(call: Deferred<T> | undefined, value: T) => {
  expect(call, "มี request ที่รอปล่อย").toBeDefined()
  await act(async () => call!.resolve(value))
}
const fail = async (call: { reject: (reason: unknown) => void } | undefined) => {
  expect(call, "มี request ที่รอ reject").toBeDefined()
  await act(async () => call!.reject(new TypeError("Failed to fetch")))
}
const card = (id: string) => {
  const title = Array.from(container.querySelectorAll('[data-testid="product-title"]')).find(
    (el) => el.textContent === `สินค้า ${id}`
  )
  expect(title, `การ์ด ${id}`).toBeDefined()
  return title!.closest('[data-testid="product-wrapper"]')!
}
const text = (id: string, testid: string) => card(id).querySelector(`[data-testid="${testid}"]`)?.textContent ?? null
const badge = (id: string) => text(id, "group-price-badge")
const allBadges = () => container.querySelectorAll('[data-testid="group-price-badge"]').length
const flush = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 0))
  })

describe("GB-N15 ป้าย/ราคาซื้อแบบกลุ่มบนการ์ด /store (AC-600)", () => {
  const unhandled: unknown[] = []
  const onUnhandled = (reason: unknown) => {
    unhandled.push(reason)
  }

  beforeEach(() => {
    listCalls.length = 0
    flashCalls.length = 0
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

  it("ยืนยันไม่มีแฟลช → ป้าย + ราคากลุ่ม; สลับลำดับขณะรอ → ป้ายคงอยู่; ชุดใหม่ที่ listVariantIdsByProduct คืน null → ไม่มีป้าย", async () => {
    await showIds(["p1", "x"])
    // ก่อนข้อมูลแฟลชมา → ยังไม่ยืนยัน
    expect(allBadges()).toBe(0)
    await settle(listCalls[0], variantsOf(["p1", "x"]))
    expect(allBadges()).toBe(0)
    expect(flashCalls[0].args).toEqual([REGION, ["var_p1", "var_x"]])
    await settle(flashCalls[0], complete(flashData({})))

    expect(badge("p1")).toBe("ซื้อแบบกลุ่ม -10%")
    expect(card("p1").querySelector('[data-testid="group-price-badge"] svg')?.getAttribute("aria-hidden")).toBe("true")
    expect(text("p1", "group-price")).toBe("฿900")
    expect(text("p1", "group-original-price")).toBe("฿1,000")
    expect(text("p1", "group-price-target")).toBe("เมื่อครบ 5 คน")
    expect(text("p1", "price")).toBeNull()
    expect(badge("x")).toBeNull()
    expect(text("x", "price")).toBe("฿1,000")

    // สลับลำดับ ขณะ action ของชุดใหม่ค้าง → P1 คงป้าย (spec 03 กฎ 55f (2))
    await showIds(["x", "p1"])
    expect(listCalls).toHaveLength(2)
    expect(badge("p1")).toBe("ซื้อแบบกลุ่ม -10%")
    await settle(listCalls[1], variantsOf(["x", "p1"]))
    expect(badge("p1")).toBe("ซื้อแบบกลุ่ม -10%")

    // ชุดใหม่ [P1, Z] ระหว่างรอยังคงป้าย แล้ว listVariantIdsByProduct ล้ม (null) → ไม่มีสินค้าใดยืนยัน
    await showIds(["p1", "z"])
    expect(badge("p1")).toBe("ซื้อแบบกลุ่ม -10%")
    await settle(listCalls[2], null)
    expect(allBadges()).toBe(0)
    expect(text("p1", "price")).toBe("฿1,000")
    expect(flashCalls).toHaveLength(2)
  })

  it("listVariantIdsByProduct reject / action reject / complete = false → ไม่มีป้าย ไม่มี unhandled rejection", async () => {
    await showIds(["p1", "x"])
    await fail(listCalls[0])
    await flush()
    expect(allBadges()).toBe(0)

    await showIds(["x", "p1"])
    await settle(listCalls[1], variantsOf(["x", "p1"]))
    await fail(flashCalls[0])
    await flush()
    expect(allBadges()).toBe(0)
    expect(text("p1", "price")).toBe("฿1,000")

    await showIds(["p1"])
    await settle(listCalls[2], variantsOf(["p1"]))
    await settle(flashCalls[1], { data: flashData({}), complete: false })
    expect(allBadges()).toBe(0)
    expect(unhandled).toEqual([])
  })

  it("สินค้าที่ไม่อยู่ในผลของ listVariantIdsByProduct → ไม่ยืนยัน (ไม่มีป้าย)", async () => {
    await showIds(["p1", "x"])
    await settle(listCalls[0], variantsOf(["x"]))
    await settle(flashCalls[0], complete(flashData({})))
    expect(badge("p1")).toBeNull()
  })

  it("P1 มีราคาแฟลช → flash-price ไม่มีป้าย", async () => {
    await showIds(["p1"])
    await settle(listCalls[0], variantsOf(["p1"]))
    await settle(flashCalls[0], complete(flashData({ live: ["p1"] })))
    expect(text("p1", "flash-price")).toBe("฿800")
    expect(allBadges()).toBe(0)
  })

  it("แคมเปญแฟลชของ P1 และ X sold out → P1 ป้าย + ราคากลุ่ม ไม่มี flash-price; X ราคาปกติ ไม่มี testid flash-* หรือกลุ่ม", async () => {
    await showIds(["p1", "x"])
    await settle(listCalls[0], variantsOf(["p1", "x"]))
    await settle(flashCalls[0], complete(flashData({ soldOut: ["p1", "x"] })))
    expect(badge("p1")).toBe("ซื้อแบบกลุ่ม -10%")
    expect(text("p1", "group-price")).toBe("฿900")
    expect(text("p1", "flash-price")).toBeNull()
    expect(text("x", "price")).toBe("฿1,000")
    expect(card("x").querySelectorAll('[data-testid^="flash-"], [data-testid^="group-price"]')).toHaveLength(0)
  })

  it("hit ช่วงราคา → ราคาฐาน = min_price; hit ไม่มี min_price → ไม่มีป้าย", async () => {
    await show([hit("p1", { max_price_thb: 1500 }), hit("p2", { min_price_thb: undefined, max_price_thb: undefined })], [
      groupCampaign("p1"),
      groupCampaign("p2"),
    ])
    await settle(listCalls[0], variantsOf(["p1", "p2"]))
    await settle(flashCalls[0], complete(null))
    expect(text("p1", "group-price")).toBe("฿900")
    expect(text("p1", "group-original-price")).toBe("฿1,000")
    expect(badge("p2")).toBeNull()
  })
})
