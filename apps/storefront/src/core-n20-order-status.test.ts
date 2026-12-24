import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { HttpTypes } from "@medusajs/types"

import { orderStatusLabel, paymentStatusLabel } from "@lib/util/order-status"
import OrderDetails from "@modules/order/components/order-details"

// CORE-N20 (spec 01 กฎข้อ 200 a/b, AC-569): order ที่ยกเลิกแสดง "ยกเลิกแล้ว" ไม่ใช่ label ของ fulfillment_status
const order = (o: Partial<HttpTypes.StoreOrder>) => o as HttpTypes.StoreOrder

const statusText = (markup: string) => {
  const m = markup.match(/data-testid="order-status"[^>]*>([^<]*)</)
  return m?.[1] ?? null
}

describe("orderStatusLabel", () => {
  it("canceled → ยกเลิกแล้ว แม้ fulfillment_status = not_fulfilled", () => {
    expect(orderStatusLabel(order({ status: "canceled", fulfillment_status: "not_fulfilled" }))).toBe("ยกเลิกแล้ว")
  })

  it("ไม่ยกเลิก → label ของ fulfillment_status (map เดิม)", () => {
    expect(orderStatusLabel(order({ status: "pending", fulfillment_status: "shipped" }))).toBe("จัดส่งแล้ว")
    expect(orderStatusLabel(order({ status: "pending", fulfillment_status: "not_fulfilled" }))).toBe("ยังไม่จัดเตรียม")
  })

  it("ค่าที่ไม่รู้จักแสดงตามที่ได้รับ (พฤติกรรมเดิม)", () => {
    expect(orderStatusLabel(order({ status: "pending", fulfillment_status: "weird" as never }))).toBe("weird")
  })

  it("payment_status ตาม map เดิม", () => {
    expect(paymentStatusLabel(order({ payment_status: "captured" }))).toBe("ชำระแล้ว")
    expect(paymentStatusLabel(order({ payment_status: "canceled" }))).toBe("ยกเลิกแล้ว")
  })
})

describe("OrderDetails (showStatus)", () => {
  const base = { email: "a@example.com", created_at: "2026-12-01T00:00:00Z", display_id: 1, items: [], payment_status: "canceled" }

  it("order ที่ยกเลิก → order-status = ยกเลิกแล้ว", () => {
    const html = renderToStaticMarkup(
      createElement(OrderDetails, {
        order: order({ ...base, status: "canceled", fulfillment_status: "not_fulfilled" } as never),
        showStatus: true,
      })
    )
    expect(statusText(html)).toBe("ยกเลิกแล้ว")
  })

  it("order ที่ไม่ยกเลิก → label ของ fulfillment_status", () => {
    const html = renderToStaticMarkup(
      createElement(OrderDetails, {
        order: order({ ...base, status: "pending", fulfillment_status: "not_fulfilled" } as never),
        showStatus: true,
      })
    )
    expect(statusText(html)).toBe("ยังไม่จัดเตรียม")
  })
})
