import crypto from "node:crypto"

import type { Page, Request } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createActiveAffiliate } from "./support/affiliate"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey } from "./support/medusa"

// SFUI-26n (spec 09 กฎ 109c, AC-286): ฟอร์มที่ถูก submit ก่อน hydrate / ปิด JS ต้องส่ง POST ไป path เดิม
// ค่าที่กรอก (อีเมล รหัสผ่าน ชื่อ รหัสแนะนำ) อยู่ใน body เท่านั้น — URL ไม่มี query string (qa #743)
// ไม่ assert ว่าหน้าว่าง/มี error: ก่อน SFUI-26o = หน้าเดิมว่าง, หลัง 26o = error ของ server action (กฎ 110) — ผ่านได้ทั้งสองแบบ
// (3) คือ regression guard ตอน bump Next: POST urlencoded ที่ไม่มี header Next-Action ต้อง render หน้าเดิม 200 (ล้มหลัง bump = ทบทวนกฎ 109 ก่อน merge bump)
// ข้อความ expect/title ของ step ไม่มีค่าที่กรอก (กฎ 30d4 spec 07)
test.use({ evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26n" } })

const LOGIN_PATH = `/${CC}/affiliate/login`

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
  // KYC-6b (spec 13 AC-443 (4); spec 09 กฎ 110f): ฟอร์มสมัครย้ายไป /affiliate/register (ต้องมี JS) — เคสสมัครแทนด้วย describe AC-443 (4) ด้านล่าง
})

test.describe("AC-286 (3): regression guard กฎ 109c — POST urlencoded ไม่มี Next-Action render หน้าเดิม", () => {
  const form = () => ({ email: `${random("e2e-sfui26n-")}@example.com`, password: random("pw") })

  test("POST ไป /th/affiliate/login → 200 + affiliate-login-page", async ({ request }) => {
    const res = await request.post(LOGIN_PATH, { form: form(), maxRedirects: 0 })
    expect(res.status(), "status").toBe(200)
    expect(await res.text()).toContain('data-testid="affiliate-login-page"')
  })

  // ฟอร์มเปลี่ยนรหัสผ่าน (`ProfilePassword`) ถูก comment ออกจากหน้า profile ตั้งแต่ starter (CORE-1) จึงไม่อยู่ใน HTML —
  // ตรวจแทนว่าทุก <form> ในหน้า profile (ชื่อ เบอร์ ที่อยู่ใบเสร็จ) มี method="post" (AC-286 (3) — session หลัก 2026-12-02)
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

// KYC-6b (spec 13 AC-443 (4), กฎ 6; spec 09 กฎ 109c/110f): หน้าสมัครต้องมี JS — POST urlencoded ไม่มี Next-Action → 200 หน้าเดิม,
// ไม่มี server action ทำงาน (ไม่มี set-cookie ของ session portal) และไม่มี affiliate ถูกสร้าง
test.describe("AC-443 (4): POST urlencoded ไป /th/affiliate/register ไม่สมัคร", () => {
  test("200 + affiliate-register-form + affiliate-register-js-required, ไม่มี set-cookie session, ไม่มี affiliate ของรหัสนั้น", async ({
    request,
  }) => {
    const code = `e2e-kyc6b-${crypto.randomBytes(5).toString("hex")}`
    const res = await request.post(`/${CC}/affiliate/register`, {
      form: { email: `${random("e2e-kyc6b-")}@example.com`, password: random("pw"), code },
      maxRedirects: 0,
    })
    expect(res.status(), "status").toBe(200)
    const html = await res.text()
    expect(html).toContain('data-testid="affiliate-register-form"')
    expect(html).toContain('data-testid="affiliate-register-js-required"')
    const cookies = res.headersArray().filter((h) => h.name.toLowerCase() === "set-cookie").map((h) => h.value)
    expect(cookies.some((c) => c.startsWith("_affiliate_jwt=")), "ไม่มี set-cookie ของ session portal").toBe(false)

    // admin list ไม่มี filter ตาม code (q ค้น name/email — ADM-17) → ไล่ทุกหน้า
    // XP-N36 (train r65): สร้าง affiliate อ้างอิงเองในเทสต์ — เดิมพึ่ง affiliate ที่ spec อื่นใน shard เดียวกันสร้างไว้ก่อน (ลำดับ shard เปลี่ยนแล้วได้ 0)
    const admin = await adminHeaders(request)
    const known = await createActiveAffiliate(request, admin, { prefix: "e2e-sfui26n" })
    const codes: string[] = []
    for (let offset = 0; ; offset += 200) {
      const page = await request.get(`${BACKEND_URL}/admin/affiliate/affiliates?limit=200&offset=${offset}&fields=id,code`, {
        headers: admin,
      })
      expect(page.status(), "admin list affiliates").toBe(200)
      const body = (await page.json()) as { affiliates: { code: string }[]; count: number }
      codes.push(...body.affiliates.map((a) => a.code))
      if (offset + 200 >= body.count) break
    }
    expect(codes.length, "อ่านรายการ affiliate ได้").toBeGreaterThan(0)
    expect(codes.includes(known.code), "รายการมี affiliate อ้างอิงที่สร้างในเทสต์นี้").toBe(true)
    expect(codes.includes(code), "ไม่มี affiliate ของรหัสที่ส่ง").toBe(false)
  })
})
