import crypto from "node:crypto"

import type { APIRequestContext, BrowserContext, Page, Request } from "@playwright/test"
import { Client } from "pg"

import { AFFILIATE_RESERVED_CODE_MESSAGE } from "../src/lib/util/affiliate-register-error"
import { GENERIC_ERROR_MESSAGE } from "../src/lib/util/error-message"
import { AFFILIATE_LINE_LOGIN_MESSAGES, LINE_LOGIN_MESSAGES } from "../src/lib/util/line-login-messages"

import { affiliateRegisterBody, affiliateTermsVersion, createActiveAffiliate } from "./support/affiliate"
import { uploadPayeeDocuments } from "./support/affiliate-payee"
import { fillPayeeRegisterFields } from "./support/affiliate-register-form"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  callsNamed,
  createLineCustomer,
  installLiffStub,
  lineIdentityMetadata,
  liffCalls,
  liffLoadedPages,
  mockIdToken,
  probeLiffLoaded,
  waitLineOtp,
} from "./support/line"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey } from "./support/medusa"
import { isServerAction } from "./support/server-action"
import { jwtCookie } from "./support/session"
import { expectThai } from "./support/thai-text"

// LINE-8a: spec 11 AC-340 (กฎ 13c, 16, 20b), AC-344 (กฎ 12), AC-351 (กฎ 20c), AC-355 ส่วน portal (กฎ 15)
// KYC-6b1: spec 13 AC-444 — ฟอร์มสมัครด้วย LINE ใช้ช่องผู้รับเงินชุดเดียวกับหน้าสมัคร ชื่อ/นามสกุลว่างเริ่มต้น (ไม่ prefill ชื่อ LINE)
// และส่ง body ใหม่ของ `POST /affiliate/register`; ข้อ "admin API GET …/payee" ของ AC-444 ตรวจผ่าน `GET /admin/affiliate/affiliates/:id/payee` (KYC-6b2)
// KYC-6b2 (spec 13 กฎ 18c): affiliate ที่สร้างผ่าน API สมัครด้วย body ใหม่ (`affiliateRegisterBody`)
// รันกับ build ที่ตั้ง NEXT_PUBLIC_LINE_LOGIN_ENABLED=true + NEXT_PUBLIC_LIFF_STUB=true และ backend ที่ชี้ LINE_API_BASE_URL ไป verify จำลอง (ci.yml)
// หา element ด้วย data-testid; ข้อความ expect/title ของ step ไม่มี id_token/อีเมล/OTP (กฎ 30d4 spec 07)
test.use({ evidenceTarget: { feature: "line-login", taskId: "LINE-8a" } })

const AFFILIATE_JWT = "_affiliate_jwt"
const PENDING_COOKIE = "_line_affiliate_pending"
const LIFF_ID = process.env.NEXT_PUBLIC_LINE_LIFF_ID ?? ""

const suffix = () => `${Date.now().toString(36)}${crypto.randomInt(1e6)}`
const uniqueEmail = (tag: string) => `e2e-line8a-${tag}-${suffix()}@example.com`
const uniqueCode = (tag: string) => `e2e-l8-${tag}-${suffix()}`

/** LINE user ใหม่ (ยังไม่มี identity) — `email` ไม่ใส่ = LINE ไม่ส่งอีเมล */
const lineUser = (name: string, email?: string) => {
  const sub = `U${crypto.randomBytes(16).toString("hex")}`
  return { sub, name, idToken: mockIdToken({ sub, name, ...(email ? { email } : {}) }) }
}

const cookieOf = async (context: BrowserContext, name: string) => (await context.cookies()).find((c) => c.name === name)

/** affiliate ที่สมัครด้วย LINE แล้ว (ผ่าน API): แลก id_token ที่ /auth/affiliate/line → /affiliate/register ด้วยอีเมลจาก LINE */
async function createLineAffiliate(request: APIRequestContext, tag: string) {
  const email = uniqueEmail(tag)
  const user = lineUser("แอฟฟิลิเอต LINE", email)
  const auth = await request.post(`${BACKEND_URL}/auth/affiliate/line`, { data: { id_token: user.idToken } })
  expect(auth.status(), "แลก id_token ของ verify จำลองได้").toBe(200)
  const [firstName, lastName] = ["แอฟ", "ไลน์"]
  const name = `${firstName} ${lastName}`
  const created = await request.post(`${BACKEND_URL}/affiliate/register`, {
    headers: { authorization: `Bearer ${(await auth.json()).token}` },
    data: await affiliateRegisterBody(request, uniqueCode(tag), { firstName, lastName }),
  })
  expect(created.status(), "สมัคร affiliate จาก identity LINE").toBe(200)
  // KYC-6c2 (spec 13 กฎ 18d, 19): อัปเอกสารครบสองใบด้วย token หลังสมัคร (มี actor_id) → portal ไม่พาไปหน้าโปรไฟล์
  const again = await request.post(`${BACKEND_URL}/auth/affiliate/line`, { data: { id_token: user.idToken } })
  expect(again.status(), "login LINE หลังสมัคร").toBe(200)
  await uploadPayeeDocuments(request, (await again.json()).token)
  return { ...user, email, affiliateName: name }
}

