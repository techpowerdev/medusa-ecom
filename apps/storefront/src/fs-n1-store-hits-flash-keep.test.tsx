// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { ActiveFlashSales } from "@lib/util/flash-sale"
import StoreHits from "@modules/store/components/store-hits"

// FS-N1 (spec 03 กฎข้อ 53, AC-364): `/store` ระหว่างรอข้อมูล flash ของชุด hit ใหม่ สินค้าที่ยังอยู่คงราคา flash ที่การ์ดแสดงอยู่;
// สินค้าที่เพิ่งเข้ามาแสดงราคาปกติ; ข้อมูลชุดใหม่มา → ใช้ข้อมูลชุดใหม่ทั้งหมด — render `StoreHits` ของจริง
// mock เฉพาะ InstantSearch และ server action (promise ที่ test ปล่อยเอง)
type Deferred<T> = { args: unknown[]; resolve: (value: T) => void }

const { listCalls, flashCalls, hits, deferredCall } = vi.hoisted(() => ({
  listCalls: [] as Deferred<Record<string, string[]>>[],
  flashCalls: [] as Deferred<ActiveFlashSales | null>[],
  hits: { value: [] as { objectID: string }[] },
  deferredCall:
    <T,>(calls: Deferred<T>[]) =>
    (...args: unknown[]) =>
      new Promise<T>((resolve) => calls.push({ args, resolve })),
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

describe("FS-N1 การ์ด /store คงราคา flash ระหว่างรอชุดใหม่ (กฎข้อ 53)", () => {
  beforeEach(() => {
    listCalls.length = 0
    flashCalls.length = 0
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  it("สลับลำดับ/เปลี่ยนชุด → สินค้าที่ยังอยู่คงราคา, ใหม่ราคาปกติ, ข้อมูลชุดใหม่แทนทั้งหมด, ชุดว่างไม่มีราคา flash", async () => {
    await show(["x", "y"])
    await settle(listCalls[0], variantsOf(["x", "y"]))
    expect(flashCalls[0].args).toEqual([REGION, ["var_x", "var_y"]])
    await settle(flashCalls[0], flashData(["x"]))
    expect(flashPrice("x")).toBe("฿800")
    expect(flashPrice("y")).toBeNull()

    // สลับลำดับ ขณะ listVariantIdsByProduct ของชุดใหม่ยังไม่ตอบ
    await show(["y", "x"])
    expect(listCalls).toHaveLength(2)
    expect(flashPrice("x")).toBe("฿800")
    expect(flashPrice("y")).toBeNull()

    // ชุดใหม่มีสินค้าที่เพิ่งเข้ามา → ราคาปกติ; X คงราคา ทั้งตอนรอ variant และตอนรอข้อมูล flash
    await show(["x", "z"])
    expect(flashPrice("x")).toBe("฿800")
    expect(flashPrice("z")).toBeNull()
    expect(regularPrice("z")).not.toBeNull()
    await settle(listCalls[2], variantsOf(["x", "z"]))
    expect(flashPrice("x")).toBe("฿800")
    expect(flashPrice("z")).toBeNull()

    // กฎข้อ 23c: ยิงด้วย variant ของชุดล่าสุดเท่านั้น (ชุด [Y, X] ที่ถูกแทนไม่ยิง)
    expect(flashCalls.map((c) => c.args)).toEqual([
      [REGION, ["var_x", "var_y"]],
      [REGION, ["var_x", "var_z"]],
    ])
    await settle(listCalls[1], variantsOf(["y", "x"]))
    expect(flashCalls).toHaveLength(2)

    // ข้อมูลชุดใหม่ไม่มี X ใน flash → X ราคาปกติ
    await settle(flashCalls[1], flashData(["z"]))
    expect(flashPrice("x")).toBeNull()
    expect(regularPrice("x")).not.toBeNull()
    expect(flashPrice("z")).toBe("฿800")

    // ชุดใหม่ที่ไม่พบสินค้าใน /store/products → ไม่ยิงข้อมูล flash และไม่ค้างราคาที่คงไว้
    await show(["z", "w"])
    expect(flashPrice("z")).toBe("฿800")
    await settle(listCalls[3], {})
    expect(flashPrice("z")).toBeNull()
    expect(flashCalls).toHaveLength(2)

    await show([])
    expect(container.querySelector('[data-testid="flash-price"]')).toBeNull()
    expect(listCalls).toHaveLength(4)
    expect(flashCalls).toHaveLength(2)
  })

  it("ลำดับเร็ว A[X,Z] → B[X,Y] → C[X,Z]: ระหว่างรอ C การ์ด Z ไม่ได้ราคาของ A, X คงราคา", async () => {
    await show(["x", "z"])
    await settle(listCalls[0], variantsOf(["x", "z"]))
    await settle(flashCalls[0], flashData(["x", "z"]))
    expect(flashPrice("x")).toBe("฿800")
    expect(flashPrice("z")).toBe("฿800")

    // B: ได้ variant แล้วแต่ข้อมูล flash ค้าง
    await show(["x", "y"])
    await settle(listCalls[1], variantsOf(["x", "y"]))
    expect(flashCalls[1].args).toEqual([REGION, ["var_x", "var_y"]])
    expect(flashPrice("x")).toBe("฿800")
    expect(flashPrice("y")).toBeNull()

    // C: Z กลับมา — ไม่อยู่ในชุด B ที่การ์ดแสดงอยู่ → ราคาปกติจนข้อมูลของ C มา
    await show(["x", "z"])
    expect(flashPrice("x")).toBe("฿800")
    expect(flashPrice("z")).toBeNull()
    await settle(listCalls[2], variantsOf(["x", "z"]))
    expect(flashPrice("x")).toBe("฿800")
    expect(flashPrice("z")).toBeNull()

    // คำตอบของ B ที่มาช้าไม่ถูกใช้ (ข้อมูลว่าง — ถ้าถูกใช้ X จะหลุดราคาที่คงไว้)
    await settle(flashCalls[1], flashData([]))
    expect(flashPrice("x")).toBe("฿800")
    expect(flashPrice("z")).toBeNull()

    await settle(flashCalls[2], flashData(["z"]))
    expect(flashPrice("x")).toBeNull()
    expect(flashPrice("z")).toBe("฿800")
  })
})
