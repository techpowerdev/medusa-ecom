import type { Locator, Page } from "@playwright/test"

import { fieldErrorMessage } from "../src/lib/util/field-validation"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey } from "./support/medusa"
import { THAI } from "./support/thai-text"

// SFUI-26b (spec 09 กฎ 94, 96, 101, 102c, AC-264): ฟอร์มสมัครสมาชิก — error ใต้ช่องจาก schema (client) ก่อนเรียก server action,
// อีเมลที่มีบัญชีแล้วคงกล่อง register-email-exists และผูกกับช่องอีเมล; ข้อความคาดคำนวณจาก label ใน DOM ด้วย fieldErrorMessage
test.use({ evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26b" } })

const MISSING = { valid: false, valueMissing: true, typeMismatch: false, patternMismatch: false }

/** ข้อความ label ของช่องโดยไม่รวม * (aria-hidden) */
const labelText = (scope: Locator, id: string) =>
  scope.getByTestId(`${id}-label`).evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement
    clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
    return (clone.textContent ?? "").trim()
  })

const missingMessage = async (scope: Locator, id: string) => {
  const message = fieldErrorMessage(MISSING, { label: await labelText(scope, id) })
  expect(message, id).not.toBeNull()
  return message!
}

const openRegister = async (page: Page) => {
  await page.goto(`/${CC}/account`)
  await expect(page.getByTestId("login-page")).toBeVisible()
  await page.getByTestId("login-to-register-button").click()
  const form = page.getByTestId("register-page")
  await expect(form).toBeVisible()
  return form
}

const fillRegister = async (form: Locator, values: { first: string; email: string; password: string }) => {
  await form.getByTestId("first-name-input").fill(values.first)
  await form.getByTestId("last-name-input").fill("ใจดี")
  await form.getByTestId("email-input").fill(values.email)
  await form.getByTestId("password-input").fill(values.password)
}

/** นับ request ของ server action (POST + header next-action) */
const countServerActions = (page: Page) => {
  const calls: string[] = []
  page.on("request", (req) => {
    if (req.method() === "POST" && req.headers()["next-action"]) calls.push(req.url())
  })
  return calls
}

const uniqueEmail = () => `sfui26b-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`

test("AC-264 (1): สมัคร — ชื่อมีแต่ช่องว่าง → error ใต้ช่องจาก schema ฝั่ง client ไม่เรียก server action", async ({
  page,
  step,
  evidence,
}) => {
  const form = await openRegister(page)
  const actions = countServerActions(page)

  await step("กรอกชื่อ = ช่องว่างล้วน ช่องอื่นถูกต้อง แล้วกด register-button", async () => {
    await fillRegister(form, { first: "   ", email: uniqueEmail(), password: "secret-26b" })
    await form.getByTestId("register-button").click()
    const error = form.getByTestId("first-name-input-error")
    await expect(error).toBeVisible()
    await expect(error).toHaveText(await missingMessage(form, "first-name-input"))
    const first = form.getByTestId("first-name-input")
    await expect(first).toHaveAttribute("aria-invalid", "true")
    expect(((await first.getAttribute("aria-describedby")) ?? "").split(/\s+/)).toContain(await error.getAttribute("id"))
    await expect(first).toBeFocused()
    await expect(page.getByTestId("register-error")).toHaveCount(0)
    expect(actions, "ไม่มี request server action").toEqual([])
    await evidence("01-register-first-name-blank")
  })

  await step("แก้ชื่อให้ถูก → error หาย", async () => {
    await form.getByTestId("first-name-input").fill("สมชาย")
    await expect(form.getByTestId("first-name-input-error")).toHaveCount(0)
    await expect(form.getByTestId("first-name-input")).not.toHaveAttribute("aria-invalid")
  })
})

