import crypto from "node:crypto"

import type { Locator, Page } from "@playwright/test"

import { RETURN_NO_ITEM_MESSAGE } from "../src/lib/forms/return-request"
import { AFFILIATE_RESERVED_CODE_MESSAGE } from "../src/lib/util/affiliate-register-error"
import { fieldErrorMessage } from "../src/lib/util/field-validation"
import { fillAffiliateRegisterForm } from "./support/affiliate-register-form"
import { expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  createCustomer,
  fulfillAndShip,
  placeOrder,
  publishableKey,
  signInAs,
} from "./support/medusa"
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
    // KYC-6b (spec 13 AC-422): ฟอร์มสมัครย้ายไป /affiliate/register — กรอกช่องผู้รับเงินครบด้วย helper ร่วม
    const values = {
      "affiliate-register-code": "admin",
      "affiliate-register-email": `e2e-sfui26i-${Date.now().toString(36)}${crypto.randomInt(1e6)}@example.com`,
      "affiliate-register-password": crypto.randomBytes(12).toString("hex"),
      "affiliate-payee-first-name": "ทดสอบ",
    }
    await page.goto(`/${CC}/affiliate/register`)

    await step("กรอกครบด้วยรหัส admin แล้วกดสมัคร → affiliate-register-code-error = ข้อความคำสงวน", async () => {
      await fillAffiliateRegisterForm(page, {
        email: values["affiliate-register-email"],
        password: values["affiliate-register-password"],
        code: values["affiliate-register-code"],
      })
      await page.getByTestId("affiliate-register-submit").click()
      const error = page.getByTestId("affiliate-register-code-error")
      await expect(error).toHaveText(AFFILIATE_RESERVED_CODE_MESSAGE)
      await expectThai(page, ["affiliate-register-code-error"])
      await expectDescribedByError(page.getByTestId("affiliate-register-code"), error)
      await expect(page.getByTestId("affiliate-register-error")).toHaveCount(0)
      for (const [testId, value] of Object.entries(values)) await expect(page.getByTestId(testId), testId).toHaveValue(value)
      await expect(page).toHaveURL(new RegExp(`/${CC}/affiliate/register(\\?|$)`))
      await evidence("01-affiliate-register-reserved-code")
    })

    await step("แก้รหัสแนะนำ → error ของช่องหายทันที (reValidate onChange)", async () => {
      await page.getByTestId("affiliate-register-code").fill(`e2e-${crypto.randomInt(1e6)}`)
      await expect(page.getByTestId("affiliate-register-code-error")).toHaveCount(0)
      await expect(page.getByTestId("affiliate-register-code")).not.toHaveAttribute("aria-invalid")
    })
  })

  // KYC-6b: ช่อง "ชื่อ" เดิมแยกเป็นชื่อ/นามสกุลตามบัตร (spec 13 กฎ 2) — `affiliate-payee-first-name`
  test("สมัครด้วยชื่อช่องว่างล้วน → affiliate-payee-first-name-error ไม่ส่ง server action", async ({ page, step }) => {
    await page.goto(`/${CC}/affiliate/register`)
    const actions = countActions(page)

    await step("ชื่อ = ช่องว่าง ช่องอื่นถูกต้อง → error ใต้ช่องชื่อ focus ช่องชื่อ", async () => {
      await fillAffiliateRegisterForm(
        page,
        { email: "e2e-sfui26i-name@example.com", password: "secret-pw", code: "e2e-sfui26i-name" },
        { firstName: "   " }
      )
      await page.getByTestId("affiliate-register-submit").click()
      const error = page.getByTestId("affiliate-payee-first-name-error")
      await expect(error).toHaveText(await missingMessage(page, "affiliate-payee-first-name"))
      await expectDescribedByError(page.getByTestId("affiliate-payee-first-name"), error)
      await expect(page.getByTestId("affiliate-payee-first-name")).toBeFocused()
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

// SFUI-26h (spec 09 กฎ 94 แถว 26h, 101, 102e; AC-268 (1)): ฟอร์มขอคืนสินค้าบน react-hook-form + zod — ไม่เลือกสักชิ้น
// มี JS: schema ฝั่ง client กันไว้ (ไม่มี request server action) แสดงใน return-error; ไม่มี JS: server action ตรวจ schema เดียวกันแล้วตอบข้อความเดียวกัน
// (ส่วน affiliate ของ AC-268 (2) = SFUI-26i) · หาด้วย data-testid เท่านั้น
test.describe("AC-268 (1) คืนสินค้า (SFUI-26h)", () => {
  test.use({ evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26h" }, viewport: { width: 1280, height: 800 } })

  for (const javaScriptEnabled of [true, false]) {
    test.describe(`AC-268 (1) คืนสินค้า (JS ${javaScriptEnabled ? "เปิด" : "ปิด"})`, () => {
      test.use({ javaScriptEnabled })

      test(`AC-268 (1): ทุกแถวจำนวน 0 แล้วส่ง → return-error ข้อความเดิม (JS ${javaScriptEnabled ? "on" : "off"})`, async ({
        page,
        context,
        request,
        baseURL,
        step,
        evidence,
      }) => {
        test.setTimeout(180_000)
        const admin = await adminHeaders(request)
        const pk = await publishableKey(request, admin)
        const customer = await createCustomer(request, pk)
        const order = await placeOrder(request, pk, customer)
        await signInAs(context, baseURL!, customer)
        await fulfillAndShip(request, admin, order.id)

        const actions: string[] = []
        page.on("request", (req) => {
          if (req.method() === "POST" && req.headers()["next-action"] !== undefined) actions.push(req.url())
        })

        await step("เปิดหน้าขอคืน ทุกแถวจำนวน 0 (ค่าเริ่ม) แล้วกดยืนยัน", async () => {
          await page.goto(`/${CC}/account/orders/details/${order.id}/return`)
          const quantities = page.getByTestId("return-item-quantity")
          await expect(quantities.first()).toBeVisible()
          for (const value of await quantities.evaluateAll((els) => els.map((e) => e.textContent?.trim()))) expect(value).toBe("0")
          const form = page.getByTestId("return-request-container").locator("form")
          if (!javaScriptEnabled) {
            // กฎ 101: HTML จาก server ไม่มี novalidate และมี action (ส่งได้แบบไม่มี JS)
            expect(await form.getAttribute("novalidate")).toBeNull()
          }
          await page.getByTestId("return-submit-button").click()
        })

        await step("return-error = ข้อความเดิมของ server; ไม่มีช่องใด aria-invalid; มี JS → ไม่มี request server action", async () => {
          const error = page.getByTestId("return-error")
          await expect(error).toBeVisible({ timeout: 30_000 })
          await expect(error).toHaveText(RETURN_NO_ITEM_MESSAGE)
          await expect(page.getByTestId("order-return-success")).toHaveCount(0)
          await expect(page.getByTestId("return-request-container").locator('[aria-invalid="true"]')).toHaveCount(0)
          if (javaScriptEnabled) expect(actions, "ไม่มี request server action").toEqual([])
          await evidence(javaScriptEnabled ? "01-return-no-item-client-1280" : "02-return-no-item-nojs-1280")
        })
      })
    })
  }
})
