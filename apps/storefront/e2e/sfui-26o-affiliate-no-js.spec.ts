import crypto from "node:crypto"

import type { Locator, Page } from "@playwright/test"

import { AFFILIATE_RESERVED_CODE_MESSAGE } from "../src/lib/util/affiliate-register-error"
import { fieldErrorMessage } from "../src/lib/util/field-validation"
import { createActiveAffiliate } from "./support/affiliate"
import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders } from "./support/medusa"

// SFUI-26o (spec 09 กฎ 110, AC-289; ADR-043 ภาคผนวก ข): login/สมัคร affiliate ส่งได้แบบไม่มี JS แบบ login ลูกค้า (SFUI-26b)
// ล้ม → HTML ของผลแสดง error ตำแหน่งเดิม ค่าที่กรอกยังอยู่ (จาก state.values) ช่องรหัสผ่านว่าง; สองฟอร์มในหน้าเดียวไม่ปน state (กฎ 110d)
// ห้ามใส่ค่าที่กรอก (อีเมล/รหัสผ่าน) ใน title ของ step/ข้อความของ expect (กฎ 30d4 spec 07)
test.use({ javaScriptEnabled: false, evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26o" } })

const LOGIN_PATH = `/${CC}/affiliate/login`
const MISSING = { valid: false, valueMissing: true, typeMismatch: false, patternMismatch: false }
const REGISTER_FIELD_ERRORS = ["name", "code", "email", "password"].map((f) => `affiliate-register-${f}-error`)
const LOGIN_FIELD_ERRORS = ["email", "password"].map((f) => `affiliate-login-${f}-error`)

const uniqueEmail = () => `e2e-sfui26o-${Date.now().toString(36)}${crypto.randomInt(1e6)}@example.com`
const randomSecret = () => crypto.randomBytes(12).toString("hex")

/** ข้อความ label ของช่องโดยไม่รวม * (aria-hidden) */
const labelText = (page: Page, testId: string) =>
  page.getByTestId(`${testId}-label`).evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement
    clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
    return (clone.textContent ?? "").trim()
  })

/** response 5xx ทุกตัวของหน้า (กฎ 110 / AC-289 (5)) */
const collect5xx = (page: Page) => {
  const errors: string[] = []
  page.on("response", (res) => {
    if (res.status() >= 500) errors.push(`${res.status()} ${new URL(res.url()).pathname}`)
  })
  return errors
}

/** กดปุ่ม submit แบบไม่มี JS → navigation ของ document จริง (POST แล้ว render ผล/redirect) รอ commit ของ document ใหม่แล้ว load */
const submitNoJs = async (page: Page, submit: Locator) => {
  const navigated = page.waitForEvent("framenavigated", (frame) => frame === page.mainFrame())
  await submit.click()
  await navigated
  await page.waitForLoadState("load")
}

/** AC-289 (5): `<form>` ใน HTML ไม่มี novalidate และ URL ไม่มีค่าที่กรอก */
const expectCommon = async (page: Page, values: string[]) => {
  const forms = page.locator("form:has([data-testid^='affiliate-'])")
  await expect(forms, "ฟอร์ม login + สมัคร").toHaveCount(2)
  for (const form of await forms.all()) {
    expect(await form.getAttribute("novalidate"), "ไม่มี novalidate").toBeNull()
  }
  const url = page.url()
  for (const value of values.filter((v) => v.trim() !== "")) {
    expect(url.includes(value) || url.includes(encodeURIComponent(value)), "URL ไม่มีค่าที่กรอก").toBe(false)
  }
}

