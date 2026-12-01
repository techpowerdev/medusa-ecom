// @vitest-environment jsdom
import fs from "node:fs"
import path from "node:path"
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { CART_UPDATED_EVENT } from "@lib/util/cart-events"
import { navCartState } from "@lib/util/nav-cart-state"

// CORE-97 (spec 01 กฎข้อ 153, AC-194): ตะกร้าใน nav — (b) server ส่ง null หลัง logout → ป้ายไม่ค้าง client cart เก่า;
// (c) อ่าน cart ไม่ได้ (undefined) → สถานะ error ไม่ใช่ "ตะกร้า (0)"; (d) การตัดสินสถานะเป็น helper ที่มีชื่อ;
// (a) static: ลิงก์อยู่ใน PopoverAnchor ไม่ซ้อนในปุ่ม
const SOURCE = path.resolve(__dirname, "modules/layout/components/cart-dropdown/index.tsx")
const EMPTY_TEXT = "ตะกร้าของคุณยังว่างอยู่"

const nav = vi.hoisted(() => ({ pathname: "/th" }))
const retrieveCart = vi.hoisted(() => vi.fn())

vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }))
vi.mock("@lib/data/cart", () => ({ retrieveCart, deleteLineItem: vi.fn() }))
vi.mock("@lib/data/flash-sales", () => ({ getCartFlashAllocations: vi.fn().mockResolvedValue(null) }))
vi.mock("@modules/products/components/thumbnail", () => ({ default: () => null }))
vi.mock("@modules/common/components/localized-client-link", () => ({
  default: ({ children, href: _href, passHref: _p, ...rest }: Record<string, unknown>) =>
    createElement("a", rest, children as never),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const cart = (quantity: number) =>
  ({
    id: "cart_1",
    currency_code: "thb",
    items: [{ id: "item_1", title: "เสื้อยืด", quantity, created_at: "2026-11-03T00:00:00Z" }],
  }) as never

let container: HTMLDivElement
let root: Root

const render = async (props: { cart?: unknown }) => {
  const { default: CartDropdown } = await import("@modules/layout/components/cart-dropdown")
  await act(async () => {
    root.render(createElement(CartDropdown, props as never))
  })
}

const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
const label = () => byTestId("nav-cart-link")!.textContent
const hover = async () => {
  await act(async () => {
    byTestId("nav-cart-link")!.dispatchEvent(
      new MouseEvent("mouseover", { bubbles: true, relatedTarget: document.body })
    )
  })
}

describe("CORE-97 (d): navCartState", () => {
  it("client ยังไม่อ่าน → ค่าจาก server (undefined = ยังไม่รู้)", () => {
    expect(navCartState(undefined, undefined)).toBeUndefined()
    expect(navCartState(null, undefined)).toBeNull()
    expect(navCartState(cart(2), undefined)).toEqual(cart(2))
  })

  it("server ส่ง cart → ใช้ของ server; server ไม่รู้/ไม่มี → ค่าที่ client อ่านทีหลัง", () => {
    expect(navCartState(cart(2), cart(1))).toEqual(cart(2))
    expect(navCartState(undefined, cart(1))).toEqual(cart(1))
    expect(navCartState(undefined, null)).toBeNull()
    expect(navCartState(null, cart(1))).toEqual(cart(1))
  })
})

describe("CORE-97 (b)(c): CartDropdown", () => {
  beforeEach(() => {
    nav.pathname = "/th"
    retrieveCart.mockReset()
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  it("(b) หน้า static อ่าน cart 1 ชิ้น → หน้า dynamic → logout (server ส่ง null) → ป้ายไม่ค้าง (1)", async () => {
    retrieveCart.mockResolvedValue(cart(1))
    await render({})
    expect(label()).toBe("ตะกร้า (1)")
    nav.pathname = "/th/account"
    await render({ cart: cart(1) })
    expect(label()).toBe("ตะกร้า (1)")
    await render({ cart: null })
    expect(label()).toBe("ตะกร้า (0)")
    expect(retrieveCart).toHaveBeenCalledTimes(1)
    // qa #703: จำนวน 1 → 0 จากการล้าง (ไม่ใช่ลูกค้าแก้ cart) → แผงไม่เปิดเอง
    expect(byTestId("nav-cart-dropdown")).toBeNull()
  })

  it("(b) หน้า static ตรงไป logout (undefined → null) → ป้าย (0)", async () => {
    retrieveCart.mockResolvedValue(cart(1))
    await render({})
    expect(label()).toBe("ตะกร้า (1)")
    await render({ cart: null })
    expect(label()).toBe("ตะกร้า (0)")
    expect(byTestId("nav-cart-dropdown")).toBeNull()
  })

  it("พฤติกรรมเดิม: server ไม่มี cart แล้วลูกค้าเพิ่มของ (event) → แผงเปิดเอง", async () => {
    nav.pathname = "/th/store"
    retrieveCart.mockResolvedValue(cart(1))
    await render({ cart: null })
    expect(byTestId("nav-cart-dropdown")).toBeNull()
    await act(async () => {
      window.dispatchEvent(new Event(CART_UPDATED_EVENT))
    })
    expect(label()).toBe("ตะกร้า (1)")
    expect(byTestId("nav-cart-dropdown")).not.toBeNull()
  })

  it("(c) อ่านไม่ได้ (undefined) → ป้ายไม่มีตัวเลข ไม่ busy และ dropdown แสดง nav-cart-dropdown-error", async () => {
    retrieveCart.mockResolvedValue(undefined)
    await render({})
    expect(label()).toBe("ตะกร้า")
    expect(byTestId("nav-cart-link")!.hasAttribute("aria-busy")).toBe(false)
    await hover()
    expect(byTestId("nav-cart-dropdown-error")).not.toBeNull()
    expect(byTestId("nav-cart-dropdown")!.textContent).not.toContain(EMPTY_TEXT)
  })

  it("(c) อ่านไม่ได้แล้ว pathname เปลี่ยน → อ่านใหม่ 1 ครั้ง (กฎข้อ 135 เดิม) สำเร็จแสดงจำนวน", async () => {
    retrieveCart.mockResolvedValueOnce(undefined).mockResolvedValueOnce(cart(2))
    await render({})
    nav.pathname = "/th/store"
    await render({})
    expect(retrieveCart).toHaveBeenCalledTimes(2)
    expect(label()).toBe("ตะกร้า (2)")
  })

  it("(c) nav เรียก retrieveCart ทาง distinguishUnreadable (อาร์กิวเมนต์ 3 ตัวแบบเดิมของ isNavCartReadBody)", async () => {
    retrieveCart.mockResolvedValue(null)
    await render({})
    expect(retrieveCart).toHaveBeenCalledWith(undefined, undefined, { fresh: true, distinguishUnreadable: true })
  })
})

describe("CORE-97 (a): static — nav-cart-link อยู่ใน PopoverAnchor ไม่ซ้อนในปุ่ม (AC-194)", () => {
  // ตัด comment ก่อน (comment อธิบายกฎอย่าง "ไม่ซ้อน <Button> ใน <a>" ไม่ใช่โค้ด)
  const src = fs
    .readFileSync(SOURCE, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")

  /** ช่วงของ element `<Tag ...>…</Tag>` (ไม่นับแบบ self-closing) ที่ไม่มี `asChild` (asChild = render ลูกแทนตัวเอง ไม่ซ้อน) */
  const wrappers = (code: string, tag: string, { skipAsChild }: { skipAsChild: boolean }) => {
    const spans: string[] = []
    const open = new RegExp(`<${tag}(?=[\\s>])([^>]*)>`, "g")
    for (let m = open.exec(code); m; m = open.exec(code)) {
      if (m[1].trimEnd().endsWith("/")) continue
      if (skipAsChild && /\basChild\b/.test(m[1])) continue
      const end = code.indexOf(`</${tag}>`, m.index)
      spans.push(code.slice(m.index, end === -1 ? undefined : end))
    }
    return spans
  }

  const nestedLinks = (code: string) =>
    [
      ...wrappers(code, "PopoverTrigger", { skipAsChild: false }),
      ...wrappers(code, "button", { skipAsChild: false }),
      ...wrappers(code, "Button", { skipAsChild: true }),
    ].filter((span) => /<a[\s>]|<LocalizedClientLink[\s>]/.test(span))

  const linkInsideAnchor = (code: string) =>
    wrappers(code, "PopoverAnchor", { skipAsChild: false }).some((span) =>
      span.includes('data-testid="nav-cart-link"')
    )

  it("nav-cart-link อยู่ภายใน PopoverAnchor และไม่มีลิงก์ใน PopoverTrigger/<button/<Button", () => {
    expect(linkInsideAnchor(src)).toBe(true)
    expect(nestedLinks(src)).toEqual([])
  })

  it("mutation: ห่อลิงก์ด้วย PopoverTrigger → ล้ม", () => {
    const mutated = src
      .replace("<PopoverAnchor asChild>", "<PopoverTrigger asChild>")
      .replace("</PopoverAnchor>", "</PopoverTrigger>")
    expect(mutated).not.toBe(src)
    expect(linkInsideAnchor(mutated)).toBe(false)
    expect(nestedLinks(mutated)).not.toEqual([])
  })

  it("mutation: ห่อลิงก์ด้วย <button> ภายใน PopoverAnchor → ล้ม", () => {
    const at = src.search(/<LocalizedClientLink(?=[^>]*data-testid="nav-cart-link")/)
    const close = src.indexOf("</LocalizedClientLink>", at) + "</LocalizedClientLink>".length
    const mutated = `${src.slice(0, at)}<button>${src.slice(at, close)}</button>${src.slice(close)}`
    expect(mutated).not.toBe(src)
    expect(nestedLinks(mutated)).not.toEqual([])
  })
})
