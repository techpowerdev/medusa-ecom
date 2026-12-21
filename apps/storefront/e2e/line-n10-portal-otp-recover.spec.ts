import crypto from "node:crypto"

import type { APIRequestContext, BrowserContext, Page, Request } from "@playwright/test"

import { affiliateRegisterBody } from "./support/affiliate"
import { fillPayeeRegisterFields } from "./support/affiliate-register-form"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { installLiffStub, newLineUser, waitLineOtp } from "./support/line"
import { STOREFRONT_COUNTRY as CC, adminHeaders } from "./support/medusa"
import { isServerAction } from "./support/server-action"
import { jwtCookie } from "./support/session"
import { THAI } from "./support/thai-text"

// LINE-N10: spec 11 AC-369 กฎ 25 — portal `affiliate/line/complete`: ยืนยัน OTP / สมัคร affiliate สำเร็จฝั่ง backend แต่ response หาย
// (จำลองด้วยการเรียก route ตรงจาก test ด้วย pending token) → ผู้ใช้กดซ้ำ → storefront refresh pending token แล้วไปขั้นถัดไป/เข้า portal
// แทนข้อความ error (develop: line-complete-code-input-error / affiliate-line-complete-error)
// stub LIFF + verify จำลองแบบ line-8a-portal.spec.ts; pending cookie + OTP อ่านแบบ line-n8-otp-confirm-recover.spec.ts
// title ของ step/ข้อความ expect ไม่มี token/OTP/อีเมล (spec 07 กฎ 30d4)
// KYC-6b1 (spec 13 AC-444): ขั้นสมัครเป็นฟอร์มช่องผู้รับเงินชุดเดียวกับหน้าสมัคร; KYC-6b2 (กฎ 18c): การยิง `/affiliate/register` ตรง
// (จำลอง response หาย) ส่ง body ใหม่ (`affiliateRegisterBody`)
// LINE-N12 (spec 11 กฎ 27, AC-459 (2)): กู้ขั้นสมัคร (25b) แล้วอัปเอกสารที่เลือกไว้ในฟอร์มต่อ (`register-upload.tsx`) → portal ทันที
// (เดิม: portal → guard → หน้าโปรไฟล์ `?payee=required` ให้เลือกไฟล์ใหม่); อัปใบใดล้ม → หน้าโปรไฟล์ + notice retry
test.use({ evidenceTarget: { feature: "line-login", taskId: "LINE-N12" } })

const AFFILIATE_JWT = "_affiliate_jwt"
const PENDING_COOKIE = "_line_affiliate_pending"

const suffix = () => `${Date.now().toString(36)}${crypto.randomInt(1e6)}`
const uniqueEmail = () => `e2e-line-n10-${suffix()}@example.com`
const uniqueCode = () => `e2e-n10-${suffix()}`

const cookieOf = async (context: BrowserContext, name: string) => (await context.cookies()).find((c) => c.name === name)

/** ฟอร์มพร้อมรับ submit จาก JS (useActionForm ตั้ง noValidate หลัง hydrate) */
const hydrated = (page: Page, testid: string) => expect(page.getByTestId(testid)).toHaveAttribute("novalidate", "", { timeout: 15_000 })

/** จำนวน affiliate ที่อีเมลตรงตัว (admin API — q ค้น name/email แบบ ilike แล้วกรองตรงตัวอีกชั้น) */
const affiliatesWithEmail = async (request: APIRequestContext, email: string) => {
  const res = await request.get(`${BACKEND_URL}/admin/affiliate/affiliates?q=${encodeURIComponent(email)}&fields=id,email`, {
    headers: await adminHeaders(request),
  })
  expect(res.status(), "อ่าน affiliate ผ่าน admin API").toBe(200)
  return ((await res.json()).affiliates as { email: string }[]).filter((a) => a.email === email).length
}

/** สมัคร affiliate ตรงด้วย pending token ใน cookie — จำลองสมัครสำเร็จฝั่ง backend แต่ response หาย (browser ไม่ได้ Set-Cookie ของรอบนั้น) */
const registerDirectly = async (context: BrowserContext, request: APIRequestContext, code: string, names: { firstName: string; lastName: string }) => {
  const pending = (await cookieOf(context, PENDING_COOKIE))?.value
  expect(pending, "อ่าน pending token ได้").toBeTruthy()
  const res = await request.post(`${BACKEND_URL}/affiliate/register`, {
    headers: { authorization: `Bearer ${pending}` },
    data: await affiliateRegisterBody(request, code, names),
  })
  expect(res.status(), "register ตรงสำเร็จ").toBe(200)
}

