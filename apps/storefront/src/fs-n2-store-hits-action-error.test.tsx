// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { ActiveFlashSales } from "@lib/util/flash-sale"
import StoreHits from "@modules/store/components/store-hits"

// FS-N2 (spec 03 กฎข้อ 54, AC-371): การเรียก server action ข้อมูล flash ของชุด hit reject ฝั่ง browser (เช่น `TypeError: Failed to fetch`)
// → ไม่มี unhandled rejection; ชุดปัจจุบัน → ทุกการ์ดราคาปกติ (54b); ชุดที่ถูกแทนแล้ว → ไม่แตะ state (54c)
// render `StoreHits` ของจริง — mock เฉพาะ InstantSearch และ server action (promise ที่ test resolve/reject เอง)
type Deferred<T> = {
  args: unknown[]
  resolve: (value: T) => void
  reject: (reason: unknown) => void
}

const { listCalls, flashCalls, hits, deferredCall } = vi.hoisted(() => ({
  listCalls: [] as Deferred<Record<string, string[]>>[],
  flashCalls: [] as Deferred<ActiveFlashSales | null>[],
  hits: { value: [] as { objectID: string }[] },
  deferredCall:
    <T,>(calls: Deferred<T>[]) =>
    (...args: unknown[]) =>
      new Promise<T>((resolve, reject) =>
        calls.push({ args, resolve, reject })
      ),
}))

// server action ของ cart (server-only) ถูก import ผ่าน component ของการ์ด — test นี้ไม่เรียก
vi.mock("server-only", () => ({}))
vi.mock("@lib/data/products", () => ({
  listVariantIdsByProduct: deferredCall(listCalls),
}))
vi.mock("@lib/data/flash-sales", () => ({
  // GB-N15 (spec 03 กฎข้อ 55f): `/store` เรียก `getActiveFlashSalesForCards` แล้ว — ปรับเฉพาะชื่อ mock (assertion เดิม)
  getActiveFlashSalesForCards: (...args: unknown[]) =>
    deferredCall(flashCalls)(...args).then((data) => ({ data, complete: true })),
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
  default: ({ children }: { children: ReactNode }) =>
    createElement("a", null, children),
}))
vi.mock("@modules/products/components/thumbnail", () => ({
  default: () => null,
}))
vi.mock("@modules/store/components/store-hits/pagination", () => ({
  default: () => null,
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const REGION = "reg_th"
const hit = (id: string) => ({
  objectID: id,
  title: `สินค้า ${id}`,
  handle: id,
  thumbnail: null,
  min_price_thb: 1000,
  max_price_thb: 1000,
})
const variantsOf = (ids: string[]) =>
  Object.fromEntries(ids.map((id) => [id, [`var_${id}`]]))
const flashData = (ids: string[]): ActiveFlashSales => ({
  flash_sales: [
    {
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
    },
  ],
  variants: ids.map((id) => ({
    variant_id: `var_${id}`,
    currency_code: "thb",
    original_price: 1000,
    flash_price: 800,
    campaign_id: "fs_1",
  })),
})

let container: HTMLDivElement
let root: Root

const show = async (ids: string[]) => {
  hits.value = ids.map(hit)
  await act(async () => {
    root.render(
      createElement(StoreHits, {
        hitsPerPage: 12,
        currencyCode: "thb",
        regionId: REGION,
      })
    )
  })
}
const settle = async <T,>(call: Deferred<T> | undefined, value: T) => {
  expect(call, "มี request ที่รอปล่อย").toBeDefined()
  await act(async () => call!.resolve(value))
}
const fail = async (
  call: { reject: (reason: unknown) => void } | undefined
) => {
  expect(call, "มี request ที่รอ reject").toBeDefined()
  await act(async () => call!.reject(new TypeError("Failed to fetch")))
}
const card = (id: string) => {
  const title = Array.from(
    container.querySelectorAll('[data-testid="product-title"]')
  ).find((el) => el.textContent === `สินค้า ${id}`)
  expect(title, `การ์ด ${id}`).toBeDefined()
  return title!.closest('[data-testid="product-wrapper"]')!
}
const flashPrice = (id: string) =>
  card(id).querySelector('[data-testid="flash-price"]')?.textContent ?? null
const regularPrice = (id: string) =>
  card(id).querySelector('[data-testid="product-price"]')

// unhandled rejection ของ Node ถูกส่งหลัง microtask หมด → รอ macrotask หนึ่งรอบก่อนตรวจ
const flush = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 0))
  })