test("AC-289 (1): login ถูกต้องแบบไม่มี JS → เข้า portal", async ({ page, request, step }) => {
  const ann = await createActiveAffiliate(request, await adminHeaders(request), { prefix: "e2e-26o" })
  const server5xx = collect5xx(page)

  await step("เปิดหน้า login ของ portal (HTML จาก server)", async () => {
    await page.goto(LOGIN_PATH)
    await expect(page.getByTestId("affiliate-login-title")).toBeVisible()
    await expectCommon(page, [])
  })

  await step("กรอกอีเมล/รหัสผ่านของ affiliate แล้วกด affiliate-login-submit → URL = /th/affiliate และหน้า portal แสดง", async () => {
    await page.getByTestId("affiliate-login-email").fill(ann.email)
    await page.getByTestId("affiliate-login-password").fill(ann.password)
    await submitNoJs(page, page.getByTestId("affiliate-login-submit"))
    await expect.poll(() => new URL(page.url()).pathname, { message: "pathname ของ portal" }).toBe(`/${CC}/affiliate`)
    await expect(page.getByTestId("affiliate-header-name")).toBeVisible()
    await expect(page.getByTestId("affiliate-logout")).toBeVisible()
    expect(page.url().includes(ann.email) || page.url().includes(encodeURIComponent(ann.email)), "URL ไม่มีอีเมล").toBe(false)
    expect(page.url().includes(ann.password), "URL ไม่มีรหัสผ่าน").toBe(false)
  })

  expect(server5xx, "ไม่มี response 5xx").toEqual([])
})

test("AC-289 (2): รหัสผ่านผิดแบบไม่มี JS → affiliate-login-error, อีเมลคงค่า, รหัสผ่านว่าง, ฟอร์มสมัครไม่มี error", async ({
  page,
  request,
  step,
  evidence,
}) => {
  const ann = await createActiveAffiliate(request, await adminHeaders(request), { prefix: "e2e-26o" })
  const wrong = randomSecret()
  const server5xx = collect5xx(page)
  await page.goto(LOGIN_PATH)

  await step("กรอกอีเมลของ affiliate + รหัสผ่านผิด แล้วกด affiliate-login-submit", async () => {
    await page.getByTestId("affiliate-login-email").fill(ann.email)
    await page.getByTestId("affiliate-login-password").fill(wrong)
    await submitNoJs(page, page.getByTestId("affiliate-login-submit"))
  })

  await step("หน้าผล: affiliate-login-error = อีเมลหรือรหัสผ่านไม่ถูกต้อง, ค่าอีเมลคง, รหัสผ่านว่าง", async () => {
    expect(new URL(page.url()).pathname, "ยังอยู่หน้า login").toBe(LOGIN_PATH)
    await expect(page.getByTestId("affiliate-login-error")).toHaveText("อีเมลหรือรหัสผ่านไม่ถูกต้อง")
    await expect(page.getByTestId("affiliate-login-email")).toHaveValue(ann.email)
    await expect(page.getByTestId("affiliate-login-password")).toHaveValue("")
    for (const id of LOGIN_FIELD_ERRORS) await expect(page.getByTestId(id), id).toHaveCount(0)
    await expectCommon(page, [ann.email, wrong])
    await evidence("01-login-wrong-password-nojs")
  })

  await step("กฎ 110d: ฟอร์มสมัครไม่มี error และไม่มีค่าจากฟอร์ม login", async () => {
    await expect(page.getByTestId("affiliate-register-error")).toHaveCount(0)
    for (const id of REGISTER_FIELD_ERRORS) await expect(page.getByTestId(id), id).toHaveCount(0)
    await expect(page.getByTestId("affiliate-register-email")).toHaveValue("")
    await expect(page.getByTestId("affiliate-register-password")).toHaveValue("")
  })

  expect(server5xx, "ไม่มี response 5xx").toEqual([])
})

