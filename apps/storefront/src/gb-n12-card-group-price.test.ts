// @vitest-environment jsdom
import { createElement, type ReactNode } from "react"
import { prerenderToNodeStream } from "react-dom/static"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { cardGroupPrice, groupCampaignsByProduct } from "@lib/util/card-group-price"
import { type ActiveFlashSales, type FlashSale, cardFlashPrices } from "@lib/util/flash-sale"
import { GROUP_TARGET_UNIT, groupProgress, type PublicGroupBuyGroup } from "@lib/util/group-page"
import type { ActiveGroupBuyCampaign, PublicPoolGroup } from "@lib/util/home-campaigns"

// GB-N12 (spec 04 กฎข้อ 65, AC-592–593): ราคาซื้อแบบกลุ่มบนการ์ดสินค้า (แสดงผลเท่านั้น) — ตัวคำนวณ `cardGroupPrice`
// + การ์ด `ProductPreview` ทาง server และหน้า `PaginatedProducts`/`SearchPage` ของจริง (mock เฉพาะชั้นข้อมูล)
type Cards = { data: ActiveFlashSales | null; complete: boolean }

const { cards, flashState, groupCampaigns, listActive, products, search } = vi.hoisted(() => {
  const groupCampaigns = { value: [] as unknown[] }
  return {
    cards: { value: null as Cards | null },
    // ไม่ null → `getCardFlashPrices` คืนค่านี้; null → ใช้ของจริง (อ่าน `getActiveFlashSalesForCards` ที่ mock)
    flashState: { value: null as unknown },
    groupCampaigns,
    // spy การดึงแคมเปญ — ต้องเรียก 1 ครั้งต่อ render (กติกา 8)
    listActive: vi.fn(async () => groupCampaigns.value),
    products: { value: [] as unknown[] },
    search: { ids: [] as string[] },
  }
})

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: vi.fn() } } }))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND")
  },
  useRouter: () => ({ push: vi.fn() }),
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th/collections/c",
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("@lib/data/flash-sales", () => ({
  getActiveFlashSalesForCards: () => Promise.resolve(cards.value),
  getActiveFlashSales: vi.fn(),
  getProductFlash: vi.fn(),
}))
vi.mock("@lib/data/flash-card-prices", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@lib/data/flash-card-prices")>()
  return {
    getCardFlashPrices: (...a: Parameters<typeof actual.getCardFlashPrices>) =>
      flashState.value ? Promise.resolve(flashState.value) : actual.getCardFlashPrices(...a),
  }
})
vi.mock("@lib/data/group-buy", () => ({ listActiveGroupBuyCampaigns: () => listActive() }))
vi.mock("@lib/data/products", () => ({
  listProductsWithSort: async () => ({ response: { products: products.value, count: products.value.length } }),
  listProducts: async () => ({ response: { products: products.value } }),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: async () => ({ id: "reg_th" }) }))
vi.mock("@lib/search-client", () => ({
  searchProductIds: async () => ({ ids: search.ids, count: search.ids.length }),
}))
vi.mock("@modules/search/components/search-form", () => ({ default: () => null }))
// รูปจริงใช้ next/image — แทนด้วย div ที่มี testid เดิม
vi.mock("@modules/products/components/thumbnail", () => ({
  default: () => createElement("div", { "data-testid": "thumbnail" }),
}))
vi.mock("@modules/store/components/refinement-list", () => ({ default: () => null }))

const NOW = Date.parse("2026-12-25T00:00:00Z")
const iso = (ms: number) => new Date(ms).toISOString()
const HOUR = 3_600_000

const pool = (over: Partial<PublicPoolGroup> = {}): PublicPoolGroup => ({
  id: "g_1",
  name: null,
  join_token: "tok_1",
  status: "open",
  starts_at: null,
  ends_at: iso(NOW + HOUR),
  progress_orders: 0,
  progress_units: 0,
  progress_people: 0,
  ...over,
})

