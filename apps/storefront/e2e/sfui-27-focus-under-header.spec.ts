import type { Locator, Page } from "@playwright/test"

import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey, signInAs } from "./support/medusa"

// SFUI-27 (spec 09 กฎ 111, AC-294): ที่ 375×812 ช่องที่ผิดอยู่ใต้ header sticky (สูง 64px) → submit ไม่ผ่าน → RHF focus ช่องนั้น
// label ของช่องต้องอยู่ใต้ขอบล่างของ header ทั้งก้อน (globals.css: scroll-margin-top ของ control ใน `[data-action-form]`)
// submit ด้วย form.requestSubmit() ไม่คลิกปุ่ม — คลิกทำให้ Playwright เลื่อนหน้าเอง; หา element ด้วย data-testid เท่านั้น
test.use({ viewport: { width: 375, height: 812 }, evidenceTarget: { feature: "r58", taskId: "SFUI-27" } })

/** เลื่อนหน้าให้ขอบบนของ input อยู่ที่ ~30px (ใต้ header) แล้วยืนยันว่าอยู่ช่วง 0–70px */
async function scrollInputUnderHeader(page: Page, input: Locator) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await input.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 30))
  const top = await input.evaluate((el) => el.getBoundingClientRect().top)
  expect(top, "ขอบบนของ input อยู่ใต้ header ก่อน submit").toBeGreaterThanOrEqual(0)
  expect(top, "ขอบบนของ input อยู่ใต้ header ก่อน submit").toBeLessThanOrEqual(70)
}

/** submit แบบไม่คลิก → ช่องได้ focus และ label อยู่ใต้ header ทั้งก้อนและไม่มีอะไรทับกลาง label */
async function submitAndExpectLabelVisible(page: Page, scope: Locator, id: string) {
  const input = scope.getByTestId(id)
  const label = scope.getByTestId(`${id}-label`)
  await input.evaluate((el) => (el as HTMLInputElement).form!.requestSubmit())
  await expect(scope.getByTestId(`${id}-error`)).toBeVisible()
  await expect(input).toBeFocused()
  const header = page.locator("header").first()
  await expect
    .poll(
      async () => {
        const headerBottom = await header.evaluate((el) => el.getBoundingClientRect().bottom)
        return label.evaluate((el, bottom) => {
          const rect = el.getBoundingClientRect()
          const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
          return { belowHeader: rect.top >= bottom, labelOnTop: !!hit && el.contains(hit) }
        }, headerBottom)
      },
      { message: `${id}-label อยู่ใต้ header และไม่ถูกบัง` }
    )
    .toEqual({ belowHeader: true, labelOnTop: true })
}

test("AC-294 (ก): แก้ชื่อในโปรไฟล์ — ชื่อว่างใต้ header → focus แล้ว label ไม่โดน header บัง", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)
  const editor = page.getByTestId("account-name-editor")
  const input = editor.getByTestId("first-name-input")

  await step("เปิด edit-panel ของชื่อ กรอกชื่อเป็นช่องว่างล้วน แล้วเลื่อนให้ช่องอยู่ใต้ header", async () => {
    await page.goto(`/${CC}/account/profile`)
    await editor.getByTestId("edit-button").click()
    await expect(editor.getByTestId("edit-panel")).toHaveAttribute("data-open", "true")
    await input.fill("  ")
    await scrollInputUnderHeader(page, input)
  })

  await step("submit → ช่องชื่อได้ focus และ label อยู่ใต้ header", async () => {
    await submitAndExpectLabelVisible(page, editor, "first-name-input")
    await evidence("01-profile-name-label-visible")
  })
})

test("AC-294 (ข): สมัครสมาชิก — ชื่อว่างใต้ header → focus แล้ว label ไม่โดน header บัง", async ({ page, step, evidence }) => {
  const form = page.getByTestId("register-page")
  const input = form.getByTestId("first-name-input")

  await step("เปิดฟอร์มสมัคร กรอกช่องอื่นถูกต้อง ชื่อว่าง แล้วเลื่อนให้ช่องชื่ออยู่ใต้ header", async () => {
    await page.goto(`/${CC}/account`)
    await expect(page.getByTestId("login-page")).toBeVisible()
    await page.getByTestId("login-to-register-button").click()
    await expect(form).toBeVisible()
    await form.getByTestId("last-name-input").fill("ใจดี")
    await form.getByTestId("email-input").fill(`sfui27-${Date.now()}@example.com`)
    await form.getByTestId("password-input").fill("secret-sfui27")
    await scrollInputUnderHeader(page, input)
  })

  await step("submit → ช่องชื่อได้ focus และ label อยู่ใต้ header", async () => {
    await submitAndExpectLabelVisible(page, form, "first-name-input")
    await evidence("02-register-name-label-visible")
  })
})
