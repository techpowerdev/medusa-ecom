// @vitest-environment jsdom
import { act, createElement, type ReactElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CORE-113 (spec 01 กฎข้อ 174, AC-245): `CartButton` บนหน้า dynamic อ่าน cart แบบไม่ cache (`fresh`)
// — data cache มี key รวม header `authorization` → token เดิมที่ backend ไม่รับแล้ว (เช่นหลัง restart/เปลี่ยน JWT secret)
// ได้ cart เดิมจาก cache → "ตะกร้า (n)" เก่า; อ่านสดแล้ว 401 = อ่านไม่ได้ → browser อ่านเอง → สถานะ error (กฎข้อ 153c)

const nav = vi.hoisted(() => ({ pathname: "/th/store" }))
const retrieveCart = vi.hoisted(() => vi.fn())
const getCartId = vi.hoisted(() => vi.fn())
const requestHeaders = vi.hoisted(() => ({ value: new Headers() }))

vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }))
vi.mock("next/headers", () => ({ headers: async () => requestHeaders.value }))
vi.mock("@lib/data/cart", () => ({ retrieveCart, deleteLineItem: vi.fn() }))
vi.mock("@lib/data/cookies", () => ({ getCartId }))
vi.mock("@modules/products/components/thumbnail", () => ({ default: () => null }))
vi.mock("@modules/common/components/localized-client-link", () => ({
  default: ({ children, href: _href, passHref: _p, ...rest }: Record<string, unknown>) =>
    createElement("a", rest, children as never),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const renderCartButton = async () => {
  const { default: CartButton } = await import("@modules/layout/components/cart-button")
  return (await CartButton()) as ReactElement<{ cart?: unknown }>
}

describe("CORE-113: CartButton หน้า dynamic อ่าน cart สด (กฎข้อ 174)", () => {
  beforeEach(() => {
    retrieveCart.mockReset()
    getCartId.mockReset()
    requestHeaders.value = new Headers({ host: "localhost:8000" })
    getCartId.mockResolvedValue("cart_1")
  })

  it("เรียก retrieveCart ด้วย { fresh: true } (ไม่ใช้ data cache ที่ key ผูกกับ token)", async () => {
    retrieveCart.mockResolvedValue({ id: "cart_1", items: [] })
    await renderCartButton()
    expect(retrieveCart).toHaveBeenCalledTimes(1)
    expect(retrieveCart).toHaveBeenCalledWith("cart_1", undefined, { fresh: true })
  })

  it("retrieveCart คืน null (401/อ่านไม่ได้) → CartDropdown ได้ cart = undefined", async () => {
    retrieveCart.mockResolvedValue(null)
    const element = await renderCartButton()
    expect("cart" in element.props).toBe(true)
    expect(element.props.cart).toBeUndefined()
  })

  it("หน้า static (ไม่มี host) คงอ่านใน browser — ไม่เรียก retrieveCart ฝั่ง server", async () => {
    requestHeaders.value = new Headers()
    const element = await renderCartButton()
    expect(element.props.cart).toBeUndefined()
    expect(retrieveCart).not.toHaveBeenCalled()
  })

  describe("ต่อถึง browser: token ถูกปฏิเสธ → nav ไม่แสดงจำนวนเก่า", () => {
    let container: HTMLDivElement
    let root: Root

    beforeEach(() => {
      container = document.createElement("div")
      document.body.appendChild(container)
      root = createRoot(container)
    })

    afterEach(async () => {
      await act(async () => root.unmount())
      container.remove()
    })

    it("server ได้ null แล้ว browser อ่านเองได้ undefined (401) → สถานะ error ไม่มี 'ตะกร้า (n)'", async () => {
      // server: 401 → null; browser (`distinguishUnreadable`): 401 → undefined
      retrieveCart.mockResolvedValueOnce(null).mockResolvedValue(undefined)
      const element = await renderCartButton()
      await act(async () => {
        root.render(element)
      })
      expect(retrieveCart).toHaveBeenLastCalledWith(undefined, undefined, {
        fresh: true,
        distinguishUnreadable: true,
      })
      const link = document.querySelector<HTMLElement>('[data-testid="nav-cart-link"]')!
      expect(link.textContent).not.toMatch(/\(\d+\)/)
    })
  })
})