/** cookie `_affiliate_jwt` เป็นของ affiliate อีเมลนี้ (ถาม backend ด้วย token นั้นตรงๆ) และไม่มี session/pending อื่น */
async function expectPortalSessionOf(context: BrowserContext, email: string) {
  const token = (await cookieOf(context, AFFILIATE_JWT))?.value
  expect(token, "มี cookie _affiliate_jwt").toBeTruthy()
  const res = await context.request.get(`${BACKEND_URL}/affiliate/me`, { headers: { authorization: `Bearer ${token}` } })
  expect(res.status(), "token ใน cookie ใช้ได้").toBe(200)
  expect((await res.json()).affiliate.email === email, "session เป็นของ affiliate อีเมลที่คาด").toBe(true)
  expect(await jwtCookie(context), "ไม่มี _medusa_jwt").toBeUndefined()
  expect(await cookieOf(context, PENDING_COOKIE), "ไม่มี _line_affiliate_pending").toBeUndefined()
}

/** portal หน้าแรก สถานะรออนุมัติ (affiliate ใหม่ = pending — spec 05 กฎ 7) รหัสแนะนำตามที่กรอก */
async function expectPendingPortal(page: Page, code: string) {
  await expect(page).toHaveURL((url) => url.pathname === `/${CC}/affiliate`, { timeout: 30_000 })
  await expect(page.getByTestId("affiliate-status-notice")).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId("affiliate-code")).toHaveText(code)
  await expect(page.getByTestId("affiliate-line-complete-form")).toHaveCount(0)
}

/** หน้าสมัครของ portal พร้อม pending (httpOnly) และยังไม่มี session ใดๆ */
async function expectCompleteForm(page: Page, context: BrowserContext) {
  await expect(page.getByTestId("affiliate-line-complete-form")).toBeVisible({ timeout: 30_000 })
  expect(new URL(page.url()).pathname).toBe(`/${CC}/affiliate/line/complete`)
  expect((await cookieOf(context, PENDING_COOKIE))?.httpOnly, "_line_affiliate_pending เป็น httpOnly").toBe(true)
  expect(await cookieOf(context, AFFILIATE_JWT), "ไม่มี _affiliate_jwt").toBeUndefined()
  expect(await jwtCookie(context), "ไม่มี _medusa_jwt").toBeUndefined()
}

/** ฟอร์มพร้อมรับ submit จาก JS (useActionForm ตั้ง noValidate หลัง hydrate) */
const hydrated = (page: Page, testid: string) => expect(page.getByTestId(testid)).toHaveAttribute("novalidate", "", { timeout: 15_000 })

/** กรอกรหัสแนะนำแล้วกดสมัคร (ช่องผู้รับเงินกรอกแล้วด้วย `fillRegisterForm` — ฟอร์มคงค่าหลัง error ของ server) */
async function submitCode(page: Page, code: string) {
  await page.getByTestId("affiliate-line-complete-code").fill(code)
  await page.getByTestId("affiliate-line-complete-submit").click()
}

/** KYC-6b1 (AC-444): ชื่อ/นามสกุลว่างเริ่มต้น (ไม่ prefill ชื่อ LINE) แล้วกรอกช่องผู้รับเงินครบ (ชุดเดียวกับหน้าสมัคร — ข้อมูลปลอม) */
async function fillRegisterForm(page: Page) {
  await hydrated(page, "affiliate-line-register-form")
  await expect(page.getByTestId("affiliate-payee-first-name")).toHaveValue("")
  await expect(page.getByTestId("affiliate-payee-last-name")).toHaveValue("")
  await fillPayeeRegisterFields(page, `contact-${suffix()}@example.com`)
}

async function registerWithCode(page: Page, code: string) {
  await fillRegisterForm(page)
  await submitCode(page, code)
}

/**
 * body ของ server action สมัครด้วย LINE (POST ที่มี Next-Action ไปหน้า complete) — เก็บผ่าน page.route แบบ continue
 * KYC-6c1: หลังสมัครหน้าเดียวกันยิง action อัปเอกสาร (part `kind`/`file`) และปิดขั้น — เก็บเฉพาะ action สมัคร (มี part `first_name`)
 */
