// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { ActiveFlashSales, FlashSale } from "@lib/util/flash-sale"
import type { ActiveGroupBuyCampaign } from "@lib/util/home-campaigns"

// GB-N14 (spec 04 กฎข้อ 67 a–b, e, AC-598): การ์ดกลุ่มหน้าแรก render เฉพาะเมื่อ `flashPriceAbsent` — สินค้าที่ยังมีราคาแฟลชให้ซื้อ /
// ข้อมูลแฟลชยังไม่ ready / ล้ม → ไม่ render; สิทธิ์แฟลชหมด → render; ส่วน `home-campaigns` ไม่เหลือหัวข้อเปล่า
type Cards = { data: ActiveFlashSales | null; complete: boolean }
type Deferred = { args: unknown[]; resolve: (v: Cards) => void; reject: (r: unknown) => void }

const { cardCalls } = vi.hoisted(() => ({ cardCalls: [] as Deferred[] }))

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: vi.fn() } } }))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))
// GB-N33: CreateTeamButton ใช้ path ของหน้าเป็น return_to (usePathname)
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th",
}))
// `PreviewPrice` เป็น async server component — createRoot ฝั่ง client render ไม่ได้ (ไม่เกี่ยวกับสิ่งที่ตรวจ)
vi.mock("@modules/products/components/product-preview/price", () => ({ default: () => null }))
vi.mock("@lib/data/flash-sales", () => ({
  getProductFlash: vi.fn(),
  getActiveFlashSales: vi.fn(),
  getActiveFlashSalesForCards: (...args: unknown[]) =>
    new Promise<Cards>((resolve, reject) => cardCalls.push({ args, resolve, reject })),
}))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const variant = (id: string) => ({
  id,
  calculated_price: { calculated_amount: 1000, original_amount: 1000, currency_code: "thb", calculated_price: { price_list_type: "sale" } },
})
const product = (id: string) => ({ id, handle: `h-${id}`, title: `สินค้า ${id}`, thumbnail: null, images: [], variants: [variant(`var_${id}`)] })

const flashSale = (id: string, sold_out: boolean): FlashSale => ({
  id,
  name: `แฟลช ${id}`,
  starts_at: null,
  ends_at: null,
  banner_text: null,
  show_countdown: false,
  show_remaining: false,
  sold_out,
  remaining_units: null,
  per_customer_limit: null,
})
const price = (product_id: string, campaign_id: string) => ({
  variant_id: `var_${product_id}`,
  currency_code: "thb",
  original_price: 1000,
  flash_price: 800,
  campaign_id,
})
// ข้อมูลของ action: F (ยังขาย) ครอบ f และ q; F2 สิทธิ์หมด (sold_out ของแคมเปญ) ครอบ r — ไม่ใช้ literal ของ entry การ์ด
const actionData: ActiveFlashSales = {
  flash_sales: [flashSale("fs_f", false), flashSale("fs_f2", true)],
  variants: [price("f", "fs_f"), price("q", "fs_f"), price("r", "fs_f2")],
}

const group = (id: string, product_id: string | null): ActiveGroupBuyCampaign => ({
  id,
  name: `กลุ่ม ${id}`,
  starts_at: null,
  ends_at: null,
  target_type: "orders",
  target_value: 5,
  group_mode: "both",
  max_people_per_group: null,
  max_units_per_person: null,
  team_duration_hours: 24,
  pay_within_hours: 24,
  discount: { type: "percentage", value: 10, currency_code: null },
  product_id,
  sold_out: false,
  pool_groups: [],
})
const G1 = group("gbc_1", "p")
const G2 = group("gbc_2", "q")
const G3 = group("gbc_3", "r")

let container: HTMLDivElement
let root: Root
const unhandled: unknown[] = []
const onUnhandled = (reason: unknown) => unhandled.push(reason)