const campaign = (over: Partial<ActiveGroupBuyCampaign> = {}): ActiveGroupBuyCampaign => ({
  id: "gbc_a",
  name: "กลุ่ม A",
  starts_at: null,
  ends_at: iso(NOW + HOUR),
  target_type: "people",
  target_value: 5,
  group_mode: "team",
  max_people_per_group: null,
  max_units_per_person: null,
  team_duration_hours: 24,
  pay_within_hours: 24,
  discount: { type: "percentage", value: 10, currency_code: null },
  product_id: "p1",
  sold_out: false,
  pool_groups: [],
  ...over,
})

const price = (campaigns: ActiveGroupBuyCampaign[] | undefined, over: { amount?: number; currencyCode?: string; flashAbsent?: boolean } = {}) =>
  cardGroupPrice({ campaigns, amount: 590, currencyCode: "thb", flashAbsent: true, now: NOW, ...over })

describe("AC-592 cardGroupPrice (กฎ 65 a–c)", () => {
  it("(1) percentage 10 people 5 team → ป้าย -10%, ฿531 จาก ฿590, เมื่อครบ 5 คน", () => {
    expect(price([campaign()])).toEqual({
      campaignId: "gbc_a",
      badge: "ซื้อแบบกลุ่ม -10%",
      amount: 531,
      original: 590,
      currencyCode: "thb",
      target: "เมื่อครบ 5 คน",
    })
  })

  it("(2) fixed 50 THB → -฿50, 540; fixed 50.5 → -฿50.50; percentage 12.5 ตามค่าของ API", () => {
    const fixed = (value: number) => campaign({ discount: { type: "fixed", value, currency_code: "thb" } })
    expect(price([fixed(50)])).toMatchObject({ badge: "ซื้อแบบกลุ่ม -฿50", amount: 540 })
    expect(price([fixed(50.5)])).toMatchObject({ badge: "ซื้อแบบกลุ่ม -฿50.50", amount: 539.5 })
    expect(price([campaign({ discount: { type: "percentage", value: 12.5, currency_code: null } })])?.badge).toBe("ซื้อแบบกลุ่ม -12.5%")
  })

  it("(3) fixed 50 USD → null", () => {
    expect(price([campaign({ discount: { type: "fixed", value: 50, currency_code: "usd" } })])).toBeNull()
  })

  it("(4) ends_at = now − 1 / ไม่มี ends_at → null", () => {
    expect(price([campaign({ ends_at: iso(NOW - 1) })])).toBeNull()
    expect(price([campaign({ ends_at: iso(NOW) })])).toBeNull()
    expect(price([campaign({ ends_at: null })])).toBeNull()
  })

  it("(5) A (1 ชม.) + B (2 ชม.) ผ่านทั้งคู่ → A; A pool ว่าง → ข้ามไป B", () => {
    const b = campaign({ id: "gbc_b", ends_at: iso(NOW + 2 * HOUR) })
    expect(price([campaign(), b])?.campaignId).toBe("gbc_a")
    expect(price([campaign({ group_mode: "pool", pool_groups: [] }), b])?.campaignId).toBe("gbc_b")
    // A คำนวณราคาไม่ได้ (fixed คนละสกุล) → B
    expect(price([campaign({ discount: { type: "fixed", value: 50, currency_code: "usd" } }), b])?.campaignId).toBe("gbc_b")
  })

  it("(6) target_type people/orders/units → คน/คำสั่งซื้อ/ชิ้น; GROUP_TARGET_UNIT", () => {
    expect(GROUP_TARGET_UNIT).toEqual({ people: "คน", orders: "คำสั่งซื้อ", units: "ชิ้น" })
    expect(price([campaign({ target_type: "people", target_value: 5 })])?.target).toBe("เมื่อครบ 5 คน")
    expect(price([campaign({ target_type: "orders", target_value: 7 })])?.target).toBe("เมื่อครบ 7 คำสั่งซื้อ")
    expect(price([campaign({ target_type: "units", target_value: 3 })])?.target).toBe("เมื่อครบ 3 ชิ้น")
  })

  it("(7)–(8) flashAbsent = false → null", () => {
    expect(price([campaign()], { flashAbsent: false })).toBeNull()
  })

  it("(9) สิทธิ์แฟลชหมดมาถึง helper เป็น flashAbsent = true → ผลเท่ากรณี (1)", () => {
    expect(price([campaign()], { flashAbsent: true })).toEqual(price([campaign()]))
  })

  it("(10) pool ไม่มีกลุ่ม/กลุ่มหมดเวลา → null; pool มีกลุ่มเปิด → ผ่าน; both ไม่มี pool → ผ่าน; โหมดอื่น → null", () => {
    expect(price([campaign({ group_mode: "pool", pool_groups: [] })])).toBeNull()
    expect(price([campaign({ group_mode: "pool", pool_groups: [pool({ ends_at: iso(NOW) })] })])).toBeNull()
    expect(price([campaign({ group_mode: "pool", pool_groups: [pool({ status: "succeeded" })] })])).toBeNull()
    expect(price([campaign({ group_mode: "pool", pool_groups: [pool()] })])?.campaignId).toBe("gbc_a")
    expect(price([campaign({ group_mode: "both", pool_groups: [] })])?.campaignId).toBe("gbc_a")
    expect(price([campaign({ group_mode: "other" as never })])).toBeNull()
  })

  it("(11) campaigns ว่าง/ไม่มี → null", () => {
    expect(price([])).toBeNull()
    expect(price(undefined)).toBeNull()
  })

  it("(12) discount null, value 0, fixed ≥ ราคา → null", () => {
    expect(price([campaign({ discount: null })])).toBeNull()
    expect(price([campaign({ discount: { type: "percentage", value: 0, currency_code: null } })])).toBeNull()
    expect(price([campaign({ discount: { type: "fixed", value: 590, currency_code: "thb" } })])).toBeNull()
    expect(price([campaign({ discount: { type: "fixed", value: 600, currency_code: "thb" } })])).toBeNull()
  })

  it("AC-617 (กฎ 75) แคมเปญ sold_out ถูกข้าม: [A sold_out, B ผ่าน] → B; [A sold_out] → null; ไม่มี field (backend เก่า) → ถือ false", () => {
    const b = campaign({ id: "gbc_b", ends_at: iso(NOW + 2 * HOUR) })
    expect(price([campaign({ sold_out: true }), b])?.campaignId).toBe("gbc_b")
    expect(price([campaign({ sold_out: true })])).toBeNull()
    const { sold_out: _omit, ...legacy } = campaign()
    expect(price([legacy as ActiveGroupBuyCampaign])?.campaignId).toBe("gbc_a")
  })

  it("groupCampaignsByProduct คงลำดับ API และข้ามแคมเปญที่ไม่มีสินค้า", () => {
    const list = [
      campaign({ id: "c1", product_id: "p1" }),
      campaign({ id: "c2", product_id: "p2" }),
      campaign({ id: "c3", product_id: "p1" }),
      campaign({ id: "c4", product_id: null }),
    ]
    const map = groupCampaignsByProduct(list)
    expect(map.get("p1")?.map((c) => c.id)).toEqual(["c1", "c3"])
    expect(map.get("p2")?.map((c) => c.id)).toEqual(["c2"])
    expect([...map.keys()]).toEqual(["p1", "p2"])
  })

  it("groupProgress ผลเดิม (ใช้ตาราง GROUP_TARGET_UNIT)", () => {
    const group = { ...pool({ progress_people: 2, progress_orders: 3, progress_units: 9 }), kind: "pool" } as PublicGroupBuyGroup
    expect(groupProgress(group, campaign({ target_type: "people", target_value: 4 }))).toEqual({ current: 2, target: 4, percent: 50, unit: "คน" })
    expect(groupProgress(group, campaign({ target_type: "orders", target_value: 3 }))).toEqual({ current: 3, target: 3, percent: 100, unit: "คำสั่งซื้อ" })
    expect(groupProgress(group, campaign({ target_type: "units", target_value: 3 }))).toEqual({ current: 9, target: 3, percent: 100, unit: "ชิ้น" })
  })
})

