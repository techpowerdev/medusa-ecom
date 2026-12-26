// @vitest-environment jsdom
import { act, type ReactElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { FLASH_ITEM_QUOTA_FULL_TEXT, countdownLabel } from "@lib/util/flash-sale"
import type { GroupBuyMembership } from "@lib/util/group-buy-orders"
import type { ActiveGroupBuyCampaign, PublicPoolGroup } from "@lib/util/home-campaigns"

// GB-N23 (spec 04 กฎ 77, AC-619): หน้า `/<cc>/group-buy/<campaign_id>` ของจริง — mock เฉพาะชั้นข้อมูล
const { data } = vi.hoisted(() => ({
  data: {
    campaign: null as unknown,
    memberships: null as unknown,
    membershipCalls: 0,
    customer: null as unknown,
    products: [] as unknown[] | Error,
    calls: [] as unknown[][],
  },
}))

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: vi.fn() } } }))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND")
  },
  useRouter: () => ({ push: vi.fn() }),
  // GB-N33: CreateTeamButton ใช้ path ของหน้าเป็น return_to
  usePathname: () => "/th/group-buy/gbc_1",
  useParams: () => ({ countryCode: "th" }),
}))
vi.mock("@lib/data/group-buy", () => ({
  retrieveActiveGroupBuyCampaign: async (...args: unknown[]) => {
    data.calls.push(args)
    return data.campaign
  },
  listGroupBuyMemberships: async () => {
    data.membershipCalls++
    return data.memberships
  },
  createGroupBuyTeam: vi.fn(),
}))
vi.mock("@lib/data/customer", () => ({ retrieveCustomer: async () => data.customer }))
vi.mock("@lib/data/products", () => ({
  listProducts: async () => {
    if (data.products instanceof Error) throw data.products
    return { response: { products: data.products, count: data.products.length } }
  },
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
const campaign = (pools: PublicPoolGroup[], over: Partial<ActiveGroupBuyCampaign> = {}): ActiveGroupBuyCampaign => ({
  id: "gbc_1",
  name: "แคมเปญกลุ่ม",
  starts_at: null,
  ends_at: at(48),
  target_type: "units",
  target_value: 5,
  group_mode: "pool",
  max_people_per_group: 2,
  max_units_per_person: null,
  team_duration_hours: null,
  pay_within_hours: 24,
  discount: { type: "percentage", value: 10, currency_code: null },
  product_id: "prod_1",
  sold_out: false,
  pool_groups: pools,
  ...over,
})
const product = {
  id: "prod_1",
  handle: "shirt",
  title: "เสื้อ",
  thumbnail: null,
  images: [],
  variants: [
    { id: "var_1", calculated_price: { calculated_amount: 500, original_amount: 500, currency_code: "thb", calculated_price: { price_list_type: null } } },
  ],
}
const membership = (groupId: string, status = "joined", campaignId = "gbc_1"): GroupBuyMembership => ({
  id: `mem_${groupId}`,
  status,
  units: 1,
  joined_at: at(-1),
  order_id: "order_1",
  group: { id: groupId, status: "open", ends_at: at(10), pay_deadline_at: null, join_token: `tok_${groupId}` },
  campaign: { id: campaignId, name: "แคมเปญกลุ่ม" },
  order: null,
})

const A = pool("a", { progress_units: 2, progress_people: 1, ends_at: at(5) })
const B = pool("b", { progress_units: 0, ends_at: at(20) })
const FULL = pool("full", { progress_units: 3, progress_people: 2, ends_at: at(1) })

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  data.campaign = campaign([B, FULL, A])
  data.memberships = null
  data.membershipCalls = 0
  // login เป็นค่าเริ่มต้นของเคสเดิม (อ่าน membership); GB-N34 ทดสอบกรณีไม่ login แยก
  data.customer = { id: "cus_1" }
  data.products = [product]
  data.calls = []
  vi.spyOn(Date, "now").mockReturnValue(NOW)
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.restoreAllMocks()
})

const show = async () => {
  const { default: Page } = await import("@/app/[countryCode]/(main)/group-buy/[campaignId]/page")
  const el = (await Page({ params: Promise.resolve({ countryCode: "th", campaignId: "gbc_1" }) })) as ReactElement
  await act(async () => root.render(el))
}
const q = (sel: string) => Array.from(container.querySelectorAll(sel))
const rows = () => q('[data-testid="group-list-item"]')
const inRow = (row: Element, testid: string) => row.querySelector(`[data-testid="${testid}"]`)

describe("GB-N23 หน้ารายการกลุ่ม (AC-619)", () => {
  it("อ่านแคมเปญตาม id; เรียงตาม rankPools; countdown ของแต่ละกลุ่มตรง ends_at ของตัวเอง; ลิงก์ join ไป /g/", async () => {
    await show()
    expect(data.calls).toEqual([["gbc_1"]])
    expect(q('[data-testid="group-list-page"]')).toHaveLength(1)
    expect(rows().map((r) => r.getAttribute("data-join-state"))).toEqual(["joinable", "joinable", "full"])
    const [first, second, third] = rows()
    expect(inRow(first, "group-list-item-countdown")?.textContent).toContain(countdownLabel(A.ends_at, NOW))
    expect(inRow(second, "group-list-item-countdown")?.textContent).toContain(countdownLabel(B.ends_at, NOW))
    expect(countdownLabel(A.ends_at, NOW)).not.toBe(countdownLabel(B.ends_at, NOW))
    expect(inRow(first, "group-list-item-progress")?.textContent).toMatch(/2 \/ 5/)
    expect(inRow(first, "group-list-item-join")?.getAttribute("href")).toBe("/th/g/tok_a")
    expect(inRow(third, "group-list-item-join")).toBeNull()
    expect(inRow(third, "group-list-item-state")?.textContent).toBe("กลุ่มนี้เต็มแล้ว")
    expect(q('[data-testid="group-list-empty"]')).toHaveLength(0)
    expect(q('[data-testid="group-list-sold-out"]')).toHaveLength(0)
    // ชื่อกลุ่มที่ไม่มี name = "กลุ่มที่ <ลำดับ>"
    expect(inRow(second, "group-list-item-name")?.textContent).toBe("กลุ่มที่ 2")
  })

  it("sold_out → group-list-sold-out (constant) ไม่มีลิงก์ join/ปุ่มสร้างทีม แต่ยังเห็นความคืบหน้า", async () => {
    data.campaign = campaign([A, B], { sold_out: true, group_mode: "both", team_duration_hours: 24 })
    await show()
    expect(q('[data-testid="group-list-sold-out"]').map((e) => e.textContent)).toEqual([FLASH_ITEM_QUOTA_FULL_TEXT])
    expect(q('[data-testid="group-list-item-join"]')).toHaveLength(0)
    expect(q('[data-testid="group-create-team-button"]')).toHaveLength(0)
    expect(q('[data-testid="group-list-item-progress"]')).toHaveLength(2)

    // GB-N37 (spec 04 กฎ 92 — ยืนยันกฎ 77c): sold_out แสดงแค่ group-list-sold-out ไม่มี group-list-empty ซ้อน (โหมด pool ที่ไม่มีปุ่มสร้างทีมมาบัง)
    data.campaign = campaign([A, B], { sold_out: true })
    await show()
    expect(q('[data-testid="group-list-sold-out"]')).toHaveLength(1)
    expect(q('[data-testid="group-list-empty"]')).toHaveLength(0)
  })

  it("ไม่มี joinable (pool) → group-list-empty; team/both → ปุ่มสร้างทีมแทน empty", async () => {
    data.campaign = campaign([FULL])
    await show()
    expect(q('[data-testid="group-list-empty"]')).toHaveLength(1)
    expect(q('[data-testid="group-create-team-button"]')).toHaveLength(0)

    data.campaign = campaign([], { group_mode: "both", team_duration_hours: 24 })
    await show()
    expect(q('[data-testid="group-list-empty"]')).toHaveLength(0)
    expect(q('[data-testid="group-create-team-button"]')).toHaveLength(1)
  })

  it("membership ในกลุ่ม X → แถว X mine มีลิงก์ แถวอื่น other_group ไม่มีลิงก์ + group-list-in-other-group; ไม่มีปุ่มสร้างทีม", async () => {
    data.campaign = campaign([A, B], { group_mode: "both", team_duration_hours: 24 })
    data.memberships = { memberships: [membership("x", "cancelled"), membership("b"), membership("y", "joined", "gbc_other")], count: 3 }
    await show()
    const byState = Object.fromEntries(rows().map((r) => [r.getAttribute("data-join-state"), r]))
    expect(Object.keys(byState).sort()).toEqual(["mine", "other_group"])
    expect(inRow(byState.mine, "group-list-item-join")?.getAttribute("href")).toBe("/th/g/tok_b")
    expect(inRow(byState.other_group, "group-list-item-join")).toBeNull()
    expect(inRow(byState.other_group, "group-list-item-state")?.textContent).toBe("คุณอยู่ในกลุ่มอื่นของแคมเปญนี้แล้ว")
    const banner = q('[data-testid="group-list-in-other-group"]')
    expect(banner).toHaveLength(1)
    expect(banner[0].querySelector("a")?.getAttribute("href")).toBe("/th/g/tok_b")
    expect(q('[data-testid="group-create-team-button"]')).toHaveLength(0)
  })

  it("membership อ่านไม่ได้ (null) → ไม่ซ่อนอะไร; membership cancelled อย่างเดียวไม่นับ", async () => {
    data.memberships = { memberships: [membership("a", "cancelled")], count: 1 }
    await show()
    expect(rows().map((r) => r.getAttribute("data-join-state"))).toEqual(["joinable", "joinable", "full"])
    expect(q('[data-testid="group-list-in-other-group"]')).toHaveLength(0)
  })

  // GB-N34 (spec 04 กฎ 84, AC-679): ไม่ login → ไม่เรียก GB-8 (เดิมได้ 401 ทุกครั้ง) แบบหน้า `/g/` (GB-N26)
  it("GB-N34: ไม่ login → ไม่เรียก listGroupBuyMemberships และไม่ซ่อนอะไร; login → เรียก 1 ครั้ง; retrieveCustomer ล้ม → ถือว่าไม่ login", async () => {
    data.customer = null
    data.memberships = { memberships: [membership("b")], count: 1 }
    await show()
    expect(data.membershipCalls).toBe(0)
    expect(rows().map((r) => r.getAttribute("data-join-state"))).toEqual(["joinable", "joinable", "full"])

    data.customer = { id: "cus_1" }
    await show()
    expect(data.membershipCalls).toBe(1)
    expect(rows().map((r) => r.getAttribute("data-join-state"))).toContain("mine")

    // GB-N40 (กฎ 93f, AC-728): reset ตัวนับก่อนเคส reject — assert 0 ของเคสนี้เอง ไม่พึ่งค่าค้างจากเคส login
    data.membershipCalls = 0
    data.customer = Promise.reject(new Error("500"))
    ;(data.customer as Promise<unknown>).catch(() => undefined)
    await show()
    expect(data.membershipCalls).toBe(0)
    expect(rows().map((r) => r.getAttribute("data-join-state"))).toEqual(["joinable", "joinable", "full"])
  })

  it("ไม่พบแคมเปญ → notFound", async () => {
    data.campaign = null
    await expect(show()).rejects.toThrow("NEXT_NOT_FOUND")
  })

  it("สินค้าไม่ขายใน region / โหลดล้ม → ข้อความตามกฎ 80e ไม่มีลิงก์ join/ปุ่มสร้างทีม", async () => {
    data.campaign = campaign([A], { group_mode: "both", team_duration_hours: 24 })
    data.products = []
    await show()
    expect(q('[data-testid="group-product-unavailable"]')).toHaveLength(1)
    expect(q('[data-testid="group-list-item-join"]')).toHaveLength(0)
    expect(q('[data-testid="group-create-team-button"]')).toHaveLength(0)

    data.products = new Error("500")
    await show()
    expect(q('[data-testid="group-product-load-error"]')).toHaveLength(1)
    expect(q('[data-testid="group-product-unavailable"]')).toHaveLength(0)
    expect(q('[data-testid="group-list-item-join"]')).toHaveLength(0)
  })
})
