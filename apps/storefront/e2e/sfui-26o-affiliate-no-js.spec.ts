import crypto from "node:crypto"

import type { Locator, Page } from "@playwright/test"

import { createActiveAffiliate } from "./support/affiliate"
import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders } from "./support/medusa"

// SFUI-26o (spec 09 กฎ 110, AC-289; ADR-043 ภาคผนวก ข): login affiliate ส่งได้แบบไม่มี JS แบบ login ลูกค้า (SFUI-26b)
// ล้ม → HTML ของผลแสดง error ตำแหน่งเดิม ค่าที่กรอกยังอยู่ (จาก state.values) ช่องรหัสผ่านว่าง
// KYC-6b (spec 13 AC-443 (1)–(3), คำตัดสินข้อ 21; spec 09 กฎ 110f): สมัครย้ายไป /affiliate/register และ**ต้องมี JS** —
// AC-289 (3)(4) ถูกแทนด้วย AC-443 (1)–(3); step กฎ 110d ของ (2) เปลี่ยนเป็น "หน้า login ไม่มีฟอร์มสมัคร"
// ห้ามใส่ค่าที่กรอก (อีเมล/รหัสผ่าน) ใน title ของ step/ข้อความของ expect (กฎ 30d4 spec 07)
test.use({ javaScriptEnabled: false, evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26o" } })

const LOGIN_PATH = `/${CC}/affiliate/login`
const REGISTER_PATH = `/${CC}/affiliate/register`
const LOGIN_FIELD_ERRORS = ["email", "password"].map((f) => `affiliate-login-${f}-error`)

const randomSecret = () => crypto.randomBytes(12).toString("hex")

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
  await expect(forms, "ฟอร์ม login (หน้าเดียว — KYC-6b)").toHaveCount(1)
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

  await step("AC-443 (2): หน้า login ไม่มีฟอร์มสมัคร — affiliate-register-form และ affiliate-register-* (ยกเว้นลิงก์) = 0", async () => {
    await expect(page.getByTestId("affiliate-register-form")).toHaveCount(0)
    await expect(page.locator('[data-testid^="affiliate-register-"]:not([data-testid="affiliate-register-link"])')).toHaveCount(0)
    await expect(page.getByTestId("affiliate-register-link")).toHaveCount(1)
  })

  expect(server5xx, "ไม่มี response 5xx").toEqual([])
})

test("AC-443 (1): ไม่มี JS — ลิงก์สมัครจากหน้า login เปิด /th/affiliate/register ที่แสดง affiliate-register-js-required", async ({
  page,
  step,
}) => {
  const server5xx = collect5xx(page)
  await page.goto(LOGIN_PATH)

  await step("หน้า login: affiliate-register-link มี href pathname = /th/affiliate/register", async () => {
    const href = await page.getByTestId("affiliate-register-link").getAttribute("href")
    expect(new URL(href ?? "", page.url()).pathname, "pathname ของลิงก์สมัคร").toBe(REGISTER_PATH)
  })

  await step("คลิกลิงก์ → URL pathname = /th/affiliate/register และข้อความ noscript = ต้องเปิด JavaScript เพื่อสมัคร", async () => {
    await page.getByTestId("affiliate-register-link").click()
    await expect.poll(() => new URL(page.url()).pathname, { message: "pathname ของหน้าสมัคร" }).toBe(REGISTER_PATH)
    const notice = page.getByTestId("affiliate-register-js-required")
    await expect(notice).toBeVisible()
    expect((await notice.textContent())?.trim()).toBe("ต้องเปิด JavaScript เพื่อสมัคร")
    await expect(notice).toHaveText(/[฀-๿]/)
  })

  await step("HTML: <form> ของ affiliate-register-form มี method=\"post\" (spec 09 กฎ 109)", async () => {
    const html = await page.content()
    const tag = html.match(/<form\b[^>]*data-testid="affiliate-register-form"[^>]*>/)?.[0] ?? ""
    expect(tag, "พบ <form> ของ affiliate-register-form").not.toBe("")
    expect(tag, "<form> มี method=post").toMatch(/\smethod="post"/i)
  })

  expect(server5xx, "ไม่มี response 5xx").toEqual([])
})

test.describe("AC-443 (3): มี JS", () => {
  test.use({ javaScriptEnabled: true })

  test("หน้าสมัครหลังฟอร์ม hydrate → affiliate-register-js-required = 0", async ({ page, step }) => {
    await step("เปิด /th/affiliate/register แล้วรอฟอร์ม hydrate (noValidate) → ไม่มีข้อความ noscript ที่มองเห็น", async () => {
      await page.goto(REGISTER_PATH)
      await expect(page.getByTestId("affiliate-register-form")).toHaveAttribute("novalidate", "")
      await expect(page.getByTestId("affiliate-register-js-required")).toHaveCount(0)
    })
  })
})
