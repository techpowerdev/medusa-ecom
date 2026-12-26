// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { Button } from "@/components/button"

// SFUI-N18 (spec 09 กฎ 134, AC-695): wrapper แทน `transition-all` ของ shadcn ด้วยรายการ property ที่ไม่รวม layout
// (padding/width/height) — ปุ่มจึงไม่ค่อยๆ กว้างขึ้นหลังจบ loading แต่ hover/focus ยังมี transition สี/ring
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const TRANSITION = "transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,box-shadow,opacity]"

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

const classesOf = (ui: React.ReactElement) => {
  act(() => root.render(ui))
  return container.querySelector<HTMLElement>("[data-slot='button']")!.className.split(/\s+/)
}

describe("SFUI-N18 transition ของปุ่ม wrapper", () => {
  it.each([
    ["ปกติ", <Button key="a">บันทึก</Button>],
    ["isLoading", <Button key="b" isLoading>บันทึก</Button>],
    ["busy", <Button key="c" busy>บันทึก</Button>],
    ["size sm + className ของผู้เรียก", <Button key="d" size="sm" className="w-full">บันทึก</Button>],
    [
      "asChild (ลิงก์)",
      <Button key="e" asChild>
        <span>ไปหน้าแรก</span>
      </Button>,
    ],
  ])("%s: ไม่มี transition-all และมีรายการ property ที่ไม่รวม layout", (_name, ui) => {
    const classes = classesOf(ui)
    expect(classes).not.toContain("transition-all")
    expect(classes).toContain(TRANSITION)
  })

  it("className ของผู้เรียกยังมีผล (เช่น w-full) และ transition ที่ผู้เรียกตั้งเองชนะ", () => {
    expect(classesOf(<Button className="w-full">บันทึก</Button>)).toContain("w-full")
    const own = classesOf(<Button className="transition-none">บันทึก</Button>)
    expect(own).toContain("transition-none")
    expect(own).not.toContain(TRANSITION)
  })
})
