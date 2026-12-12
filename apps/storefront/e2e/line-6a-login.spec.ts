import crypto from "node:crypto"

import type { BrowserContext, Page } from "@playwright/test"

import { GENERIC_ERROR_MESSAGE } from "../src/lib/util/error-message"
import { LINE_LOGIN_MESSAGES, type LineLoginFailure } from "../src/lib/util/line-login-messages"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  type LiffCall,
  callsNamed,
  createLineCustomer,
  expiredIdToken,
  installLiffStub,
  liffCalls,
  mockIdToken,
} from "./support/line"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey } from "./support/medusa"
import { jwtCookie } from "./support/session"
import { expectThai } from "./support/thai-text"

// LINE-6a: spec 11 AC-334 (กฎ 12b–12e, 17), AC-335 (กฎ 12f, 12g, 14)
// รันกับ build ที่ตั้ง NEXT_PUBLIC_LINE_LOGIN_ENABLED=true + NEXT_PUBLIC_LIFF_STUB=true และ backend ที่ชี้ LINE_API_BASE_URL ไป verify จำลอง (ci.yml)
// หา element ด้วย data-testid; ข้อความ expect/title ของ step ไม่มี id_token/อีเมล (กฎ 30d4 spec 07)
test.use({ evidenceTarget: { feature: "line-login", taskId: "LINE-6a" } })

const pk = async (request: Parameters<typeof adminHeaders>[0]) => publishableKey(request, await adminHeaders(request))

/** token ใน cookie เป็นของ customer อีเมลนี้ (ถาม backend ด้วย token นั้นตรงๆ) */
async function expectSessionOf(context: BrowserContext, key: string, email: string) {
  const token = await jwtCookie(context)
  expect(token, "มี cookie _medusa_jwt").toBeTruthy()
  const res = await context.request.get(`${BACKEND_URL}/store/customers/me`, {
    headers: { authorization: `Bearer ${token}`, "x-publishable-api-key": key },
  })
  expect(res.status(), "token ใน cookie ใช้ได้").toBe(200)
  expect((await res.json()).customer.email === email, "token เป็นของ customer ที่ผูก LINE นี้").toBe(true)
}

/**
 * review #809 nit 2 (แนว CORE-83 D1): ข้อความของทางล้มนั้นตรงตัว (ค่าจาก code จริง) ไม่ใช่ข้อความ fallback ทั่วไป
 * และไม่ใช่ข้อความของทางล้มอื่น; `data-reason` บอกทางที่หน้าเลือก
 */
async function expectFailure(page: Page, reason: LineLoginFailure) {
  await expect(page.getByTestId("line-login-error")).toBeVisible({ timeout: 30_000 })
  await expect(page.getByTestId("line-login-error-wrapper")).toHaveAttribute("data-reason", reason)
  const text = ((await page.getByTestId("line-login-error").textContent()) ?? "").trim()
  expect(text, `ข้อความของ ${reason}`).toBe(LINE_LOGIN_MESSAGES[reason])
  expect(text, "ไม่ใช่ข้อความ fallback").not.toBe(GENERIC_ERROR_MESSAGE)
  for (const other of Object.keys(LINE_LOGIN_MESSAGES) as LineLoginFailure[]) {
    if (other !== reason) expect(text, `ไม่ใช่ข้อความของ ${other}`).not.toBe(LINE_LOGIN_MESSAGES[other])
  }
}

const lastIndexOf = (calls: LiffCall[], name: string) => calls.map((c) => c.name).lastIndexOf(name)