/** กรอกช่องผู้รับเงินครบ + เลือกเอกสารสังเคราะห์สองใบ (ค่าเริ่มต้นของ helper) + รหัสแนะนำ แล้วกดสมัคร */
const submitLineRegister = async (page: Page, code: string) => {
  await hydrated(page, "affiliate-line-register-form")
  await fillPayeeRegisterFields(page, `contact-${suffix()}@example.com`)
  for (const id of ["affiliate-payee-id-card-file", "affiliate-payee-bank-book-file"]) {
    expect(await page.getByTestId(id).evaluate((input: HTMLInputElement) => input.files?.length ?? 0), "เลือกเอกสารไว้แล้ว").toBe(1)
  }
  await page.getByTestId("affiliate-line-complete-code").fill(code)
  await page.getByTestId("affiliate-line-complete-submit").click()
}

/** server action อัปเอกสาร (FormData part `kind`) — React เข้ารหัส FormData ของ action เป็น multipart ชื่อ part `_<n>_<name>` (แบบ kyc-6c) */
const isUploadAction = (request: Pick<Request, "method" | "headers" | "postData">) =>
  isServerAction(request, (body) => /name="_\d+_kind"/.test(body))

/** เอกสารของ affiliate ที่รหัสแนะนำ `code` ผ่าน admin API (`GET /admin/affiliate/affiliates/:id/payee` — KYC-7a) */
const payeeDocumentsOf = async (request: APIRequestContext, code: string) => {
  const headers = await adminHeaders(request)
  const list = await request.get(`${BACKEND_URL}/admin/affiliate/affiliates`, { headers, params: { q: code, limit: 200 } })
  expect(list.status(), "admin ค้น affiliate").toBe(200)
  const affiliate = ((await list.json()) as { affiliates: { id: string; code: string }[] }).affiliates.find((a) => a.code === code)
  expect(affiliate, "พบ affiliate ที่สมัคร").toBeTruthy()
  const res = await request.get(`${BACKEND_URL}/admin/affiliate/affiliates/${affiliate!.id}/payee`, { headers })
  expect(res.status(), "admin GET payee").toBe(200)
  return ((await res.json()).payee?.documents ?? {}) as Record<"id_card" | "bank_book", { uploaded_at: string | null } | null>
}

const VIEWPORTS = [
  { name: "375", size: { width: 375, height: 812 } },
  { name: "1280", size: { width: 1280, height: 800 } },
]

