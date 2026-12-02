import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

import type { Page, Request } from "@playwright/test"

import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey } from "./support/medusa"
import { REPO_ROOT } from "./support/paths"

// SFUI-26n (spec 09 กฎ 109c, AC-286): ฟอร์มที่ถูก submit ก่อน hydrate / ปิด JS ต้องส่ง POST ไป path เดิม
// ค่าที่กรอก (อีเมล รหัสผ่าน ชื่อ รหัสแนะนำ) อยู่ใน body เท่านั้น — URL ไม่มี query string (qa #743)
// ไม่ assert ว่าหน้าว่าง/มี error: ก่อน SFUI-26o = หน้าเดิมว่าง, หลัง 26o = error ของ server action (กฎ 110) — ผ่านได้ทั้งสองแบบ
// (3) คือ regression guard ตอน bump Next: POST urlencoded ที่ไม่มี header Next-Action ต้อง render หน้าเดิม 200 (ล้มหลัง bump = ทบทวนกฎ 109 ก่อน merge bump)
// ข้อความ expect/title ของ step ไม่มีค่าที่กรอก (กฎ 30d4 spec 07)
test.use({ evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26n" } })

const LOGIN_PATH = `/${CC}/affiliate/login`

/** รหัสสงวนตัวแรกของ backend (`RESERVED_CODES` ใน validators.ts — ไม่ export ไป storefront) → สมัครไม่สำเร็จไม่ว่ามี JS หรือไม่ */
const firstReservedCode = () => {
  const source = fs.readFileSync(path.join(REPO_ROOT, "apps/backend/src/api/affiliate/validators.ts"), "utf8")
  const [, code] = source.match(/RESERVED_CODES\s*=\s*new Set\(\[\s*"([^"]+)"/) ?? []
  expect(code, "อ่านรหัสสงวนตัวแรกจาก backend ได้").toBeTruthy()
  return code!
}

const random = (prefix: string) => `${prefix}${crypto.randomBytes(6).toString("hex")}`

/** กดปุ่มแล้วรอ request แบบ document ของ main frame + document ใหม่โหลดเสร็จ (ไม่มี JS = navigation จริง) */
const submitDocument = async (page: Page, submitTestId: string) => {
  const requested = page.waitForRequest((req) => req.isNavigationRequest() && req.frame() === page.mainFrame())
  const navigated = page.waitForEvent("framenavigated", (frame) => frame === page.mainFrame())
  await page.getByTestId(submitTestId).click()
  const request: Request = await requested
  await navigated
  await page.waitForLoadState("load")
  return request
}

/** URL ไม่มีชื่อช่อง/ค่าที่กรอก ทั้งแบบดิบและ encodeURIComponent; pathname เดิม และไม่มี query string */
const expectCleanUrl = (page: Page, names: string[], values: string[]) => {
  const url = page.url()
  const parsed = new URL(url)
  expect(parsed.pathname, "pathname เดิม").toBe(LOGIN_PATH)
  expect(parsed.search, "ไม่มี query string").toBe("")
  for (const name of names) expect(url.includes(name), "URL ไม่มีชื่อช่อง").toBe(false)
  for (const value of values) {
    expect(url.includes(value), "URL ไม่มีค่าที่กรอก").toBe(false)
    expect(url.includes(encodeURIComponent(value)), "URL ไม่มีค่าที่กรอก (encoded)").toBe(false)
  }
}

test.describe("AC-286: ปิด JS — ฟอร์ม affiliate ส่ง POST ค่าไม่ลง URL", () => {
  test.use({ javaScriptEnabled: false })

  test("login affiliate → POST, 200, path เดิม, URL ไม่มีอีเมล/รหัสผ่าน", async ({ page, step, evidence }) => {
    const email = `${random("e2e-sfui26n-")}@example.com`
    const password = random("pw")

    await page.goto(LOGIN_PATH)
    await expect(page.getByTestId("affiliate-login-page")).toBeVisible()

    await step("กรอก affiliate-login-email + affiliate-login-password แล้วกด affiliate-login-submit", async () => {
      await page.getByTestId("affiliate-login-email").fill(email)
      await page.getByTestId("affiliate-login-password").fill(password)
      const request = await submitDocument(page, "affiliate-login-submit")
      expect(request.method(), "request ของ document เป็น POST").toBe("POST")
      const response = await request.response()
      expect(response?.status(), "status ของหน้าเดิม").toBe(200)
    })

    await step("URL = path เดิม ไม่มี query string และไม่มีค่าที่กรอก", async () => {
      expectCleanUrl(page, ["email", "password"], [email, password])
      await expect(page.getByTestId("affiliate-login-title")).toBeVisible()
      await evidence("01-affiliate-login-nojs-post")
    })
  })

  test("สมัคร affiliate (รหัสสงวน) → POST, 200, path เดิม, URL ไม่มี name/code/email/password", async ({ page, step }) => {
    const values = {
      "affiliate-register-name": random("ทดสอบ26n"),
      "affiliate-register-code": firstReservedCode(),
      "affiliate-register-email": `${random("e2e-sfui26n-")}@example.com`,
      "affiliate-register-password": random("pw"),
    }

    await page.goto(LOGIN_PATH)
    await expect(page.getByTestId("affiliate-login-page")).toBeVisible()

    await step("กรอกฟอร์มสมัครด้วยรหัสสงวน แล้วกด affiliate-register-submit", async () => {
      for (const [testId, value] of Object.entries(values)) await page.getByTestId(testId).fill(value)
      const request = await submitDocument(page, "affiliate-register-submit")
      expect(request.method(), "request ของ document เป็น POST").toBe("POST")
      const response = await request.response()
      expect(response?.status(), "status ของหน้าเดิม").toBe(200)
    })

    await step("URL = path เดิม ไม่มี query string และไม่มีค่าที่กรอก", async () => {
      expectCleanUrl(page, ["name", "code", "email", "password"], Object.values(values))
      await expect(page.getByTestId("affiliate-login-title")).toBeVisible()
    })
  })
})

test.describe("AC-286 (3): regression guard กฎ 109c — POST urlencoded ไม่มี Next-Action render หน้าเดิม", () => {
  const form = () => ({ email: `${random("e2e-sfui26n-")}@example.com`, password: random("pw") })

  test("POST ไป /th/affiliate/login → 200 + affiliate-login-page", async ({ request }) => {
    const res = await request.post(LOGIN_PATH, { form: form(), maxRedirects: 0 })
    expect(res.status(), "status").toBe(200)
    expect(await res.text()).toContain('data-testid="affiliate-login-page"')
  })

  // ฟอร์มเปลี่ยนรหัสผ่าน (`ProfilePassword`) ถูก comment ออกจากหน้า profile ตั้งแต่ starter (CORE-1) จึงไม่อยู่ใน HTML —
  // ตรวจแทนว่าทุก <form> ในหน้า profile (ชื่อ เบอร์ ที่อยู่ใบเสร็จ) มี method="post" (ส่งเรื่องให้ planner ตัดสิน AC-286 (3) ข้อนี้ใน PR SFUI-26n)
  test("POST ไป /th/account/profile (login แล้ว) → 200 + profile-page-wrapper และทุก <form> มี method=\"post\"", async ({ request }) => {
    const customer = await createCustomer(request, await publishableKey(request, await adminHeaders(request)))
    const res = await request.post(`/${CC}/account/profile`, {
      form: form(),
      headers: { cookie: `_medusa_jwt=${customer.token}` },
      maxRedirects: 0,
    })
    expect(res.status(), "status").toBe(200)
    const html = await res.text()
    expect(html).toContain('data-testid="profile-page-wrapper"')

    // ฟอร์มค้นหา GET (role="search") ของ header อยู่ใน allow-list กฎ 109d
    const forms = (html.match(/<form\b[^>]*>/g) ?? []).filter((tag) => !/\srole="search"/.test(tag))
    expect(forms.length, "จำนวน <form> ในหน้า profile").toBeGreaterThanOrEqual(3)
    for (const tag of forms) expect(tag, "<form> มี method=post").toMatch(/\smethod="post"/i)
  })
})
