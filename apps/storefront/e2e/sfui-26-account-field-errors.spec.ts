import type { Locator, Page } from "@playwright/test"

import { fieldErrorMessage } from "../src/lib/util/field-validation"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey, signInAs } from "./support/medusa"

// SFUI-26c/26d/26e (spec 09 กฎ 94, 96, 102a; AC-265): ช่องบังคับที่มีแต่ช่องว่างในฟอร์มหน้าบัญชี → error ใต้ช่อง (ไม่ใช่ข้อความรวม),
// ไม่ส่ง server action และข้อมูลใน Medusa ไม่เปลี่ยน; ค่าที่คาดคำนวณจาก label จริงใน DOM ด้วย fieldErrorMessage (ไม่ hard-code)
test.use({ evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26c" } })

const MISSING = { valid: false, valueMissing: true, typeMismatch: false, patternMismatch: false }

/** ข้อความ label ของช่องโดยไม่รวม * (aria-hidden) */
const labelText = (scope: Locator, id: string) =>
  scope.getByTestId(`${id}-label`).evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement
    clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
    return (clone.textContent ?? "").trim()
  })

/** นับ request ของ server action (POST + header next-action) */
const countServerActions = (page: Page) => {
  const seen = { count: 0 }
  page.on("request", (req) => {
    if (req.method() === "POST" && req.headers()["next-action"]) seen.count++
  })
  return seen
}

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
    const expected = fieldErrorMessage(MISSING, { label: await labelText(editor, "first-name-input") })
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
