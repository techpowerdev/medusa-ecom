import crypto from "node:crypto"

import type { Locator, Page } from "@playwright/test"

import { AFFILIATE_RESERVED_CODE_MESSAGE } from "../src/lib/util/affiliate-register-error"
import { fieldErrorMessage } from "../src/lib/util/field-validation"
import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC } from "./support/medusa"
import { isNavCartReadBody, isServerAction } from "./support/server-action"
import { expectThai } from "./support/thai-text"

// SFUI-26h/26i (spec 09 กฎ 94, 102; AC-268): error ของฟอร์มฟีเจอร์ (คืนสินค้า, affiliate) ใต้ช่องที่ผิด — หาด้วย data-testid,
// ข้อความคาดคำนวณจากโค้ด (`fieldErrorMessage` + label ใน DOM, `AFFILIATE_RESERVED_CODE_MESSAGE`) ไม่ hard-code
const MISSING = { valid: false, valueMissing: true, typeMismatch: false, patternMismatch: false }

/** ข้อความ label ของช่องโดยไม่รวม * (aria-hidden) */
const labelText = (page: Page, id: string) =>
  page.getByTestId(`${id}-label`).evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement
    clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
    return (clone.textContent ?? "").trim()
  })

const missingMessage = async (page: Page, id: string) => {
  const message = fieldErrorMessage(MISSING, { label: await labelText(page, id) })
  expect(message, id).not.toBeNull()
  return message!
}

async function expectDescribedByError(control: Locator, error: Locator) {
  await expect(control).toHaveAttribute("aria-invalid", "true")
  const errorId = await error.getAttribute("id")
  expect(errorId, "FieldError มี id").toBeTruthy()
  expect(((await control.getAttribute("aria-describedby")) ?? "").split(/\s+/)).toContain(errorId)
}

/** นับ request ของ server action ทั้งหน้า (ฟอร์มที่ไม่ผ่าน schema ต้องไม่ส่ง) — ไม่นับ action อ่าน cart ของ nav ที่หน้ายิงเอง (แบบ core-19b) */
const countActions = (page: Page) => {
  const counter = { count: 0 }
  page.on("request", (req) => {
    if (isServerAction(req, (body) => !isNavCartReadBody(body))) counter.count++
  })
  return counter
}

