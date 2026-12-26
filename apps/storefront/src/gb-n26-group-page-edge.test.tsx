// @vitest-environment jsdom
import { act, type ReactElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { GroupBuyMembership } from "@lib/util/group-buy-orders"
import { GROUP_JOIN_STATE_LABEL } from "@lib/util/group-list"
import { GROUP_CAMPAIGN_ENDED_LABEL, type PublicGroupBuyGroupView } from "@lib/util/group-page"

// GB-N26 (spec 04 กฎ 80, AC-626/628): หน้า `/<cc>/g/<token>` ของจริง — mock เฉพาะชั้นข้อมูล (product ผ่าน data function จริง)
const { data } = vi.hoisted(() => ({
  data: {
    view: null as unknown,
    customer: null as unknown,
    memberships: null as unknown,
    membershipCalls: 0,
    customerCalls: 0,
    products: [] as unknown[] | Error,
  },
}))

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: vi.fn() } } }))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND")
  },
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th/g/tok_g",
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("@lib/data/group-buy", () => ({
  retrievePublicGroup: async () => data.view,
  retrieveActiveGroupBuyCampaign: async () => null,
  listGroupBuyMemberships: async () => {
    data.membershipCalls++
    return data.memberships
  },
  createGroupBuyTeam: vi.fn(),
}))
vi.mock("@lib/data/group-join", () => ({ joinGroupBuy: vi.fn(), prepareGroupCart: vi.fn() }))
vi.mock("@lib/data/cart", () => ({ setShippingMethod: vi.fn() }))
vi.mock("@lib/data/customer", () => ({
  retrieveCustomer: async () => {
    data.customerCalls++
    return data.customer
  },
}))
vi.mock("@lib/util/site", () => ({ getSiteOrigin: async () => "http://shop.test" }))
vi.mock("@lib/data/products", () => ({
  listProducts: async () => {
    if (data.products instanceof Error) throw data.products
    return { response: { products: data.products, count: data.products.length } }
  },
}))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const NOW = Date.parse("2026-12-26T00:00:00Z")
const at = (hours: number) => new Date(NOW + hours * 3600_000).toISOString()

