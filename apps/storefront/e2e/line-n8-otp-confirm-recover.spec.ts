import crypto from "node:crypto"

import type { BrowserContext, Page } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import { installLiffStub, newLineUser, waitLineOtp } from "./support/line"
import { STOREFRONT_COUNTRY as CC, adminHeaders, publishableKey } from "./support/medusa"
import { jwtCookie } from "./support/session"

// LINE-N8: spec 11 AC-366 (7) กฎ 24 — ยืนยัน OTP สำเร็จแล้วแต่สร้าง customer ไม่ได้ (จำลองด้วยการเรียก confirm ตรงจาก test)
// → ลูกค้ากรอก OTP เดิมแล้วกดยืนยันซ้ำ (backend ตอบ LINE_EMAIL_VERIFICATION_INVALID — OTP ใช้แล้ว กฎ 7c) → storefront refresh pending token
// แล้วสร้างบัญชีต่อ (กฎ 24b, Q-R61-5 = ก) แทนข้อความรหัสไม่ถูกต้องที่ line-complete-code-input-error
// stub LIFF + verify จำลองแบบ line-6b-signup.spec.ts; OTP อ่านจาก notification (support/line.ts)
// title ของ step/ข้อความ expect ไม่มี token/OTP/อีเมล (spec 07 กฎ 30d4)
test.use({ evidenceTarget: { feature: "line-login", taskId: "LINE-N8" } })

const PENDING_COOKIE = "_line_pending"

const uniqueEmail = () => `e2e-line-n8-${Date.now()}-${crypto.randomInt(1e6)}@example.com`

const pendingCookie = async (context: BrowserContext) => (await context.cookies()).find((c) => c.name === PENDING_COOKIE)

/** ฟอร์มพร้อมรับ submit จาก JS (useActionForm ตั้ง noValidate หลัง hydrate) */
const hydrated = (page: Page, testid: string) => expect(page.getByTestId(testid)).toHaveAttribute("novalidate", "", { timeout: 15_000 })

const customersWithEmail = async (request: Parameters<typeof adminHeaders>[0], email: string) => {
  const res = await request.get(`${BACKEND_URL}/admin/customers?email=${encodeURIComponent(email)}&fields=id`, {
    headers: await adminHeaders(request),
  })
  expect(res.status(), "อ่าน customer ผ่าน admin API").toBe(200)
  return (await res.json()).count as number
}

test.describe("AC-366 (7): ยืนยัน OTP แล้วแต่สร้างบัญชีไม่ได้ → กดยืนยันซ้ำแล้วเข้าบัญชีได้", () => {
  test("confirm สำเร็จนอกหน้า → กรอก OTP เดิม + กดยืนยัน → /th/account อีเมลนั้น ไม่มี error", async ({
    page,
    context,
    request,
    step,
  }) => {
    test.setTimeout(120_000)
    const admin = await adminHeaders(request)
    const key = await publishableKey(request, admin)
    const email = uniqueEmail()
    await installLiffStub(context, { inClient: false, idToken: newLineUser().idToken, login: "success" })

    await step("ล็อกอินด้วย LINE ใหม่ที่ไม่ส่งอีเมล → line-complete-form", async () => {
      await page.goto(`/${CC}/line?intent=login`)
      await expect(page.getByTestId("line-complete-form")).toBeVisible({ timeout: 30_000 })
      expect(await pendingCookie(context), "มี cookie _line_pending").toBeDefined()
      await hydrated(page, "line-complete-email-form")
    })

    let otp = ""
    await step("ส่งอีเมล → ขั้นรหัส", async () => {
      await page.getByTestId("line-complete-email-input").fill(email)
      await page.getByTestId("line-complete-send-code").click()
      await expect(page.getByTestId("line-complete-code-input")).toBeVisible({ timeout: 15_000 })
      otp = await waitLineOtp(request, admin, email)
    })

    await step("จำลอง: ยืนยัน OTP สำเร็จแต่สร้าง customer ไม่ได้ (confirm ตรงด้วย pending token)", async () => {
      const pending = (await pendingCookie(context))?.value
      expect(pending, "อ่าน pending token ได้").toBeTruthy()
      const res = await request.post(`${BACKEND_URL}/store/customers/line-email/confirm`, {
        headers: { authorization: `Bearer ${pending}`, "x-publishable-api-key": key },
        data: { code: otp },
      })
      expect(res.status(), "confirm ตรงสำเร็จ").toBe(200)
      expect(await customersWithEmail(request, email), "ยังไม่มี customer").toBe(0)
    })

    await step("กรอก OTP เดิมแล้วกดยืนยัน → เข้าบัญชีได้ ไม่มีข้อความ error", async () => {
      await hydrated(page, "line-complete-code-form")
      await page.getByTestId("line-complete-code-input").fill(otp)
      await page.getByTestId("line-complete-submit").click()
      // รอผลของการกด: หน้าบัญชี หรือ error ของฟอร์ม (บน develop = code-input-error ข้อความ LINE_EMAIL_VERIFICATION_INVALID)
      await expect(
        page
          .getByTestId("overview-page-wrapper")
          .or(page.getByTestId("line-complete-submit-error"))
          .or(page.getByTestId("line-complete-code-input-error"))
      ).toBeVisible({ timeout: 30_000 })
      await expect(page.getByTestId("line-complete-submit-error")).toHaveCount(0)
      await expect(page.getByTestId("line-complete-code-input-error")).toHaveCount(0)
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/account`)
      await expect(page.getByTestId("overview-page-wrapper")).toBeVisible()
      expect(((await page.getByTestId("customer-email").textContent()) ?? "").includes(email), "โปรไฟล์แสดงอีเมลที่ยืนยัน").toBe(true)
    })

    await step("customer อีเมลนั้น = 1, ไม่มี _line_pending, session เป็นของ customer นั้น", async () => {
      expect(await customersWithEmail(request, email), "customer อีเมลนั้นมี 1 รายการ").toBe(1)
      expect(await pendingCookie(context), "ไม่มี cookie _line_pending").toBeUndefined()
      const token = await jwtCookie(context)
      expect(token, "มี cookie _medusa_jwt").toBeTruthy()
      const res = await context.request.get(`${BACKEND_URL}/store/customers/me`, {
        headers: { authorization: `Bearer ${token}`, "x-publishable-api-key": key },
      })
      expect(res.status(), "token ใน cookie ใช้ได้").toBe(200)
      expect((await res.json()).customer.email === email, "session เป็นของ customer อีเมลที่ยืนยัน").toBe(true)
    })
  })
})
