import crypto from "node:crypto"

import type { BrowserContext, Page } from "@playwright/test"

import { LINE_COMPLETE_LABELS } from "../src/lib/forms/line"
import { GENERIC_ERROR_MESSAGE } from "../src/lib/util/error-message"
import { typeMismatchMessage } from "../src/lib/util/field-validation"
import { LINE_EMAIL_ERROR_MESSAGES, LINE_LOGIN_MESSAGES } from "../src/lib/util/line-login-messages"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import { installLiffStub, newLineUser, waitLineOtp } from "./support/line"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey, signInAs } from "./support/medusa"
import { jwtCookie } from "./support/session"
import { expectThai } from "./support/thai-text"

// LINE-6b: spec 11 AC-336 (กฎ 13c), AC-337 (กฎ 7, 16), AC-338 (กฎ 8, 14), AC-352 (กฎ 13a)
// รันกับ build ที่ตั้ง NEXT_PUBLIC_LINE_LOGIN_ENABLED=true + NEXT_PUBLIC_LIFF_STUB=true และ backend ที่ชี้ LINE_API_BASE_URL ไป verify จำลอง (ci.yml)
// OTP อ่านจาก notification ผ่าน admin API แล้วถอดด้วยกุญแจย่อยจาก JWT_SECRET (support/line.ts) — ข้อความ expect/step ไม่มีอีเมล/OTP (กฎ 30d4 spec 07)
test.use({ evidenceTarget: { feature: "line-login", taskId: "LINE-6b" } })

const PENDING_COOKIE = "_line_pending"

const uniqueEmail = (tag: string) => `e2e-line6b-${tag}-${Date.now()}-${crypto.randomInt(1e6)}@example.com`

const pendingCookie = async (context: BrowserContext) => (await context.cookies()).find((c) => c.name === PENDING_COOKIE)

/** token ใน cookie เป็นของ customer อีเมลนี้ (ถาม backend ด้วย token นั้นตรงๆ) */
async function expectSessionOf(context: BrowserContext, key: string, email: string) {
  const token = await jwtCookie(context)
  expect(token, "มี cookie _medusa_jwt").toBeTruthy()
  const res = await context.request.get(`${BACKEND_URL}/store/customers/me`, {
    headers: { authorization: `Bearer ${token}`, "x-publishable-api-key": key },
  })
  expect(res.status(), "token ใน cookie ใช้ได้").toBe(200)
  expect((await res.json()).customer.email === email, "session เป็นของ customer อีเมลที่คาด").toBe(true)
}

/** หน้าบัญชีของ customer ที่เพิ่งสมัคร: overview แสดงอีเมลนั้น ไม่มีฟอร์ม login/สมัคร และไม่มี `_line_pending` */
async function expectAccountOf(page: Page, context: BrowserContext, key: string, email: string) {
  await expect(page).toHaveURL((url) => url.pathname === `/${CC}/account`, { timeout: 30_000 })
  await expect(page.getByTestId("overview-page-wrapper")).toBeVisible({ timeout: 15_000 })
  expect(((await page.getByTestId("customer-email").textContent()) ?? "").includes(email), "โปรไฟล์แสดงอีเมลที่สมัคร").toBe(true)
  await expect(page.getByTestId("login-page")).toHaveCount(0)
  await expect(page.getByTestId("line-complete-form")).toHaveCount(0)
  expect(await pendingCookie(context), "ไม่มี cookie _line_pending").toBeUndefined()
  await expectSessionOf(context, key, email)
}

/** หน้า login + `line-login-error` ข้อความของ reason นั้นตรงตัว (ค่าจาก code จริง) ไม่ใช่ fallback */
async function expectLoginError(page: Page, reason: "email_exists" | "expired") {
  await expect(page).toHaveURL((url) => url.pathname === `/${CC}/account`, { timeout: 30_000 })
  await expect(page.getByTestId("login-page")).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId("line-login-error-wrapper")).toHaveAttribute("data-reason", reason)
  const text = ((await page.getByTestId("line-login-error").textContent()) ?? "").trim()
  expect(text, `ข้อความ ${reason}`).toBe(LINE_LOGIN_MESSAGES[reason])
  expect(text, "ไม่ใช่ข้อความ fallback").not.toBe(GENERIC_ERROR_MESSAGE)
  expect(text, "ไม่ใช่ข้อความ failed").not.toBe(LINE_LOGIN_MESSAGES.failed)
  await expectThai(page, ["line-login-error"])
}

