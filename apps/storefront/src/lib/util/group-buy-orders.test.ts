import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import AccountGroupOrders from "@modules/group-buy/components/account-group-orders"
import {
  GROUP_BUY_MEMBERSHIPS_LIMIT,
  GroupBuyMembership,
  groupBuyMembershipView,
  showOrdersEmptyState,
  visibleGroupMemberships,
} from "./group-buy-orders"

// render `AccountGroupOrders` ของจริง — mock เฉพาะ server action/router ของปุ่มออกจากกลุ่ม (ไม่มี I/O ใน test)
vi.mock("@lib/data/group-buy", () => ({ leaveGroupBuyMembership: vi.fn() }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }), useParams: () => ({ countryCode: "th" }) }))

const NOW = Date.parse("2026-11-03T10:00:00Z")
const LATER = "2026-11-04T10:00:00Z"
const EARLIER = "2026-11-02T10:00:00Z"

type Opts = {
  status?: string
  group?: string
  ends_at?: string | null
  pay_deadline_at?: string | null
  is_draft_order?: boolean
  payment_status?: string
}

const membership = ({
  status = "joined",
  group = "open",
  ends_at = LATER,
  pay_deadline_at = null,
  is_draft_order = true,
  payment_status = "not_paid",
}: Opts = {}): GroupBuyMembership => ({
  id: "gbmem_1",
  status,
  units: 1,
  joined_at: EARLIER,
  order_id: "order_1",
  group: { id: "gbgrp_1", status: group, ends_at, pay_deadline_at, join_token: "tok" },
  campaign: { id: "gbcmp_1", name: "แคมเปญ" },
  order: { id: "order_1", display_id: 7, status: "pending", is_draft_order, currency_code: "thb", total: 630, payment_status },
})

describe("groupBuyMembershipView (spec 04 Storefront: รอกลุ่ม / ชำระเงินภายใน / ชำระแล้ว / ยกเลิก)", () => {
  it("joined + กลุ่ม open ยังไม่หมดเวลา → waiting และออกจากกลุ่มได้ (กฎข้อ 13)", () => {
    expect(groupBuyMembershipView(membership(), NOW)).toEqual({ kind: "waiting", canLeave: true })
  })

  it("joined แต่กลุ่มหมดเวลาแล้ว (job ยังไม่ตัดสิน) → waiting แต่ออกไม่ได้", () => {
    expect(groupBuyMembershipView(membership({ ends_at: EARLIER }), NOW)).toEqual({ kind: "waiting", canLeave: false })
  })

  it("joined แต่กลุ่มไม่ open แล้ว → ออกไม่ได้", () => {
    expect(groupBuyMembershipView(membership({ group: "succeeded" }), NOW).canLeave).toBe(false)
  })

  it("awaiting_payment ก่อน pay_deadline_at → pay พร้อม deadline", () => {
    expect(
      groupBuyMembershipView(membership({ status: "awaiting_payment", group: "succeeded", pay_deadline_at: LATER }), NOW)
    ).toEqual({ kind: "pay", deadline: LATER, canLeave: false })
  })

  it("awaiting_payment เลย pay_deadline_at หรือไม่มี deadline → expired (ไม่มีลิงก์ชำระ)", () => {
    const m = membership({ status: "awaiting_payment", group: "succeeded", pay_deadline_at: EARLIER })
    expect(groupBuyMembershipView(m, NOW)).toEqual({ kind: "expired", canLeave: false })
    expect(groupBuyMembershipView({ ...m, group: { ...m.group!, pay_deadline_at: null } }, NOW).kind).toBe("expired")
  })

  it("paid → paid; ถ้า order แปลงแล้วมีลิงก์รายละเอียด order ปกติ", () => {
    expect(groupBuyMembershipView(membership({ status: "paid", is_draft_order: false }), NOW)).toEqual({
      kind: "paid",
      canLeave: false,
      orderDetails: true,
    })
    expect(groupBuyMembershipView(membership({ status: "paid", is_draft_order: true }), NOW)).toEqual({
      kind: "paid",
      canLeave: false,
      orderDetails: false,
    })
  })

  it("cancelled → cancelled", () => {
    expect(groupBuyMembershipView(membership({ status: "cancelled", group: "failed" }), NOW)).toEqual({
      kind: "cancelled",
      canLeave: false,
      refundNotice: false,
    })
  })

  // GB-22 (spec 04 กฎข้อ 45b, AC-64b): จ่ายแล้วแต่ยังเป็น draft (แปลงไม่สำเร็จ/รอ subscriber) → กำลังยืนยัน ไม่ใช่ปุ่มชำระ/หมดเวลา
  it.each(["captured", "authorized", "partially_captured"])(
    "awaiting_payment + payment_status %s → processing ทั้งก่อนและหลังเส้นตาย",
    (payment_status) => {
      for (const pay_deadline_at of [EARLIER, LATER, null]) {
        const m = membership({ status: "awaiting_payment", group: "succeeded", pay_deadline_at, payment_status })
        expect(groupBuyMembershipView(m, NOW)).toEqual({ kind: "processing", canLeave: false })
      }
    }
  )

  it.each(["not_paid", "awaiting", "canceled", "refunded"])(
    "awaiting_payment + payment_status %s เลยเส้นตาย → expired (เดิม)",
    (payment_status) => {
      const m = membership({ status: "awaiting_payment", group: "succeeded", pay_deadline_at: EARLIER, payment_status })
      expect(groupBuyMembershipView(m, NOW).kind).toBe("expired")
    }
  )

  it.each(["captured", "authorized", "partially_captured", "refunded", "partially_refunded"])(
    "cancelled + payment_status %s → cancelled พร้อมข้อความคืนเงิน",
    (payment_status) => {
      expect(groupBuyMembershipView(membership({ status: "cancelled", payment_status }), NOW)).toEqual({
        kind: "cancelled",
        canLeave: false,
        refundNotice: true,
      })
    }
  )

  it("กลุ่ม/order เป็น null (ข้อมูลหาย) ไม่ throw", () => {
    const m = { ...membership({ status: "awaiting_payment" }), order: null }
    expect(() => groupBuyMembershipView(m, NOW)).not.toThrow()
  })
})