test.describe("AC-268 (2) affiliate login/สมัคร (SFUI-26i)", () => {
  test.use({ evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26i" } })

  test("สมัครด้วยรหัสสงวน → error ใต้ช่องรหัสแนะนำ ไม่มี error ระดับฟอร์ม ค่าทุกช่องคงอยู่", async ({ page, step, evidence }) => {
    // รหัสสงวนของ backend (`RESERVED_CODES` ใน apps/backend/src/api/affiliate/validators.ts — ไม่ export ไป storefront) ผ่าน pattern ของช่อง
    const values = {
      "affiliate-register-name": "ทดสอบ SFUI-26i",
      "affiliate-register-code": "admin",
      "affiliate-register-email": `e2e-sfui26i-${Date.now().toString(36)}${crypto.randomInt(1e6)}@example.com`,
      "affiliate-register-password": crypto.randomBytes(12).toString("hex"),
    }
    await page.goto(`/${CC}/affiliate/login`)

    await step("กรอกครบด้วยรหัส admin แล้วกดสมัคร → affiliate-register-code-error = ข้อความคำสงวน", async () => {
      for (const [testId, value] of Object.entries(values)) await page.getByTestId(testId).fill(value)
      await page.getByTestId("affiliate-register-submit").click()
      const error = page.getByTestId("affiliate-register-code-error")
      await expect(error).toHaveText(AFFILIATE_RESERVED_CODE_MESSAGE)
      await expectThai(page, ["affiliate-register-code-error"])
      await expectDescribedByError(page.getByTestId("affiliate-register-code"), error)
      await expect(page.getByTestId("affiliate-register-error")).toHaveCount(0)
      for (const [testId, value] of Object.entries(values)) await expect(page.getByTestId(testId), testId).toHaveValue(value)
      await expect(page).toHaveURL(new RegExp(`/${CC}/affiliate/login(\\?|$)`))
      await evidence("01-affiliate-register-reserved-code")
    })

    await step("แก้รหัสแนะนำ → error ของช่องหายทันที (reValidate onChange)", async () => {
      await page.getByTestId("affiliate-register-code").fill(`e2e-${crypto.randomInt(1e6)}`)
      await expect(page.getByTestId("affiliate-register-code-error")).toHaveCount(0)
      await expect(page.getByTestId("affiliate-register-code")).not.toHaveAttribute("aria-invalid")
    })
  })

  test("สมัครด้วยชื่อช่องว่างล้วน → affiliate-register-name-error ไม่ส่ง server action", async ({ page, step }) => {
    await page.goto(`/${CC}/affiliate/login`)
    const actions = countActions(page)

    await step("ชื่อ = ช่องว่าง ช่องอื่นถูกต้อง → error ใต้ช่องชื่อ focus ช่องชื่อ", async () => {
      await page.getByTestId("affiliate-register-name").fill("   ")
      await page.getByTestId("affiliate-register-code").fill("e2e-sfui26i-name")
      await page.getByTestId("affiliate-register-email").fill("e2e-sfui26i-name@example.com")
      await page.getByTestId("affiliate-register-password").fill("secret-pw")
      await page.getByTestId("affiliate-register-submit").click()
      const error = page.getByTestId("affiliate-register-name-error")
      await expect(error).toHaveText(await missingMessage(page, "affiliate-register-name"))
      await expectDescribedByError(page.getByTestId("affiliate-register-name"), error)
      await expect(page.getByTestId("affiliate-register-name")).toBeFocused()
      await expect(page.getByTestId("affiliate-register-error")).toHaveCount(0)
      expect(actions.count, "จำนวน request ของ server action").toBe(0)
    })
  })

  test("login ช่องว่าง → error ใต้สองช่อง ไม่ส่ง server action; error ระดับฟอร์มยังขึ้นเมื่อรหัสผิด", async ({ page, step, evidence }) => {
    await page.goto(`/${CC}/affiliate/login`)
    const actions = countActions(page)

    await step("กดเข้าสู่ระบบโดยไม่กรอก → affiliate-login-email-error/password-error, focus อีเมล", async () => {
      await page.getByTestId("affiliate-login-submit").click()
      for (const id of ["affiliate-login-email", "affiliate-login-password"]) {
        const error = page.getByTestId(`${id}-error`)
        await expect(error).toHaveText(await missingMessage(page, id))
        await expectDescribedByError(page.getByTestId(id), error)
      }
      await expect(page.getByTestId("affiliate-login-email")).toBeFocused()
      await expect(page.getByTestId("affiliate-login-error")).toHaveCount(0)
      expect(actions.count, "จำนวน request ของ server action").toBe(0)
      await evidence("02-affiliate-login-empty")
    })

    await step("อีเมลที่ไม่มีบัญชี → affiliate-login-error ระดับฟอร์ม ไม่มีช่องใด aria-invalid", async () => {
      await page.getByTestId("affiliate-login-email").fill(`e2e-sfui26i-none-${crypto.randomInt(1e6)}@example.com`)
      await page.getByTestId("affiliate-login-password").fill("wrong-password")
      await page.getByTestId("affiliate-login-submit").click()
      await expect(page.getByTestId("affiliate-login-error")).toBeVisible()
      await expectThai(page, ["affiliate-login-error"])
      for (const id of ["affiliate-login-email", "affiliate-login-password"]) {
        await expect(page.getByTestId(id)).not.toHaveAttribute("aria-invalid")
        await expect(page.getByTestId(`${id}-error`)).toHaveCount(0)
      }
    })
  })
})