async function trackCompleteActions(page: Page) {
  const bodies: string[] = []
  await page.route(`**/${CC}/affiliate/line/complete*`, async (route) => {
    const req = route.request()
    if (isServerAction(req, (body) => /name="_\d+_first_name"/.test(body))) bodies.push(req.postData() ?? "")
    await route.continue()
  })
  return bodies
}

/**
 * request ที่ storefront (server) ส่งไป `POST /affiliate/register` มองไม่เห็นจาก browser → ตรวจผลผ่าน admin API (`GET /admin/affiliate/affiliates/:id/payee`
 * ของ KYC-7a — รูปเดียวกับ `profileOf` ของ kyc-6b): `q` ค้น code (searchable) แล้วเลือกตัวที่ตรงตัว; ไม่มีแถว → null
 */
async function payeeProfileOf(
  request: APIRequestContext,
  code: string
): Promise<{ first_name: string; bank: { bank_code: string }; terms_version: string } | null> {
  const headers = await adminHeaders(request)
  const list = await request.get(`${BACKEND_URL}/admin/affiliate/affiliates`, { headers, params: { q: code, limit: 200 } })
  expect(list.status(), "admin ค้น affiliate").toBe(200)
  const affiliate = ((await list.json()) as { affiliates: { id: string; code: string }[] }).affiliates.find((a) => a.code === code)
  expect(affiliate, "พบ affiliate ที่สมัคร").toBeTruthy()
  const res = await request.get(`${BACKEND_URL}/admin/affiliate/affiliates/${affiliate!.id}/payee`, { headers })
  expect(res.status(), "admin GET payee").toBe(200)
  return (await res.json()).payee
}

const portalLineLogin = (page: Page, path = "") => page.goto(`/${CC}/affiliate/line${path}?intent=login`)