test("AC-289 (3): สมัครด้วยรหัสสงวนแบบไม่มี JS → error ใต้ช่องรหัส ค่าคง รหัสผ่านว่าง", async ({ page, step, evidence }) => {
  // รหัสสงวนตัวแรกของ backend (`RESERVED_CODES` ใน apps/backend/src/api/affiliate/validators.ts — ไม่ export ไป storefront) ผ่าน pattern ของช่อง
  const values = {
    name: `ทดสอบ SFUI-26o ${crypto.randomInt(1e6)}`,
    code: "admin",
    email: uniqueEmail(),
    password: randomSecret(),
  }
  const server5xx = collect5xx(page)
  await page.goto(LOGIN_PATH)

  await step("กรอกฟอร์มสมัครครบด้วยรหัส admin แล้วกด affiliate-register-submit", async () => {
    for (const [field, value] of Object.entries(values)) await page.getByTestId(`affiliate-register-${field}`).fill(value)
    await submitNoJs(page, page.getByTestId("affiliate-register-submit"))
  })

  await step("หน้าผล: affiliate-register-code-error = ข้อความคำสงวน, aria-invalid, ค่าคง, รหัสผ่านว่าง", async () => {
    expect(new URL(page.url()).pathname, "ยังอยู่หน้า login").toBe(LOGIN_PATH)
    await expect(page.getByTestId("affiliate-register-code-error")).toHaveText(AFFILIATE_RESERVED_CODE_MESSAGE)
    await expect(page.getByTestId("affiliate-register-code")).toHaveAttribute("aria-invalid", "true")
    await expect(page.getByTestId("affiliate-register-name")).toHaveValue(values.name)
    await expect(page.getByTestId("affiliate-register-code")).toHaveValue(values.code)
    await expect(page.getByTestId("affiliate-register-email")).toHaveValue(values.email)
    await expect(page.getByTestId("affiliate-register-password")).toHaveValue("")
    await expect(page.getByTestId("affiliate-register-error")).toHaveCount(0)
    await expectCommon(page, [values.name, values.email, values.password])
    await evidence("02-register-reserved-code-nojs")
  })

  await step("กฎ 110d: ฟอร์ม login ไม่มี error และไม่มีค่าจากฟอร์มสมัคร", async () => {
    await expect(page.getByTestId("affiliate-login-error")).toHaveCount(0)
    for (const id of LOGIN_FIELD_ERRORS) await expect(page.getByTestId(id), id).toHaveCount(0)
    await expect(page.getByTestId("affiliate-login-email")).toHaveValue("")
  })

  expect(server5xx, "ไม่มี response 5xx").toEqual([])
})

test("AC-289 (4): สมัครด้วยชื่อช่องว่างล้วนแบบไม่มี JS → affiliate-register-name-error = กรุณากรอก<label>", async ({
  page,
  step,
}) => {
  const values = {
    name: "  ",
    code: `e2e-26o-${Date.now().toString(36)}${crypto.randomInt(1e4)}`,
    email: uniqueEmail(),
    password: randomSecret(),
  }
  const server5xx = collect5xx(page)
  await page.goto(LOGIN_PATH)

  await step("กรอกชื่อเป็นช่องว่างล้วน (ผ่าน required native) ช่องอื่นถูกต้อง แล้วกด affiliate-register-submit", async () => {
    for (const [field, value] of Object.entries(values)) await page.getByTestId(`affiliate-register-${field}`).fill(value)
    await submitNoJs(page, page.getByTestId("affiliate-register-submit"))
  })

  await step("หน้าผล: error ใต้ช่องชื่อจาก server, aria-invalid, ค่าคง, รหัสผ่านว่าง", async () => {
    expect(new URL(page.url()).pathname, "ยังอยู่หน้า login").toBe(LOGIN_PATH)
    const message = fieldErrorMessage(MISSING, { label: await labelText(page, "affiliate-register-name") })
    expect(message, "ข้อความ valueMissing").not.toBeNull()
    await expect(page.getByTestId("affiliate-register-name-error")).toHaveText(message!)
    await expect(page.getByTestId("affiliate-register-name")).toHaveAttribute("aria-invalid", "true")
    await expect(page.getByTestId("affiliate-register-code")).toHaveValue(values.code)
    await expect(page.getByTestId("affiliate-register-email")).toHaveValue(values.email)
    await expect(page.getByTestId("affiliate-register-password")).toHaveValue("")
    await expect(page.getByTestId("affiliate-register-error")).toHaveCount(0)
    await expectCommon(page, [values.code, values.email, values.password])
  })

  expect(server5xx, "ไม่มี response 5xx").toEqual([])
})
