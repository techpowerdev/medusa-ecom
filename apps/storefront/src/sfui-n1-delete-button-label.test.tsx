// @vitest-environment jsdom
import { act, type ReactElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import DeleteButton from "@modules/common/components/delete-button"

// SFUI-N1 (spec 09 กฎ 115c, AC-488): ปุ่มลบแบบไม่มีข้อความ (size="icon") มีชื่อสินค้าใน aria-label — render DeleteButton ของจริง
vi.mock("@lib/data/cart", () => ({ deleteLineItem: vi.fn() }))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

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

const button = (ui: ReactElement) => {
  act(() => root.render(ui))
  return container.querySelector<HTMLButtonElement>('[data-testid="product-delete-button"]')!
}

describe("AC-488 (SFUI-N1, กฎ 115c): aria-label ของ DeleteButton", () => {
  it('itemTitle="เสื้อยืด" → ชื่อปุ่ม "ลบ เสื้อยืด ออกจากตะกร้า"', () => {
    const el = button(<DeleteButton id="item_1" itemTitle="เสื้อยืด" data-testid="product-delete-button" />)
    expect(el.getAttribute("aria-label")).toBe("ลบ เสื้อยืด ออกจากตะกร้า")
  })

  it('ไม่ส่ง itemTitle → ค่าเดิม "ลบสินค้าออกจากตะกร้า"', () => {
    const el = button(<DeleteButton id="item_1" data-testid="product-delete-button" />)
    expect(el.getAttribute("aria-label")).toBe("ลบสินค้าออกจากตะกร้า")
  })

  it("มีข้อความ (children) → ชื่อปุ่มมาจากข้อความ ไม่มี aria-label (หน้าตาเดิม)", () => {
    const el = button(
      <DeleteButton id="item_1" itemTitle="เสื้อยืด" data-testid="product-delete-button">
        ลบ
      </DeleteButton>
    )
    expect(el.hasAttribute("aria-label")).toBe(false)
    expect(el.textContent).toBe("ลบ")
  })
})