/** render server component (async) เป็น HTML ด้วย Fizz แล้ว parse เป็น DOM */
async function renderServer(node: ReactNode) {
  const { prelude } = await prerenderToNodeStream(node)
  let html = ""
  for await (const chunk of prelude) html += chunk
  const host = document.createElement("div")
  host.innerHTML = html
  return host
}

const BY_PRODUCT = { p1: ["var_1"], p2: ["var_2"] }
const product = (id: keyof typeof BY_PRODUCT) => ({
  id,
  handle: `h-${id}`,
  title: `สินค้า ${id}`,
  thumbnail: null,
  images: [],
  variants: BY_PRODUCT[id].map((vid) => ({
    id: vid,
    calculated_price: { calculated_amount: 590, original_amount: 590, currency_code: "thb", calculated_price: { price_list_type: null } },
  })),
})
const sale = (sold_out: boolean): FlashSale => ({
  id: "fs_f",
  name: "แฟลช F",
  starts_at: null,
  ends_at: iso(Date.now() + 24 * HOUR),
  banner_text: null,
  show_countdown: true,
  show_remaining: true,
  sold_out,
  remaining_units: sold_out ? 0 : 3,
  per_customer_limit: null,
})
const flashData = (sold_out: boolean): ActiveFlashSales => ({
  flash_sales: [sale(sold_out)],
  variants: ["var_1", "var_2"].map((variant_id) => ({
    variant_id,
    currency_code: "thb",
    original_price: 590,
    flash_price: 472,
    campaign_id: "fs_f",
  })),
})
// แคมเปญกลุ่มของ P1 ต้องยังไม่หมดเวลาตาม `Date.now()` จริงของ render
const liveCampaign = () => campaign({ ends_at: iso(Date.now() + HOUR) })
const GROUP_IDS = ["group-price-badge", "group-price", "group-original-price", "group-price-target"]
const byTestId = (root: ParentNode, id: string) => root.querySelector(`[data-testid="${id}"]`)
const cardOf = (host: HTMLElement, id: string) => host.querySelector(`a[href$="/products/h-${id}"] [data-testid="product-wrapper"]`)!

