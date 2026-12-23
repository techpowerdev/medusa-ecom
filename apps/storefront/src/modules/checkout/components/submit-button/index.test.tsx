// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { SubmitButton } from "./index"

// XP-N40 (spec 12 กฎ 46, AC-531 (1)): SubmitButton ส่ง `busy` ต่อให้ wrapper Button (กฎ 118a ของ spec 09) — render ของจริง ไม่ mock Button/Spinner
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

const button = () => container.querySelector("button") as HTMLButtonElement

describe("SubmitButton busy (AC-531 (1))", () => {
  it("busy → aria-busy=\"true\" + disabled และคง children เดิม (ไม่ใช่ข้อความ loading ทั่วไป)", () => {
    act(() =>
      root.render(
        <form>
          <SubmitButton busy data-testid="submit">
            <span data-testid="child">กำลังอัปโหลดเอกสาร…</span>
          </SubmitButton>
        </form>
      )
    )
    expect(button().getAttribute("aria-busy")).toBe("true")
    expect(button().disabled).toBe(true)
    expect(container.querySelector('[data-testid="child"]')).not.toBeNull()
    expect(button().textContent).not.toContain("กำลังดำเนินการ...")
  })

  it("ไม่ส่ง busy → ไม่มี attribute aria-busy และไม่ disabled (ผู้เรียกเดิมได้ผลเหมือนเดิม)", () => {
    act(() =>
      root.render(
        <form>
          <SubmitButton data-testid="submit">สมัคร</SubmitButton>
        </form>
      )
    )
    expect(button().hasAttribute("aria-busy")).toBe(false)
    expect(button().disabled).toBe(false)
    expect(button().textContent).toBe("สมัคร")
  })
})
