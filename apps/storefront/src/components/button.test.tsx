// @vitest-environment jsdom
import { act, createRef, type ReactElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { Button } from "@/components/button"
import { Button as UiButton, buttonVariants } from "@/components/ui/button"
import { SubmitButton } from "@modules/checkout/components/submit-button"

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

  // SFUI-N18 (กฎ 134): ต่างจาก shadcn ที่เดียวคือ transition (wrapper ส่ง class transition ที่ไม่รวม layout ทับ `transition-all`)
  it("ไม่ loading → DOM เท่ากับ Button ของ shadcn ทุก attribute ยกเว้น transition (wrapper ไม่เปลี่ยนหน้าตา)", () => {
    const TRANSITION =
      "transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,box-shadow,opacity]"
    const props = { variant: "outline", size: "sm", className: "w-full", "data-testid": "x", type: "submit" } as const
    const ui = render(
      <UiButton {...props} className={`${TRANSITION} w-full`}>
        ยืนยัน
      </UiButton>
    ).innerHTML
    expect(render(<Button {...props}>ยืนยัน</Button>).innerHTML).toBe(ui)
    const disabled = render(
      <UiButton disabled className={TRANSITION}>
        ยืนยัน
      </UiButton>
    ).innerHTML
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

  // SFUI-N13 (spec 09 กฎ 127, AC-547 — Q-R69-1 = ข): คง disabled + aria-busy ระหว่าง busy แล้วคืน focus ให้ปุ่มเมื่อ busy จบ
  // เฉพาะเมื่อปุ่มถือ focus ตอนเริ่ม busy และ focus ยังหลุดอยู่ (body/null) — jsdom ไม่ทำ focus fixup เอง จึงจำลองการหลุดระหว่าง busy
  // (blur() ของ jsdom ไม่ทำงานกับ <button disabled> เพราะไม่ใช่ focusable area → ย้าย focus ไป element ชั่วคราวแล้วถอดออก = activeElement เป็น body)
  describe("AC-547 (SFUI-N13, กฎ 127): คืน focus เมื่อ busy จบ", () => {
    const btn = () => container.querySelector("button")!
    const focused = () => document.activeElement
    const dropFocus = () => {
      btn().blur()
      const tmp = document.createElement("input")
      document.body.appendChild(tmp)
      tmp.focus()
      tmp.remove()
      expect(focused()).toBe(document.body)
    }

    it.each([
      ["busy", (on: boolean) => <Button busy={on} data-testid="b">ลบ</Button>],
      ["isLoading", (on: boolean) => <Button isLoading={on} data-testid="b">ยืนยัน</Button>],
      ["SubmitButton isLoading (จากภายนอก)", (on: boolean) => <SubmitButton isLoading={on} data-testid="b">บันทึก</SubmitButton>],
    ] as const)("%s: ปุ่มถือ focus → busy → blur → จบ → focus กลับที่ปุ่ม", (_name, ui) => {
      render(ui(false))
      btn().focus()
      expect(focused()).toBe(btn())
      render(ui(true))
      // (2) ระหว่าง busy คง disabled + aria-busy (กันกดซ้ำ — AC-499)
      expect(btn().disabled).toBe(true)
      expect(btn().getAttribute("aria-busy")).toBe("true")
      dropFocus()
      render(ui(false))
      expect(btn().disabled).toBe(false)
      expect(focused()).toBe(btn())
    })

    it("ระหว่าง busy ผู้ใช้ย้าย focus ไป input อื่น → จบแล้ว focus ยังอยู่ที่ input (ไม่แย่ง)", () => {
      const ui = (on: boolean) => (
        <>
          <Button busy={on}>ลบ</Button>
          <input data-testid="other" />
        </>
      )
      render(ui(false))
      btn().focus()
      render(ui(true))
      const input = container.querySelector("input")!
      input.focus()
      render(ui(false))
      expect(focused()).toBe(input)
    })

    it("ปุ่มไม่ได้ถือ focus ตอนเริ่ม busy → จบแล้ว activeElement ไม่เปลี่ยน", () => {
      render(<Button busy={false}>ลบ</Button>)
      expect(focused()).toBe(document.body)
      render(<Button busy>ลบ</Button>)
      render(<Button busy={false}>ลบ</Button>)
      expect(focused()).toBe(document.body)
    })

    it("busy จบแต่ผู้เรียกส่ง disabled → ไม่ focus", () => {
      render(<Button busy={false}>ลบ</Button>)
      btn().focus()
      render(<Button busy>ลบ</Button>)
      dropFocus()
      render(
        <Button busy={false} disabled>
          ลบ
        </Button>
      )
      expect(btn().disabled).toBe(true)
      expect(focused()).toBe(document.body)
    })

    it("busy ค้างแล้ว disabled ของผู้เรียกเปลี่ยนระหว่างนั้น → ยังจำ focus ตอนเริ่ม busy (คืนเมื่อจบ)", () => {
      render(<Button busy={false}>ลบ</Button>)
      btn().focus()
      render(<Button busy>ลบ</Button>)
      dropFocus()
      render(
        <Button busy disabled>
          ลบ
        </Button>
      )
      render(<Button busy={false}>ลบ</Button>)
      expect(focused()).toBe(btn())
    })

    it("unmount ระหว่าง busy (ลบสำเร็จ/เปลี่ยนหน้า) → ไม่ throw", () => {
      render(<Button busy={false}>ลบ</Button>)
      btn().focus()
      render(<Button busy>ลบ</Button>)
      expect(() => render(<p>ว่าง</p>)).not.toThrow()
      expect(container.querySelector("button")).toBeNull()
    })

    it("asChild + isLoading (Slot ↔ <button> remount) → ไม่ throw และจบแล้วได้ลูกของ asChild คืนที่เชื่อมกับ DOM", () => {
      const ui = (on: boolean) => (
        <Button asChild isLoading={on}>
          <a href="#x" data-testid="link">
            ไป
          </a>
        </Button>
      )
      render(ui(false))
      const before = container.querySelector("a")!
      before.focus()
      expect(focused()).toBe(before)
      expect(() => render(ui(true))).not.toThrow()
      expect(btn().disabled).toBe(true)
      expect(() => render(ui(false))).not.toThrow()
      const after = container.querySelector("a")!
      expect(after.isConnected).toBe(true)
      expect(after.getAttribute("data-slot")).toBe("button")
    })

    it("ref ของผู้เรียก (object + function) ได้ HTMLButtonElement", () => {
      const objectRef = createRef<HTMLButtonElement>()
      let fnNode: HTMLButtonElement | null = null
      render(
        <>
          <Button ref={objectRef}>ก</Button>
          <Button ref={(node) => void (fnNode = node)} busy>
            ข
          </Button>
        </>
      )
      const [a, b] = container.querySelectorAll("button")
      expect(objectRef.current).toBeInstanceOf(HTMLButtonElement)
      expect(objectRef.current).toBe(a)
      expect(fnNode).toBeInstanceOf(HTMLButtonElement)
      expect(fnNode).toBe(b)
    })
  })

  it('buttonVariants({ variant: "outline", size: "sm" }) คืน string ที่ไม่ว่าง', () => {
    const classes = buttonVariants({ variant: "outline", size: "sm" })
    expect(typeof classes).toBe("string")
    expect(classes.length).toBeGreaterThan(0)
  })
})
