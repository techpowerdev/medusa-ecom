// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// GB-N30 (spec 04 กฎ 86, AC-698): wrapper `SwipeRow` (src/components/carousel.tsx) เคารพ `prefers-reduced-motion: reduce`
// — ส่ง option `duration: 0` ให้ Embla (scrollNext/scrollPrev/คีย์บอร์ดเลื่อนทันที) และหลังปล่อยนิ้ว/เมาส์ (`pointerUp`) กระโดดไป snap ที่เลือก
// (`scrollTo(index, true)`) แทนการไหล; ไม่ reduce → option เดิม (ไม่มี `duration`) และไม่ฟัง `pointerUp`
// ใช้ Carousel ของ shadcn จริง (`src/components/ui/carousel.tsx`) — mock เฉพาะ hook ของ Embla (jsdom ไม่มี layout) · พฤติกรรมจริงตรวจใน e2e AC-699
type Handler = (api: FakeApi) => void
type FakeApi = ReturnType<typeof fakeApi>

const { emblaCalls, apis } = vi.hoisted(() => ({
  emblaCalls: [] as Record<string, unknown>[],
  apis: [] as FakeApi[],
}))

function fakeApi() {
  const handlers: Record<string, Handler[]> = {}
  const api = {
    handlers,
    on: vi.fn((event: string, fn: Handler) => {
      ;(handlers[event] ??= []).push(fn)
      return api
    }),
    off: vi.fn((event: string, fn: Handler) => {
      handlers[event] = (handlers[event] ?? []).filter((h) => h !== fn)
      return api
    }),
    emit: (event: string) => (handlers[event] ?? []).forEach((fn) => fn(api)),
    canScrollPrev: () => false,
    canScrollNext: () => true,
    selectedScrollSnap: () => 2,
    scrollTo: vi.fn(),
  }
  return api
}

vi.mock("embla-carousel-react", () => ({
  default: (opts: Record<string, unknown>) => {
    emblaCalls.push(opts)
    apis[0] ??= fakeApi()
    return [() => {}, apis[0]]
  },
}))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let reduce = false
let container: HTMLDivElement
let root: Root
const listeners: ((e: { matches: boolean }) => void)[] = []

beforeEach(() => {
  emblaCalls.length = 0
  apis.length = 0
  listeners.length = 0
  reduce = false
  window.matchMedia = ((media: string) =>
    ({
      media,
      matches: media === "(prefers-reduced-motion: reduce)" ? reduce : false,
      addEventListener: (_: string, fn: (e: { matches: boolean }) => void) => {
        if (media === "(prefers-reduced-motion: reduce)") listeners.push(fn)
      },
      removeEventListener: () => {},
    }) as unknown as MediaQueryList) as typeof window.matchMedia
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

async function show() {
  const { SwipeRow, SwipeRowItem } = await import("@/components/carousel")
  await act(async () => {
    root.render(
      <SwipeRow label="แคมเปญที่กำลังจัด">
        <SwipeRowItem>ก</SwipeRowItem>
        <SwipeRowItem>ข</SwipeRowItem>
        <SwipeRowItem>ค</SwipeRowItem>
      </SwipeRow>
    )
  })
}

const lastOpts = () => emblaCalls[emblaCalls.length - 1]

describe("GB-N30 carousel เคารพ prefers-reduced-motion (AC-698)", () => {
  it("reduce → Embla ได้ duration 0 และ pointerUp กระโดดไป snap ที่เลือก (jump)", async () => {
    reduce = true
    await show()
    expect(lastOpts()).toMatchObject({ duration: 0 })
    // option เดิมของกฎ 79 ยังอยู่
    expect(lastOpts()).toHaveProperty("align")
    expect(lastOpts()).toMatchObject({ breakpoints: { "(min-width: 1024px)": { active: false } } })
    act(() => apis[0].emit("pointerUp"))
    expect(apis[0].scrollTo).toHaveBeenCalledWith(2, true)
  })

  it("ไม่ reduce → ไม่มี duration (ค่าเริ่มต้นของ Embla) และ pointerUp ไม่ jump", async () => {
    await show()
    expect(lastOpts()).not.toHaveProperty("duration")
    act(() => apis[0].emit("pointerUp"))
    expect(apis[0].scrollTo).not.toHaveBeenCalled()
  })

  it("เปลี่ยนค่า prefers-reduced-motion ระหว่างเปิดหน้า → option ตามค่าใหม่", async () => {
    await show()
    expect(lastOpts()).not.toHaveProperty("duration")
    reduce = true
    act(() => listeners.forEach((fn) => fn({ matches: true })))
    expect(lastOpts()).toMatchObject({ duration: 0 })
  })
})
