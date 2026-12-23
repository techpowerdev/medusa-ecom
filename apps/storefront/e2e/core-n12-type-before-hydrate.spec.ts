import type { Locator, Page } from "@playwright/test"

import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey } from "./support/medusa"

// CORE-N12 (spec 01 กฎข้อ 192, AC-511): ค่าที่ผู้ใช้กรอกลงฟอร์ม login/สมัครก่อน hydrate ต้องไม่หายหลัง hydrate และส่งได้โดยไม่ต้องกรอกซ้ำ
// "กรอกก่อน hydrate" เกิดทุกครั้ง: กั้น script ใต้ `/_next/static/chunks/` ด้วย promise ที่ test ปล่อยเอง (ไม่ใช้เวลาคงที่; css/document ส่งต่อทันที)
// prod build, ไม่ login (ลูกค้าสร้างผ่าน API) — หา element ด้วย data-testid เท่านั้น
test.use({ evidenceTarget: { feature: "r67", taskId: "CORE-N12" } })

const VIEWPORTS = [
  { width: 375, height: 812 },
  { width: 1280, height: 720 },
]

const uniqueEmail = () => `coren12-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`

/** กั้น JS chunk จนกว่าจะเรียก `release()` — คืน `release` */
async function holdScripts(page: Page) {
  let release!: () => void
  const gate = new Promise<void>((resolve) => (release = resolve))
  await page.route("**/_next/static/chunks/**", async (route) => {
    if (route.request().resourceType() === "script") await gate
    await route.fallback()
  })
  return release
}

const hasFiber = (element: Locator) =>
  element.evaluate((el) => Object.keys(el).some((key) => key.startsWith("__reactFiber")), undefined, { timeout: 1_000 })

/** element มี fiber ของ React แล้ว (แบบ core-n4/line-6c — สำเนาตาม spec 01 Tasks r67) แล้วรออีก 1 frame ให้ commit หลัง hydrate จบ */
async function expectHydrated(page: Page, element: Locator) {
  await expect.poll(() => hasFiber(element), { message: "element hydrate แล้ว", timeout: 30_000 }).toBe(true)
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
}

/** เปิด `path` ขณะกั้น JS → ช่องมองเห็นและยังไม่ hydrate → `fill` → ปล่อย JS → รอ hydrate */
async function fillBeforeHydrate(page: Page, path: string, values: Record<string, string>) {
  const release = await holdScripts(page)
  await page.goto(path, { waitUntil: "domcontentloaded" })
  const fields = Object.keys(values).map((testId) => page.getByTestId(testId))
  for (const field of fields) await expect(field).toBeVisible()
  // self-check: กรอกก่อน hydrate จริง (ยังไม่มี fiber ของ React)
  for (const field of fields) expect(await hasFiber(field), "ช่องยังไม่ hydrate ตอนกรอก").toBe(false)
  for (const [testId, value] of Object.entries(values)) await page.getByTestId(testId).fill(value)
  release()
  await expectHydrated(page, page.getByTestId("email-input"))
}

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })
    const nav = (page: Page) => page.getByTestId(viewport.width < 1024 ? "mobile-account-nav" : "account-nav")

    test(`AC-511 (1)(2): login — ค่าที่กรอกก่อน hydrate คงอยู่ และกดเข้าสู่ระบบได้โดยไม่กรอกซ้ำ (${viewport.width})`, async ({
      page,
      request,
      step,
      evidence,
    }) => {
      const customer = await createCustomer(request, await publishableKey(request, await adminHeaders(request)))

      await step("กรอกอีเมล/รหัสก่อน hydrate → หลัง hydrate ช่องยังมีค่าที่กรอก", async () => {
        await fillBeforeHydrate(page, `/${CC}/account`, { "email-input": customer.email, "password-input": customer.password })
        expect(await page.getByTestId("email-input").inputValue(), "อีเมลคงอยู่หลัง hydrate").toBe(customer.email)
        expect(await page.getByTestId("password-input").inputValue(), "รหัสผ่านคงอยู่หลัง hydrate").toBe(customer.password)
        await evidence(`login-after-hydrate-${viewport.width}`)
      })

      await step("กดเข้าสู่ระบบโดยไม่กรอกซ้ำ → dashboard ไม่มี error ใต้ช่อง", async () => {
        await page.getByTestId("sign-in-button").click()
        await expect(nav(page)).toBeVisible({ timeout: 30_000 })
        await expect(page.getByTestId("email-input-error")).toHaveCount(0)
        await expect(page.getByTestId("password-input-error")).toHaveCount(0)
      })
    })

    test(`AC-511 (3): สมัคร — ค่าที่กรอกก่อน hydrate คงอยู่ และกดสมัครได้โดยไม่กรอกซ้ำ (${viewport.width})`, async ({
      page,
      step,
      evidence,
    }) => {
      const values = {
        "first-name-input": "สมชาย",
        "last-name-input": "ใจดี",
        "email-input": uniqueEmail(),
        "password-input": "coren12-password",
      }

      await step("กรอกฟอร์มสมัครก่อน hydrate → หลัง hydrate ทุกช่องยังมีค่าที่กรอก", async () => {
        await fillBeforeHydrate(page, `/${CC}/account?view=register`, values)
        for (const [testId, value] of Object.entries(values)) {
          expect(await page.getByTestId(testId).inputValue(), `${testId} คงค่าที่กรอกหลัง hydrate`).toBe(value)
        }
        await evidence(`register-after-hydrate-${viewport.width}`)
      })

      await step("กดสมัครโดยไม่กรอกซ้ำ → dashboard ไม่มี error ใต้ช่อง", async () => {
        await page.getByTestId("register-button").click()
        await expect(nav(page)).toBeVisible({ timeout: 30_000 })
        for (const testId of Object.keys(values)) await expect(page.getByTestId(`${testId}-error`)).toHaveCount(0)
      })
    })

    test(`AC-511 (4): สมัคร — กรอกแค่อีเมลก่อน hydrate → ช่องที่ไม่ได้พิมพ์คงค่าเริ่ม (${viewport.width})`, async ({ page, step }) => {
      const email = uniqueEmail()
      await step("กรอก email-input ช่องเดียวก่อน hydrate → first-name-input ว่าง, email-input = ค่าที่กรอก", async () => {
        await fillBeforeHydrate(page, `/${CC}/account?view=register`, { "email-input": email })
        expect(await page.getByTestId("first-name-input").inputValue(), "first-name-input คงค่าเริ่ม").toBe("")
        expect(await page.getByTestId("email-input").inputValue(), "email-input คงค่าที่กรอก").toBe(email)
      })
    })
  })
}