// GB-12 (กฎข้อ 32e + คำตัดสิน owner 2026-11-04): empty state ของ OrderOverview เฉพาะเมื่อรู้แน่ว่าไม่มีทั้ง order ปกติและ order แบบกลุ่ม
describe("showOrdersEmptyState", () => {
  const membership = {} as GroupBuyMembership
  const none = { memberships: [], count: 0 }

  it("ไม่มี order ปกติ และ GB-8 ตอบว่าไม่มี membership → แสดง", () => {
    expect(showOrdersEmptyState([], none)).toBe(true)
  })

  it("ไม่มี order ปกติ แต่มี group orders → ไม่แสดง", () => {
    expect(showOrdersEmptyState([], { memberships: [membership], count: 1 })).toBe(false)
  })

  it("อ่าน GB-8 ล้ม (null) → ไม่แสดง เพราะไม่รู้ว่ามี order แบบกลุ่มหรือไม่", () => {
    expect(showOrdersEmptyState([], null)).toBe(false)
  })

  it("มี order ปกติ → ไม่ใช่ empty state (OrderOverview แสดงรายการ)", () => {
    expect(showOrdersEmptyState([{ id: "order_1" }], none)).toBe(false)
    expect(showOrdersEmptyState([{ id: "order_1" }], null)).toBe(false)
  })
})

// GB-N10 (spec 04 กฎข้อ 63 a–c, AC-579): membership ที่จ่ายและแปลงเป็น order ปกติแล้วอยู่ในรายการปกติ → ไม่แสดงซ้ำในส่วนซื้อกลุ่ม
describe("visibleGroupMemberships", () => {
  const withId = (id: string, opts: Opts) => ({ ...membership(opts), id })

  it("ตัด paid ที่ order ไม่ใช่ draft แล้ว คง paid ที่ order ยังเป็น draft", () => {
    const converted = withId("gbmem_converted", { status: "paid", is_draft_order: false })
    const draft = withId("gbmem_draft", { status: "paid", is_draft_order: true })
    expect(visibleGroupMemberships([converted, draft], NOW).map((m) => m.id)).toEqual(["gbmem_draft"])
  })

  it("คง joined / awaiting_payment (รอจ่าย, หมดเวลา, กำลังยืนยัน) / cancelled ตามลำดับเดิม (Q-R73-3 = ก)", () => {
    const list = [
      withId("waiting", { status: "joined" }),
      withId("pay", { status: "awaiting_payment", group: "succeeded", pay_deadline_at: LATER }),
      withId("expired", { status: "awaiting_payment", group: "succeeded", pay_deadline_at: EARLIER }),
      withId("processing", { status: "awaiting_payment", group: "succeeded", payment_status: "captured" }),
      withId("cancelled", { status: "cancelled", group: "failed", payment_status: "refunded" }),
    ]
    expect(visibleGroupMemberships(list, NOW).map((m) => m.id)).toEqual(list.map((m) => m.id))
  })
})