describe("FS-N2 action ข้อมูล flash ล้มฝั่ง browser (กฎข้อ 54)", () => {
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

  // ชุด [X, Y] ได้ราคา flash ของ X แล้วเปลี่ยนเป็น [X, Z] (X คงราคาตามกฎข้อ 53 ระหว่างรอ)
  const flashOnXThenSwitch = async () => {
    await show(["x", "y"])
    await settle(listCalls[0], variantsOf(["x", "y"]))
    await settle(flashCalls[0], flashData(["x"]))
    expect(flashPrice("x")).toBe("฿800")
    await show(["x", "z"])
    expect(flashPrice("x")).toBe("฿800")
    expect(listCalls).toHaveLength(2)
  }

  const expectRegularPrices = (ids: string[]) => {
    for (const id of ids) {
      expect(flashPrice(id), `การ์ด ${id} ไม่มี flash-price`).toBeNull()
      expect(regularPrice(id), `การ์ด ${id} แสดงราคาปกติ`).not.toBeNull()
    }
  }

  it("(1) listVariantIdsByProduct ของชุดใหม่ reject → ไม่มี unhandled rejection, ทุกการ์ดราคาปกติ, ไม่ยิงข้อมูล flash ของชุดใหม่", async () => {
    await flashOnXThenSwitch()
    await fail(listCalls[1])
    await flush()

    expect(unhandled).toEqual([])
    expectRegularPrices(["x", "z"])
    expect(flashCalls).toHaveLength(1)
  })

  it("(2) listVariantIdsByProduct resolve แล้ว getActiveFlashSales reject → ผลเดียวกัน", async () => {
    await flashOnXThenSwitch()
    await settle(listCalls[1], variantsOf(["x", "z"]))
    expect(flashCalls[1].args).toEqual([REGION, ["var_x", "var_z"]])
    expect(flashPrice("x")).toBe("฿800")
    await fail(flashCalls[1])
    await flush()

    expect(unhandled).toEqual([])
    expectRegularPrices(["x", "z"])
    expect(flashCalls).toHaveLength(2)
  })

  it("(3) ชุด A ค้าง → ชุด B → A reject → ไม่มี unhandled rejection และ state ของ B ไม่เปลี่ยน", async () => {
    await show(["x", "y"])
    await settle(listCalls[0], variantsOf(["x", "y"]))
    await settle(flashCalls[0], flashData(["x"]))

    // A1 [X, Z]: ได้ variant แล้ว ข้อมูล flash ค้าง; A2 [Z, X]: variant ค้าง — ทั้งคู่ถูกแทนด้วย B แล้วค่อย reject
    await show(["x", "z"])
    await settle(listCalls[1], variantsOf(["x", "z"]))
    await show(["z", "x"])
    // B: [X, W]
    await show(["x", "w"])
    expect(flashPrice("x")).toBe("฿800")

    await fail(flashCalls[1])
    await fail(listCalls[2])
    await flush()

    expect(unhandled).toEqual([])
    expect(flashPrice("x")).toBe("฿800")
    expect(flashPrice("w")).toBeNull()
    expect(regularPrice("w")).not.toBeNull()

    // ข้อมูลของ B มา → ใช้ข้อมูลของ B
    await settle(listCalls[3], variantsOf(["x", "w"]))
    expect(flashCalls[2].args).toEqual([REGION, ["var_x", "var_w"]])
    await settle(flashCalls[2], flashData(["w"]))
    expect(flashPrice("x")).toBeNull()
    expect(flashPrice("w")).toBe("฿800")
    expect(unhandled).toEqual([])
  })
})