test.describe("AC-340: portal ด้วย LINE — สมัคร/ล็อกอิน/อีเมลซ้ำ", () => {
  test("LINE ใหม่มีอีเมล: ปุ่ม LINE ของ portal → affiliate-line-complete-form (ชื่อว่าง ไม่มีขั้นอีเมล) → คำสงวน → รหัสถูก → pending + body ใหม่", async ({
    page,
    context,
    request,
    step,
    evidence,
  }) => {
    const email = uniqueEmail("340a")
    const user = lineUser("แอน ทดสอบ LINE", email)
    const code = uniqueCode("a")
    await installLiffStub(context, { inClient: false, idToken: user.idToken, login: "success" })
    const actions = await trackCompleteActions(page)

    await step("หน้า login ของ portal มีปุ่ม LINE → หน้า LINE ของ portal → หน้าสมัคร", async () => {
      await page.goto(`/${CC}/affiliate/login`)
      const button = page.getByTestId("affiliate-line-login-button")
      await expect(button).toHaveAttribute("href", `/${CC}/affiliate/line?intent=login`)
      await button.click()
      await expectCompleteForm(page, context)
      // KYC-6b1 (AC-444): ไม่ prefill ชื่อ LINE — ชื่อ/นามสกุลตามบัตรว่างเริ่มต้น; ไม่มีช่องอีเมล/รหัสผ่านบัญชี
      await expect(page.getByTestId("affiliate-payee-first-name")).toHaveValue("")
      await expect(page.getByTestId("affiliate-payee-last-name")).toHaveValue("")
      await expect(page.getByTestId("affiliate-line-complete-name")).toHaveCount(0)
      await expect(page.getByTestId("affiliate-line-register-form").locator('input[type="password"]')).toHaveCount(0)
      await expect(page.getByTestId("line-complete-email-input")).toHaveCount(0)
      await evidence("01-portal-line-complete")
    })

    await step("กรอกช่องผู้รับเงินครบ + รหัสคำสงวน → ข้อความเดิมของ spec 05 กฎ 45 ใต้ช่องรหัส ยังไม่สร้าง", async () => {
      await registerWithCode(page, "admin")
      await expect(page.getByTestId("affiliate-line-complete-code-error")).toHaveText(AFFILIATE_RESERVED_CODE_MESSAGE, {
        timeout: 15_000,
      })
      await expectThai(page, ["affiliate-line-complete-code-error"])
      expect(await cookieOf(context, AFFILIATE_JWT), "ยังไม่มี session portal").toBeUndefined()
    })

    await step("รหัสถูก → portal สถานะรออนุมัติ session เป็นของอีเมลจาก LINE", async () => {
      await submitCode(page, code)
      await expectPendingPortal(page, code)
      await expectPortalSessionOf(context, email)
      await evidence("02-portal-pending")
    })

    await step("AC-444: FormData ของ action เป็นชุดใหม่ (ไม่มี name, ไม่มีไฟล์) และ admin API GET …/payee เห็น profile", async () => {
      expect(actions.length, "จำนวน request ของ server action สมัคร").toBe(2)
      // React เข้ารหัส FormData ของ action เป็น multipart ชื่อ part `_<n>_<name>`
      const parts = [...actions[1].matchAll(/name="_\d+_([^"]+)"/g)].map((m) => m[1])
      expect(parts).toEqual(
        expect.arrayContaining(["first_name", "last_name", "address.subdistrict", "bank.bank_code", "accept_terms_version", "terms"])
      )
      expect(parts).not.toContain("name")
      expect(actions[1]).not.toContain("filename=")
      const row = await payeeProfileOf(request, code)
      expect(row, "มีแถว profile").not.toBeNull()
      expect(row).toMatchObject({ first_name: "ทดสอบ", bank: { bank_code: "TH_KKB" } })
      expect(row!.terms_version, "terms_version = GET /store/affiliate/terms-version").toBe(await affiliateTermsVersion(request))
    })
  })

  test("LINE ใหม่ไม่มีอีเมล: ยืนยัน OTP ก่อน → ฟอร์มสมัคร (ชื่อว่าง) → pending", async ({ page, context, request, step }) => {
    test.setTimeout(120_000)
    const admin = await adminHeaders(request)
    const email = uniqueEmail("340b")
    const code = uniqueCode("b")
    await installLiffStub(context, { inClient: false, idToken: lineUser("บี ไม่มีอีเมล").idToken, login: "success" })

    await step("หน้า LINE ของ portal → ขั้นอีเมล (ไม่มีช่องชื่อ/รหัสแนะนำ)", async () => {
      await portalLineLogin(page)
      await expectCompleteForm(page, context)
      await expect(page.getByTestId("affiliate-line-complete-code")).toHaveCount(0)
      await hydrated(page, "line-complete-email-form")
    })

    await step("ขอรหัส → OTP จริงจาก notification → ยืนยัน", async () => {
      await page.getByTestId("line-complete-email-input").fill(email)
      await page.getByTestId("line-complete-send-code").click()
      await expect(page.getByTestId("line-complete-code-input")).toBeVisible({ timeout: 15_000 })
      const otp = await waitLineOtp(request, admin, email)
      await hydrated(page, "line-complete-code-form")
      await page.getByTestId("line-complete-code-input").fill(otp)
      await page.getByTestId("line-complete-submit").click()
    })

    await step("หลังยืนยัน → ฟอร์มสมัคร (ไม่มีขั้นอีเมลแล้ว, ชื่อ/นามสกุลว่าง — ไม่ prefill ชื่อ LINE) → pending ด้วยอีเมลที่ยืนยัน", async () => {
      await expect(page.getByTestId("affiliate-line-complete-code")).toBeVisible({ timeout: 30_000 })
      await expect(page.getByTestId("line-complete-email-input")).toHaveCount(0)
      await expect(page.getByTestId("affiliate-payee-first-name")).toHaveValue("")
      await expect(page.getByTestId("affiliate-payee-last-name")).toHaveValue("")
      await registerWithCode(page, code)
      await expectPendingPortal(page, code)
      await expectPortalSessionOf(context, email)
    })
  })

  test("ผูกแล้ว → portal ทันที (ไม่มีหน้าสมัคร)", async ({ page, context, request, step }) => {
    const affiliate = await createLineAffiliate(request, "340c")
    await installLiffStub(context, { inClient: false, idToken: affiliate.idToken, login: "success" })

    await step("หน้า LINE ของ portal → /th/affiliate ล็อกอินแล้ว", async () => {
      await portalLineLogin(page)
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/affiliate`, { timeout: 30_000 })
      await expect(page.getByTestId("affiliate-header-name")).toHaveText(affiliate.affiliateName, { timeout: 15_000 })
      await expectPortalSessionOf(context, affiliate.email)
      // กฎ 12d: browser ภายนอก → liff.logout หลังแลกสำเร็จ
      expect(callsNamed(await liffCalls(page), "logout").length, "liff.logout หลังแลก").toBeGreaterThan(0)
    })
  })

  test("อีเมลตรง affiliate emailpass → หน้า login ของ portal + affiliate-line-login-error email_exists ไม่มี session", async ({
    page,
    context,
    request,
    step,
  }) => {
    const email = uniqueEmail("340d")
    await createActiveAffiliate(request, await adminHeaders(request), { prefix: "e2e-l8d", email })
    await installLiffStub(context, { inClient: false, idToken: lineUser("ดี อีเมลซ้ำ", email).idToken, login: "success" })

    await step("หน้า LINE → หน้าสมัคร → ส่งรหัสแนะนำ → หน้า login ของ portal พร้อมข้อความไทยของ email_exists", async () => {
      await portalLineLogin(page)
      await expectCompleteForm(page, context)
      await registerWithCode(page, uniqueCode("d"))
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/affiliate/login`, { timeout: 30_000 })
      await expect(page.getByTestId("affiliate-line-login-error-wrapper")).toHaveAttribute("data-reason", "email_exists")
      const text = ((await page.getByTestId("affiliate-line-login-error").textContent()) ?? "").trim()
      expect(text, "ข้อความ email_exists ของ portal").toBe(AFFILIATE_LINE_LOGIN_MESSAGES.email_exists)
      expect(text, "ไม่ใช่ข้อความ fallback").not.toBe(GENERIC_ERROR_MESSAGE)
      expect(text, "ไม่ใช่ข้อความของร้าน").not.toBe(LINE_LOGIN_MESSAGES.email_exists)
      await expectThai(page, ["affiliate-line-login-error"])
    })

    await step("ไม่มี _medusa_jwt, _affiliate_jwt และ pending", async () => {
      expect(await jwtCookie(context), "ไม่มี _medusa_jwt").toBeUndefined()
      expect(await cookieOf(context, AFFILIATE_JWT), "ไม่มี _affiliate_jwt").toBeUndefined()
      expect(await cookieOf(context, PENDING_COOKIE), "ไม่มี _line_affiliate_pending").toBeUndefined()
    })
  })
})