describe("AccountGroupOrders (GB-N10)", () => {
  const render = (memberships: GroupBuyMembership[], count = memberships.length) =>
    renderToStaticMarkup(createElement(AccountGroupOrders, { data: { memberships, count }, now: NOW }))

  it("มีแต่ paid ที่แปลงแล้ว → ไม่ render ส่วน group-orders (กฎข้อ 63b)", () => {
    expect(render([membership({ status: "paid", is_draft_order: false })])).not.toContain('data-testid="group-orders"')
  })

  it("ไม่มีลิงก์ group-order-details-link อีกต่อไป และแถว paid ที่ยังเป็น draft ยังแสดง", () => {
    const html = render([membership({ status: "paid", is_draft_order: true })])
    expect(html).toContain('data-testid="group-order-card"')
    expect(html).not.toContain("group-order-details-link")
  })

  it("truncated ใช้ count ก่อนกรอง และข้อความไม่อ้างจำนวนที่แสดง", () => {
    const html = render([membership({ status: "joined" }), { ...membership({ status: "paid", is_draft_order: false }), id: "x" }], 80)
    const m = html.match(/data-testid="group-orders-truncated"[^>]*>([^<]*)</)
    expect(m?.[1]).toBe(`แสดงเฉพาะ ${GROUP_BUY_MEMBERSHIPS_LIMIT} รายการล่าสุดของการซื้อกลุ่ม`)
  })

  it("count เท่ากับจำนวนที่ GB-8 ตอบ (ก่อนกรอง) → ไม่มี truncated แม้กรองแล้วเหลือน้อยกว่า", () => {
    const html = render([membership({ status: "joined" }), { ...membership({ status: "paid", is_draft_order: false }), id: "x" }], 2)
    expect(html).toContain('data-testid="group-orders"')
    expect(html).not.toContain("group-orders-truncated")
  })
})

describe("AccountGroupOrders — สินค้าของแถว (GB-N11, spec 04 กฎข้อ 64, AC-587)", () => {
  const render = (m: GroupBuyMembership) =>
    renderToStaticMarkup(createElement(AccountGroupOrders, { data: { memberships: [m], count: 1 }, now: NOW }))
  const ITEM = { id: "ordli_1", title: "เสื้อยืด GB-N11", thumbnail: "https://example.com/tee.png", quantity: 2 }

  it("order.items 1 รายการ → มี order-items-preview + item-title = ชื่อ ใต้ชื่อแคมเปญ ก่อนแถว meta", () => {
    const base = membership()
    const html = render({ ...base, order: { ...base.order!, items: [ITEM] } })
    expect(html).toContain('data-testid="order-items-preview"')
    expect(html.match(/data-testid="item-title"[^>]*>([^<]*)</)?.[1]).toBe(ITEM.title)
    expect(html.match(/data-testid="item-quantity"[^>]*>([^<]*)</)?.[1]).toBe("2")
    expect(html).toContain('data-testid="order-item-thumbnail"')
    const campaign = html.indexOf('data-testid="group-order-campaign"')
    const preview = html.indexOf('data-testid="order-items-preview"')
    const displayId = html.indexOf('data-testid="group-order-display-id"')
    expect(campaign).toBeGreaterThan(-1)
    expect(campaign).toBeLessThan(preview)
    expect(preview).toBeLessThan(displayId)
  })

  it("ไม่มี items → ไม่มี order-items-preview และ group-order-campaign ยังอยู่", () => {
    const html = render(membership())
    expect(html).not.toContain('data-testid="order-items-preview"')
    expect(html).toContain('data-testid="group-order-campaign"')
  })

  it("items ว่าง → ไม่มี order-items-preview", () => {
    const base = membership()
    expect(render({ ...base, order: { ...base.order!, items: [] } })).not.toContain('data-testid="order-items-preview"')
  })

  it("order null → ไม่มี order-items-preview และ group-order-campaign ยังอยู่", () => {
    const html = render({ ...membership(), order: null })
    expect(html).not.toContain('data-testid="order-items-preview"')
    expect(html).toContain('data-testid="group-order-campaign"')
  })
})
