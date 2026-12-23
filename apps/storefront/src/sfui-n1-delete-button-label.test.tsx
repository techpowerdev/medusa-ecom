// @vitest-environment jsdom
import { act, type ReactElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import DeleteButton from "@modules/common/components/delete-button"

// SFUI-N1 (spec 09 กฎ 115c, AC-488): ปุ่มลบแบบไม่มีข้อความ (size="icon") มีชื่อสินค้าใน aria-label — render DeleteButton ของจริง
// ระหว่างลบ: action ค้างไว้ (ไม่ resolve) เพื่อตรวจ spinner ในปุ่ม
const deleteLineItem = vi.hoisted(() => vi.fn((_id: string): Promise<unknown> => new Promise(() => {})))
vi.mock("@lib/data/cart", () => ({ deleteLineItem }))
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

  // qa #984 D1 (กฎ 115c): ปุ่มแบบมีข้อความ (cart dropdown "ลบ") มีชื่อสินค้าด้วย — ข้อความที่มองเห็นเป็นต้นวลีของชื่อ (WCAG 2.5.3 label in name)
  it('AC-488 (b): มีข้อความ "ลบ" + itemTitle → aria-label "ลบ เสื้อยืด ออกจากตะกร้า" ขึ้นต้นด้วยข้อความที่มองเห็น', () => {
    const el = button(
      <DeleteButton id="item_1" itemTitle="เสื้อยืด" data-testid="product-delete-button">
        ลบ
      </DeleteButton>
    )
    expect(el.textContent).toBe("ลบ")
    const label = el.getAttribute("aria-label")!
    expect(label).toBe("ลบ เสื้อยืด ออกจากตะกร้า")
    expect(label.startsWith(el.textContent!)).toBe(true)
  })

  it("มีข้อความแต่ไม่ส่ง itemTitle → ไม่มี aria-label (ชื่อมาจากข้อความ — หน้าตาเดิม)", () => {
    const el = button(
      <DeleteButton id="item_1" data-testid="product-delete-button">
        ลบ
      </DeleteButton>
    )
    expect(el.hasAttribute("aria-label")).toBe(false)
    expect(el.textContent).toBe("ลบ")
  })
})

// qa #984 D2 (กฎ 115b): ระหว่างลบ spinner ในปุ่ม (มีข้อความหรือ aria-label) เป็น aria-hidden — ไม่อ่าน "กำลังโหลด" ซ้อนและไม่มี status ใน tree
describe("AC-487 (b) (SFUI-N1, กฎ 115b): spinner ระหว่างลบใน DeleteButton", () => {
  for (const [name, ui] of [
    ["มีข้อความ", <DeleteButton key="t" id="item_1" itemTitle="เสื้อยืด" data-testid="product-delete-button">ลบ</DeleteButton>],
    ["ไอคอน", <DeleteButton key="i" id="item_1" itemTitle="เสื้อยืด" data-testid="product-delete-button" />],
  ] as const) {
    it(`${name}: กดลบ → spinner aria-hidden="true", ปุ่ม disabled และชื่อปุ่มเดิม`, async () => {
      const el = button(ui)
      await act(async () => el.click())
      const spinner = container.querySelector('[data-testid="cart-item-remove-spinner"]')!
      expect(spinner).not.toBeNull()
      expect(spinner.getAttribute("aria-hidden")).toBe("true")
      expect(el.disabled).toBe(true)
      expect(el.getAttribute("aria-label")).toBe("ลบ เสื้อยืด ออกจากตะกร้า")
    })
  }
})

// SFUI-N4 (spec 09 กฎ 118b, AC-500 (1)): ระหว่างลบปุ่ม aria-busy="true" + disabled ทั้งสองแบบ; ลบล้มแล้วไม่มี aria-busy และกดได้
describe("AC-500 (1) (SFUI-N4, กฎ 118b): aria-busy ของ DeleteButton", () => {
  for (const [name, ui] of [
    ["มีข้อความ", <DeleteButton key="t" id="item_1" itemTitle="เสื้อยืด" data-testid="product-delete-button">ลบ</DeleteButton>],
    ["ไอคอน", <DeleteButton key="i" id="item_1" itemTitle="เสื้อยืด" data-testid="product-delete-button" />],
  ] as const) {
    it(`${name}: ก่อนกดไม่มี aria-busy; ระหว่างลบ aria-busy="true" + disabled + aria-label เดิม`, async () => {
      const el = button(ui)
      expect(el.hasAttribute("aria-busy")).toBe(false)
      await act(async () => el.click())
      expect(el.getAttribute("aria-busy")).toBe("true")
      expect(el.disabled).toBe(true)
      expect(el.getAttribute("aria-label")).toBe("ลบ เสื้อยืด ออกจากตะกร้า")
    })

    it(`${name}: action คืน error → ไม่มี aria-busy และกดได้`, async () => {
      deleteLineItem.mockImplementationOnce(async () => ({ error: "failed" }))
      const el = button(ui)
      await act(async () => el.click())
      expect(container.querySelector('[data-testid="cart-item-remove-error"]')).not.toBeNull()
      expect(el.hasAttribute("aria-busy")).toBe(false)
      expect(el.disabled).toBe(false)
    })
  }
})