type Group = PublicGroupBuyGroupView["group"]
type Campaign = PublicGroupBuyGroupView["campaign"]
const view = (group: Partial<Group> = {}, campaign: Partial<Campaign> = {}): PublicGroupBuyGroupView => ({
  group: {
    id: "g",
    name: null,
    join_token: "tok_g",
    status: "open",
    kind: "pool",
    starts_at: null,
    ends_at: at(10),
    progress_orders: 0,
    progress_units: 1,
    progress_people: 1,
    closed_early: false,
    ...group,
  },
  campaign: {
    id: "gbc_1",
    name: "แคมเปญกลุ่ม",
    starts_at: null,
    ends_at: at(48),
    target_type: "units",
    target_value: 5,
    group_mode: "pool",
    max_people_per_group: 3,
    max_units_per_person: null,
    team_duration_hours: null,
    pay_within_hours: 24,
    discount: { type: "percentage", value: 10, currency_code: null },
    product_id: "prod_1",
    sold_out: false,
    ...campaign,
  },
})
const product = {
  id: "prod_1",
  handle: "shirt",
  title: "เสื้อ",
  thumbnail: null,
  images: [],
  options: [],
  variants: [
    { id: "var_1", options: [], calculated_price: { calculated_amount: 500, original_amount: 500, currency_code: "thb", calculated_price: { price_list_type: null } } },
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

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  data.view = view()
  data.customer = null
  data.memberships = null
  data.membershipCalls = 0
  data.customerCalls = 0
  data.products = [product]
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
  const { default: Page } = await import("@/app/[countryCode]/(main)/g/[token]/page")
  const el = (await Page({ params: Promise.resolve({ countryCode: "th", token: "tok_g" }) })) as ReactElement
  await act(async () => root.render(el))
}
const one = (testid: string) => container.querySelector(`[data-testid="${testid}"]`)
const OTHER_HREF = "/th/group-buy/gbc_1"
const signedIn = (memberships: GroupBuyMembership[]) => {
  data.customer = { id: "cus_1", addresses: [] }
  data.memberships = { memberships, count: memberships.length }
}

describe("GB-N26 หน้ากลุ่ม /g/ กรณีขอบ (AC-626)", () => {
  it("กลุ่มปกติ (joinable) → ฟอร์ม join, ไม่มี group-join-unavailable/ลิงก์กลุ่มอื่น; ไม่ login → ไม่อ่าน membership", async () => {
    await show()
    expect(one("group-join-button")).not.toBeNull()
    expect(one("group-join-unavailable")).toBeNull()
    expect(one("group-other-groups-link")).toBeNull()
    expect(one("group-status")?.getAttribute("data-closed-early")).toBeNull()
    expect(data.membershipCalls).toBe(0)
  })

  it("closed_early → ข้อความร้านปิดก่อน + data-closed-early, data-status คงเดิม, ลิงก์ไปหน้ารายการเมื่อแคมเปญยัง live", async () => {
    data.view = view({ status: "failed", closed_early: true })
    await show()
    const status = one("group-status")
    expect(status?.textContent).toBe("ร้านปิดกลุ่มนี้ก่อนกำหนด")
    expect(status?.getAttribute("data-closed-early")).toBe("true")
    expect(status?.getAttribute("data-status")).toBe("failed")
    expect(one("group-join-button")).toBeNull()
    expect(one("group-other-groups-link")?.getAttribute("href")).toBe(OTHER_HREF)
  })

  it("failed ที่ไม่ใช่ร้านปิดก่อน → ข้อความเดิม ไม่มี data-closed-early", async () => {
    data.view = view({ status: "failed", closed_early: false })
    await show()
    expect(one("group-status")?.textContent).toBe("กลุ่มไม่ครบเป้าหมาย")
    expect(one("group-status")?.getAttribute("data-closed-early")).toBeNull()
  })

  it.each([
    ["sold_out", () => (data.view = view({}, { sold_out: true }))],
    ["full", () => (data.view = view({ progress_people: 3 }))],
    ["target_reached", () => (data.view = view({ progress_units: 5 }))],
    ["other_group", () => signedIn([membership("x", "cancelled"), membership("other"), membership("y", "joined", "gbc_2")])],
  ] as const)("%s → group-join-unavailable[data-reason] ข้อความตามกฎ 76c ไม่มีปุ่ม join + ลิงก์กลุ่มอื่น", async (reason, arrange) => {
    arrange()
    await show()
    const box = one("group-join-unavailable")
    expect(box?.getAttribute("data-reason")).toBe(reason)
    expect(box?.textContent).toContain(GROUP_JOIN_STATE_LABEL[reason])
    expect(one("group-join-button")).toBeNull()
    expect(one("group-join")).toBeNull()
    expect(one("group-other-groups-link")?.getAttribute("href")).toBe(OTHER_HREF)
    // สถานะ/ความคืบหน้า/นับถอยหลังยังแสดงปกติ
    expect(one("group-progress")).not.toBeNull()
    expect(one("group-countdown")).not.toBeNull()
  })

  it("สมาชิกของกลุ่มนี้ (mine) + กลุ่มเต็ม → ยังมีฟอร์ม join; mine + sold_out/target_reached → เข้าร่วมไม่ได้", async () => {
    signedIn([membership("g")])
    data.view = view({ progress_people: 3 })
    await show()
    expect(one("group-join-button")).not.toBeNull()
    expect(one("group-join-unavailable")).toBeNull()

    data.view = view({ progress_people: 3 }, { sold_out: true })
    await show()
    expect(one("group-join-unavailable")?.getAttribute("data-reason")).toBe("sold_out")

    data.view = view({ progress_units: 5 })
    await show()
    expect(one("group-join-unavailable")?.getAttribute("data-reason")).toBe("target_reached")
  })

  it("แคมเปญจบแล้ว (ends_at ≤ now) → ไม่มี group-other-groups-link ทั้ง failed/succeeded/หมดเวลา", async () => {
    for (const group of [
      { status: "failed", closed_early: true },
      { status: "succeeded" },
      { status: "open", ends_at: at(-1) },
    ] as Partial<Group>[]) {
      data.view = view(group, { ends_at: at(0) })
      await show()
      expect(one("group-page")).not.toBeNull()
      expect(one("group-other-groups-link")).toBeNull()
    }
  })

  it("กลุ่มหมดเวลา/ไม่ open ของแคมเปญที่ยัง live → มีลิงก์กลุ่มอื่น; แคมเปญยังไม่เริ่ม → ไม่มี", async () => {
    data.view = view({ status: "open", ends_at: at(-1) })
    await show()
    expect(one("group-other-groups-link")?.getAttribute("href")).toBe(OTHER_HREF)

    data.view = view({ status: "succeeded" })
    await show()
    expect(one("group-other-groups-link")?.getAttribute("href")).toBe(OTHER_HREF)

    data.view = view({ status: "failed" }, { starts_at: at(1) })
    await show()
    expect(one("group-other-groups-link")).toBeNull()
  })
})

// GB-N27 (spec 04 กฎ 81, AC-673): admin ตั้ง ended ก่อน ends_at — backend ส่ง campaign.live = false (กลุ่มยัง open)
// GB-N39 (กฎ 89): ข้อความสิ้นสุดย้ายจาก group-join-unavailable[campaign_ended] เป็น group-campaign-ended (หน้าสิ้นสุด — ดู describe GB-N39)
describe("GB-N27 แคมเปญที่ admin ปิดก่อน ends_at (AC-673)", () => {
  it("live false + กลุ่ม open ยังไม่หมดเวลา → group-campaign-ended ข้อความไทย ไม่มีฟอร์ม join/ลิงก์กลุ่มอื่น", async () => {
    data.view = view({}, { live: false })
    await show()
    const box = one("group-campaign-ended")
    expect(box?.textContent).toBe(GROUP_CAMPAIGN_ENDED_LABEL)
    expect(box?.textContent).toMatch(/[\u0E00-\u0E7F]/)
    expect(one("group-join-button")).toBeNull()
    expect(one("group-join")).toBeNull()
    expect(one("group-other-groups-link")).toBeNull()
    expect(one("group-progress")).toBeNull()
  })

  it("live false ชนะสถานะอื่น (sold_out/full/mine) และกลุ่มที่ไม่ open → ไม่มีลิงก์กลุ่มอื่น", async () => {
    signedIn([membership("g")])
    data.view = view({ progress_people: 3 }, { live: false, sold_out: true })
    await show()
    expect(one("group-campaign-ended")).not.toBeNull()
    expect(one("group-join-unavailable")).toBeNull()
    expect(one("group-join-button")).toBeNull()

    data.view = view({ status: "failed", closed_early: true }, { live: false })
    await show()
    expect(one("group-other-groups-link")).toBeNull()
    expect(one("group-join-unavailable")).toBeNull()
  })

  it("live true หรือไม่มี live (backend เก่า) → ตัดสินจากวันที่ตามเดิม", async () => {
    data.view = view({}, { live: true })
    await show()
    expect(one("group-join-button")).not.toBeNull()
    expect(one("group-join-unavailable")).toBeNull()

    data.view = view({ status: "succeeded" }, { live: true })
    await show()
    expect(one("group-other-groups-link")?.getAttribute("href")).toBe(OTHER_HREF)
  })

  it("แคมเปญยังไม่เริ่ม (live false เพราะ starts_at > now) → แสดงเวลาเริ่มตามเดิม ไม่ขึ้นว่าแคมเปญสิ้นสุด", async () => {
    data.view = view({}, { live: false, starts_at: at(1) })
    await show()
    expect(one("group-starts-at")).not.toBeNull()
    expect(one("group-join-unavailable")).toBeNull()
  })
})

// GB-N28 (spec 04 กฎ 82, AC-675): ลิงก์แชร์เฉพาะเมื่อคนอื่นยังเข้าร่วมกลุ่มนี้ได้
describe("GB-N28 ซ่อนลิงก์แชร์เมื่อกลุ่มเข้าร่วมไม่ได้ (AC-675)", () => {
  it.each([
    ["sold_out", () => (data.view = view({}, { sold_out: true }))],
    ["full", () => (data.view = view({ progress_people: 3 }))],
    ["target_reached", () => (data.view = view({ progress_units: 5 }))],
    ["campaign_ended", () => (data.view = view({}, { live: false }))],
    ["สินค้าไม่ขายใน region", () => (data.products = [])],
    ["สมาชิกของกลุ่มที่เต็มแล้ว", () => {
      signedIn([membership("g")])
      data.view = view({ progress_people: 3 })
    }],
  ] as const)("%s → ไม่มี group-share-link/group-share-copy", async (_case, arrange) => {
    arrange()
    await show()
    expect(one("group-share-link")).toBeNull()
    expect(one("group-share-copy")).toBeNull()
  })

  it.each([
    ["กลุ่มปกติ", () => {}],
    ["ผู้ดูอยู่กลุ่มอื่น (เพื่อนยังเข้าร่วมได้)", () => signedIn([membership("other")])],
    ["สมาชิกของกลุ่มที่ยังรับคน", () => signedIn([membership("g")])],
    ["โหลดสินค้าล้ม (ชั่วคราว)", () => {
      data.products = new Error("500")
    }],
    ["แคมเปญยังไม่เริ่ม", () => {
      data.view = view({}, { starts_at: at(1), live: false })
    }],
  ] as [string, () => void][])("%s → มี group-share-link", async (_case, arrange) => {
    arrange()
    await show()
    expect(one("group-share-link")?.getAttribute("href")).toBe("http://shop.test/th/g/tok_g")
  })
})

describe("GB-N26 สินค้าไม่ขายใน region / โหลดล้ม (AC-628)", () => {
  it("listProducts สำเร็จแต่ว่าง → group-product-unavailable ไม่มีฟอร์ม join", async () => {
    data.products = []
    await show()
    expect(one("group-product-unavailable")?.textContent).toBe("สินค้านี้ยังไม่เปิดขายในประเทศที่คุณเลือก")
    expect(one("group-product-load-error")).toBeNull()
    expect(one("group-product")).toBeNull()
    expect(one("group-join")).toBeNull()
  })

  it("listProducts reject → group-product-load-error ไม่มีฟอร์ม join", async () => {
    data.products = new Error("500")
    await show()
    expect(one("group-product-load-error")?.textContent).toBe("โหลดข้อมูลสินค้าไม่สำเร็จ กรุณาลองใหม่")
    expect(one("group-product-unavailable")).toBeNull()
    expect(one("group-join")).toBeNull()
  })

  it("data function ร่วม: { product } / { product: null } / { error: true }", async () => {
    const { retrieveGroupProduct } = await import("@lib/data/group-product")
    expect(await retrieveGroupProduct("th", "prod_1")).toEqual({ product })
    data.products = []
    expect(await retrieveGroupProduct("th", "prod_1")).toEqual({ product: null })
    expect(await retrieveGroupProduct("th", null)).toEqual({ product: null })
    data.products = new Error("500")
    expect(await retrieveGroupProduct("th", "prod_1")).toEqual({ error: true })
  })
})

// GB-N39 (spec 04 กฎ 89, AC-693): แคมเปญไม่ live แล้ว (admin ปิด/หมดเวลา) → หน้าแสดงแค่สินค้า + "แคมเปญนี้สิ้นสุดแล้ว" + ลิงก์หน้าสินค้า
// sold_out ที่ยัง live คงพฤติกรรมเดิม (นับถอยหลัง + สิทธิ์หมดแล้ว); ยังไม่เริ่มคงกฎ 49
describe("GB-N39 หน้า /g/ ของแคมเปญที่สิ้นสุดแล้ว (AC-693)", () => {
  const GONE = [
    // GB-N41 (กฎ 94, AC-736): หน้าสิ้นสุดไม่มีป้ายชนิดกลุ่ม
    "group-kind",
    "group-discount",
    "group-status",
    "group-progress",
    "group-member-count",
    "group-countdown",
    "group-starts-at",
    "group-join",
    "group-join-button",
    "group-join-unavailable",
    "group-other-groups-link",
    "group-share-link",
    "group-share-copy",
  ]
  const expectEnded = () => {
    const ended = one("group-campaign-ended")
    expect(ended?.textContent).toBe(GROUP_CAMPAIGN_ENDED_LABEL)
    expect(ended?.textContent).toMatch(/[\u0E00-\u0E7F]/)
    expect(one("group-page")).not.toBeNull()
    for (const testid of GONE) expect(one(testid), testid).toBeNull()
  }

  it.each([
    ["admin ปิดก่อน ends_at (live false) กลุ่ม open", () => (data.view = view({}, { live: false }))],
    ["หมดเวลา (ends_at ≤ now) กลุ่ม open ที่ job ยังไม่ตัดสิน", () => (data.view = view({ ends_at: at(-1) }, { ends_at: at(0) }))],
    ["หมดเวลา กลุ่ม succeeded", () => (data.view = view({ status: "succeeded" }, { ends_at: at(-1), live: false }))],
    ["หมดเวลา กลุ่ม failed (ร้านปิดก่อน)", () => (data.view = view({ status: "failed", closed_early: true }, { live: false }))],
    ["ชนะ sold_out + กลุ่มเต็ม + สมาชิกของกลุ่ม", () => {
      signedIn([membership("g")])
      data.view = view({ progress_people: 3 }, { live: false, sold_out: true })
    }],
  ] as [string, () => void][])("%s → สินค้า + สิ้นสุดแล้ว + ลิงก์หน้าสินค้า เท่านั้น", async (_case, arrange) => {
    arrange()
    await show()
    expectEnded()
    expect(one("group-product")?.getAttribute("href")).toBe("/th/products/shirt")
    const link = one("group-ended-product-link")
    expect(link?.getAttribute("href")).toBe("/th/products/shirt")
    expect(link?.textContent).toMatch(/[\u0E00-\u0E7F]/)
  })

  it("สินค้าไม่ขายใน region / โหลดล้ม → ข้อความของกฎ 80e + สิ้นสุดแล้ว ไม่มีลิงก์หน้าสินค้า", async () => {
    data.view = view({}, { live: false })
    data.products = []
    await show()
    expectEnded()
    expect(one("group-product-unavailable")).not.toBeNull()
    expect(one("group-ended-product-link")).toBeNull()

    data.products = new Error("500")
    await show()
    expectEnded()
    expect(one("group-product-load-error")).not.toBeNull()
    expect(one("group-ended-product-link")).toBeNull()
  })

  it("แคมเปญยัง live แต่โควตาหมด (sold_out) → เหมือนเดิม: นับถอยหลัง + สิทธิ์หมดแล้ว + ความคืบหน้า ไม่ใช่หน้าสิ้นสุด", async () => {
    data.view = view({}, { sold_out: true, live: true })
    await show()
    expect(one("group-campaign-ended")).toBeNull()
    expect(one("group-ended-product-link")).toBeNull()
    expect(one("group-countdown")).not.toBeNull()
    expect(one("group-progress")).not.toBeNull()
    expect(one("group-status")).not.toBeNull()
    expect(one("group-join-unavailable")?.getAttribute("data-reason")).toBe("sold_out")
    expect(one("group-join-unavailable")?.textContent).toBe(GROUP_JOIN_STATE_LABEL.sold_out)
  })

  // GB-N40 (กฎ 93d, AC-726): หน้าสิ้นสุดไม่ใช้ที่อยู่/membership — ไม่ยิง retrieveCustomer/GB-8 (ลูกค้าที่ login ก็ตาม)
  it.each([
    ["admin ปิดก่อน ends_at", () => (data.view = view({}, { live: false }))],
    ["หมดเวลา", () => (data.view = view({ ends_at: at(-1) }, { ends_at: at(0) }))],
  ] as [string, () => void][])("GB-N40: %s → ไม่อ่านลูกค้า/membership", async (_case, arrange) => {
    signedIn([membership("g")])
    arrange()
    await show()
    expectEnded()
    expect(data.customerCalls).toBe(0)
    expect(data.membershipCalls).toBe(0)
  })

  it("GB-N40: แคมเปญ live / ยังไม่เริ่ม → ยังอ่านลูกค้าและ membership ครั้งเดียว (กฎ 80b)", async () => {
    signedIn([membership("g")])
    await show()
    expect([data.customerCalls, data.membershipCalls]).toEqual([1, 1])

    data.view = view({}, { live: false, starts_at: at(1) })
    await show()
    expect([data.customerCalls, data.membershipCalls]).toEqual([2, 2])
  })

  it("แคมเปญยังไม่เริ่ม (live false เพราะ starts_at > now) → ไม่ใช่หน้าสิ้นสุด (กฎ 49)", async () => {
    data.view = view({}, { live: false, starts_at: at(1) })
    await show()
    expect(one("group-campaign-ended")).toBeNull()
    expect(one("group-starts-at")).not.toBeNull()
    expect(one("group-progress")).not.toBeNull()
  })
})

// GB-N41 (spec 04 กฎ 94, AC-736): ป้ายชนิดกลุ่มใน <header> ของหน้าปกติมี testid `group-kind` + `data-kind`; หน้าสิ้นสุด (กฎ 89) ไม่มี (GONE ด้านบน)
describe("GB-N41 ป้ายชนิดกลุ่มบนหน้า /g/ (AC-736)", () => {
  it.each([
    ["pool", "ซื้อกลุ่มแบบกลุ่มเปิด", () => (data.view = view())],
    ["team", "ซื้อกลุ่มแบบทีม", () => (data.view = view({ kind: "team" }, { group_mode: "team", team_duration_hours: 24 }))],
  ] as [string, string, () => void][])("หน้าปกติ %s → group-kind หนึ่งตัวใน header ข้อความไทยตามชนิด", async (kind, label, arrange) => {
    arrange()
    await show()
    const badges = container.querySelectorAll('[data-testid="group-kind"]')
    expect(badges).toHaveLength(1)
    const badge = badges[0]
    expect(badge.closest("header")).not.toBeNull()
    expect(badge.getAttribute("data-kind")).toBe(kind)
    expect(badge.textContent).toBe(label)
    expect(badge.textContent).toMatch(/[\u0E00-\u0E7F]/)
  })

  it("แคมเปญยังไม่เริ่ม / live แต่ sold_out → ยังมีป้าย (ไม่ใช่หน้าสิ้นสุด)", async () => {
    data.view = view({}, { live: false, starts_at: at(1) })
    await show()
    expect(one("group-kind")?.getAttribute("data-kind")).toBe("pool")

    data.view = view({}, { live: true, sold_out: true })
    await show()
    expect(one("group-kind")?.getAttribute("data-kind")).toBe("pool")
  })

  it("แคมเปญสิ้นสุด (live false) ทั้ง pool และ team → ไม่มี group-kind", async () => {
    data.view = view({}, { live: false })
    await show()
    expect(one("group-campaign-ended")).not.toBeNull()
    expect(one("group-kind")).toBeNull()

    data.view = view({ kind: "team" }, { group_mode: "team", team_duration_hours: 24, live: false })
    await show()
    expect(one("group-campaign-ended")).not.toBeNull()
    expect(one("group-kind")).toBeNull()
  })
})
