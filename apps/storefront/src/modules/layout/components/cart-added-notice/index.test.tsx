// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { CART_UPDATED_EVENT } from "@lib/util/cart-events"

// CORE-104 (spec 01 กฎข้อ 165d, AC-209): กลับหน้าเดิมหลังเพิ่มลงตะกร้า → แจ้ง `cart-added-notice` (allow-list ค่าเดียว `notice=cart_added`)
// แล้วลบ `notice` ออกจาก URL (replaceState — URL กลับเป็นหน้าเดิมตรงตัว) ข้อความยังอยู่จนเปลี่ยนหน้า
const nav = vi.hoisted(() => ({ pathname: "/th/products/t-shirt", search: new URLSearchParams() }))

vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => nav.pathname,
  useSearchParams: () => nav.search,
}))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
const replaceState = vi.fn()

beforeEach(() => {
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
  replaceState.mockReset()
  vi.spyOn(window.history, "replaceState").mockImplementation(replaceState)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.restoreAllMocks()
})

const render = async () => {
  const { default: CartAddedNotice } = await import("./index")
  await act(async () => {
    root.render(createElement(CartAddedNotice))
  })
}

const cartUpdated = vi.fn()
beforeEach(() => {
  cartUpdated.mockReset()
  window.addEventListener(CART_UPDATED_EVENT, cartUpdated)
})
afterEach(() => window.removeEventListener(CART_UPDATED_EVENT, cartUpdated))

const notice = () => container.querySelector('[data-testid="cart-added-notice"]')

describe("CartAddedNotice", () => {
  it("notice=cart_added → ข้อความไทย role=status + ลิงก์ไปตะกร้า และลบ notice ออกจาก URL โดยคง query อื่น", async () => {
    nav.pathname = "/th/products/t-shirt"
    nav.search = new URLSearchParams("v_id=variant_01&notice=cart_added&ref=1")
    await render()
    expect(notice()?.getAttribute("role")).toBe("status")
    expect(notice()?.textContent).toMatch(/[฀-๿]/)
    expect(container.querySelector('[data-testid="cart-added-notice-link"]')?.getAttribute("href")).toBe("/th/cart")
    expect(replaceState).toHaveBeenCalledWith(null, "", "/th/products/t-shirt?v_id=variant_01&ref=1")
    // ตะกร้าใน nav (CartDropdown) อ่าน cart ใหม่ด้วย event เดิมของการเพิ่มลงตะกร้า — ไม่ค้างจำนวนจากหน้า login
    expect(cartUpdated).toHaveBeenCalledTimes(1)

    // URL ไม่มี notice แล้ว (searchParams เปลี่ยน) — ข้อความยังอยู่บนหน้าเดิม
    nav.search = new URLSearchParams("v_id=variant_01&ref=1")
    await render()
    expect(notice()).not.toBeNull()

    // เปลี่ยนหน้า → ข้อความหาย
    nav.pathname = "/th/store"
    nav.search = new URLSearchParams()
    await render()
    expect(notice()).toBeNull()

    // กลับมาหน้าเดิม (ไม่มี notice ใน URL) → ไม่แจ้งซ้ำ
    nav.pathname = "/th/products/t-shirt"
    nav.search = new URLSearchParams("v_id=variant_01&ref=1")
    await render()
    expect(notice()).toBeNull()
  })

  it("notice อื่น / ไม่มี notice → ไม่แสดง ไม่แตะ URL", async () => {
    for (const search of ["notice=%3Cscript%3E", "notice=payment_received", ""]) {
      nav.pathname = "/th"
      nav.search = new URLSearchParams(search)
      await render()
      expect(notice(), search).toBeNull()
    }
    expect(replaceState).not.toHaveBeenCalled()
    expect(cartUpdated).not.toHaveBeenCalled()
  })
})