test.describe("AC-334: customer ที่ผูก LINE แล้ว ล็อกอินด้วย LINE บน browser ภายนอก", () => {
  test("login → ปุ่ม LINE → liff.login 1 ครั้ง (redirectUri = หน้า LINE) → กลับ return_to แบบล็อกอินแล้ว + liff.logout", async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    const key = await pk(request)
    const customer = await createLineCustomer(request, key)
    await installLiffStub(context, { inClient: false, idToken: customer.idToken, login: "success" })

    await step("หน้า login มีปุ่ม line-login-button ภาษาไทย ลิงก์ไปหน้า LINE พร้อม return_to", async () => {
      await page.goto(`/${CC}/account?return_to=/${CC}/store`)
      await expect(page.getByTestId("login-page")).toBeVisible({ timeout: 15_000 })
      await expectThai(page, ["line-login-button"])
      // review #809 blocker: สีพื้นมาจาก token --color-line (#06C755) — computed style ต้องเป็นสีตาม guideline
      await expect(page.getByTestId("line-login-button")).toHaveCSS("background-color", "rgb(6, 199, 85)")
      const iconWidth = await page.getByTestId("line-login-button-icon").evaluate((img) => (img as HTMLImageElement).naturalWidth)
      expect(iconWidth, "icon LINE ทางการโหลดได้").toBeGreaterThan(0)
      const href = await page.getByTestId("line-login-button").getAttribute("href")
      const url = new URL(href ?? "", baseURL)
      expect(url.pathname, "ลิงก์ไปหน้า LINE ของร้าน").toBe(`/${CC}/line`)
      expect(url.searchParams.get("intent")).toBe("login")
      expect(url.searchParams.get("return_to")).toBe(`/${CC}/store`)
      await evidence("01-login-line-button")
    })

    await step("กดปุ่ม → stub login → กลับ /th/store แบบล็อกอินแล้ว", async () => {
      await page.getByTestId("line-login-button").click()
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/store`, { timeout: 30_000 })
      await expect(page.getByTestId("store-page-title")).toBeVisible()
      await expectSessionOf(context, key, customer.email)
    })

    await step("liff.login ถูกเรียก 1 ครั้งด้วย redirectUri ของหน้า LINE และ liff.logout ถูกเรียกหลังแลก token", async () => {
      const calls = await liffCalls(page)
      const logins = callsNamed(calls, "login")
      expect(logins, "liff.login 1 ครั้ง").toHaveLength(1)
      const redirectUri = String((logins[0].args[0] as { redirectUri?: string } | undefined)?.redirectUri ?? "")
      expect(redirectUri.startsWith(`${baseURL}/${CC}/`), "redirectUri ขึ้นต้น <STOREFRONT_URL>/th/").toBe(true)
      expect(new URL(redirectUri).pathname, "redirectUri = URL ของหน้า LINE").toBe(`/${CC}/line`)
      expect(callsNamed(calls, "logout").length, "liff.logout ถูกเรียก (browser ภายนอก)").toBeGreaterThanOrEqual(1)
      expect(lastIndexOf(calls, "logout") > lastIndexOf(calls, "login"), "logout หลัง login").toBe(true)
    })
  })

  test("return_to=//evil.example → หลังล็อกอินไป /th/account (ไม่ออกนอกร้าน)", async ({ page, context, request, step }) => {
    const key = await pk(request)
    const customer = await createLineCustomer(request, key)
    await installLiffStub(context, { inClient: false, idToken: customer.idToken, login: "success" })

    await step("หน้า login ไม่ส่ง return_to ที่ไม่ปลอดภัยต่อให้ปุ่ม LINE", async () => {
      await page.goto(`/${CC}/account?return_to=//evil.example`)
      await expect(page.getByTestId("line-login-button")).toBeVisible({ timeout: 15_000 })
      const href = (await page.getByTestId("line-login-button").getAttribute("href")) ?? ""
      expect(href.includes("evil.example"), "ไม่มีโดเมนภายนอกใน href").toBe(false)
    })

    await step("เปิดหน้า LINE ตรงด้วย return_to=//evil.example → /th/account ล็อกอินแล้ว", async () => {
      await page.goto(`/${CC}/line?intent=login&return_to=//evil.example`)
      await expect(page).toHaveURL((url) => url.pathname === `/${CC}/account`, { timeout: 30_000 })
      await expect(page.getByTestId("overview-page-wrapper")).toBeVisible({ timeout: 15_000 })
      await expectSessionOf(context, key, customer.email)
    })
  })
})

