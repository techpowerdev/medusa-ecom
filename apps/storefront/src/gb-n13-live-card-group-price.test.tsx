// @vitest-environment jsdom
import { act, createElement, type ReactNode, Suspense } from "react"
import { createRoot, type Root } from "react-dom/client"
import { prerenderToNodeStream } from "react-dom/static"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { ActiveFlashSales, FlashSale } from "@lib/util/flash-sale"
import type { ActiveGroupBuyCampaign } from "@lib/util/home-campaigns"

// GB-N13 (spec 04 กฎข้อ 66 b–c, AC-596): การ์ดหน้า static (rail หน้าแรก + สินค้าที่เกี่ยวข้อง) ตัดสินราคา/ป้ายกลุ่มฝั่ง client
// ด้วย `CardFlashPricesProvider` + `ProductPreview` ทาง `liveFlash` ของจริง — action ของแฟลชเป็น deferred
type Cards = { data: ActiveFlashSales | null; complete: boolean }
type Deferred = { args: unknown[]; resolve: (v: Cards) => void; reject: (r: unknown) => void }

const { cardCalls, listActive, products } = vi.hoisted(() => ({
  cardCalls: [] as Deferred[],
  listActive: vi.fn(async () => [] as unknown[]),
  products: { value: [] as unknown[] },
}))

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: vi.fn() } } }))
vi.mock("@lib/data/flash-sales", () => ({
  getProductFlash: vi.fn(),
  getActiveFlashSales: vi.fn(),
  getActiveFlashSalesForCards: (...args: unknown[]) =>
    new Promise<Cards>((resolve, reject) => cardCalls.push({ args, resolve, reject })),
}))
vi.mock("@lib/data/group-buy", () => ({ listActiveGroupBuyCampaigns: () => listActive() }))
vi.mock("@lib/data/products", () => ({
  listProducts: async () => ({ response: { products: products.value } }),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: async () => ({ id: "reg_th" }) }))
vi.mock("@modules/common/components/localized-client-link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => createElement("a", { href }, children),
}))
vi.mock("@modules/common/components/interactive-link", () => ({ default: () => null }))
vi.mock("@modules/products/components/thumbnail", () => ({
  default: () => createElement("div", { "data-testid": "thumbnail" }),
}))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const HOUR = 3_600_000
const iso = (ms: number) => new Date(ms).toISOString()
const REGION = { id: "reg_th" } as never

const product = (id: string) => ({
  id,
  handle: `h-${id}`,
  title: `สินค้า ${id}`,
  thumbnail: null,
  images: [],
  variants: [
    {
      id: `var_${id}`,
      calculated_price: { calculated_amount: 590, original_amount: 590, currency_code: "thb", calculated_price: { price_list_type: null } },
    },
  ],
})
const campaign = (product_id: string, over: Partial<ActiveGroupBuyCampaign> = {}): ActiveGroupBuyCampaign => ({
  id: `gbc_${product_id}`,
  sold_out: false, // GB-N22 (กฎ 75): field บังคับ
  name: "กลุ่ม",
  starts_at: null,
  ends_at: iso(Date.now() + HOUR),
  target_type: "people",
  target_value: 5,
  group_mode: "team",
  max_people_per_group: null,
  max_units_per_person: null,
  team_duration_hours: 24,
  pay_within_hours: 24,
  discount: { type: "percentage", value: 10, currency_code: null },
  product_id,
  pool_groups: [],
  ...over,
})
const sale = (sold_out: boolean): FlashSale => ({
  id: "fs_f",
  name: "แฟลช F",
  starts_at: null,
  ends_at: iso(Date.now() + 24 * HOUR),
  banner_text: null,
  show_countdown: false,
  show_remaining: false,
  sold_out,
  remaining_units: sold_out ? 0 : 3,
  per_customer_limit: null,
})
// ข้อมูลของ action (ไม่ใช่ literal ของ entry การ์ด): แฟลชครอบ p1 และ p6
const flashData = (sold_out: boolean): ActiveFlashSales => ({
  flash_sales: [sale(sold_out)],
  variants: ["var_p1", "var_p6"].map((variant_id) => ({
    variant_id,
    currency_code: "thb",
    original_price: 590,
    flash_price: 472,
    campaign_id: "fs_f",
  })),
})
const NO_FLASH: ActiveFlashSales = { flash_sales: [], variants: [] }