function expectGroupCard(card: Element) {
  const badge = byTestId(card, "group-price-badge")!
  expect(badge, "มีป้าย").not.toBeNull()
  expect(badge.textContent).toBe("ซื้อแบบกลุ่ม -10%")
  expect(badge.getAttribute("data-campaign-id")).toBe("gbc_a")
  expect(badge.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")
  // class ของ variant default (bg-primary/text-primary-foreground) ถูก cn ตัดทิ้ง — เหลือ `[a&]:hover:*` ที่มีผลเฉพาะเมื่อ Badge เป็น <a>
  expect(badge.classList).toContain("bg-group-buy")
  expect(badge.classList).toContain("text-group-buy-foreground")
  expect(badge.classList).not.toContain("bg-primary")
  expect(badge.classList).not.toContain("text-primary-foreground")
  expect(badge.classList).toContain("whitespace-nowrap")
  expect(badge.classList).toContain("px-1.5")
  expect(badge.classList).not.toContain("px-2")
  expect(badge.tagName).toBe("SPAN")
  expect(badge.parentElement!.className).toContain("relative")
  expect(byTestId(badge.parentElement!, "thumbnail"), "ป้ายอยู่ในกรอบรูป").not.toBeNull()
  const groupPrice = byTestId(card, "group-price")!
  expect(groupPrice.textContent).toBe("฿531")
  expect(groupPrice.className).toContain("font-semibold")
  expect(groupPrice.className).toContain("text-foreground")
  expect(groupPrice.className).not.toMatch(/text-(destructive|primary)/)
  expect(byTestId(card, "group-original-price")?.textContent).toBe("฿590")
  expect(byTestId(card, "group-original-price")?.className).toContain("line-through")
  expect(byTestId(card, "group-price-target")?.textContent).toBe("เมื่อครบ 5 คน")
  expect(byTestId(card, "group-price-target")?.className).toContain("basis-full")
  expect(byTestId(card, "price"), "ไม่มีราคาปกติ").toBeNull()
  expect(byTestId(card, "original-price")).toBeNull()
}

function expectNoGroup(card: Element) {
  for (const id of GROUP_IDS) expect(byTestId(card, id), id).toBeNull()
}

describe("AC-593 ProductPreview ทาง server (กฎ 65 d–e)", () => {
  const render = async (props: Record<string, unknown>) => {
    const { default: ProductPreview } = await import("@modules/products/components/product-preview")
    return renderServer(
      await ProductPreview({ product: product("p1") as never, region: { id: "reg_th" } as never, ...props })
    )
  }

  it("มีแคมเปญ + flashReady + ไม่มี flashPrice → ป้าย/ราคากลุ่ม/เป้าหมาย ไม่มี price", async () => {
    const host = await render({ groupCampaigns: [liveCampaign()], flashReady: true })
    expectGroupCard(byTestId(host, "product-wrapper")!)
  })

  it("flashReady = false / ไม่ส่ง flashReady / มี flashPrice → ไม่มี testid กลุ่ม และ markup ราคาเท่าการ์ดเดิม", async () => {
    const base = await render({})
    const flash = cardFlashPrices(flashData(false), BY_PRODUCT, Date.now()).p1
    const flashBase = await render({ flashPrice: flash, flashReady: true })
    for (const [host, ref] of [
      [await render({ groupCampaigns: [liveCampaign()], flashReady: false }), base],
      [await render({ groupCampaigns: [liveCampaign()] }), base],
      [await render({ groupCampaigns: [liveCampaign()], flashReady: true, flashPrice: flash }), flashBase],
    ] as const) {
      expectNoGroup(host)
      expect(host.innerHTML).toBe(ref.innerHTML)
    }
    expect(byTestId(flashBase, "flash-price")).not.toBeNull()
  })

  it("ไม่ส่ง groupCampaigns → HTML เท่าการ์ดเดิม", async () => {
    expect((await render({ flashReady: true })).innerHTML).toBe((await render({})).innerHTML)
  })
})

describe("AC-593 หน้า PaginatedProducts และ SearchPage ของจริง (กฎ 65 f)", () => {
  beforeEach(() => {
    products.value = [product("p1"), product("p2")]
    search.ids = ["p1", "p2"]
    groupCampaigns.value = [liveCampaign()]
    flashState.value = null
    cards.value = null
    listActive.mockClear()
  })

  const pages = {
    PaginatedProducts: async (extra: Record<string, unknown> = {}) => {
      const { default: PaginatedProducts } = await import("@modules/store/templates/paginated-products")
      return renderServer(await PaginatedProducts({ page: 1, countryCode: "th", collectionId: "c", ...extra }))
    },
    SearchPage: async () => {
      const { default: SearchPage } = await import("./app/[countryCode]/(main)/search/page")
      return renderServer(
        await SearchPage({ params: Promise.resolve({ countryCode: "th" }), searchParams: Promise.resolve({ q: "สินค้า" }) })
      )
    },
  }

  for (const [name, renderPage] of Object.entries(pages)) {
    describe(name, () => {
      it("ready = false → ไม่มีป้าย; listActiveGroupBuyCampaigns 1 ครั้ง", async () => {
        flashState.value = { ready: false, prices: {}, sales: {} }
        const host = await renderPage()
        expect(host.querySelectorAll('[data-testid="product-wrapper"]')).toHaveLength(2)
        expect(byTestId(host, "group-price-badge")).toBeNull()
        expect(listActive).toHaveBeenCalledTimes(1)
      })

      it("ready = true ไม่มีแฟลช → P1 มีป้าย, P2 การ์ดเดิม", async () => {
        flashState.value = { ready: true, prices: {}, sales: {} }
        const host = await renderPage()
        expectGroupCard(cardOf(host, "p1"))
        expectNoGroup(cardOf(host, "p2"))
        expect(byTestId(cardOf(host, "p2"), "price")).not.toBeNull()
        expect(listActive).toHaveBeenCalledTimes(1)
      })

      it("P1 มีราคาแฟลช → ไม่มีป้าย มี flash-price", async () => {
        flashState.value = { ready: true, prices: { p1: cardFlashPrices(flashData(false), BY_PRODUCT, Date.now()).p1 }, sales: {} }
        const host = await renderPage()
        expect(byTestId(host, "group-price-badge")).toBeNull()
        expect(byTestId(cardOf(host, "p1"), "flash-price")).not.toBeNull()
      })

      it("สิทธิ์แฟลชหมด (getCardFlashPrices ของจริง) → P1 ป้าย + ฿531 ไม่มี flash-price; P2 ราคาปกติ ไม่มี testid กลุ่ม/flash-*", async () => {
        cards.value = { data: flashData(true), complete: true }
        const host = await renderPage()
        const p1 = cardOf(host, "p1")
        expectGroupCard(p1)
        expect(byTestId(p1, "flash-price")).toBeNull()
        const p2 = cardOf(host, "p2")
        expectNoGroup(p2)
        expect(byTestId(p2, "price")).not.toBeNull()
        expect(p2.querySelector('[data-testid^="flash-"]')).toBeNull()
        expect(listActive).toHaveBeenCalledTimes(1)
      })
    })
  }

  it("PaginatedProducts ที่มี flashCampaignId → ไม่เรียก listActiveGroupBuyCampaigns, ไม่มีป้าย, P1 แฟลชจาง + สิทธิ์หมดแล้ว", async () => {
    cards.value = { data: flashData(true), complete: true }
    const host = await pages.PaginatedProducts({ flashCampaignId: "fs_f", collectionId: undefined, productsIds: ["p1", "p2"] })
    expect(listActive).not.toHaveBeenCalled()
    expect(byTestId(host, "group-price-badge")).toBeNull()
    const p1 = cardOf(host, "p1")
    expect(byTestId(p1, "flash-price")).not.toBeNull()
    expect(byTestId(p1, "flash-campaign-item-quota-full")).not.toBeNull()
  })
})

// GB-N37 (spec 04 กฎข้อ 92, AC-716): ProductPreview บริบทหน้า "ดูทั้งหมด" ของแคมเปญแฟลช (`flashCampaignId`) — ส่วนรูปและส่วนราคาตัดสินลำดับเดียวกัน
// (`flashCampaignId` ก่อนกลุ่ม) และไม่มี `<div>` ครอบรูปเมื่อชิ้นนั้นสิทธิ์ยังไม่หมด
describe("GB-N37 ProductPreview + flashCampaignId (กฎ 92)", () => {
  const render = async (props: Record<string, unknown>) => {
    const { default: ProductPreview } = await import("@modules/products/components/product-preview")
    return renderServer(
      await ProductPreview({ product: product("p1") as never, region: { id: "reg_th" } as never, ...props })
    )
  }

  it("สิทธิ์ยังไม่หมด → รูปเป็นลูกตัวแรกของ product-wrapper ตรงๆ (ไม่มี div ครอบ) + ราคาแฟลชของแคมเปญ", async () => {
    const flash = cardFlashPrices(flashData(false), BY_PRODUCT, Date.now()).p1
    const card = byTestId(await render({ flashCampaignId: "fs_f", flashPrice: flash }), "product-wrapper")!
    expect(card.firstElementChild?.getAttribute("data-testid"), "ไม่มี div ครอบรูป").toBe("thumbnail")
    expect(card.hasAttribute("data-quota-full")).toBe(false)
    expect(byTestId(card, "flash-price")?.className).toContain("text-primary")
  })

  it("สิทธิ์หมด → div opacity-50 ครอบรูป (คงเดิม — กฎ 57i)", async () => {
    const flash = cardFlashPrices(flashData(true), BY_PRODUCT, Date.now()).p1
    const card = byTestId(await render({ flashCampaignId: "fs_f", flashPrice: flash }), "product-wrapper")!
    expect(card.getAttribute("data-quota-full")).toBe("true")
    expect(card.firstElementChild?.className).toBe("opacity-50")
    expect(byTestId(card.firstElementChild!, "thumbnail")).not.toBeNull()
  })

  it("ส่ง groupCampaigns + flashReady มาพร้อม flashCampaignId → ไม่มีป้าย/ราคากลุ่มทั้งส่วนรูปและส่วนราคา (ราคาแฟลชของแคมเปญ)", async () => {
    const flash = cardFlashPrices(flashData(false), BY_PRODUCT, Date.now()).p1
    const host = await render({ flashCampaignId: "fs_f", flashPrice: flash, groupCampaigns: [liveCampaign()], flashReady: true })
    expectNoGroup(host)
    expect(byTestId(host, "flash-price")).not.toBeNull()
    expect(host.innerHTML).toBe((await render({ flashCampaignId: "fs_f", flashPrice: flash })).innerHTML)
  })
})