test.describe("AC-369, AC-459: portal กู้ต่อเมื่อยืนยัน OTP/สมัครสำเร็จแล้วแต่ response หาย", () => {
  for (const viewport of VIEWPORTS) {
    test(`ยืนยัน OTP ซ้ำ → ฟอร์มสมัคร; สมัครซ้ำ → อัปเอกสารต่อ → portal (${viewport.name}px)`, async ({
      page,
      context,
      request,
      step,
      evidence,
    }) => {
      test.setTimeout(150_000)
      await page.setViewportSize(viewport.size)
      const admin = await adminHeaders(request)
      const email = uniqueEmail()
      const code = uniqueCode()
      const [firstName, lastName] = ["แอฟ", "กู้ต่อ"]
      const name = `${firstName} ${lastName}`
      await installLiffStub(context, { inClient: false, idToken: newLineUser().idToken, login: "success" })

      await step("(a) LINE ใหม่ไม่มีอีเมล → หน้า LINE ของ portal → affiliate-line-complete-form ขั้นอีเมล", async () => {
        await page.goto(`/${CC}/affiliate/line?intent=login`)
        await expect(page.getByTestId("affiliate-line-complete-form")).toBeVisible({ timeout: 30_000 })
        expect(new URL(page.url()).pathname).toBe(`/${CC}/affiliate/line/complete`)
        expect(await cookieOf(context, PENDING_COOKIE), "มี cookie _line_affiliate_pending").toBeDefined()
        await hydrated(page, "line-complete-email-form")
      })

      let otp = ""
      await step("(a) ส่งอีเมล → ขั้นรหัส", async () => {
        await page.getByTestId("line-complete-email-input").fill(email)
        await page.getByTestId("line-complete-send-code").click()
        await expect(page.getByTestId("line-complete-code-input")).toBeVisible({ timeout: 15_000 })
        otp = await waitLineOtp(request, admin, email)
      })

      await step("(a) จำลอง: ยืนยัน OTP สำเร็จแต่ response หาย (confirm ตรงด้วย pending token)", async () => {
        const pending = (await cookieOf(context, PENDING_COOKIE))?.value
        expect(pending, "อ่าน pending token ได้").toBeTruthy()
        const res = await request.post(`${BACKEND_URL}/affiliate/line-email/confirm`, {
          headers: { authorization: `Bearer ${pending}` },
          data: { code: otp },
        })
        expect(res.status(), "confirm ตรงสำเร็จ").toBe(200)
      })

      await step("(a) กรอก OTP เดิมแล้วกดยืนยัน → ฟอร์มสมัครด้วยอีเมลที่ยืนยัน ไม่มี error", async () => {
        await hydrated(page, "line-complete-code-form")
        await page.getByTestId("line-complete-code-input").fill(otp)
        await page.getByTestId("line-complete-submit").click()
        // รอผลของการกด: ฟอร์มสมัคร หรือ error ของฟอร์ม (บน develop = code-input-error ข้อความ LINE_EMAIL_VERIFICATION_INVALID)
        await expect(
          page
            .getByTestId("affiliate-line-register-form")
            .or(page.getByTestId("line-complete-submit-error"))
            .or(page.getByTestId("line-complete-code-input-error"))
        ).toBeVisible({ timeout: 30_000 })
        await expect(page.getByTestId("line-complete-code-input-error")).toHaveCount(0)
        await expect(page.getByTestId("line-complete-submit-error")).toHaveCount(0)
        await expect(page.getByTestId("affiliate-line-register-form")).toBeVisible()
        expect((await page.getByTestId("affiliate-line-complete-email").textContent()) === email, "ฟอร์มสมัครแสดงอีเมลที่ยืนยัน").toBe(true)
        expect(await cookieOf(context, AFFILIATE_JWT), "ยังไม่มี session portal").toBeUndefined()
      })

      await step("(b) จำลอง: สมัคร affiliate สำเร็จแต่ response หาย (register ตรงด้วย pending token ปัจจุบัน)", async () => {
        await registerDirectly(context, request, code, { firstName, lastName })
      })

      // LINE-N12 (กฎ 27): การสมัครที่ response หายเกิดก่อนขั้นอัปเอกสาร (เอกสารอัปหลังได้ session — spec 13 กฎ 6) → ทางกู้ต่อ (25c ข้อ 1)
      // ตั้ง session แล้วคืน `{ registered: true }` ให้ฟอร์มอัปไฟล์ที่เลือกไว้ต่อ → ถึง portal เลย (ไม่ใช่หน้าโปรไฟล์ `?payee=required`)
      await step("(b) กรอกรหัสแนะนำ + ช่องผู้รับเงิน + เอกสารสองใบแล้วกดสมัคร → อัปเอกสารต่อแล้วเข้า portal ไม่มี error/notice", async () => {
        await submitLineRegister(page, code)
        // รอหน้าปลายทางที่ render เสร็จ (ไม่ใช่ URL — URL ผ่าน `/th/affiliate` ชั่วขณะก่อน guard redirect: CI #931):
        // หน้าแรกของ portal (`affiliate-portal-page` render หลังผ่าน guard กฎ 19) หรือหน้าโปรไฟล์ที่ guard/ขั้นอัปพามา หรือ error ของฟอร์ม
        await expect(
          page
            .getByTestId("affiliate-portal-page")
            .or(page.getByTestId("affiliate-payee-required"))
            .or(page.getByTestId("affiliate-payee-document-retry"))
            .or(page.getByTestId("affiliate-line-complete-error"))
        ).toBeVisible({ timeout: 60_000 })
        await expect(page.getByTestId("affiliate-line-complete-error")).toHaveCount(0)
        await expect(page.getByTestId("affiliate-payee-required")).toHaveCount(0)
        await expect(page.getByTestId("affiliate-payee-document-retry")).toHaveCount(0)
        await expect(page.getByTestId("affiliate-portal-page")).toBeVisible()
        expect(new URL(page.url()).pathname, "อยู่หน้าแรกของ portal ไม่ใช่หน้าโปรไฟล์").toBe(`/${CC}/affiliate`)
        expect(new URL(page.url()).search, "ไม่มี query ของ guard/ขั้นอัป").toBe("")
        await expect(page.getByTestId("affiliate-header-name")).toHaveText(name)
        await evidence(`01-recovered-portal-${viewport.name}`)
      })

      await step("(b) affiliate อีเมลนั้น = 1, เอกสารสองใบ, ไม่มี pending, session เป็นของ affiliate นั้น", async () => {
        expect(await affiliatesWithEmail(request, email), "affiliate อีเมลนั้นมี 1 รายการ").toBe(1)
        const documents = await payeeDocumentsOf(request, code)
        expect(documents.id_card?.uploaded_at, "admin เห็นบัตรประชาชน").toBeTruthy()
        expect(documents.bank_book?.uploaded_at, "admin เห็นหน้าสมุดบัญชี").toBeTruthy()
        expect(await cookieOf(context, PENDING_COOKIE), "ไม่มี cookie _line_affiliate_pending").toBeUndefined()
        expect(await jwtCookie(context), "ไม่มี _medusa_jwt").toBeUndefined()
        const token = (await cookieOf(context, AFFILIATE_JWT))?.value
        expect(token, "มี cookie _affiliate_jwt").toBeTruthy()
        const res = await context.request.get(`${BACKEND_URL}/affiliate/me`, { headers: { authorization: `Bearer ${token}` } })
        expect(res.status(), "token ใน cookie ใช้ได้").toBe(200)
        expect((await res.json()).affiliate.email === email, "session เป็นของ affiliate อีเมลที่ยืนยัน").toBe(true)
      })
    })

    test(`สมัครซ้ำหลัง response หาย แล้วอัปเอกสารใบที่สองล้ม → หน้าโปรไฟล์ + notice retry (${viewport.name}px)`, async ({
      page,
      context,
      request,
      step,
      evidence,
    }) => {
      test.setTimeout(120_000)
      await page.setViewportSize(viewport.size)
      const code = uniqueCode()
      const names = { firstName: "แอฟ", lastName: "อัปล้ม" }
      // LINE มีอีเมล → ขั้นชื่อ + รหัสแนะนำทันที (ไม่มีขั้นอีเมล — line-8a)
      await installLiffStub(context, { inClient: false, idToken: newLineUser(uniqueEmail()).idToken, login: "success" })
      const uploads: string[] = []
      await page.route(`**/${CC}/affiliate/line/complete*`, async (route) => {
        if (!isUploadAction(route.request())) return route.continue()
        uploads.push(route.request().url())
        if (uploads.length === 2) return route.fulfill({ status: 500, body: "" })
        return route.continue()
      })

      await step("LINE ใหม่มีอีเมล → ฟอร์มสมัคร; จำลองสมัครสำเร็จแต่ response หาย", async () => {
        await page.goto(`/${CC}/affiliate/line?intent=login`)
        await expect(page.getByTestId("affiliate-line-register-form")).toBeVisible({ timeout: 30_000 })
        await registerDirectly(context, request, code, names)
      })

      await step("กดสมัครซ้ำ → กู้ต่อ → อัปใบแรกสำเร็จ ใบที่สองตอบ 500 → หน้าโปรไฟล์ + affiliate-payee-document-retry", async () => {
        await submitLineRegister(page, code)
        await expect(page).toHaveURL((url) => url.pathname === `/${CC}/affiliate/profile` && url.search === "?documents=retry", {
          timeout: 60_000,
        })
        await expect(page.getByTestId("affiliate-payee-document-retry")).toHaveText(THAI)
        await expect(page.getByTestId("affiliate-line-complete-error")).toHaveCount(0)
        expect(uploads.length, "server action อัปเอกสาร 2 ครั้ง").toBe(2)
        await expect(page.getByTestId("affiliate-payee-bank-book-status")).toContainText("ยังไม่ได้อัปโหลด")
        expect(await cookieOf(context, PENDING_COOKIE), "ไม่มี cookie _line_affiliate_pending").toBeUndefined()
        await evidence(`02-recovered-upload-retry-${viewport.name}`)
      })
    })
  }
})