/** ฟอร์มพร้อมรับ submit จาก JS (useActionForm ตั้ง noValidate หลัง hydrate) */
const hydrated = (page: Page, testid: string) => expect(page.getByTestId(testid)).toHaveAttribute("novalidate", "", { timeout: 15_000 })

const customersWithEmail = async (request: Parameters<typeof adminHeaders>[0], email: string) => {
  const res = await request.get(`${BACKEND_URL}/admin/customers?email=${encodeURIComponent(email)}&fields=id`, {
    headers: await adminHeaders(request),
  })
  expect(res.status(), "อ่าน customer ผ่าน admin API").toBe(200)
  return (await res.json()).count as number
}

const lineLogin = (page: Page) => page.goto(`/${CC}/line?intent=login`)

test.describe("AC-336: LINE ใหม่ที่ LINE ส่งอีเมล → สร้างบัญชีทันที", () => {
  test("หน้า LINE → /th/account บัญชีใหม่ (ไม่มีฟอร์ม) โปรไฟล์แสดงอีเมลจาก LINE; ไม่มี _line_pending", async ({
    page,
    context,
    request,
    step,
  }) => {
    const key = await publishableKey(request, await adminHeaders(request))
    const email = uniqueEmail("336")
    await installLiffStub(context, { inClient: false, idToken: newLineUser(email).idToken, login: "success" })

    await step("ล็อกอินด้วย LINE ใหม่ → บัญชีถูกสร้างและเข้าสู่ระบบแล้ว", async () => {
      await lineLogin(page)
      await expectAccountOf(page, context, key, email)
    })
  })
})

test.describe("AC-337: LINE ใหม่ที่ไม่ส่งอีเมล → กรอกอีเมล + ยืนยัน OTP 6 หลัก", () => {
  test("ฟอร์ม line/complete: error ราย field ไทย → ขอรหัส → รหัสผิด → OTP จริง → /th/account อีเมลนั้น", async ({
    page,
    context,
    request,
    step,
  }) => {
    test.setTimeout(120_000)
    const admin = await adminHeaders(request)
    const key = await publishableKey(request, admin)
    const email = uniqueEmail("337")
    await installLiffStub(context, { inClient: false, idToken: newLineUser().idToken, login: "success" })

    await step("หน้า LINE → line-complete-form และ cookie _line_pending (httpOnly) ไม่มี _medusa_jwt", async () => {
      await lineLogin(page)
      await expect(page.getByTestId("line-complete-form")).toBeVisible({ timeout: 30_000 })
      expect(new URL(page.url()).pathname).toBe(`/${CC}/account/line/complete`)
      const pending = await pendingCookie(context)
      expect(pending?.httpOnly, "_line_pending เป็น httpOnly").toBe(true)
      expect(await jwtCookie(context), "ไม่มี _medusa_jwt").toBeUndefined()
      await hydrated(page, "line-complete-email-form")
    })

    await step("อีเมลว่าง / ผิดรูปแบบ → error ราย field ภาษาไทย", async () => {
      await page.getByTestId("line-complete-send-code").click()
      const error = page.getByTestId("line-complete-email-input-error")
      await expect(error).toBeVisible()
      await expectThai(page, ["line-complete-email-input-error"])
      await page.getByTestId("line-complete-email-input").fill("not-an-email")
      await page.getByTestId("line-complete-send-code").click()
      // ผิดรูปแบบถูก zod ฝั่ง client จับก่อนถึง backend (map ของ LINE_EMAIL_INVALID จาก backend ตรวจใน unit line-auth.test.ts)
      await expect(error).toHaveText(typeMismatchMessage(LINE_COMPLETE_LABELS.email))
      await expect(page.getByTestId("line-complete-code-input")).toHaveCount(0)
    })

    let otp = ""
    await step("ส่งอีเมล → ขั้นรหัส: ช่องรหัสแบบตัวเลข 6 หลัก one-time-code", async () => {
      await page.getByTestId("line-complete-email-input").fill(email)
      await page.getByTestId("line-complete-send-code").click()
      const input = page.getByTestId("line-complete-code-input")
      await expect(input).toBeVisible({ timeout: 15_000 })
      await expect(input).toHaveAttribute("type", "text")
      await expect(input).toHaveAttribute("inputmode", "numeric")
      await expect(input).toHaveAttribute("maxlength", "6")
      await expect(input).toHaveAttribute("autocomplete", "one-time-code")
      await expect(page.getByTestId("line-complete-resend")).toBeVisible()
      otp = await waitLineOtp(request, admin, email)
    })

    await step("รหัสผิด → line-complete-code-input-error (ข้อความของ code จริง)", async () => {
      await hydrated(page, "line-complete-code-form")
      const wrong = String((Number(otp) + 1) % 1_000_000).padStart(6, "0")
      await page.getByTestId("line-complete-code-input").fill(wrong)
      await page.getByTestId("line-complete-submit").click()
      const error = page.getByTestId("line-complete-code-input-error")
      await expect(error).toHaveText(LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_VERIFICATION_INVALID, { timeout: 15_000 })
      expect(((await error.textContent()) ?? "").trim(), "ไม่ใช่ข้อความ fallback").not.toBe(GENERIC_ERROR_MESSAGE)
    })

    await step("OTP 6 หลักจาก notification → /th/account อีเมลนั้น และไม่มี _line_pending", async () => {
      await page.getByTestId("line-complete-code-input").fill(otp)
      await page.getByTestId("line-complete-submit").click()
      await expectAccountOf(page, context, key, email)
    })
  })

  test("/th/account/line/complete ไม่มี pending → หน้า login + line-login-error (expired)", async ({ page, step }) => {
    await step("เปิดตรงโดยไม่มี _line_pending", async () => {
      await page.goto(`/${CC}/account/line/complete`)
      await expectLoginError(page, "expired")
    })
  })
})

