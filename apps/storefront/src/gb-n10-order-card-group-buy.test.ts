import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { HttpTypes } from "@medusajs/types"

import OrderCard from "@modules/account/components/order-card"

// GB-N10 (spec 04 กฎข้อ 63d): order ที่มาจากการซื้อกลุ่ม (`metadata.group_buy_membership_id` เป็น string ไม่ว่าง — มากับ response ของ
// `GET /store/orders` อยู่แล้ว ไม่ query เพิ่ม) → ป้าย `order-card-group-buy` "ซื้อกลุ่ม" ข้างเลข order; badge สถานะของ CORE-N20 ยังอยู่
vi.mock("next/navigation", () => ({ useParams: () => ({ countryCode: "th" }) }))

const render = (metadata: unknown) =>
  renderToStaticMarkup(
    createElement(OrderCard, {
      order: {
        id: "order_1",
        display_id: 12,
        status: "pending",
        fulfillment_status: "not_fulfilled",
        created_at: "2026-12-01T00:00:00Z",
        total: 100,
        currency_code: "thb",
        items: [],
        metadata,
      } as unknown as HttpTypes.StoreOrder,
    })
  )

const badge = (html: string) => html.match(/data-testid="order-card-group-buy"[^>]*>([^<]*)</)?.[1] ?? null

describe("OrderCard ป้ายซื้อกลุ่ม (GB-N10)", () => {
  it("มี group_buy_membership_id → ซื้อกลุ่ม และยังมี order-card-status", () => {
    const html = render({ group_buy_group_id: "gbgrp_1", group_buy_membership_id: "gbmem_1" })
    expect(badge(html)).toBe("ซื้อกลุ่ม")
    expect(html).toContain('data-testid="order-card-status"')
  })

  it.each([[null], [{}], [{ group_buy_membership_id: "" }], [{ group_buy_membership_id: 5 }], [{ group_buy_membership_id: null }]])(
    "metadata %j → ไม่มีป้าย",
    (metadata) => {
      expect(badge(render(metadata))).toBeNull()
    }
  )
})
