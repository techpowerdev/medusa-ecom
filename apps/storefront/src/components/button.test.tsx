// @vitest-environment jsdom
import { act, type ReactElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { Button } from "@/components/button"
import { Button as UiButton, buttonVariants } from "@/components/ui/button"

// SFUI-2 (spec 09 กฎ 3, 14, 20, AC-8): Button มี `isLoading` (แสดงข้อความไทย + disabled ตาม shim เดิม)
// SFUI-7 (กฎ 3, AC-19): `isLoading` อยู่ใน wrapper `@/components/button` ที่ประกอบจาก Button ของ shadcn (ไฟล์ ui = ผล CLI)
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const THAI = /[฀-๿]/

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

function render(ui: ReactElement) {
  act(() => root.render(ui))
  return container
}

// repo ไม่มี @testing-library — ตรวจ accessibility tree แบบเดียวกับ queryByRole/getByRole: element ใต้ aria-hidden="true" ไม่อยู่ใน tree
const hidden = (el: Element, stop: Element) => {
  for (let n: Element | null = el; n && n !== stop.parentElement; n = n.parentElement) {
    if (n.getAttribute("aria-hidden") === "true") return true
  }
  return false
}
/** element role=status ภายใน scope ที่อยู่ใน accessibility tree (เทียบ within(scope).queryByRole("status")) */
const statusInTree = (scope: Element) => [...scope.querySelectorAll('[role="status"]')].filter((el) => !hidden(el, scope))
/** ชื่อของปุ่มจากเนื้อหา (aria-label ของปุ่มมาก่อน; ลูกที่ aria-hidden ไม่นับ — aria-label ของลูกที่อยู่ใน tree นับตาม accname) */
function accessibleName(button: HTMLElement): string {
  const own = button.getAttribute("aria-label")
  if (own) return own
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ""
    if (!(node instanceof Element) || node.getAttribute("aria-hidden") === "true") return ""
    const label = node.getAttribute("aria-label")
    if (label) return ` ${label} `
    return [...node.childNodes].map(walk).join("")
  }
  return [...button.childNodes].map(walk).join("").replace(/\s+/g, " ").trim()
}

