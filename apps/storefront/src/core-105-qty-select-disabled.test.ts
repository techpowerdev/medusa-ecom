// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { INSUFFICIENT_INVENTORY_MESSAGE } from "@lib/util/insufficient-inventory"

// CORE-105 (spec 01 กฎข้อ 166b, AC-236): Select จำนวน (`product-select-button`) disabled ระหว่างอัปเดต
// (ตั้งแต่เลือกจนได้ผลของ `updateLineItem` — สำเร็จ/ล้ม) แล้วกลับมาใช้ได้; error ตามกฎข้อ 106 แสดงเหมือนเดิม
// render `Item` ของจริง + Select ของ shadcn (Radix) จริง — mock เฉพาะ server action/รูป/ลิงก์ (บทเรียน PAY-16)
const updateLineItem = vi.fn()
vi.mock("@lib/data/cart", () => ({
  updateLineItem: (...a: unknown[]) => updateLineItem(...a),
  deleteLineItem: vi.fn(),
}))
vi.mock("@lib/util/cart-events", () => ({ notifyCartUpdated: vi.fn() }))
vi.mock("@modules/products/components/thumbnail", () => ({ default: () => null }))
vi.mock("@modules/common/components/localized-client-link", () => ({
  default: ({ children, href: _href, ...rest }: Record<string, unknown>) =>
    createElement("a", rest, children as never),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const ITEM = {
  id: "item_1",
  product_title: "สินค้าทดสอบ",
  product_handle: "test",
  title: "สินค้าทดสอบ",
  variant: { title: "M" },
  created_at: "2026-12-02T00:00:00Z",
  unit_price: 1000,
  quantity: 1,
  is_tax_inclusive: false,
  tax_lines: [],
  adjustments: [],
}

let container: HTMLDivElement
let root: Root

beforeEach(async () => {
  vi.clearAllMocks()
  // jsdom ไม่มี API เหล่านี้ที่ Radix Select เรียกตอนเปิดรายการ
  Element.prototype.scrollIntoView = vi.fn()
  Element.prototype.hasPointerCapture = vi.fn(() => false)
  Element.prototype.releasePointerCapture = vi.fn()
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
  const { default: Item } = await import("@modules/cart/components/item")
  const table = (children: unknown) =>
    createElement("table", null, createElement("tbody", null, children as never))
  await act(async () => {
    root.render(table(createElement(Item, { item: ITEM as never, type: "full", currencyCode: "thb" })))
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  document.body.innerHTML = ""
})

const trigger = () => document.querySelector<HTMLButtonElement>('[data-testid="product-select-button"]')!

/** เปิด Select ด้วยคีย์บอร์ดแล้วกด Enter บน item ที่ `data-value` = value (ทางเดียวกับผู้ใช้ — Radix เรียก onValueChange) */
async function choose(value: string) {
  await act(async () => {
    trigger().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
  })
  const option = document.querySelector<HTMLElement>(
    `[data-testid="product-select-button-option"][data-value="${value}"]`
  )
  expect(option, `option ${value}`).toBeTruthy()
  await act(async () => {
    option!.focus()
    option!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
  })
}

function pending() {
  let resolve!: (value: unknown) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe("Select จำนวน disabled ระหว่างอัปเดต (กฎข้อ 166b)", () => {
  it("ก่อนเลือก: ใช้ได้", () => {
    expect(trigger().disabled).toBe(false)
    expect(trigger().hasAttribute("data-disabled")).toBe(false)
  })

  it("เลือกจำนวนใหม่ → disabled + data-disabled ระหว่างรอ, สำเร็จ → ใช้ได้อีก ไม่มี error", async () => {
    const call = pending()
    updateLineItem.mockReturnValueOnce(call.promise)
    await choose("2")
    expect(updateLineItem).toHaveBeenCalledWith({ lineId: "item_1", quantity: 2 })
    expect(trigger().disabled).toBe(true)
    expect(trigger().hasAttribute("data-disabled")).toBe(true)
    await act(async () => call.resolve({ ok: true }))
    expect(trigger().disabled).toBe(false)
    expect(trigger().hasAttribute("data-disabled")).toBe(false)
    expect(document.querySelector('[data-testid="product-error-message"]')).toBeNull()
  })

  it("ล้ม (stock ไม่พอ) → ใช้ได้อีก และแสดง error ตามกฎข้อ 106", async () => {
    const call = pending()
    updateLineItem.mockReturnValueOnce(call.promise)
    await choose("3")
    expect(trigger().disabled).toBe(true)
    await act(async () => call.resolve({ error: "INSUFFICIENT_INVENTORY" }))
    expect(trigger().disabled).toBe(false)
    expect(trigger().hasAttribute("data-disabled")).toBe(false)
    expect(document.querySelector('[data-testid="product-error-message"]')?.textContent).toBe(
      INSUFFICIENT_INVENTORY_MESSAGE
    )
  })

  it("action reject → ใช้ได้อีก (ข้อความ fallback)", async () => {
    const call = pending()
    updateLineItem.mockReturnValueOnce(call.promise)
    await choose("2")
    expect(trigger().disabled).toBe(true)
    await act(async () => call.reject(new Error("network")))
    expect(trigger().disabled).toBe(false)
    expect(document.querySelector('[data-testid="product-error-message"]')).not.toBeNull()
  })

  // qa #725 D-1: Radix คืน focus ให้ trigger ตอนเมนูปิด แต่ trigger disabled อยู่ → focus หลุดไป body
  it("เลือกด้วยคีย์บอร์ด → หลังอัปเดตเสร็จ focus กลับ trigger (a11y เท่า develop)", async () => {
    const call = pending()
    updateLineItem.mockReturnValueOnce(call.promise)
    trigger().focus()
    await choose("2")
    await act(async () => call.resolve({ ok: true }))
    expect(trigger().disabled).toBe(false)
    expect(document.activeElement).toBe(trigger())
  })

  it("ผู้ใช้ย้าย focus ไปที่อื่นระหว่างรอ → ไม่ดึง focus กลับ", async () => {
    const other = document.createElement("button")
    document.body.appendChild(other)
    const call = pending()
    updateLineItem.mockReturnValueOnce(call.promise)
    trigger().focus()
    await choose("2")
    other.focus()
    await act(async () => call.resolve({ ok: true }))
    expect(document.activeElement).toBe(other)
  })
})