// GB-N25: ส่วนแคมเปญเป็น carousel ของ Embla — ใช้ matchMedia/ResizeObserver/IntersectionObserver ซึ่ง jsdom ไม่มี
beforeAll(() => {
  window.matchMedia ??= ((media: string) =>
    ({ media, matches: false, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList)
  class NoopObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver ??= NoopObserver as unknown as typeof ResizeObserver
  globalThis.IntersectionObserver ??= NoopObserver as unknown as typeof IntersectionObserver
})

beforeEach(() => {
  cardCalls.length = 0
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

const show = async (withFlash: boolean, groupCampaigns: ActiveGroupBuyCampaign[]) => {
  const { default: HomeCampaigns } = await import("@modules/home/components/campaigns")
  const flashSales = withFlash ? [flashSale("fs_f", false)] : []
  await act(async () => {
    root.render(
      <HomeCampaigns
        flashSales={flashSales}
        groupCampaigns={groupCampaigns}
        products={["f", "p", "q", "r"].map(product) as never}
        flashProducts={withFlash ? { fs_f: { product_ids: ["f"], count: 1 } } : {}}
        regionId="reg_th"
        countryCode="th"
        now={0}
      />
    )
  })
}
const settle = async (fn: (d: Deferred) => void) => {
  await act(async () => {
    fn(cardCalls[0])
    await Promise.resolve()
  })
}
const q = (sel: string) => container.querySelectorAll(sel)
const groupIds = () => Array.from(q('[data-testid="group-campaign-card"]')).map((el) => el.getAttribute("data-campaign-id"))

describe("GB-N14 HomeCampaigns + การ์ดกลุ่ม (AC-598)", () => {
  it("(1)(5) มีการ์ดแฟลช: ก่อน ready ไม่มีการ์ดกลุ่ม; complete → G1 และ G3 (สิทธิ์หมด) แสดง G2 (มีราคาแฟลช) ไม่แสดง; action ครั้งเดียว", async () => {
    await show(true, [G1, G2, G3])
    expect(q('[data-testid="home-campaigns"]')).toHaveLength(1)
    expect(q('[data-testid="flash-campaign-card"]')).toHaveLength(1)
    expect(groupIds()).toEqual([])

    expect(cardCalls).toHaveLength(1)
    expect(cardCalls[0].args[0]).toBe("reg_th")
    expect([...(cardCalls[0].args[1] as string[])].sort()).toEqual(["var_f", "var_p", "var_q", "var_r"])

    await settle((d) => d.resolve({ data: actionData, complete: true }))
    expect(groupIds()).toEqual(["gbc_1", "gbc_3"])
    expect(q('[data-testid="home-campaigns"]')).toHaveLength(1)
    expect(cardCalls).toHaveLength(1)
  })

  it("(2) complete: false → ไม่มีการ์ดกลุ่มเลย (รวม G3)", async () => {
    await show(true, [G1, G2, G3])
    await settle((d) => d.resolve({ data: actionData, complete: false }))
    expect(groupIds()).toEqual([])
    expect(q('[data-testid="flash-campaign-card"]')).toHaveLength(1)
  })

  it("(2) action reject → ไม่มีการ์ดกลุ่ม และไม่มี unhandled rejection", async () => {
    await show(true, [G1, G2, G3])
    await settle((d) => d.reject(new Error("500")))
    await new Promise((r) => setTimeout(r, 0))
    expect(groupIds()).toEqual([])
    expect(unhandled).toEqual([])
  })

  it("(3) ไม่มีแฟลช + G2 อย่างเดียว → ไม่มี home-campaigns ทั้งก่อนและหลัง resolve", async () => {
    await show(false, [G2])
    expect(q('[data-testid="home-campaigns"]')).toHaveLength(0)
    expect(cardCalls).toHaveLength(1)
    await settle((d) => d.resolve({ data: actionData, complete: true }))
    expect(q('[data-testid="home-campaigns"]')).toHaveLength(0)
    expect(container.textContent).toBe("")
  })

  it.each([
    ["G1", G1],
    ["G3", G3],
  ])("(3) ไม่มีแฟลช + %s อย่างเดียว → ก่อน resolve ไม่มี home-campaigns หลัง resolve มีพร้อมการ์ด", async (_, g) => {
    await show(false, [g])
    expect(q('[data-testid="home-campaigns"]')).toHaveLength(0)
    await settle((d) => d.resolve({ data: actionData, complete: true }))
    expect(q('[data-testid="home-campaigns"]')).toHaveLength(1)
    expect(groupIds()).toEqual([g.id])
  })

  it("(3) ไม่มีแฟลช + ข้อมูลไม่ ready → ไม่มี home-campaigns", async () => {
    await show(false, [G1])
    await settle((d) => d.reject(new Error("500")))
    expect(q('[data-testid="home-campaigns"]')).toHaveLength(0)
  })

  // GB-N24 (กฎ 78d แก้กฎ 67b): สินค้าไม่มีใน products ของหน้าแรก → ไม่ render การ์ด และไม่มีหัวข้อเปล่า
  it("(4) แคมเปญที่ product = null → ไม่มีการ์ด และไม่มี home-campaigns เมื่อไม่มีการ์ดอื่น", async () => {
    await show(false, [group("gbc_null", "not_in_region")])
    expect(cardCalls).toHaveLength(0)
    expect(q('[data-testid="home-campaigns"]')).toHaveLength(0)
    expect(groupIds()).toEqual([])

    await show(true, [group("gbc_null", null), G1])
    await settle((d) => d.resolve({ data: actionData, complete: true }))
    expect(groupIds()).toEqual(["gbc_1"])
  })
})