test.describe("AC-335: ทางล้มและลองใหม่", () => {
  test("ยกเลิก liff.login → line-login-error + line-retry-button และ liff.login รวม 1 ครั้ง", async ({
    page,
    context,
    step,
    evidence,
  }) => {
    await installLiffStub(context, { inClient: false, idToken: null, login: "cancel" })

    await step("เปิดหน้า LINE → stub ยกเลิก → กลับมายังไม่ล็อกอิน → error ภาษาไทย", async () => {
      await page.goto(`/${CC}/line?intent=login`)
      await expectFailure(page, "cancelled")
      await expect(page.getByTestId("line-retry-button")).toBeVisible()
      await expectThai(page, ["line-login-error", "line-retry-button"])
      await evidence("02-line-login-cancelled")
    })

    await step("ไม่เรียก liff.login ซ้ำอัตโนมัติ", async () => {
      // หน้าอยู่ในสถานะ error แล้ว (ไม่ได้ถูกพาไป login อีก) — นับจาก sessionStorage ของ stub
      await expect(page.getByTestId("line-login-error")).toBeVisible()
      expect(new URL(page.url()).pathname, "ยังอยู่หน้า LINE").toBe(`/${CC}/line`)
      expect(callsNamed(await liffCalls(page), "login"), "liff.login รวม 1 ครั้ง").toHaveLength(1)
      expect(await jwtCookie(context), "ไม่มี _medusa_jwt").toBeUndefined()
    })
  })

  test("verify ปฏิเสธ → error + liff.logout ไม่มี _medusa_jwt; ลองใหม่ (browser ภายนอก) → logout แล้ว login อีก 1 ครั้ง", async ({
    page,
    context,
    step,
  }) => {
    await installLiffStub(context, { inClient: false, idToken: expiredIdToken(), login: "success" })

    await step("stub login สำเร็จ แต่ verify จำลองปฏิเสธ id_token → line-login-error", async () => {
      await page.goto(`/${CC}/line?intent=login`)
      await expectFailure(page, "failed")
      const calls = await liffCalls(page)
      expect(callsNamed(calls, "login"), "liff.login 1 ครั้ง").toHaveLength(1)
      expect(lastIndexOf(calls, "logout") > lastIndexOf(calls, "login"), "liff.logout หลังล้ม").toBe(true)
      expect(await jwtCookie(context), "ไม่มี _medusa_jwt").toBeUndefined()
    })

    await step("กด line-retry-button → liff.logout แล้ว liff.login (รวม 2 ครั้ง)", async () => {
      const before = (await liffCalls(page)).length
      await page.getByTestId("line-retry-button").click()
      // stub login นำทางกลับหน้า LINE → id_token เดิมยังถูกปฏิเสธ → error อีกครั้ง
      await expect
        .poll(async () => callsNamed(await liffCalls(page), "login").length, { timeout: 30_000 })
        .toBe(2)
      await expect(page.getByTestId("line-login-error")).toBeVisible({ timeout: 30_000 })
      const after = (await liffCalls(page)).slice(before).map((c) => c.name)
      expect(after.indexOf("logout") >= 0 && after.indexOf("logout") < after.indexOf("login"), "logout ก่อน login ใหม่").toBe(true)
      expect(await jwtCookie(context), "ไม่มี _medusa_jwt").toBeUndefined()
    })
  })

  test("ใน LINE app: verify ปฏิเสธ → error; ลองใหม่ = reload ไม่มี liff.login", async ({ page, context, step }) => {
    await installLiffStub(context, { inClient: true, idToken: expiredIdToken() })

    await step("ล้มใน LINE app → line-login-error ไม่เรียก liff.logout/login", async () => {
      await page.goto(`/${CC}/line?intent=login`)
      await expectFailure(page, "failed")
      const calls = await liffCalls(page)
      expect(callsNamed(calls, "login"), "ไม่มี liff.login").toHaveLength(0)
      expect(callsNamed(calls, "init"), "init 1 ครั้ง").toHaveLength(1)
    })

    await step("กด line-retry-button → reload (init ครั้งที่ 2) ไม่มี liff.login", async () => {
      await page.getByTestId("line-retry-button").click()
      await expect.poll(async () => callsNamed(await liffCalls(page), "init").length, { timeout: 30_000 }).toBe(2)
      await expect(page.getByTestId("line-login-error")).toBeVisible({ timeout: 30_000 })
      expect(callsNamed(await liffCalls(page), "login"), "ไม่มี liff.login").toHaveLength(0)
    })
  })

  test("LINE ที่ยังไม่ผูก customer (ก่อน LINE-6b) → no_account ไม่มีปุ่มลองใหม่ ไม่มี _medusa_jwt", async ({ page, context, step }) => {
    const idToken = mockIdToken({ sub: `U${crypto.randomBytes(16).toString("hex")}`, name: "LINE ใหม่" })
    await installLiffStub(context, { inClient: false, idToken, login: "success" })

    await step("แลก id_token ได้แต่ยังไม่มี customer → ข้อความ no_account + ลิงก์เข้าสู่ระบบด้วยอีเมล", async () => {
      await page.goto(`/${CC}/line?intent=login`)
      await expectFailure(page, "no_account")
      await expect(page.getByTestId("line-retry-button")).toHaveCount(0)
      await expect(page.getByTestId("line-email-login-link")).toBeVisible()
      expect(await jwtCookie(context), "ไม่มี _medusa_jwt").toBeUndefined()
    })
  })

  test.describe("ปิด JavaScript", () => {
    test.use({ javaScriptEnabled: false })

    test("หน้า LINE แสดง line-js-required และฟอร์มอีเมล/รหัสผ่านที่ /th/account ยังล็อกอินได้", async ({
      page,
      context,
      request,
      step,
    }) => {
      const key = await pk(request)
      const customer = await createCustomer(request, key)

      await step("หน้า LINE → line-js-required ภาษาไทย", async () => {
        await page.goto(`/${CC}/line?intent=login`)
        await expectThai(page, ["line-js-required"])
      })

      await step("ล็อกอินด้วยฟอร์มอีเมลที่ /th/account (POST แบบไม่มี JS) → มี session", async () => {
        await page.goto(`/${CC}/account`)
        await page.getByTestId("email-input").fill(customer.email)
        await page.getByTestId("password-input").fill(customer.password)
        await page.getByTestId("sign-in-button").click()
        await page.waitForLoadState("load")
        await expect.poll(() => jwtCookie(context), { timeout: 30_000 }).toBeTruthy()
        await expectSessionOf(context, key, customer.email)
      })
    })
  })
})
