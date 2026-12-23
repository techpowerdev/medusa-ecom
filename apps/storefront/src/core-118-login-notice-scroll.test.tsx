// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CORE-118 (spec 01 กฎข้อ 179, AC-303 unit): หน้า login ที่มี notice — notice ถูก header sticky บัง (top < header.bottom)
// → scrollIntoView({ block: "nearest" }) 1 ครั้ง; ไม่ถูกบัง/ไม่มี notice → ไม่ scroll (ห้าม block "start")
const search = vi.hoisted(() => ({ current: new URLSearchParams() }))

vi.mock("next/navigation", () => ({
  useSearchParams: () => search.current,
}))
vi.mock("@modules/account/components/login", () => ({ default: () => null }))
vi.mock("@modules/account/components/register", () => ({ default: () => null }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const HEADER_BOTTOM = 64
const rect = (top: number, height: number) =>
  ({ top, bottom: top + height, left: 0, right: 0, width: 0, height, x: 0, y: top, toJSON: () => ({}) }) as DOMRect

describe("LoginTemplate — notice ไม่ถูก header บัง (CORE-118)", () => {
  let container: HTMLDivElement
  let header: HTMLElement
  let root: Root
  let noticeTop = 0
  const scrollIntoView = vi.fn()
  const originalRect = HTMLElement.prototype.getBoundingClientRect

  beforeEach(() => {
    header = document.createElement("header")
    document.body.appendChild(header)
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
    scrollIntoView.mockClear()
    HTMLElement.prototype.scrollIntoView = scrollIntoView
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (this.tagName === "HEADER") return rect(0, HEADER_BOTTOM)
      if (this.getAttribute("role") === "status") return rect(noticeTop, 56)
      return rect(0, 0)
    }
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    header.remove()
    HTMLElement.prototype.getBoundingClientRect = originalRect
    search.current = new URLSearchParams()
  })

  const renderLogin = async (query: string) => {
    search.current = new URLSearchParams(query)
    const { default: LoginTemplate } = await import("@modules/account/templates/login-template")
    await act(async () => {
      root.render(createElement(LoginTemplate))
    })
  }

  it.each([
    ["session_expired", "login-session-expired-notice", -300],
    ["session_expired", "login-session-expired-notice", 30],
    ["payment_received", "login-payment-received-notice", -40],
  ])("notice=%s → %s ถูกบัง (top %d < header.bottom) → scrollIntoView({ block: 'nearest' }) 1 ครั้ง", async (notice, testId, top) => {
    noticeTop = top
    await renderLogin(`notice=${notice}`)
    const el = container.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
    expect(el).not.toBeNull()
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" })
    expect(scrollIntoView.mock.contexts[0]).toBe(el)
    // scroll-margin-top จาก custom property ตัวเดียวกับกฎ 111 spec 09 (SFUI-N14 กฎ 128) — nearest เว้นระยะใต้ header
    expect(el?.className.split(/\s+/)).toContain("scroll-mt-(--focus-scroll-margin)")
  })

  it.each([HEADER_BOTTOM, 192, 144])("notice ไม่ถูกบัง (top %d ≥ header.bottom) → ไม่ scroll", async (top) => {
    noticeTop = top
    await renderLogin("notice=session_expired")
    expect(container.querySelector('[data-testid="login-session-expired-notice"]')).not.toBeNull()
    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it.each(["", "notice=x"])("ไม่มี notice (%j) → ไม่ scroll", async (query) => {
    noticeTop = -300
    await renderLogin(query)
    expect(container.querySelector('[role="status"]')).toBeNull()
    expect(scrollIntoView).not.toHaveBeenCalled()
  })
})