// review #819 → LINE-8b: หน้า LINE ของ portal + `intent=link` เชื่อมกับ affiliate ของ session portal เท่านั้น (route `/affiliate/me/line`)
// ไม่ใช่ customer ของ session ร้านในเครื่องเดียวกัน (route `/store/customers/me/line`) — ไม่มี session portal → login portal ก่อนโหลด LIFF
test("หน้า LINE ของ portal + intent=link: เชื่อมกับ affiliate (ไม่ใช่ customer ของ session ร้าน); ไม่มี session portal → login portal ไม่โหลด LIFF", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  const admin = await adminHeaders(request)
  const key = await publishableKey(request, admin)
  const customer = await createCustomer(request, key)
  await context.addCookies([{ name: "_medusa_jwt", value: customer.token, url: baseURL! }])
  await probeLiffLoaded(context)
  const line = lineUser("ลิงก์ portal", uniqueEmail("link"))
  await installLiffStub(context, { inClient: false, idToken: line.idToken, login: "success" })
  const customerLinked = async () => {
    const res = await request.get(`${BACKEND_URL}/store/customers/me/line`, {
      headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": key },
    })
    expect(res.status(), "อ่านสถานะ LINE ของ customer ได้").toBe(200)
    return (await res.json()).linked as boolean
  }

  await step("มีแค่ session ร้าน → หน้า login ของ portal พร้อม return_to; ไม่โหลด LIFF ไม่แลก id_token; customer ไม่ถูกเชื่อม", async () => {
    await page.goto(`/${CC}/affiliate/line?intent=link`)
    await expect(page.getByTestId("affiliate-login-page")).toBeVisible({ timeout: 30_000 })
    const url = new URL(page.url())
    expect(url.pathname).toBe(`/${CC}/affiliate/login`)
    expect(url.searchParams.get("return_to")).toBe(`/${CC}/affiliate/line?intent=link`)
    expect(await liffLoadedPages(page), "ไม่โหลด LIFF").toEqual([])
    expect(await liffCalls(page), "ไม่เรียก LIFF").toEqual([])
    expect(await cookieOf(context, AFFILIATE_JWT), "ไม่มี _affiliate_jwt").toBeUndefined()
    expect(await jwtCookie(context), "session ร้านเดิม").toBe(customer.token)
    expect(await customerLinked(), "customer ไม่ถูกเชื่อม").toBe(false)
  })

  await step("มี session portal → เชื่อมกับ affiliate แล้วกลับ Profile ของ portal; customer ยังไม่เชื่อม และ session ทั้งสองไม่เปลี่ยน", async () => {
    const affiliate = await createActiveAffiliate(request, admin, { prefix: "e2e-l8b-route" })
    const auth = await request.post(`${BACKEND_URL}/auth/affiliate/emailpass`, {
      data: { email: affiliate.email, password: affiliate.password },
    })
    expect(auth.status(), "login affiliate ผ่าน API").toBe(200)
    const affiliateToken = (await auth.json()).token as string
    await context.addCookies([{ name: AFFILIATE_JWT, value: affiliateToken, url: baseURL! }])
    await page.goto(`/${CC}/affiliate/line?intent=link`)
    await expect(page).toHaveURL((u) => u.pathname === `/${CC}/affiliate/profile`, { timeout: 30_000 })
    await expect(page.getByTestId("affiliate-line-link-status")).toHaveAttribute("data-linked", "true", { timeout: 15_000 })
    const res = await request.get(`${BACKEND_URL}/affiliate/me/line`, { headers: { authorization: `Bearer ${affiliateToken}` } })
    expect(await res.json(), "affiliate เชื่อมแล้ว").toEqual({ linked: true, password_login: true })
    expect(await customerLinked(), "customer ไม่ถูกเชื่อม (ไม่ได้เรียก route ของ customer)").toBe(false)
    expect((await cookieOf(context, AFFILIATE_JWT))?.value, "session portal เดิม (ไม่ออก token ใหม่)").toBe(affiliateToken)
    expect(await jwtCookie(context), "session ร้านเดิม").toBe(customer.token)
    expect(await cookieOf(context, PENDING_COOKIE), "ไม่มี _line_affiliate_pending").toBeUndefined()
  })
})