describe("Button (wrapper src/components/button.tsx ของ Button ใน src/components/ui)", () => {
  it("isLoading → ปุ่ม disabled และแสดงข้อความภาษาไทยแทน children", () => {
    const el = render(<Button isLoading>ยืนยัน</Button>)
    const button = el.querySelector("button")!
    expect(button.disabled).toBe(true)
    expect(button.textContent).toMatch(THAI)
    expect(button.textContent).not.toContain("ยืนยัน")
    expect(button.getAttribute("data-slot")).toBe("button")
  })

  // SFUI-N1 (กฎ 115a–b, AC-487 — แทนท่อน [role="status"] ของ AC-270): spinner ในปุ่มเป็นของตกแต่ง (aria-hidden) ชื่อปุ่ม = ข้อความอย่างเดียว
  it("AC-487 (SFUI-N1, กฎ 115a–b): isLoading → Spinner aria-hidden + motion-reduce:animate-none อยู่ก่อนข้อความ ไม่มี role=status ใน accessibility tree", () => {
    const button = render(<Button isLoading>ยืนยัน</Button>).querySelector("button")!
    expect(button.disabled).toBe(true)
    expect(accessibleName(button)).toBe("กำลังดำเนินการ...")
    expect(statusInTree(button)).toEqual([])
    const svg = button.querySelector("svg")!
    expect(svg).not.toBeNull()
    expect(svg.getAttribute("aria-hidden")).toBe("true")
    expect(svg.classList.contains("motion-reduce:animate-none")).toBe(true)
    expect(svg.classList.contains("animate-spin")).toBe(true)
    expect(svg.getAttribute("data-icon")).toBe("inline-start")
    expect(button.firstChild).toBe(svg)
    expect(button.textContent).toBe("กำลังดำเนินการ...")
    expect(button.querySelector('[aria-label="Loading"]')).toBeNull()
  })

  it("ไม่ loading → ไม่มี spinner", () => {
    expect(render(<Button>ยืนยัน</Button>).querySelector("svg")).toBeNull()
  })

  it("ไม่ loading → แสดง children และกดได้", () => {
    const button = render(<Button>ยืนยัน</Button>).querySelector("button")!
    expect(button.disabled).toBe(false)
    expect(button.textContent).toBe("ยืนยัน")
  })

  it("isLoading ร่วมกับ disabled={false} ยังคง disabled", () => {
    const button = render(
      <Button isLoading disabled={false}>
        ยืนยัน
      </Button>
    ).querySelector("button")!
    expect(button.disabled).toBe(true)
  })

  it("ไม่ loading → DOM เท่ากับ Button ของ shadcn ทุก attribute (wrapper ไม่เปลี่ยนหน้าตา)", () => {
    const props = { variant: "outline", size: "sm", className: "w-full", "data-testid": "x", type: "submit" } as const
    const ui = render(<UiButton {...props}>ยืนยัน</UiButton>).innerHTML
    expect(render(<Button {...props}>ยืนยัน</Button>).innerHTML).toBe(ui)
    const disabled = render(<UiButton disabled>ยืนยัน</UiButton>).innerHTML
    expect(render(<Button disabled>ยืนยัน</Button>).innerHTML).toBe(disabled)
  })

  it("asChild ไม่ loading → ส่ง class ให้ลูก; asChild + isLoading → render <button> ที่ disabled (Slot ใช้กับข้อความไม่ได้)", () => {
    const child = render(
      <Button asChild>
        <span>ไป</span>
      </Button>
    ).querySelector("span")!
    expect(child.getAttribute("data-slot")).toBe("button")
    const button = render(
      <Button asChild isLoading>
        <span>ไป</span>
      </Button>
    ).querySelector("button")!
    expect(button.disabled).toBe(true)
    expect(button.querySelector("span")).toBeNull()
  })

  // SFUI-N4 (spec 09 กฎ 118a, AC-499): ปุ่มกำลังโหลดมี aria-busy="true" — ตัดสินที่ wrapper ที่เดียว; ไม่โหลด → ไม่มี attribute
  describe("AC-499 (SFUI-N4, กฎ 118a): aria-busy", () => {
    it('isLoading → aria-busy="true" + disabled', () => {
      const button = render(<Button isLoading>ยืนยัน</Button>).querySelector("button")!
      expect(button.getAttribute("aria-busy")).toBe("true")
      expect(button.disabled).toBe(true)
    })

    it("ไม่ส่งอะไร → ไม่มี attribute aria-busy", () => {
      const button = render(<Button>ยืนยัน</Button>).querySelector("button")!
      expect(button.hasAttribute("aria-busy")).toBe(false)
    })

    it('busy → aria-busy="true" + disabled + children เดิม (ไม่แทนด้วย "กำลังดำเนินการ...")', () => {
      const button = render(
        <Button busy>
          <svg data-testid="icon" />
          ลบ
        </Button>
      ).querySelector("button")!
      expect(button.getAttribute("aria-busy")).toBe("true")
      expect(button.disabled).toBe(true)
      expect(button.textContent).toBe("ลบ")
      expect(button.querySelector('[data-testid="icon"]')).not.toBeNull()
      expect(button.textContent).not.toContain("กำลังดำเนินการ")
    })

    it('busy={false} → ไม่มี aria-busy และกดได้', () => {
      const button = render(<Button busy={false}>ลบ</Button>).querySelector("button")!
      expect(button.hasAttribute("aria-busy")).toBe(false)
      expect(button.disabled).toBe(false)
    })

    it('aria-busy={true} ที่ผู้เรียกส่ง + isLoading false → "true" (ไม่บังคับ disabled)', () => {
      const button = render(<Button aria-busy={true}>ลบ</Button>).querySelector("button")!
      expect(button.getAttribute("aria-busy")).toBe("true")
      expect(button.disabled).toBe(false)
    })

    it('aria-busy="true" (string) ที่ผู้เรียกส่ง → "true"', () => {
      const button = render(<Button aria-busy="true">ลบ</Button>).querySelector("button")!
      expect(button.getAttribute("aria-busy")).toBe("true")
    })

    it('aria-busy={false} + isLoading → "true" ({...props} ไม่ทับ)', () => {
      const button = render(
        <Button aria-busy={false} isLoading>
          ลบ
        </Button>
      ).querySelector("button")!
      expect(button.getAttribute("aria-busy")).toBe("true")
    })

    it('aria-busy={false} หรือ "false" และไม่โหลด → ไม่มี attribute (ไม่ render aria-busy="false")', () => {
      expect(render(<Button aria-busy={false}>ลบ</Button>).querySelector("button")!.hasAttribute("aria-busy")).toBe(false)
      expect(render(<Button aria-busy="false">ลบ</Button>).querySelector("button")!.hasAttribute("aria-busy")).toBe(false)
    })
  })

  it('buttonVariants({ variant: "outline", size: "sm" }) คืน string ที่ไม่ว่าง', () => {
    const classes = buttonVariants({ variant: "outline", size: "sm" })
    expect(typeof classes).toBe("string")
    expect(classes.length).toBeGreaterThan(0)
  })
})
