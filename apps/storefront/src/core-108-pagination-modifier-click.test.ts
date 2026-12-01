// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { isPlainLeftClick } from "@lib/util/plain-click"

// CORE-108 (spec 01 กฎข้อ 169b, AC-240): คลิกเลขหน้าพร้อม ctrl/meta/shift/alt หรือปุ่มกลาง → ไม่ preventDefault
// (browser เปิด href ในแท็บใหม่) และไม่ router.push/refine; คลิกซ้ายธรรมดา → preventDefault + เรียก 1 ครั้ง
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const push = vi.fn()
const refine = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/th/account/orders",
  useSearchParams: () => new URLSearchParams("page=1"),
}))
vi.mock("react-instantsearch", () => ({
  usePagination: () => ({
    pages: [0, 1, 2],
    currentRefinement: 0,
    nbPages: 3,
    refine,
    createURL: (page: number) => `/th/store?product%5Bpage%5D=${page + 1}`,
  }),
}))

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  push.mockReset()
  refine.mockReset()
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

const render = async (element: ReturnType<typeof createElement>) => {
  await act(async () => {
    root.render(element)
  })
}

const page2Link = () =>
  container.querySelector<HTMLAnchorElement>('a[aria-label="หน้า 2"]')!

/** dispatch click (หรือ auxclick สำหรับปุ่มกลาง) แล้วคืน defaultPrevented */
const click = (init: MouseEventInit) => {
  const event = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    button: 0,
    ...init,
  })
  // jsdom: ลิงก์ <a href> ไม่ navigate จริง แต่ defaultPrevented ยังสะท้อนสิ่งที่ handler ทำ
  act(() => {
    page2Link().dispatchEvent(event)
  })
  return event.defaultPrevented
}

const MODIFIED: [string, MouseEventInit][] = [
  ["metaKey", { metaKey: true }],
  ["ctrlKey", { ctrlKey: true }],
  ["shiftKey", { shiftKey: true }],
  ["altKey", { altKey: true }],
  ["ปุ่มกลาง", { button: 1 }],
]

const renderers: [string, () => Promise<void>, () => ReturnType<typeof vi.fn>][] = [
  [
    "Pagination (store/components/pagination)",
    async () => {
      const { Pagination } = await import("@modules/store/components/pagination")
      await render(createElement(Pagination, { page: 1, totalPages: 3 }))
    },
    () => push,
  ],
  [
    "SearchPagination (store-hits/pagination)",
    async () => {
      const { default: SearchPagination } = await import(
        "@modules/store/components/store-hits/pagination"
      )
      await render(createElement(SearchPagination))
    },
    () => refine,
  ],
]

describe.each(renderers)("CORE-108: %s", (_name, renderIt, navigate) => {
  it.each(MODIFIED)("คลิกพร้อม %s → ไม่ preventDefault และไม่ navigate เอง", async (_k, init) => {
    await renderIt()
    expect(click(init)).toBe(false)
    expect(navigate()).not.toHaveBeenCalled()
  })

  it("คลิกซ้ายธรรมดา → preventDefault + navigate 1 ครั้ง", async () => {
    await renderIt()
    expect(click({})).toBe(true)
    expect(navigate()).toHaveBeenCalledTimes(1)
  })
})

describe("CORE-108: isPlainLeftClick", () => {
  const ev = (init: Partial<MouseEvent>) =>
    ({ button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...init }) as MouseEvent

  it("ปุ่มซ้ายไม่มี modifier → true", () => {
    expect(isPlainLeftClick(ev({}))).toBe(true)
  })

  it.each(MODIFIED)("%s → false", (_k, init) => {
    expect(isPlainLeftClick(ev(init as Partial<MouseEvent>))).toBe(false)
  })
})