test.describe("AC-338: LINE อีเมลตรง customer emailpass → ไม่สร้างซ้ำ ไม่ auto-link", () => {
  test("หน้า login + line-login-error ข้อความ email_exists และ customer อีเมลนั้น = 1", async ({
    page,
    context,
    request,
    step,
  }) => {
    const key = await publishableKey(request, await adminHeaders(request))
    const existing = await createCustomer(request, key, uniqueEmail("338"))
    await installLiffStub(context, { inClient: false, idToken: newLineUser(existing.email).idToken, login: "success" })

    await step("ล็อกอินด้วย LINE อีเมลซ้ำ → หน้า login แจ้งให้เข้าสู่ระบบด้วยรหัสผ่านแล้วเชื่อม LINE", async () => {
      await lineLogin(page)
      await expectLoginError(page, "email_exists")
      expect(await jwtCookie(context), "ไม่มี _medusa_jwt").toBeUndefined()
      expect(await pendingCookie(context), "ไม่มี _line_pending").toBeUndefined()
    })

    await step("customer อีเมลนั้นยังมี 1 รายการ", async () => {
      expect(await customersWithEmail(request, existing.email)).toBe(1)
    })
  })
})

test.describe("AC-352: มี session customer A แล้วเปิดหน้า LINE ด้วย LINE ใหม่ → ทางสมัคร ไม่ใช่บัญชี A", () => {
  test("LINE ใหม่มีอีเมล → /th/account เป็นบัญชีใหม่", async ({ page, context, request, baseURL, step }) => {
    const key = await publishableKey(request, await adminHeaders(request))
    const a = await createCustomer(request, key)
    await signInAs(context, baseURL ?? "", a)
    const email = uniqueEmail("352a")
    await installLiffStub(context, { inClient: true, idToken: newLineUser(email).idToken })

    await step("เปิดหน้า LINE ใน LINE app → session เป็นบัญชีใหม่ ไม่ใช่ A", async () => {
      await lineLogin(page)
      await expectAccountOf(page, context, key, email)
    })
  })

  test("LINE ใหม่ไม่มีอีเมล → line-complete-form และไม่มี session ของ A", async ({ page, context, request, baseURL, step }) => {
    const key = await publishableKey(request, await adminHeaders(request))
    const a = await createCustomer(request, key)
    await signInAs(context, baseURL ?? "", a)
    await installLiffStub(context, { inClient: true, idToken: newLineUser().idToken })

    await step("เปิดหน้า LINE ใน LINE app → ฟอร์มสมัคร ไม่มี _medusa_jwt ของ A", async () => {
      await lineLogin(page)
      await expect(page.getByTestId("line-complete-form")).toBeVisible({ timeout: 30_000 })
      expect(await jwtCookie(context), "ไม่มี _medusa_jwt ของ A").toBeUndefined()
      await expect(page.getByTestId("overview-page-wrapper")).toHaveCount(0)
    })
  })
})