test.describe("AC-344: deep link ของ portal เข้าที่ endpoint /th พร้อม liff.state (ใน LINE app, LIFF ID เดียวกับร้าน)", () => {
  test("affiliate ผูกแล้ว → /th/affiliate/line/programs → /th/affiliate/programs ล็อกอินแล้ว", async ({ page, context, request, step }) => {
    expect(LIFF_ID, "e2e ต้องตั้ง NEXT_PUBLIC_LINE_LIFF_ID (ci.yml)").not.toBe("")
    const affiliate = await createLineAffiliate(request, "344")
    await installLiffStub(context, { inClient: true, idToken: affiliate.idToken })
    const visited: string[] = []
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) visited.push(new URL(frame.url()).pathname)
    })

    await step("SDK พาไปหน้า LINE ของ portal แล้วไปปลายทางใน portal", async () => {
      await page.goto(`/${CC}?liff.state=${encodeURIComponent("/affiliate/line/programs")}`)
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/affiliate/programs`, { timeout: 30_000 })
      await expect(page.getByTestId("affiliate-header-name")).toHaveText(affiliate.affiliateName, { timeout: 15_000 })
      expect(visited, "ผ่านหน้า LINE ของ portal").toContain(`/${CC}/affiliate/line/programs`)
      await expectPortalSessionOf(context, affiliate.email)
    })

    await step("liff.init ได้ liffId เดียวกับร้านทุกครั้ง; ไม่มี liff.login/logout (ใน LINE app)", async () => {
      const calls = await liffCalls(page)
      const inits = callsNamed(calls, "init")
      expect(inits, "init ที่ /th และที่หน้า LINE ของ portal").toHaveLength(2)
      for (const init of inits) expect((init.args[0] as { liffId?: string }).liffId).toBe(LIFF_ID)
      expect(callsNamed(calls, "login"), "ไม่มี liff.login").toHaveLength(0)
      expect(callsNamed(calls, "logout"), "ไม่มี liff.logout").toHaveLength(0)
    })
  })

  test("LINE ใหม่ → affiliate-line-complete-form ไม่มี _medusa_jwt", async ({ page, context, step }) => {
    await installLiffStub(context, { inClient: true, idToken: lineUser("ใหม่ ใน LINE", uniqueEmail("344n")).idToken })

    await step("deep link ของ portal → หน้าสมัครของ portal", async () => {
      await page.goto(`/${CC}?liff.state=${encodeURIComponent("/affiliate/line")}`)
      await expectCompleteForm(page, context)
    })
  })
})

/** app_metadata ของ auth identity ของ LINE user นี้ (CI ตั้ง DATABASE_URL ให้ job e2e) */
async function lineAppMetadata(sub: string): Promise<Record<string, unknown> | null> {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    const { rows } = await db.query(
      `select ai.app_metadata from auth_identity ai join provider_identity pi on pi.auth_identity_id = ai.id
       where pi.provider = 'line' and pi.entity_id = $1 and pi.deleted_at is null`,
      [sub]
    )
    return rows[0]?.app_metadata ?? null
  } finally {
    await db.end()
  }
}

test.describe("AC-351: customer emailpass อีเมลเดียวกัน → สมัคร affiliate ด้วย LINE ได้ (กฎ 20c)", () => {
  test("สมัคร affiliate สำเร็จ; customer ยังล็อกอินด้วยรหัสผ่านได้; identity LINE ไม่มี customer_id", async ({
    page,
    context,
    request,
    step,
  }) => {
    const key = await publishableKey(request, await adminHeaders(request))
    const email = uniqueEmail("351")
    const customer = await createCustomer(request, key, email)
    const user = lineUser("ลูกค้า มาเป็นแอฟ", email)
    const code = uniqueCode("c")
    await installLiffStub(context, { inClient: false, idToken: user.idToken, login: "success" })

    await step("portal ด้วย LINE อีเมลเดียวกับ customer → สมัคร → pending", async () => {
      await portalLineLogin(page)
      await expectCompleteForm(page, context)
      await registerWithCode(page, code)
      await expectPendingPortal(page, code)
      await expectPortalSessionOf(context, email)
    })

    await step("customer ยังล็อกอินร้านด้วยรหัสผ่านได้ และเป็น customer เดิม", async () => {
      const login = await request.post(`${BACKEND_URL}/auth/customer/emailpass`, {
        data: { email, password: customer.password },
      })
      expect(login.status(), "ล็อกอิน customer ด้วยรหัสผ่าน").toBe(200)
      const me = await request.get(`${BACKEND_URL}/store/customers/me`, {
        headers: { authorization: `Bearer ${(await login.json()).token}`, "x-publishable-api-key": key },
      })
      expect(me.status(), "token ของ customer ใช้ได้").toBe(200)
      expect((await me.json()).customer.email === email, "เป็น customer อีเมลเดิม").toBe(true)
    })

    await step("identity LINE มี affiliate_id และไม่มี customer_id", async () => {
      const app = await lineAppMetadata(user.sub)
      expect(typeof app?.affiliate_id, "มี affiliate_id").toBe("string")
      expect(app && "customer_id" in app, "ไม่มี customer_id").toBe(false)
    })
  })
})

test.describe("AC-355 (portal): สถานะเพื่อน OA ส่งไปพร้อม id_token (กฎ 15)", () => {
  /** body ของ server action ที่หน้า LINE ส่ง (loginAffiliateWithLine) */
  const loginActionBodies = (page: Page) => {
    const bodies: string[] = []
    page.on("request", (req: Request) => {
      if (isServerAction(req, (body) => body.includes("idToken"))) bodies.push(req.postData() ?? "")
    })
    return bodies
  }

  test("getFriendship คืน { friendFlag: true } → identity มี line_friend = true", async ({ page, context, request, step }) => {
    const affiliate = await createLineAffiliate(request, "355t")
    await installLiffStub(context, { inClient: true, idToken: affiliate.idToken, friendship: { friendFlag: true } })
    const bodies = loginActionBodies(page)

    await step("ล็อกอิน portal ด้วย LINE สำเร็จ และส่ง friendFlag = true", async () => {
      await portalLineLogin(page)
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/affiliate`, { timeout: 30_000 })
      await expectPortalSessionOf(context, affiliate.email)
      expect(callsNamed(await liffCalls(page), "getFriendship"), "เรียก getFriendship ก่อนแลก").toHaveLength(1)
      expect(bodies.some((b) => /"friendFlag":true/.test(b)), "server action มี friendFlag = true").toBe(true)
    })

    await step("provider identity มี line_friend = true และเวลาตรวจ", async () => {
      const metadata = await lineIdentityMetadata(affiliate.sub)
      expect(metadata?.line_friend).toBe(true)
      expect(typeof metadata?.line_friend_checked_at, "มี line_friend_checked_at").toBe("string")
    })
  })

  test("getFriendship throw → ล็อกอิน portal สำเร็จตามปกติ ไม่ส่ง friend_flag", async ({ page, context, request, step }) => {
    const affiliate = await createLineAffiliate(request, "355x")
    await installLiffStub(context, { inClient: true, idToken: affiliate.idToken, friendship: "throw" })
    const bodies = loginActionBodies(page)

    await step("ล็อกอิน portal ด้วย LINE สำเร็จ", async () => {
      await portalLineLogin(page)
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/affiliate`, { timeout: 30_000 })
      await expectPortalSessionOf(context, affiliate.email)
    })

    await step("server action ไม่มี friendFlag แบบ boolean และ identity ไม่มี line_friend", async () => {
      expect(bodies.length, "มี server action ของการแลก id_token").toBeGreaterThan(0)
      expect(bodies.some((b) => /"friendFlag":(true|false)/.test(b)), "ไม่มี friendFlag แบบ boolean").toBe(false)
      const metadata = await lineIdentityMetadata(affiliate.sub)
      expect(metadata, "identity ยังอยู่").not.toBeNull()
      expect(metadata && "line_friend" in metadata, "ไม่มี line_friend").toBe(false)
    })
  })
})

// qa #819 D1 (spec 11 กฎ 13a, 13c — เครื่องใช้ร่วม): A ทิ้งหน้าสมัครด้วย LINE ไว้ → B ล็อกอินด้วย LINE ของตัวเองบนเครื่องเดียวกัน → B ออกจากระบบ
// → เปิดหน้า complete ต้องไปหน้า login `line_error=expired` (pending ของ A ถูกลบตอน B ตั้ง/ล้าง session) ไม่ใช่ฟอร์มสมัครของ A
test.describe("qa #819 D1: เครื่องใช้ร่วม — สมัครด้วย LINE ที่ค้างไม่ตกไปถึงคนถัดไป", () => {
  test("portal: A ค้างที่ affiliate/line/complete → B ล็อกอิน LINE แล้วออก → หน้า complete = expired", async ({ page, context, request, step }) => {
    const b = await createLineAffiliate(request, "d1p")
    await installLiffStub(page, { inClient: false, idToken: lineUser("เอ ค้างสมัคร", uniqueEmail("d1pa")).idToken, login: "success" })

    await step("A ไปถึงหน้าสมัครของ portal แล้วทิ้งไว้", async () => {
      await portalLineLogin(page)
      await expectCompleteForm(page, context)
    })

    const pageB = await context.newPage()
    await installLiffStub(pageB, { inClient: false, idToken: b.idToken, login: "success" })
    await step("B ล็อกอิน portal ด้วย LINE บนเครื่องเดียวกัน → pending ของ A หาย", async () => {
      await portalLineLogin(pageB)
      await expect(pageB).toHaveURL((url) => url.pathname === `/${CC}/affiliate`, { timeout: 30_000 })
      await expectPortalSessionOf(context, b.email)
    })

    await step("B ออกจากระบบ → เปิดหน้า complete → หน้า login ของ portal line_error=expired", async () => {
      await pageB.getByTestId("affiliate-logout").click()
      await expect(pageB).toHaveURL((url) => url.pathname === `/${CC}/affiliate/login`, { timeout: 15_000 })
      await pageB.goto(`/${CC}/affiliate/line/complete`)
      await expect(pageB.getByTestId("affiliate-line-login-error-wrapper")).toHaveAttribute("data-reason", "expired", { timeout: 15_000 })
      await expect(pageB.getByTestId("affiliate-line-complete-form")).toHaveCount(0)
      expect(await cookieOf(context, PENDING_COOKIE), "ไม่มี _line_affiliate_pending").toBeUndefined()
    })
  })

  test("ร้าน: A ค้างที่ account/line/complete → B ล็อกอิน LINE แล้วออก → หน้า complete = expired", async ({ page, context, request, step }) => {
    const key = await publishableKey(request, await adminHeaders(request))
    const b = await createLineCustomer(request, key)
    // A: LINE ไม่ส่งอีเมล → หน้าสมัครของร้าน (ฟอร์มอีเมล)
    await installLiffStub(page, { inClient: false, idToken: lineUser("เอ ค้างสมัครร้าน").idToken, login: "success" })

    await step("A ไปถึง account/line/complete แล้วทิ้งไว้", async () => {
      await page.goto(`/${CC}/line?intent=login`)
      await expect(page.getByTestId("line-complete-form")).toBeVisible({ timeout: 30_000 })
      expect(await cookieOf(context, "_line_pending"), "มี _line_pending ของ A").toBeDefined()
    })

    const pageB = await context.newPage()
    await installLiffStub(pageB, { inClient: false, idToken: b.idToken, login: "success" })
    await step("B ล็อกอินร้านด้วย LINE บนเครื่องเดียวกัน → pending ของ A หาย", async () => {
      await pageB.goto(`/${CC}/line?intent=login`)
      await expect(pageB).toHaveURL((url) => url.pathname === `/${CC}/account`, { timeout: 30_000 })
      expect(await cookieOf(context, "_line_pending"), "ไม่มี _line_pending").toBeUndefined()
    })

    await step("B ออกจากระบบ → เปิดหน้า complete → หน้า login line_error=expired", async () => {
      await pageB.getByTestId("logout-button").filter({ visible: true }).click()
      await expect.poll(async () => jwtCookie(context), { timeout: 15_000 }).toBeUndefined()
      await pageB.goto(`/${CC}/account/line/complete`)
      await expect(pageB.getByTestId("line-login-error-wrapper")).toHaveAttribute("data-reason", "expired", { timeout: 15_000 })
      await expect(pageB.getByTestId("line-complete-form")).toHaveCount(0)
    })
  })
})
