// @vitest-environment jsdom
import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import type { CustomerAuthState } from "@lib/data/customer"

// SFUI-26b (spec 09 กฎ 94, 98, 101, 102): HTML ที่ server render จาก state ของ login/signup (ผลของการส่งแบบไม่มี JS)
// — error ใต้ช่องตาม fieldErrors, control aria-invalid, ค่าที่กรอกยังอยู่, ไม่มี novalidate, error ระดับฟอร์มไม่แสดง;
// อีเมลที่มีบัญชีแล้ว: กล่อง register-email-exists ผูกกับ email-input (กฎ 102c)
const actionState = vi.hoisted(() => ({ current: null as CustomerAuthState }))

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>()
  return { ...actual, useActionState: () => [actionState.current, vi.fn(), false] }
})
vi.mock("@lib/data/customer", () => ({ login: vi.fn(), signup: vi.fn() }))
vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  useSearchParams: () => new URLSearchParams(),
}))

const render = async (component: "login" | "register", state: CustomerAuthState) => {
  actionState.current = state
  const { default: Component } = await import(`@modules/account/components/${component}`)
  const html = renderToString(createElement(Component, { setCurrentView: vi.fn() }))
  const doc = new DOMParser().parseFromString(html, "text/html")
  return { doc, $: (testId: string) => doc.querySelector(`[data-testid="${testId}"]`) }
}

describe("register — server render ของ state (กฎ 101)", () => {
  it("fieldErrors.first_name → error ใต้ช่อง, aria-invalid + aria-describedby, ค่าที่กรอกคงอยู่, ไม่มี register-error", async () => {
    const { doc, $ } = await render("register", {
      state: "invalid",
      fieldErrors: { first_name: "กรุณากรอกชื่อ" },
      email: "somchai@example.com",
      fields: { first_name: "   ", last_name: "ใจดี", phone: "0812345678" },
    })
    const error = $("first-name-input-error")
    expect(error?.textContent).toBe("กรุณากรอกชื่อ")
    const first = $("first-name-input")
    expect(first?.getAttribute("aria-invalid")).toBe("true")
    expect(first?.getAttribute("aria-describedby")?.split(" ")).toContain(error?.id)
    expect($("email-input")?.getAttribute("value")).toBe("somchai@example.com")
    expect($("last-name-input")?.getAttribute("value")).toBe("ใจดี")
    expect($("phone-input")?.getAttribute("value")).toBe("0812345678")
    expect($("email-input")?.hasAttribute("aria-invalid")).toBe(false)
    expect($("register-error")).toBeNull()
    expect(doc.querySelector("form")?.hasAttribute("novalidate")).toBe(false)
  })

  it("email_exists → register-email-exists มี id ที่ email-input อ้างด้วย aria-describedby และไม่มี email-input-error", async () => {
    const { $ } = await render("register", {
      state: "error",
      reason: "email_exists",
      error: "อีเมลนี้มีบัญชีแล้ว",
      email: "taken@example.com",
      fields: { first_name: "สมชาย", last_name: "ใจดี", phone: "" },
    })
    const exists = $("register-email-exists")
    expect(exists?.id).toBeTruthy()
    const email = $("email-input")
    expect(email?.getAttribute("aria-invalid")).toBe("true")
    expect(email?.getAttribute("aria-describedby")?.split(" ")).toContain(exists?.id)
    expect($("email-input-error")).toBeNull()
    expect($("register-error")).toBeNull()
    // ช่องอื่นไม่ถูกผูก
    expect($("first-name-input")?.hasAttribute("aria-invalid")).toBe(false)
  })

  it("error อื่น (ระดับฟอร์ม) → register-error และไม่มีช่องใด aria-invalid (กฎ 102b)", async () => {
    const { doc, $ } = await render("register", { state: "error", error: "สมัครสมาชิกไม่สำเร็จ", email: "a@example.com" })
    expect($("register-error")?.textContent).toContain("สมัครสมาชิกไม่สำเร็จ")
    expect(doc.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0)
  })
})

describe("login — server render ของ state (กฎ 101)", () => {
  it("fieldErrors.email → error ใต้ช่อง, อีเมลคงค่า, ไม่มี login-error-message", async () => {
    const { doc, $ } = await render("login", {
      state: "invalid",
      fieldErrors: { email: "กรุณากรอกอีเมลให้ถูกต้อง" },
      email: "abc",
    })
    expect($("email-input-error")?.textContent).toBe("กรุณากรอกอีเมลให้ถูกต้อง")
    expect($("email-input")?.getAttribute("aria-invalid")).toBe("true")
    expect($("email-input")?.getAttribute("value")).toBe("abc")
    expect($("login-error-message")).toBeNull()
    expect(doc.querySelector("form")?.hasAttribute("novalidate")).toBe(false)
  })

  it("รหัสผ่าน/อีเมลไม่ถูก → login-error-message ระดับฟอร์ม ไม่มีช่องใด aria-invalid (กฎ 102b)", async () => {
    const { doc, $ } = await render("login", {
      state: "error",
      error: "x",
      reason: "invalid_credentials",
      email: "a@example.com",
    })
    expect($("login-error-message")?.textContent).toMatch(/[฀-๿]/)
    expect(doc.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0)
    expect($("email-input")?.getAttribute("value")).toBe("a@example.com")
  })
})
