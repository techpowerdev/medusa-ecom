import type { Locator, Page } from "@playwright/test"

import { expect, test } from "./support/fixtures"
import { addAddresses, teamGroup } from "./support/group-buy"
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

test.describe("SFUI-N14", () => {
  test.use({ evidenceTarget: { feature: "r69", taskId: "SFUI-N14" } })

  // SFUI-N14 (spec 09 กฎ 128, AC-549 (1)): ฟอร์มซื้อกลุ่ม (useForm ตรง — ไม่ผ่าน useActionForm) อยู่ใต้ selector ของกฎ 111 ด้วย `data-action-form`
  // ช่องจำนวนต่อแถวว่าง → submit ไม่ผ่าน → RHF focus ช่องนั้น; label ของช่องเป็น sr-only (กฎ 107b) จึงไม่ตรวจ label —
  // ตรวจสิ่งที่ผู้ใช้เห็น: ช่องที่ focus และข้อความ error ของช่องนั้นอยู่ใต้ header (SFUI-N16 กฎ 130 (a), AC-559 (1))
  test("AC-549 (1): ฟอร์มซื้อกลุ่ม — ช่องจำนวนว่างใต้ header → focus แล้วช่องและข้อความ error ไม่โดน header บัง", async ({
    page,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    test.setTimeout(120_000)
    const ctx = await teamGroup(request, 3)
    const customer = await createCustomer(request, ctx.pk)
    await addAddresses(request, ctx.pk, customer, [
      { first_name: "สมชาย", last_name: "ใจดี", address_1: "1 ถนนสุขุมวิท", city: "กรุงเทพ", postal_code: "10110", phone: "0811111111" },
    ])
    await signInAs(page.context(), baseURL!, customer)
    const join = page.getByTestId("group-join")
    const input = join.getByTestId("group-selection-quantity")

    await step("เพิ่มไซซ์ S ลงรายการ ลบจำนวนให้ว่าง แล้วเลื่อนให้ช่องอยู่ใต้ header", async () => {
      await page.goto(`/${CC}/g/${ctx.token}`)
      await join.getByTestId("group-options").getByTestId("option-button").filter({ hasText: /^S$/ }).click()
      await join.getByTestId("group-add-variant").click()
      await expect(input).toHaveCount(1)
      await input.fill("")
      await scrollInputUnderHeader(page, input)
    })

    await step("submit → ช่องจำนวนได้ focus และช่อง + ข้อความ error อยู่ใต้ header", async () => {
      const error = join.getByTestId("group-selection-quantity-error")
      await input.evaluate((el) => (el as HTMLInputElement).form!.requestSubmit())
      await expect(error).toBeVisible()
      await expect(input).toBeFocused()
      const header = page.locator("header").first()
      const top = (locator: Locator) => locator.evaluate((el) => el.getBoundingClientRect().top)
      await expect
        .poll(
          async () => {
            const headerBottom = await header.evaluate((el) => el.getBoundingClientRect().bottom)
            return {
              inputBelowHeader: (await top(input)) >= headerBottom,
              errorBelowHeader: (await top(error)) >= headerBottom,
            }
          },
          { message: "group-selection-quantity และข้อความ error อยู่ใต้ header" }
        )
        .toEqual({ inputBelowHeader: true, errorBelowHeader: true })
      await evidence("03-group-join-quantity-visible")
    })
  })

  // SFUI-N14 (AC-549 (3)): ระยะของกฎ 111 และ notice หน้า login (CORE-118) มาจาก custom property เดียว — computed เท่าเดิม 7rem = 112px
  // SFUI-N16 (กฎ 130 (b), AC-559 (2)): ห่อด้วย step → มีชื่อ step/ภาพใน HTML report; assert เดิม
  test("AC-549 (3): scroll-margin-top ของช่องในฟอร์ม login และ notice session_expired = 112px", async ({ page, step }) => {
    await step("เปิดหน้า login ที่มี notice session_expired → scroll-margin-top ของช่องอีเมลและ notice = 112px", async () => {
      await page.goto(`/${CC}/account?notice=session_expired`)
      const scrollMargin = (testId: string) =>
        page.getByTestId(testId).evaluate((el) => getComputedStyle(el).scrollMarginTop)
      await expect(page.getByTestId("login-page")).toBeVisible()
      expect(await scrollMargin("email-input"), "ช่องอีเมลในฟอร์ม useActionForm").toBe("112px")
      expect(await scrollMargin("login-session-expired-notice"), "notice session_expired").toBe("112px")
    })
  })
})