let container: HTMLDivElement
let root: Root
const unhandled: unknown[] = []
const onUnhandled = (reason: unknown) => unhandled.push(reason)

beforeEach(() => {
  cardCalls.length = 0
  unhandled.length = 0
  listActive.mockClear()
  process.on("unhandledRejection", onUnhandled)
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
  process.off("unhandledRejection", onUnhandled)
  vi.restoreAllMocks()
})

const BY_PRODUCT = { p1: ["var_p1"], p6: ["var_p6"] }
/** การ์ด p1 (มีแคมเปญกลุ่ม) + p6 (ไม่มีแคมเปญกลุ่ม) ใน Provider เดียว (แบบ rail) */
async function show(groupCampaigns: Record<string, ActiveGroupBuyCampaign[]> = { p1: [campaign("p1")] }) {
  const { CardFlashPricesProvider } = await import("@modules/products/components/flash-sale")
  const { default: ProductPreview } = await import("@modules/products/components/product-preview")
  const cards = await Promise.all(
    ["p1", "p6"].map((id) =>
      ProductPreview({ product: product(id) as never, region: REGION, liveFlash: true, groupCampaigns: groupCampaigns[id] })
    )
  )
  await act(async () => {
    root.render(
      <CardFlashPricesProvider regionId="reg_th" variantIdsByProduct={BY_PRODUCT}>
        <Suspense fallback={null}>{cards}</Suspense>
      </CardFlashPricesProvider>
    )
  })
}
const settle = async (fn: (d: Deferred) => void) => {
  await act(async () => {
    fn(cardCalls[0])
    await new Promise((r) => setTimeout(r, 0))
  })
}
const card = (id: string) => container.querySelector(`a[href="/products/h-${id}"] [data-testid="product-wrapper"]`)!
const has = (el: Element, testId: string) => el.querySelector(`[data-testid="${testId}"]`) !== null
const flashTestIds = (el: Element) => (el.outerHTML.match(/data-testid="flash-[^"]*"/g) ?? [])
const GROUP_IDS = ["group-price-badge", "group-price", "group-original-price", "group-price-target"]

function expectGroupCard(el: Element) {
  const badge = el.querySelector('[data-testid="group-price-badge"]')!
  expect(badge, "มีป้าย").not.toBeNull()
  expect(badge.textContent).toBe("ซื้อแบบกลุ่ม -10%")
  expect(badge.getAttribute("data-campaign-id")).toBe("gbc_p1")
  expect(badge.parentElement!.className).toContain("relative")
  expect(badge.parentElement!.querySelector('[data-testid="thumbnail"]'), "ป้ายอยู่ในกรอบรูป").not.toBeNull()
  expect(el.querySelector('[data-testid="group-price"]')?.textContent).toBe("฿531")
  expect(el.querySelector('[data-testid="group-original-price"]')?.textContent).toBe("฿590")
  expect(el.querySelector('[data-testid="group-price-target"]')?.textContent).toBe("เมื่อครบ 5 คน")
  expect(has(el, "price"), "ไม่มีราคาปกติ").toBe(false)
  expect(flashTestIds(el)).toEqual([])
}
function expectRegular(el: Element) {
  for (const id of GROUP_IDS) expect(has(el, id), id).toBe(false)
  expect(el.querySelector('[data-testid="price"]')?.textContent).toBe("฿590")
}

describe("GB-N13 การ์ด liveFlash + ราคากลุ่ม (AC-596)", () => {
  it("HTML จาก server (ข้อมูลแฟลชยังไม่มา) = การ์ดเดิม มี price ไม่มีป้าย", async () => {
    const { CardFlashPricesProvider } = await import("@modules/products/components/flash-sale")
    const { default: ProductPreview } = await import("@modules/products/components/product-preview")
    const el = await ProductPreview({ product: product("p1") as never, region: REGION, liveFlash: true, groupCampaigns: [campaign("p1")] })
    const { prelude } = await prerenderToNodeStream(
      <CardFlashPricesProvider regionId="reg_th" variantIdsByProduct={{ p1: ["var_p1"] }}>{el}</CardFlashPricesProvider>
    )
    let html = ""
    for await (const chunk of prelude) html += chunk
    const host = document.createElement("div")
    host.innerHTML = html
    expectRegular(host.querySelector('[data-testid="product-wrapper"]')!)
  })

  it("ก่อนข้อมูลแฟลชตอบ → price ไม่มีป้าย; ตอบ complete ไม่มีแฟลช → ป้าย + group-price", async () => {
    await show()
    expectRegular(card("p1"))
    expect(cardCalls).toHaveLength(1)
    await settle((d) => d.resolve({ data: NO_FLASH, complete: true }))
    expectGroupCard(card("p1"))
    expectRegular(card("p6"))
  })

  it("ตอบมีราคาแฟลช → flash-price ไม่มีป้าย", async () => {
    await show()
    await settle((d) => d.resolve({ data: flashData(false), complete: true }))
    expect(has(card("p1"), "flash-price")).toBe(true)
    for (const id of GROUP_IDS) expect(has(card("p1"), id), id).toBe(false)
  })

  it("แคมเปญแฟลช sold out + มีแคมเปญกลุ่ม → ป้าย + group-price ไม่มี flash-price; ไม่มีแคมเปญกลุ่ม → price อย่างเดียว", async () => {
    await show()
    await settle((d) => d.resolve({ data: flashData(true), complete: true }))
    expectGroupCard(card("p1"))
    expectRegular(card("p6"))
    expect(flashTestIds(card("p6"))).toEqual([])
  })

  it("complete: false → ไม่มีป้าย", async () => {
    await show()
    await settle((d) => d.resolve({ data: NO_FLASH, complete: false }))
    expectRegular(card("p1"))
  })

  it("action reject → ไม่มีป้าย และไม่มี unhandled rejection", async () => {
    await show()
    await settle((d) => d.reject(new Error("500")))
    expectRegular(card("p1"))
    expect(unhandled).toEqual([])
  })

  it("ends_at อยู่ระหว่างเวลาที่ server render กับเวลาที่ข้อมูลแฟลชตอบ → ไม่มีป้าย (ตัดสินด้วย Date.now() ฝั่ง client)", async () => {
    const t0 = Date.now()
    const clock = vi.spyOn(Date, "now").mockReturnValue(t0)
    await show({ p1: [campaign("p1", { ends_at: iso(t0 + 1000) })] })
    clock.mockReturnValue(t0 + 2000)
    await settle((d) => d.resolve({ data: NO_FLASH, complete: true }))
    expectRegular(card("p1"))
  })

  it("ProductRail ได้แคมเปญจาก prop (ไม่เรียก listActiveGroupBuyCampaigns) แล้วการ์ดมีป้ายเมื่อข้อมูลแฟลชพร้อม", async () => {
    const { default: ProductRail } = await import("@modules/home/components/featured-products/product-rail")
    products.value = [product("p1"), product("p6")]
    const rail = await ProductRail({
      collection: { id: "col_1", handle: "c", title: "คอลเลกชัน" } as never,
      region: REGION,
      groupCampaigns: [campaign("p1")],
    })
    await act(async () => {
      root.render(<Suspense fallback={null}>{rail}</Suspense>)
    })
    await settle((d) => d.resolve({ data: NO_FLASH, complete: true }))
    expect(listActive).not.toHaveBeenCalled()
    expectGroupCard(card("p1"))
    expectRegular(card("p6"))
  })

  it("RelatedProducts เรียก listActiveGroupBuyCampaigns ครั้งเดียวต่อหน้า แล้วการ์ดมีป้ายเมื่อข้อมูลแฟลชพร้อม", async () => {
    const { default: RelatedProducts } = await import("@modules/products/components/related-products")
    products.value = [product("p1"), product("p6"), product("p3")]
    listActive.mockResolvedValueOnce([campaign("p1")])
    const related = await RelatedProducts({ product: { id: "p3", collection_id: "col_1", tags: [] } as never, countryCode: "th" })
    await act(async () => {
      root.render(<Suspense fallback={null}>{related}</Suspense>)
    })
    await settle((d) => d.resolve({ data: NO_FLASH, complete: true }))
    expect(listActive).toHaveBeenCalledTimes(1)
    expectGroupCard(card("p1"))
    expectRegular(card("p6"))
  })
})
