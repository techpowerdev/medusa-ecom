import type { APIRequestContext, Locator, Page } from "@playwright/test"

import { fieldErrorMessage } from "../src/lib/util/field-validation"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import { addAddresses } from "./support/group-buy"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
  type Customer,
} from "./support/medusa"
import { isServerAction } from "./support/server-action"

// SFUI-26c/26d/26e (spec 09 กฎ 94, 96, 102a, AC-265): ฟอร์มในบัญชี — ช่องบังคับเป็นช่องว่างล้วน → error ใต้ช่อง (schema ฝั่ง client)
// ไม่ส่ง server action, ไม่มี error ระดับฟอร์ม และข้อมูลใน Store API ไม่เปลี่ยน; ข้อความคาดคำนวณจาก fieldErrorMessage + label ใน DOM
// หา element ด้วย data-testid เท่านั้น
test.use({ evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26d" } })

const VALUE_MISSING = { valid: false, valueMissing: true, typeMismatch: false, patternMismatch: false }

/** ข้อความ label ที่มองเห็น (ไม่รวม `*` แบบ aria-hidden) */
const labelText = (scope: Locator, id: string) =>
  scope.getByTestId(`${id}-label`).evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement
    clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
    return (clone.textContent ?? "").trim()
  })

const fill = async (scope: Locator, values: Record<string, string>) => {
  for (const [id, value] of Object.entries(values)) await scope.getByTestId(id).fill(value)
}

const headersOf = (pk: string, customer: Customer) => ({ authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk })

const storedAddresses = async (request: APIRequestContext, pk: string, customer: Customer) =>
  (await ok(await request.get(`${BACKEND_URL}/store/customers/me`, { headers: headersOf(pk, customer) }), "customers/me")).customer
    .addresses as Record<string, unknown>[]

/**
 * ช่อง `id` = ช่องว่างล้วนแล้วกดบันทึก → `<id>-error` = fieldErrorMessage จาก label จริง, ช่อง aria-invalid + aria-describedby อ้าง error,
 * focus ที่ช่อง, ไม่มี request server action และไม่มี error ระดับฟอร์ม (`formError`)
 */
async function expectBlankFieldError(page: Page, scope: Locator, id: string, formError: string) {
  const input = scope.getByTestId(id)
  await input.fill("  ")
  const expected = fieldErrorMessage(VALUE_MISSING, { label: await labelText(scope, id), control: "input" })
  expect(expected, `${id} มีข้อความ error`).toBeTruthy()
  let actions = 0
  const onRequest = (request: Parameters<typeof isServerAction>[0]) => {
    if (isServerAction(request)) actions++
  }
  page.on("request", onRequest)
  await scope.getByTestId("save-button").click()
  const error = scope.getByTestId(`${id}-error`)
  await expect(error).toHaveText(expected!)
  await expect(input).toHaveAttribute("aria-invalid", "true")
  await expect(input).toHaveAttribute("aria-describedby", (await error.getAttribute("id"))!)
  await expect(input).toBeFocused()
  await expect(input).toHaveValue("  ")
  // ช่วงรอให้ request ที่อาจยิงไปแล้วถูกนับ (submit ที่ผ่าน validation ยิงทันทีที่คลิก)
  await page.waitForTimeout(500)
  page.off("request", onRequest)
  expect(actions, `${id}: ไม่ส่ง server action`).toBe(0)
  await expect(scope.getByTestId(formError)).toHaveCount(0)

  // แก้เป็นค่าที่ผ่าน → error ของช่องหาย (กฎ 100b)
  await input.fill("คลองเตยเหนือ")
  await expect(error).toHaveCount(0)
  await expect(input).not.toHaveAttribute("aria-invalid")
}

