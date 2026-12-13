// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { HttpTypes } from "@medusajs/types"

// SFUI-26c (spec 09 กฎ 94, 99, 100, 102a; AC-265 ส่วนชื่อ): ฟอร์มชื่อในหน้าโปรไฟล์ — render จริง (RHF + Field + Input ของ ui/) mock แค่ server action
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const updateCustomerName = vi.fn()
vi.mock("@lib/data/customer", () => ({
  updateCustomerName: (...a: unknown[]) => updateCustomerName(...a),
}))

import { profilePasswordSchema } from "@lib/forms/profile"
import { tooShortMessage } from "@lib/util/field-validation"

import ProfileName from "./index"
import ProfilePassword from "../profile-password"

const customer = { first_name: "สมชาย", last_name: "ใจดี" } as HttpTypes.StoreCustomer

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  updateCustomerName.mockReset()
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const $ = (testId: string) => container.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
const input = (testId: string) => $(testId) as HTMLInputElement

const type = async (testId: string, value: string) => {
  await act(async () => {
    const el = input(testId)
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, value)
    el.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

const click = async (testId: string, within: HTMLElement = container) => {
  await act(async () => within.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!.click())
}

const errorMessageText = () => $("error-message")?.textContent?.trim() ?? ""

describe("ProfileName (SFUI-26c)", () => {
  // LINE-7 (qa #818): บัญชีที่สมัครด้วย LINE ไม่มีนามสกุล (spec 11 กฎ 7f) — ห้ามแสดง "null"/"undefined" ต่อท้ายชื่อ
  it.each([
    [{ first_name: "ลูกค้า LINE", last_name: null }, "ลูกค้า LINE"],
    [{ first_name: "ลูกค้า LINE", last_name: "" }, "ลูกค้า LINE"],
    [{ first_name: null, last_name: "ใจดี" }, "ใจดี"],
    [{ first_name: "สมชาย", last_name: "ใจดี" }, "สมชาย ใจดี"],
  ])("current-info ของชื่อ %j → %s", async (name, expected) => {
    await act(async () => root.render(<ProfileName customer={name as unknown as HttpTypes.StoreCustomer} />))
    expect($("current-info")?.textContent).toBe(expected)
  })

  it("ค่าเริ่มต้น = ชื่อปัจจุบัน, label มี * แบบ aria-hidden, ไม่มี aria-invalid", async () => {
    await act(async () => root.render(<ProfileName customer={customer} />))
    expect(input("first-name-input").value).toBe("สมชาย")
    expect(input("last-name-input").value).toBe("ใจดี")
    expect(input("first-name-input").required).toBe(true)
    expect(input("first-name-input").hasAttribute("aria-invalid")).toBe(false)
    expect($("first-name-input-label")?.querySelector('[aria-hidden="true"]')?.textContent).toBe("*")
    expect(container.querySelector("form")?.noValidate).toBe(true)
  })

  it("ช่องว่างล้วน → error ใต้ช่องจาก client, ไม่เรียก action, ไม่มี error ระดับฟอร์ม (กฎ 102a)", async () => {
    await act(async () => root.render(<ProfileName customer={customer} />))
    await type("first-name-input", "  \u200B ")
    await click("save-button")

    expect(updateCustomerName).not.toHaveBeenCalled()
    const error = $("first-name-input-error")
    expect(error?.textContent).toBe("กรุณากรอกชื่อ")
    const el = input("first-name-input")
    expect(el.getAttribute("aria-invalid")).toBe("true")
    expect(el.getAttribute("aria-describedby")).toBe(error!.id)
    expect(document.activeElement).toBe(el)
    expect(errorMessageText()).toBe("")

    // กฎ 100b: แก้จนผ่าน → error หาย
    await type("first-name-input", "สมหญิง")
    expect($("first-name-input-error")).toBeNull()
    expect(input("first-name-input").hasAttribute("aria-invalid")).toBe(false)
  })

  it("server คืน fieldErrors → แสดงใต้ช่อง ไม่ใช่ระดับฟอร์ม", async () => {
    updateCustomerName.mockResolvedValue({ success: false, error: null, fieldErrors: { last_name: "กรุณากรอกนามสกุล" } })
    await act(async () => root.render(<ProfileName customer={customer} />))
    await click("save-button")

    expect(updateCustomerName).toHaveBeenCalledTimes(1)
    const fd = updateCustomerName.mock.calls[0][1] as FormData
    expect(Object.fromEntries(fd.entries())).toEqual({ first_name: "สมชาย", last_name: "ใจดี" })
    expect($("last-name-input-error")?.textContent).toBe("กรุณากรอกนามสกุล")
    expect(input("last-name-input").getAttribute("aria-invalid")).toBe("true")
    expect(errorMessageText()).toBe("")
  })

  it("error ของ API → ระดับฟอร์ม (error-message) และไม่มีช่องใด aria-invalid; action throw → ข้อความไทยทั่วไป", async () => {
    updateCustomerName.mockRejectedValue(new Error("network"))
    await act(async () => root.render(<ProfileName customer={customer} />))
    await type("first-name-input", "สมหญิง")
    await click("save-button")

    expect(errorMessageText()).toBe("บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง")
    expect(container.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0)
    // ค่าที่กรอกคงอยู่หลัง error (กฎ 100e)
    expect(input("first-name-input").value).toBe("สมหญิง")
  })

  it("ยกเลิก → ค่ากลับเป็นข้อมูลปัจจุบันและ error ใต้ช่องหาย", async () => {
    await act(async () => root.render(<ProfileName customer={customer} />))
    await click("edit-button")
    await type("first-name-input", " ")
    await click("save-button")
    expect($("first-name-input-error")).not.toBeNull()

    await click("edit-button")
    expect(input("first-name-input").value).toBe("สมชาย")
    expect($("first-name-input-error")).toBeNull()
  })
})

describe("ProfilePassword (SFUI-26c — client เท่านั้น)", () => {
  it("3 ช่องบังคับว่าง → error ใต้ทุกช่อง, PasswordInput มีปุ่มแสดงรหัสผ่าน", async () => {
    await act(async () => root.render(<ProfilePassword customer={customer} />))
    await click("save-button")
    expect($("old-password-input-error")?.textContent).toBe("กรุณากรอกรหัสผ่านเดิม")
    expect($("new-password-input-error")?.textContent).toBe("กรุณากรอกรหัสผ่านใหม่")
    expect($("confirm-password-input-error")?.textContent).toBe("กรุณากรอกยืนยันรหัสผ่าน")
    expect(input("old-password-input").type).toBe("password")
    expect($("old-password-input-toggle")?.getAttribute("aria-label")).toBe("แสดงรหัสผ่าน")
  })

  it("รหัสผ่านใหม่ 7 ตัว → error ใต้ new-password-input (SFUI-29 กฎ 113b, AC-300 (3))", async () => {
    await act(async () => root.render(<ProfilePassword customer={customer} />))
    await type("old-password-input", "1")
    await type("new-password-input", "1234567")
    await type("confirm-password-input", "1234567")
    await click("save-button")
    expect($("new-password-input-error")?.textContent).toBe(tooShortMessage("รหัสผ่านใหม่", 8))
    expect($("old-password-input-error")).toBeNull()
    expect($("confirm-password-input-error")).toBeNull()
  })
})

describe("profilePasswordSchema (SFUI-29 กฎ 113b, AC-300 (3))", () => {
  const valid = { old_password: "1", new_password: "12345678", confirm_password: "1" }
  it("new_password 7 ตัว → tooShortMessage(\"รหัสผ่านใหม่\", 8); old/confirm ไม่ตรวจความยาว", () => {
    expect(profilePasswordSchema.safeParse(valid).success).toBe(true)
    const result = profilePasswordSchema.safeParse({ ...valid, new_password: "1234567" })
    expect(result.success).toBe(false)
    expect(result.success ? [] : result.error.issues.map((i) => [i.path.join("."), i.message])).toEqual([
      ["new_password", "รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร"],
    ])
    expect(tooShortMessage("รหัสผ่านใหม่", 8)).toBe("รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร")
  })

  it("new_password ว่าง → กรุณากรอกรหัสผ่านใหม่ เท่านั้น", () => {
    const result = profilePasswordSchema.safeParse({ ...valid, new_password: "" })
    expect(result.success ? [] : result.error.issues.map((i) => i.message)).toEqual(["กรุณากรอกรหัสผ่านใหม่"])
  })

  it("new_password ช่องว่าง 3 ตัว (ไม่ตัด — ช่องว่างเป็นอักขระของรหัสได้) → สั้นเกิน", () => {
    const result = profilePasswordSchema.safeParse({ ...valid, new_password: "   " })
    expect(result.success ? [] : result.error.issues.map((i) => i.message)).toEqual([tooShortMessage("รหัสผ่านใหม่", 8)])
  })
})
