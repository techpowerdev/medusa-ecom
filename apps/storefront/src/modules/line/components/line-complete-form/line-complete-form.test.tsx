// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// LINE-6b (spec 11 กฎ 16; qa #817): วางรหัสที่มีช่องว่าง/ขีด ("123 456") ในช่องรหัส → เหลือเลข 6 หลัก "123456"
// (maxLength={6} ของ browser ตัดค่าที่วางก่อน schema จะตัดช่องว่าง) — render component จริง mock เฉพาะ server action
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const requestLineEmailCode = vi.fn()
vi.mock("@lib/data/line-auth", () => ({
  requestLineEmailCode: (...a: unknown[]) => requestLineEmailCode(...a),
  confirmLineEmailCode: vi.fn(async () => null),
}))
// LINE-8a: ฟอร์มเลือก action ตาม actor — ของ portal ไม่ถูกเรียกใน test นี้ (ค่าเริ่มต้น actor = customer)
vi.mock("@lib/data/affiliate-portal", () => ({
  requestAffiliateLineEmailCode: vi.fn(async () => null),
  confirmAffiliateLineEmailCode: vi.fn(async () => null),
}))

import LineCompleteForm from "./index"

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  requestLineEmailCode.mockResolvedValue({ state: "code_sent", email: "a@example.com" })
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const byTestId = (id: string) => container.querySelector(`[data-testid="${id}"]`) as HTMLInputElement | null

/** พิมพ์ค่าลงช่องแบบ React (setter ของ prototype + event input) */
const typeInto = (input: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value)
  input.dispatchEvent(new Event("input", { bubbles: true }))
}

const paste = (input: HTMLInputElement, text: string) => {
  const event = new Event("paste", { bubbles: true, cancelable: true })
  Object.defineProperty(event, "clipboardData", { value: { getData: () => text } })
  input.dispatchEvent(event)
  return event
}

async function openCodeStep() {
  await act(async () => root.render(<LineCompleteForm countryCode="th" returnTo={null} />))
  await act(async () => typeInto(byTestId("line-complete-email-input")!, "a@example.com"))
  await act(async () => {
    byTestId("line-complete-email-form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
  })
  await vi.waitFor(() => expect(byTestId("line-complete-code-input")).not.toBeNull())
  return byTestId("line-complete-code-input")!
}

describe("ช่องรหัส line-complete-code-input", () => {
  it("attribute ตามกฎ 16 ยังอยู่", async () => {
    const input = await openCodeStep()
    expect(input.getAttribute("type")).toBe("text")
    expect(input.getAttribute("inputmode")).toBe("numeric")
    expect(input.getAttribute("maxlength")).toBe("6")
    expect(input.getAttribute("autocomplete")).toBe("one-time-code")
  })

  it.each([
    ["123 456", "123456"],
    ["123-456", "123456"],
    [" 12 34 56 \n", "123456"],
    ["รหัส: 987654", "987654"],
    ["1234567890", "123456"],
  ])("วาง %j → %j", async (text, expected) => {
    const input = await openCodeStep()
    let event!: Event
    await act(async () => {
      event = paste(input, text)
    })
    expect(event.defaultPrevented).toBe(true)
    expect(input.value).toBe(expected)
  })

  it("พิมพ์/เติมอัตโนมัติที่มีอักขระอื่น → เหลือแต่ตัวเลข", async () => {
    const input = await openCodeStep()
    await act(async () => typeInto(input, "12a 3"))
    expect(input.value).toBe("123")
  })
})