test.describe("AC-265 SFUI-26d: ที่อยู่ในบัญชี (add-address, edit-address-modal)", () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test("address-2-input ช่องว่างล้วน → address-2-input-error ใต้ช่อง ไม่มี address-error และที่อยู่ไม่เปลี่ยน", async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    const pk = await publishableKey(request, await adminHeaders(request))
    const customer = await createCustomer(request, pk)
    await addAddresses(request, pk, customer, [
      { first_name: "สมชาย", last_name: "ใจดี", address_1: "11 ถนนพระราม 4", address_2: "คลองเตย", city: "คลองเตย", province: "กรุงเทพมหานคร", postal_code: "10110", phone: "0812345678" },
    ])
    await signInAs(context, baseURL!, customer)
    const before = await storedAddresses(request, pk, customer)
    expect(before).toHaveLength(1)

    await step("add-address: กรอกครบ ยกเว้นตำบล = ช่องว่างล้วน → error ใต้ช่อง ไม่ส่ง action", async () => {
      await page.goto(`/${CC}/account/addresses`)
      await page.getByTestId("add-address-button").click()
      const modal = page.getByTestId("add-address-modal")
      await expect(modal).toBeVisible()
      await fill(modal, {
        "first-name-input": "สมหญิง",
        "last-name-input": "รักดี",
        "address-1-input": "99 ถนนสุขุมวิท",
        "city-input": "วัฒนา",
        "state-input": "กรุงเทพมหานคร",
        "postal-code-input": "10110",
      })
      await expectBlankFieldError(page, modal, "address-2-input", "address-error")
      await modal.getByTestId("address-2-input").fill("  ")
      await modal.getByTestId("save-button").click()
      await expect(modal.getByTestId("address-2-input-error")).toBeVisible()
      await evidence("01-add-address-field-error")
      await modal.getByTestId("cancel-button").click()
      await expect(modal).toBeHidden()
    })

    await step("edit-address-modal: ตำบล = ช่องว่างล้วน → error ใต้ช่อง ไม่ส่ง action", async () => {
      await page.getByTestId("address-edit-button").first().click()
      const modal = page.getByTestId("edit-address-modal")
      await expect(modal).toBeVisible()
      await expect(modal.getByTestId("address-2-input")).toHaveValue("คลองเตย")
      await expectBlankFieldError(page, modal, "address-2-input", "address-error")
      await modal.getByTestId("cancel-button").click()
      await expect(modal).toBeHidden()
    })

    await step("ที่อยู่ใน GET /store/customers/me ไม่เปลี่ยน", async () => {
      expect(await storedAddresses(request, pk, customer)).toEqual(before)
    })
  })

  test("หลายช่องว่าง → error ใต้ทุกช่อง focus ช่องแรกตามลำดับ DOM; แก้ครบแล้วบันทึก → เพิ่มที่อยู่", async ({
    page,
    context,
    request,
    baseURL,
  }) => {
    const pk = await publishableKey(request, await adminHeaders(request))
    const customer = await createCustomer(request, pk)
    await signInAs(context, baseURL!, customer)

    await page.goto(`/${CC}/account/addresses`)
    await page.getByTestId("add-address-button").click()
    const modal = page.getByTestId("add-address-modal")
    await expect(modal).toBeVisible()
    await modal.getByTestId("save-button").click()
    const required = ["first-name-input", "last-name-input", "address-1-input", "address-2-input", "city-input", "state-input", "postal-code-input"]
    for (const id of required) {
      const expected = fieldErrorMessage(VALUE_MISSING, { label: await labelText(modal, id), control: "input" })
      await expect(modal.getByTestId(`${id}-error`), id).toHaveText(expected!)
    }
    for (const id of ["company-input", "phone-input"]) await expect(modal.getByTestId(`${id}-error`), id).toHaveCount(0)
    await expect(modal.getByTestId("first-name-input")).toBeFocused()

    await fill(modal, {
      "first-name-input": "สมหญิง",
      "last-name-input": "รักดี",
      "address-1-input": "99 ถนนสุขุมวิท",
      "address-2-input": "คลองเตยเหนือ",
      "city-input": "วัฒนา",
      "state-input": "กรุงเทพมหานคร",
      "postal-code-input": "10110",
    })
    for (const id of required) await expect(modal.getByTestId(`${id}-error`), id).toHaveCount(0)
    await modal.getByTestId("save-button").click()
    await expect(modal).toBeHidden()
    await expect.poll(async () => (await storedAddresses(request, pk, customer)).map((a) => a.address_2)).toEqual(["คลองเตยเหนือ"])

    // เปิดใหม่ → ฟอร์มว่าง (ค่าเดิมไม่ค้างหลังบันทึกสำเร็จ — เท่าก่อนย้าย)
    await page.getByTestId("add-address-button").click()
    await expect(modal.getByTestId("first-name-input")).toHaveValue("")
  })
})

/** นับ request ของ server action (POST + header next-action) */
const countServerActions = (page: Page) => {
  const seen = { count: 0 }
  page.on("request", (req) => {
    if (req.method() === "POST" && req.headers()["next-action"]) seen.count++
  })
  return seen
}

test.describe("AC-265 (SFUI-26c) ฟอร์มชื่อในโปรไฟล์", () => {
  test.use({ evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26c" } })

  test("AC-265 (SFUI-26c): ฟอร์มชื่อ — ชื่อช่องว่างล้วน → error ใต้ช่อง, ไม่ส่ง action, error-message ไม่แสดง, ชื่อใน Medusa ไม่เปลี่ยน", async ({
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
    const actions = countServerActions(page)

    await step("เปิด edit-panel ของชื่อ แล้วกรอกชื่อเป็นช่องว่างล้วน", async () => {
      await page.goto(`/${CC}/account/profile`)
      await editor.getByTestId("edit-button").click()
      await expect(editor.getByTestId("edit-panel")).toHaveAttribute("data-open", "true")
      await input.fill("  ")
    })

    await step("บันทึก → error ใต้ช่องชื่อ ไม่มี error ระดับฟอร์ม และไม่มี request server action", async () => {
      await editor.getByTestId("save-button").click()
      const error = editor.getByTestId("first-name-input-error")
      const expected = fieldErrorMessage(VALUE_MISSING, { label: await labelText(editor, "first-name-input") })
      expect(expected).not.toBeNull()
      await expect(error).toHaveText(expected!)
      await expect(input).toHaveAttribute("aria-invalid", "true")
      expect(((await input.getAttribute("aria-describedby")) ?? "").split(/\s+/)).toContain(await error.getAttribute("id"))
      await expect(input).toBeFocused()
      await expect(editor.getByTestId("error-message").getByRole("alert")).toHaveCount(0)
      expect(actions.count, "จำนวน request server action").toBe(0)
      await evidence("account-name-field-error")
    })

    await step("ชื่อใน GET /store/customers/me ไม่เปลี่ยน", async () => {
      const res = await request.get(`${BACKEND_URL}/store/customers/me`, {
        headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk },
      })
      expect(res.status()).toBe(200)
      expect((await res.json()).customer.first_name).toBe("Somchai")
    })

    await step("แก้ชื่อให้ถูก → error ใต้ช่องหาย และบันทึกสำเร็จ", async () => {
      await input.fill("สมหญิง")
      await expect(editor.getByTestId("first-name-input-error")).toHaveCount(0)
      await expect(input).not.toHaveAttribute("aria-invalid")
      await editor.getByTestId("save-button").click()
      await expect(editor.getByTestId("current-info")).toContainText("สมหญิง")
    })
  })
})
