// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { FLASH_ITEM_QUOTA_FULL_TEXT } from "@lib/util/flash-sale"
import type { ActiveGroupBuyCampaign, PublicPoolGroup } from "@lib/util/home-campaigns"

// GB-N24 (spec 04 กฎ 78, AC-621): การ์ด `group-campaign-card` ของจริง — pool ใกล้ครบที่เข้าร่วมได้, "ดูอีก N กลุ่ม", สิทธิ์หมดจาง,
// pool ไม่มีกลุ่มรับ; สินค้าไม่มีในหน้าแรก (product null) → ไม่มีการ์ด (ตรวจผ่าน `HomeCampaigns` ใน gb-n14 (4))
vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: vi.fn() } } }))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))
// GB-N33: CreateTeamButton ใช้ path ของหน้าเป็น return_to (usePathname)
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th",
}))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const NOW = Date.parse("2026-12-26T00:00:00Z")
const at = (hours: number) => new Date(NOW + hours * 3600_000).toISOString()

const pool = (id: string, over: Partial<PublicPoolGroup> = {}): PublicPoolGroup => ({
  id,
  name: null,
  join_token: `tok_${id}`,
  status: "open",
  starts_at: null,
  ends_at: at(10),
  progress_orders: 0,
  progress_units: 0,
  progress_people: 0,
  ...over,
})

const campaign = (over: Partial<ActiveGroupBuyCampaign> = {}): ActiveGroupBuyCampaign => ({
  id: "gbc_1",
  name: "แคมเปญ G1",
  starts_at: null,
  ends_at: at(24),
  target_type: "units",
  target_value: 3,
  group_mode: "pool",
  max_people_per_group: 2,
  max_units_per_person: null,
  team_duration_hours: null,
  pay_within_hours: 24,
  discount: { type: "percentage", value: 10, currency_code: null },
  product_id: "prod_1",
  sold_out: false,
  pool_groups: [],
  ...over,
})

const product = {
  id: "prod_1",
  handle: "h-1",
  title: "สินค้า 1",
  thumbnail: "https://example.com/a.png",
  images: [],
  variants: [
    {
      id: "var_1",
      calculated_price: {
        calculated_amount: 1000,
        original_amount: 1000,
        currency_code: "thb",
        calculated_price: { price_list_type: null },
      },
    },
  ],
}

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const show = async (c: ActiveGroupBuyCampaign) => {
  const { default: GroupCampaignCard } = await import("@modules/home/components/campaigns/group-campaign-card")
  await act(async () => {
    root.render(<GroupCampaignCard campaign={c} product={product as never} countryCode="th" now={NOW} />)
  })
  return container.querySelector('[data-testid="group-campaign-card"]') as HTMLElement
}
const tid = (el: Element, id: string) => el.querySelector(`[data-testid="${id}"]`) as HTMLElement | null