test.describe("AC-264 (2): ไม่มี JS", () => {
  test.use({ javaScriptEnabled: false })

  test("สมัครด้วยชื่อช่องว่างล้วน → หน้าใหม่แสดง error ใต้ช่องจาก server, ค่าที่กรอกยังอยู่, ไม่สร้าง customer", async ({
    page,
    request,
    step,
    evidence,
  }) => {
    const email = uniqueEmail()
    await page.goto(`/${CC}/account`)
    const form = page.getByTestId("register-page")

    await step("ลิงก์ login-to-register-button เปิดฟอร์มสมัครได้โดยไม่มี JS (?view=register)", async () => {
      await expect(page.getByTestId("login-page")).toBeVisible()
      await page.getByTestId("login-to-register-button").click()
      // ไม่มี JS = navigation ของ document จริง: URL เปลี่ยนตอน commit แล้วรอ load ของ document ใหม่
      // (screenshot ท้าย step ของ fixture จับหน้าที่กำลังเปลี่ยน document ไม่ได้)
      await expect(page).toHaveURL(/[?&]view=register/)
      await page.waitForLoadState("load")
    })

    await step("HTML ของฟอร์มไม่มี novalidate และส่งฟอร์มได้", async () => {
      await expect(form).toBeVisible()
      expect(await form.locator("form").getAttribute("novalidate")).toBeNull()
      await fillRegister(form, { first: "   ", email, password: "secret-26b" })
      // POST กลับ URL เดิม (URL ไม่เปลี่ยน) → รอ commit ของ document ใหม่ (framenavigated ของ main frame) แล้ว load
      // ก่อนจบ step: ไม่งั้น screenshot ของ fixture / evaluate ของ step ถัดไปชนกับ navigation ที่ยังไม่จบ (CI #748 run 46820639694)
      const navigated = page.waitForEvent("framenavigated", (frame) => frame === page.mainFrame())
      await form.getByTestId("register-button").click()
      await navigated
      await page.waitForLoadState("load")
    })

    await step("หน้าผลลัพธ์: first-name-input-error, aria-invalid, อีเมลคงค่า, ไม่มี customer", async () => {
      const error = page.getByTestId("first-name-input-error")
      await expect(error).toHaveText(await missingMessage(page.getByTestId("register-page"), "first-name-input"))
      await expect(page.getByTestId("first-name-input")).toHaveAttribute("aria-invalid", "true")
      await expect(page.getByTestId("email-input")).toHaveValue(email)
      const res = await request.get(`${BACKEND_URL}/admin/customers?q=${encodeURIComponent(email)}`, {
        headers: await adminHeaders(request),
      })
      expect(res.ok()).toBe(true)
      expect((await res.json()).customers).toEqual([])
      await evidence("02-register-nojs-field-error")
    })
  })
})

test("AC-264 (3): อีเมลที่มีบัญชีแล้ว → register-email-exists ผูกกับ email-input (aria-invalid + aria-describedby)", async ({
  page,
  request,
  step,
  evidence,
}) => {
  const customer = await createCustomer(request, await publishableKey(request, await adminHeaders(request)))
  const form = await openRegister(page)

  await step("สมัครด้วยอีเมลของบัญชีเดิม", async () => {
    await fillRegister(form, { first: "สมชาย", email: customer.email, password: customer.password })
    await form.getByTestId("register-button").click()
    const exists = page.getByTestId("register-email-exists")
    await expect(exists).toBeVisible()
    expect((await exists.textContent()) ?? "").toMatch(THAI)
    await expect(page.getByTestId("register-login-link")).toBeVisible()

    const email = form.getByTestId("email-input")
    await expect(email).toHaveAttribute("aria-invalid", "true")
    const existsId = await exists.getAttribute("id")
    expect(existsId, "register-email-exists มี id").toBeTruthy()
    expect(((await email.getAttribute("aria-describedby")) ?? "").split(/\s+/)).toContain(existsId)
    await expect(form.getByTestId("email-input-error")).toHaveCount(0)
    await expect(page.getByTestId("register-error")).toHaveCount(0)
    await expect(email).toHaveValue(customer.email)
    await evidence("03-register-email-exists-bound")
  })
})
