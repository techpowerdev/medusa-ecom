// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// XP-N37 (spec 12 AC-478; spec 09 กฎ 115): Spinner ในปุ่มส่งระหว่างอัปเอกสาร — หยุดหมุนเมื่อเครื่องตั้ง reduce motion
// และซ่อนจาก screen reader (ข้อความปุ่มบอกสถานะแล้ว) · render Spinner ของจริง (ไม่ mock)
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

vi.mock("@lib/data/affiliate-portal", () => ({
  finishAffiliateRegistration: vi.fn(),
  uploadAffiliatePayeeDocument: vi.fn(),
}))

import { UploadingLabel } from "./register-upload"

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

describe("UploadingLabel — spinner (AC-478)", () => {
  it("svg มี animate-spin + motion-reduce:animate-none และ aria-hidden=true (คง aria-label AC-270)", () => {
    act(() => root.render(<UploadingLabel />))
    const svg = container.querySelector("svg")
    expect(svg).not.toBeNull()
    expect(svg!.classList.contains("animate-spin")).toBe(true)
    expect(svg!.classList.contains("motion-reduce:animate-none")).toBe(true)
    expect(svg!.getAttribute("aria-hidden")).toBe("true")
    expect(svg!.getAttribute("aria-label")).toBe("กำลังโหลด")
    expect(container.textContent).toContain("กำลังอัปโหลดเอกสาร…")
  })
})
