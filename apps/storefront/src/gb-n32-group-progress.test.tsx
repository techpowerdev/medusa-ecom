// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { PublicGroupBuyGroupView } from "@lib/util/group-page"

// GB-N32 (spec 04 กฎ 88, AC-702): แถบความคืบหน้าของ `/g/` และแถวหน้ารายการกลุ่มใช้ Progress ของ shadcn (`src/components/ui/progress.tsx`)
// ผ่าน wrapper `src/components/progress.tsx` ตัวเดียว — ชื่อ a11y เดิม ("ความคืบหน้าของกลุ่ม", valuemin/max/now) และสีพื้น `bg-muted` เดิม
// (ของ CLI เป็น bg-primary/20) · render component จริง (ไม่ mock Progress) — computed style จริงตรวจใน e2e
vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: vi.fn() } } }))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th/g/tok_g",
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("@lib/data/group-join", () => ({ joinGroupBuy: vi.fn(), prepareGroupCart: vi.fn() }))
vi.mock("@lib/data/cart", () => ({ setShippingMethod: vi.fn() }))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const NOW = Date.parse("2026-12-26T00:00:00Z")
const at = (hours: number) => new Date(NOW + hours * 3600_000).toISOString()

type Group = PublicGroupBuyGroupView["group"]
const group: Group = {
  id: "g",
  name: null,
  join_token: "tok_g",
  status: "open",
  kind: "pool",
  starts_at: null,
  ends_at: at(10),
  progress_orders: 0,
  progress_units: 2,
  progress_people: 2,
  closed_early: false,
}
const campaign: PublicGroupBuyGroupView["campaign"] = {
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

/** แถบในกล่อง testid: Progress ของ shadcn (data-slot) + ชื่อ/ค่า a11y เดิม + สีพื้นเดิม; 2/5 = 40% → indicator เลื่อน -60% */
function expectGroupProgress(boxTestId: string) {
  const box = container.querySelector(`[data-testid="${boxTestId}"]`)!
  const bars = box.querySelectorAll('[role="progressbar"]')
  expect(bars).toHaveLength(1)
  const bar = bars[0] as HTMLElement
  expect(bar.getAttribute("data-slot")).toBe("progress")
  expect(bar.getAttribute("aria-label")).toBe("ความคืบหน้าของกลุ่ม")
  expect(bar.getAttribute("aria-valuemin")).toBe("0")
  expect(bar.getAttribute("aria-valuemax")).toBe("100")
  expect(bar.getAttribute("aria-valuenow")).toBe("40")
  const classes = bar.className.split(/\s+/)
  expect(classes).toEqual(expect.arrayContaining(["h-2", "w-full", "overflow-hidden", "rounded-full", "bg-muted"]))
  expect(classes).not.toContain("bg-primary/20")
  // GB-N40 (กฎ 93e, AC-727): prefers-reduced-motion → ปิด transition-all ของ indicator (CLI) ผ่าน class ของ Root (ผลจริงตรวจใน e2e gb-n32)
  expect(classes).toContain("motion-reduce:*:data-[slot=progress-indicator]:transition-none")
  const fill = bar.querySelector<HTMLElement>('[data-slot="progress-indicator"]')!
  expect(fill.className.split(/\s+/)).toContain("bg-primary")
  expect(fill.style.transform).toBe("translateX(-60%)")
}

describe("GB-N32 แถบความคืบหน้าของกลุ่มใช้ Progress ของ shadcn (AC-702)", () => {
  it("/g/: group-progress มี Progress ตัวเดียว ชื่อ/ค่า a11y และสีพื้นเดิม", async () => {
    const { default: GroupPage } = await import("@modules/group-buy/components/group-page")
    await act(async () =>
      root.render(
        <GroupPage view={{ group, campaign }} product={{ product: null }} shareUrl="http://shop.test/g/tok_g" addresses={null} myGroup={null} now={NOW} />
      )
    )
    expectGroupProgress("group-progress")
  })

  it("หน้ารายการ: group-list-item-progress มี Progress ตัวเดียว ชื่อ/ค่า a11y และสีพื้นเดิม", async () => {
    const { default: GroupListItem } = await import("@modules/group-buy/components/group-list/group-list-item")
    const { kind: _kind, ...pool } = group
    await act(async () =>
      root.render(
        <ul>
          <GroupListItem pool={pool} campaign={campaign} state="joinable" index={1} canJoin countryCode="th" now={NOW} />
        </ul>
      )
    )
    expectGroupProgress("group-list-item-progress")
  })
})
