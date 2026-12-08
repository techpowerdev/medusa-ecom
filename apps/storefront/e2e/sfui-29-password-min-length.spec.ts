import type { Locator, Page } from "@playwright/test"

import { PASSWORD_MIN_LENGTH } from "../src/lib/forms/auth"
import { tooShortMessage } from "../src/lib/util/field-validation"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders } from "./support/medusa"
import { THAI } from "./support/thai-text"

// SFUI-29 (spec 09 กฎ 113, AC-300 (4)–(5)): รหัสผ่านสมาชิกขั้นต่ำ 8 ตัว — ฟอร์มสมัคร (ไม่ login)
// มี JS: error ใต้ password-input จาก schema ฝั่ง client ไม่เรียก server action; ไม่มี JS: minlength="8" ให้ browser กัน (กฎ 32f)
// ข้อความคาดคำนวณจาก label ใน DOM ด้วย tooShortMessage (helper เดียวกับ schema)
test.use({ evidenceTarget: { feature: "r59", taskId: "SFUI-29" } })

const SHORT = "1234567"

/** ข้อความ label ของช่องโดยไม่รวม * (aria-hidden) */
const labelText = (scope: Locator, id: string) =>
  scope.getByTestId(`${id}-label`).evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement
    clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
    return (clone.textContent ?? "").trim()
  })

const fillRegister = async (form: Locator, email: string, password: string) => {
  await form.getByTestId("first-name-input").fill("สมชาย")
  await form.getByTestId("last-name-input").fill("ใจดี")
  await form.getByTestId("email-input").fill(email)
  await form.getByTestId("password-input").fill(password)
}

/** นับ request ของ server action (POST + header next-action) */
const countServerActions = (page: Page) => {
  const calls: string[] = []
  page.on("request", (req) => {
    if (req.method() === "POST" && req.headers()["next-action"]) calls.push(req.url())
  })
  return calls
}

const uniqueEmail = () => `sfui29-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`

test("AC-300 (4): สมัคร (JS) รหัส 7 ตัว → password-input-error ภาษาไทย ไม่เรียก server action", async ({
  page,
  step,
  evidence,
}) => {
  await page.goto(`/${CC}/account`)
  await expect(page.getByTestId("login-page")).toBeVisible()
  await page.getByTestId("login-to-register-button").click()
  const form = page.getByTestId("register-page")
  await expect(form).toBeVisible()
  const actions = countServerActions(page)

  await step("กรอกรหัส 7 ตัว ช่องอื่นถูกต้อง แล้วกด register-button", async () => {
    await fillRegister(form, uniqueEmail(), SHORT)
    await form.getByTestId("register-button").click()
    const error = form.getByTestId("password-input-error")
    await expect(error).toBeVisible()
    const expected = tooShortMessage(await labelText(form, "password-input"), PASSWORD_MIN_LENGTH)
    expect(expected).toMatch(THAI)
    await expect(error).toHaveText(expected)
    await expect(form.getByTestId("password-input")).toHaveAttribute("aria-invalid", "true")
    await expect(form.getByTestId("password-input")).toBeFocused()
    await expect(page.getByTestId("register-error")).toHaveCount(0)
    expect(actions, "ไม่มี request server action").toEqual([])
    await evidence("01-register-password-too-short")
  })

  await step("พิมพ์จนครบ 8 ตัว → error หาย", async () => {
    await form.getByTestId("password-input").fill(`${SHORT}8`)
    await expect(form.getByTestId("password-input-error")).toHaveCount(0)
    await expect(form.getByTestId("password-input")).not.toHaveAttribute("aria-invalid")
  })
})

test.describe("AC-300 (5): ไม่มี JS", () => {
  test.use({ javaScriptEnabled: false })

  test("password-input มี minlength=8 — รหัส 7 ตัวถูก browser กันไว้ ไม่สร้าง customer", async ({
    page,
    request,
    step,
    evidence,
  }) => {
    const email = uniqueEmail()
    await page.goto(`/${CC}/account?view=register`)
    const form = page.getByTestId("register-page")

    await step("ฟอร์มสมัคร (?view=register) มี minlength ที่ password-input", async () => {
      await expect(form).toBeVisible()
      await expect(form.getByTestId("password-input")).toHaveAttribute("minlength", String(PASSWORD_MIN_LENGTH))
      expect(await form.locator("form").getAttribute("novalidate")).toBeNull()
    })

    await step("กรอกรหัส 7 ตัว ช่องอื่นถูกต้อง แล้วกด register-button → ไม่ส่งฟอร์ม", async () => {
      await fillRegister(form, email, SHORT)
      const navigations: string[] = []
      page.on("framenavigated", (frame) => {
        if (frame === page.mainFrame()) navigations.push(frame.url())
      })
      await form.getByTestId("register-button").click()
      // native validation: ช่องรหัสผ่านไม่ valid (tooShort) และ document ไม่ถูกส่งใหม่
      expect(
        await form.getByTestId("password-input").evaluate((el) => {
          const v = (el as HTMLInputElement).validity
          return { valid: v.valid, tooShort: v.tooShort }
        })
      ).toEqual({ valid: false, tooShort: true })
      await expect(form.getByTestId("password-input")).toHaveValue(SHORT)
      expect(navigations, "ไม่มี navigation ของฟอร์ม").toEqual([])
      await evidence("02-register-nojs-minlength")
    })

    await step("ไม่มี customer อีเมลนี้ใน Medusa", async () => {
      const res = await request.get(`${BACKEND_URL}/admin/customers?q=${encodeURIComponent(email)}`, {
        headers: await adminHeaders(request),
      })
      expect(res.ok()).toBe(true)
      expect((await res.json()).customers).toEqual([])
    })
  })
})
