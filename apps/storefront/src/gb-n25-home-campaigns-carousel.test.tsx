// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { ActiveFlashSales, FlashSale } from "@lib/util/flash-sale"
import type { ActiveGroupBuyCampaign } from "@lib/util/home-campaigns"

// GB-N25 (spec 04 กฎ 79, ADR-055): ส่วน `home-campaigns` เป็น carousel ของ shadcn (Embla) — DOM ชุดเดียว: region ชื่อไทย,
// `home-campaigns-list` ชุดเดียว, ทุกการ์ดอยู่ใน `home-campaigns-item` (slide) ใบละหนึ่งการ์ด, ไม่มีปุ่มลูกศร, Embla ปิดที่ ≥ 1024px
// (option `breakpoints`), การ์ดแฟลชที่มีแถวสินค้าเต็มแถวของ grid (FS-44 กฎข้อ 49d), ใบเดียวเต็มความกว้าง (กฎ 79d)
// layout จริง (ปัด/2 คอลัมน์/top) ตรวจใน e2e/gb-n25-home-campaigns-layout.spec.ts
type Cards = { data: ActiveFlashSales | null; complete: boolean }

const { cardCalls, mediaQueries } = vi.hoisted(() => ({
  cardCalls: [] as { resolve: (v: Cards) => void }[],
  mediaQueries: [] as string[],
}))

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: vi.fn() } } }))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))
// GB-N33: CreateTeamButton ใช้ path ของหน้าเป็น return_to (usePathname)
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th",
}))
vi.mock("@modules/products/components/product-preview/price", () => ({ default: () => null }))
vi.mock("@lib/data/flash-sales", () => ({
  getProductFlash: vi.fn(),
  getActiveFlashSales: vi.fn(),
  getActiveFlashSalesForCards: () => new Promise<Cards>((resolve) => cardCalls.push({ resolve })),
}))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const variant = (id: string) => ({
  id,
  calculated_price: { calculated_amount: 1000, original_amount: 1000, currency_code: "thb", calculated_price: { price_list_type: "sale" } },
})
const product = (id: string) => ({ id, handle: `h-${id}`, title: `สินค้า ${id}`, thumbnail: null, images: [], variants: [variant(`var_${id}`)] })
const flashSale = (id: string): FlashSale => ({
  id,
  name: `แฟลช ${id}`,
  starts_at: null,
  ends_at: null,
  banner_text: null,
  show_countdown: false,
  show_remaining: false,
  sold_out: false,
  remaining_units: null,
  per_customer_limit: null,
})
const group = (id: string, product_id: string): ActiveGroupBuyCampaign => ({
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
// แฟลชของ action ครอบเฉพาะ f (สินค้าในการ์ดแฟลช) → การ์ดกลุ่มของ p, q แสดง
const actionData: ActiveFlashSales = {
  flash_sales: [flashSale("fs_a")],
  variants: [{ variant_id: "var_f", currency_code: "thb", original_price: 1000, flash_price: 800, campaign_id: "fs_a" }],
}

let container: HTMLDivElement
let root: Root

beforeAll(() => {
  window.matchMedia = ((media: string) => {
    mediaQueries.push(media)
    return { media, matches: false, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList
  }) as typeof window.matchMedia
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
  mediaQueries.length = 0
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

async function show(flashSales: FlashSale[], flashProducts: Record<string, { product_ids: string[]; count: number }>, groups: ActiveGroupBuyCampaign[]) {
  const { default: HomeCampaigns } = await import("@modules/home/components/campaigns")
  await act(async () => {
    root.render(
      <HomeCampaigns
        flashSales={flashSales}
        groupCampaigns={groups}
        products={["f", "p", "q"].map(product) as never}
        flashProducts={flashProducts}
        regionId="reg_th"
        countryCode="th"
        now={0}
      />
    )
  })
  await act(async () => {
    cardCalls[0]?.resolve({ data: actionData, complete: true })
    await Promise.resolve()
  })
}

const q = (sel: string) => Array.from(container.querySelectorAll<HTMLElement>(sel))
const items = () => q('[data-testid="home-campaigns-item"]')

describe("GB-N25 ส่วนแคมเปญหน้าแรกเป็น carousel (AC-624–625 ฝั่ง DOM)", () => {
  it("แฟลช 2 ใบ (มี/ไม่มีแถวสินค้า) + กลุ่ม 2 ใบ → region ชื่อไทย, list ชุดเดียว, ใบละหนึ่งการ์ด, ไม่มีปุ่มลูกศร", async () => {
    await show([flashSale("fs_a"), flashSale("fs_b")], { fs_a: { product_ids: ["f"], count: 1 } }, [group("gbc_1", "p"), group("gbc_2", "q")])

    const region = q('[aria-roledescription="carousel"]')
    expect(region).toHaveLength(1)
    expect(region[0].getAttribute("role")).toBe("region")
    expect(region[0].getAttribute("aria-label")).toBe("แคมเปญที่กำลังจัด")
    expect(region[0].closest('[data-testid="home-campaigns"]')).not.toBeNull()

    const list = q('[data-testid="home-campaigns-list"]')
    expect(list).toHaveLength(1)
    expect(items()).toHaveLength(4)
    for (const item of items()) {
      expect(item.parentElement).toBe(list[0])
      expect(item.getAttribute("role")).toBe("group")
      expect(item.getAttribute("aria-roledescription")).toBe("slide")
      expect(item.querySelectorAll('[data-testid="flash-campaign-card"], [data-testid="group-campaign-card"]')).toHaveLength(1)
    }
    expect(items().map((el) => el.firstElementChild?.getAttribute("data-campaign-id"))).toEqual(["fs_a", "fs_b", "gbc_1", "gbc_2"])
    // ชื่อใบตาม WAI-ARIA APG — นับเฉพาะใบที่ render จริง
    expect(items().map((el) => el.getAttribute("aria-label"))).toEqual(["1 จาก 4", "2 จาก 4", "3 จาก 4", "4 จาก 4"])

    // กฎ 79b: ไม่มีปุ่มลูกศร (CarouselPrevious/Next ของ CLI มีข้อความอังกฤษ)
    expect(q('[data-slot="carousel-previous"], [data-slot="carousel-next"]')).toHaveLength(0)
    const outsideCards = Array.from(region[0].querySelectorAll("button")).filter(
      (b) => !b.closest('[data-testid="flash-campaign-card"], [data-testid="group-campaign-card"]')
    )
    expect(outsideCards).toHaveLength(0)
    // ทุก li อยู่ใน ul/ol (การ์ดไม่เป็น li ลอยใน slide)
    for (const li of q("li")) expect(["UL", "OL"]).toContain(li.parentElement?.tagName)
  })

  it("กฎ 79b–c: ใบกว้าง 85% บนจอเล็ก, grid 2 คอลัมน์ + Embla ปิดที่ ≥ 1024px; การ์ดแฟลชที่มีแถวสินค้าเต็มแถว (FS-44 49d)", async () => {
    await show([flashSale("fs_a"), flashSale("fs_b")], { fs_a: { product_ids: ["f"], count: 1 } }, [group("gbc_1", "p")])
    const list = q('[data-testid="home-campaigns-list"]')[0]
    expect(list.className.split(/\s+/)).toEqual(expect.arrayContaining(["small:grid", "small:grid-cols-2"]))
    expect(mediaQueries).toContain("(min-width: 1024px)")

    const [wide, narrow, groupItem] = items()
    for (const item of items()) expect(item.className.split(/\s+/)).toContain("basis-[calc(83vw+1rem)]")
    expect(wide.className.split(/\s+/)).toContain("small:col-span-full")
    expect(narrow.className.split(/\s+/)).not.toContain("small:col-span-full")
    expect(groupItem.className.split(/\s+/)).not.toContain("small:col-span-full")
  })

  it("กฎ 79d: แคมเปญเดียว → ใบเดียว เต็มแนว content (only:basis-[calc(100%-1.5rem)]) ชื่อ 1 จาก 1", async () => {
    await show([], {}, [group("gbc_1", "p")])
    expect(items()).toHaveLength(1)
    expect(items()[0].className.split(/\s+/)).toContain("only:basis-[calc(100%-1.5rem)]")
    expect(items()[0].getAttribute("aria-label")).toBe("1 จาก 1")
    expect(q('[data-testid="group-campaign-card"]')).toHaveLength(1)
  })
})