describe("GB-N24 การ์ดกลุ่มหน้าแรก (AC-621)", () => {
  it("featured = pool ใกล้ครบที่เข้าร่วมได้ (ข้ามเต็ม/ครบเป้า) + ดูอีก N กลุ่ม ไปหน้ารายการ", async () => {
    const card = await show(
      campaign({
        pool_groups: [
          pool("a", { progress_units: 1, progress_people: 1 }),
          pool("full", { progress_units: 2, progress_people: 2 }), // เต็ม max_people_per_group 2
          pool("reached", { progress_units: 3, progress_people: 1 }), // ครบเป้า 3 ชิ้น
          pool("b", { progress_units: 2, progress_people: 1 }),
          pool("c"),
        ],
      })
    )
    expect(tid(card, "group-pool-link")?.getAttribute("href")).toBe("/th/g/tok_b")
    expect(tid(card, "group-campaign-progress")?.textContent).toContain("2 / 3")
    const more = tid(card, "group-campaign-more-pools")
    expect(more?.textContent).toBe("ดูอีก 2 กลุ่มที่เปิดอยู่")
    expect(more?.getAttribute("href")).toBe("/th/group-buy/gbc_1")
    expect(tid(card, "group-campaign-link")?.getAttribute("href")).toBe("/th/group-buy/gbc_1")
    expect(tid(card, "group-campaign-link")?.textContent).toBe("แคมเปญ G1")
    expect(tid(card, "group-campaign-no-pool")).toBeNull()
    expect(tid(card, "group-campaign-quota-full")).toBeNull()
    expect(card.getAttribute("data-quota-full")).toBeNull()
    expect(tid(card, "group-campaign-price")?.querySelector("s")).not.toBeNull()
    expect(tid(card, "group-campaign-countdown")).not.toBeNull()
  })

  it("joinable กลุ่มเดียว → ไม่มีลิงก์ดูอีก N กลุ่ม", async () => {
    const card = await show(campaign({ pool_groups: [pool("a"), pool("full", { progress_people: 2 })] }))
    expect(tid(card, "group-pool-link")?.getAttribute("href")).toBe("/th/g/tok_a")
    expect(tid(card, "group-campaign-more-pools")).toBeNull()
    expect(tid(card, "group-campaign-link")).not.toBeNull()
  })

  it("sold_out → จาง + สิทธิ์หมดแล้ว ไม่มีลิงก์ join/สร้างทีม/ดูอีก แต่ชื่อแคมเปญยังเป็นลิงก์", async () => {
    const card = await show(
      campaign({ sold_out: true, group_mode: "both", team_duration_hours: 24, pool_groups: [pool("a"), pool("b")] })
    )
    expect(card.getAttribute("data-quota-full")).toBe("true")
    const note = tid(card, "group-campaign-quota-full")!
    expect(note.textContent).toBe(FLASH_ITEM_QUOTA_FULL_TEXT)
    expect(note.className).toContain("text-foreground")
    for (const id of ["group-pool-link", "group-campaign-more-pools", "group-create-team-button", "group-campaign-no-pool"]) {
      expect(tid(card, id), id).toBeNull()
    }
    expect(tid(card, "group-campaign-thumbnail")!.className).toContain("opacity-50")
    // ข้อความใช้สี muted ห้าม opacity บนข้อความ
    const texts = Array.from(card.querySelectorAll("*")).filter((el) => el.closest('[data-testid="group-campaign-thumbnail"]') === null)
    for (const el of texts) expect(el.getAttribute("class") ?? "", el.outerHTML).not.toMatch(/(^|\s)opacity-/)
    for (const id of ["group-campaign-link", "product-title"]) {
      expect(tid(card, id)!.className, id).toContain("text-muted-foreground")
    }
    expect(tid(card, "group-campaign-price")!.innerHTML).not.toContain("text-primary")
    expect(tid(card, "group-campaign-discount")!.className).toContain("text-muted-foreground")
    const link = tid(card, "group-campaign-link")!
    expect(link.getAttribute("href")).toBe("/th/group-buy/gbc_1")
    expect(link.hasAttribute("disabled")).toBe(false)
    expect(link.getAttribute("aria-disabled")).toBeNull()
    expect(link.getAttribute("tabindex")).toBeNull()
    expect(link.className).not.toContain("pointer-events-none")
    expect(tid(card, "group-campaign-countdown")).not.toBeNull()
  })

  it("แคมเปญ pool ไม่มีกลุ่มที่รับสมาชิกใหม่ → group-campaign-no-pool", async () => {
    for (const pools of [[], [pool("full", { progress_people: 2 })], [pool("reached", { progress_units: 3 })]]) {
      const card = await show(campaign({ pool_groups: pools }))
      expect(tid(card, "group-campaign-no-pool")?.textContent).toBe("ยังไม่มีกลุ่มที่รับสมาชิกใหม่")
      expect(tid(card, "group-pool-link")).toBeNull()
      expect(tid(card, "group-campaign-link")).not.toBeNull()
    }
  })

  it("แคมเปญ both ไม่มีกลุ่มเปิด → ปุ่มสร้างทีม ไม่มีข้อความไม่มีกลุ่ม", async () => {
    const card = await show(campaign({ group_mode: "both", team_duration_hours: 24 }))
    expect(tid(card, "group-create-team-button")).not.toBeNull()
    expect(tid(card, "group-campaign-no-pool")).toBeNull()
  })
})
