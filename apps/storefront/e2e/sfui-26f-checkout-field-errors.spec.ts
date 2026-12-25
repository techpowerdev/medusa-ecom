import { Page, Request } from "@playwright/test"

import { fieldErrorMessage } from "../src/lib/util/field-validation"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import { openDiscountDialog } from "./support/discount"
import { createVoucher } from "./support/evoucher"
import { addAddresses } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey, signInAs, variantOf } from "./support/medusa"
import { createPromotion } from "./support/promotion"
import { addToCartFromPdp, isServerAction } from "./support/server-action"

// SFUI-26f (spec 09 กฎ 94, 96, 98, 101–103; AC-266): ฟอร์มที่อยู่ของ checkout = react-hook-form + zod
// (1) ช่องว่างล้วน/อีเมลผิดรูปแบบ → error ใต้ช่อง ไม่ส่ง server action; (2) ใบเสร็จแยก → error ใต้ช่อง billing, เลือกที่อยู่ที่บันทึกไว้แล้ว error ของช่องที่ถูกเติมหาย;
// (4) error จาก API (ไม่ผูกช่อง) → address-error-message, checkbox ยังติ๊ก ค่าที่กรอกคงเดิม; ไม่มี JS → server ตอบ fieldErrors ใต้ช่อง (กฎ 101)
// SFUI-28 (กฎ 112, AC-295): หลังบันทึกแบบติ๊กแล้วกลับมาแก้ไข เลิกติ๊ก → ช่อง billing = ที่อยู่ที่บันทึกใน cart
// CORE-116 (spec 01 กฎข้อ 177, AC-298): ช่อง shipping/อีเมลตาม cart ที่บันทึกจากอีกแท็บ (รวม digital-only)
// CORE-117 (spec 01 กฎข้อ 178, AC-299): checkbox same_as_billing ตามสถานะที่บันทึกจากอีกแท็บ (1280 + 375; evidence ของ describe AC-299 → r58/CORE-117)
test.use({ evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26f" } })

const THAI = /[฀-๿]/
const VALUE_MISSING = { valid: false, valueMissing: true, typeMismatch: false, patternMismatch: false }
const TYPE_MISMATCH = { valid: false, valueMissing: false, typeMismatch: true, patternMismatch: false }
const REQUIRED_SHIPPING = [
  "shipping-first-name-input",
  "shipping-last-name-input",
  "shipping-address-input",
  "shipping-address-2-input",
  "shipping-city-input",
  "shipping-province-input",
  "shipping-postal-code-input",
]
const REQUIRED_BILLING = REQUIRED_SHIPPING.map((id) =>
  id === "shipping-postal-code-input" ? "billing-postal-input" : id.replace("shipping-", "billing-")
)
// SFUI-30 (spec 09 กฎ 114b): เบอร์บังคับเฉพาะที่อยู่จัดส่ง (billing ของ cart ไม่บังคับ — ไม่อยู่ใน REQUIRED_BILLING)
const REQUIRED_SHIPPING_WITH_PHONE = [...REQUIRED_SHIPPING, "shipping-phone-input"]
const SHIPPING = {
  "shipping-first-name-input": "สมชาย",
  "shipping-last-name-input": "ใจดี",
  "shipping-address-input": "99 ถนนสุขุมวิท",
  "shipping-address-2-input": "คลองเตยเหนือ",
  "shipping-city-input": "วัฒนา",
  "shipping-province-input": "กรุงเทพมหานคร",
  "shipping-postal-code-input": "10110",
  "shipping-phone-input": "0812345678", // SFUI-30 (spec 09 กฎ 114b): เบอร์ของที่อยู่จัดส่งบังคับ
}

/** ข้อความ label ที่มองเห็น (ไม่รวม `*` แบบ aria-hidden) */
const labelText = (page: Page, id: string) =>
  page.getByTestId(`${id}-label`).evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement
    clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
    return (clone.textContent ?? "").trim()
  })
const missing = async (page: Page, id: string) =>
  fieldErrorMessage(VALUE_MISSING, { label: await labelText(page, id), control: "input" })!

const fill = async (page: Page, values: Record<string, string>) => {
  for (const [id, value] of Object.entries(values)) await page.getByTestId(id).fill(value)
}

/** นับ server action ของฟอร์มที่อยู่ (body multipart มี `shipping_address.`/`billing_address.`) */
const countAddressActions = (page: Page) => {
  const requests: Request[] = []
  page.on("request", (r) => {
    if (isServerAction(r, (body) => /name="(?:_\d+_)?(?:shipping|billing)_address\./.test(body))) requests.push(r)
  })
  return requests
}

const expectFieldError = async (page: Page, id: string, message: string) => {
  const input = page.getByTestId(id)
  const error = page.getByTestId(`${id}-error`)
  await expect(error, `${id}-error`).toHaveText(message)
  await expect(input, `${id} aria-invalid`).toHaveAttribute("aria-invalid", "true")
  await expect(input, `${id} aria-describedby`).toHaveAttribute("aria-describedby", (await error.getAttribute("id"))!)
}

async function openCheckout(page: Page, context: Parameters<typeof signInAs>[0], baseURL: string, request: Parameters<typeof publishableKey>[0], withSavedAddress = false) {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  if (withSavedAddress) {
    await addAddresses(request, pk, customer, [
      { first_name: "สมหญิง", last_name: "รักดี", address_1: "11 ถนนพระราม 4", address_2: "คลองเตย", city: "คลองเตย", province: "กรุงเทพมหานคร", postal_code: "10110", phone: "0812345678" },
    ])
  }
  await signInAs(context, baseURL, customer)
  await page.goto(`/${CC}/products/t-shirt`)
  await addToCartFromPdp(page, { request, pk, customer })
  await page.goto(`/${CC}/checkout?step=address`)
  await expect(page.getByTestId("submit-address-button")).toBeEnabled()
  return customer
}

test("AC-266 (1): ตำบลช่องว่างล้วน + อีเมล abc → error ใต้สองช่อง ไม่ส่ง server action ไม่มี address-error-message", async ({
  page,
  context,
  request,
  baseURL,
  evidence,
}) => {
  test.setTimeout(120_000)
  await openCheckout(page, context, baseURL!, request)
  const actions = countAddressActions(page)

  await fill(page, { ...SHIPPING, "shipping-address-2-input": "  ", "shipping-email-input": "abc" })
  await page.getByTestId("submit-address-button").click()

  await expectFieldError(page, "shipping-address-2-input", await missing(page, "shipping-address-2-input"))
  const email = page.getByTestId("shipping-email-input")
  const emailError = fieldErrorMessage(TYPE_MISMATCH, {
    label: await labelText(page, "shipping-email-input"),
    title: (await email.getAttribute("title")) ?? undefined,
  })
  await expectFieldError(page, "shipping-email-input", emailError!)
  expect(emailError).toMatch(THAI)
  // RHF focus ช่องแรกที่ผิดตามลำดับ DOM (ตำบลอยู่ก่อนอีเมล)
  await expect(page.getByTestId("shipping-address-2-input")).toBeFocused()
  await expect(page.getByTestId("address-error-message")).toHaveCount(0)
  await expect(page).toHaveURL(/step=address/)
  expect(actions, "ไม่มี server action ของฟอร์มที่อยู่").toHaveLength(0)
  await evidence("01-shipping-field-errors")

  // แก้ค่าจนผ่าน → error ของช่องนั้นหาย (กฎ 100b)
  await page.getByTestId("shipping-address-2-input").fill("คลองเตยเหนือ")
  await expect(page.getByTestId("shipping-address-2-input-error")).toHaveCount(0)
  await expect(page.getByTestId("shipping-address-2-input")).not.toHaveAttribute("aria-invalid", /.*/)
})

test("AC-266 (2): ใบเสร็จแยกว่าง → error ใต้ช่อง billing; เลือกที่อยู่ที่บันทึกไว้ → error ของช่องจัดส่งที่ถูกเติมหาย", async ({
  page,
  context,
  request,
  baseURL,
  evidence,
}) => {
  test.setTimeout(120_000)
  const customer = await openCheckout(page, context, baseURL!, request, true)
  const actions = countAddressActions(page)

  await page.getByTestId("shipping-email-input").fill(customer.email)
  const checkbox = page.getByTestId("billing-address-checkbox")
  await checkbox.click()
  await expect(checkbox).not.toBeChecked()
  await page.getByTestId("submit-address-button").click()

  for (const id of [...REQUIRED_SHIPPING_WITH_PHONE, ...REQUIRED_BILLING]) await expectFieldError(page, id, await missing(page, id))
  await expect(page.getByTestId("shipping-first-name-input")).toBeFocused()
  await evidence("02-billing-field-errors")

  await page.getByTestId("shipping-address-select").click()
  await page.getByTestId("shipping-address-option").first().click()
  await expect(page.getByTestId("shipping-first-name-input")).toHaveValue("สมหญิง")
  for (const id of REQUIRED_SHIPPING_WITH_PHONE) await expect(page.getByTestId(`${id}-error`), `${id}-error หาย`).toHaveCount(0)
  for (const id of REQUIRED_BILLING) await expect(page.getByTestId(`${id}-error`), `${id}-error ยังอยู่`).toBeVisible()
  await expect(checkbox).not.toBeChecked()
  await expect(page.getByTestId("address-error-message")).toHaveCount(0)
  expect(actions, "ไม่มี server action ของฟอร์มที่อยู่").toHaveLength(0)
})

test("AC-266 (4): error จาก API (ไม่ผูกช่อง) → address-error-message, checkbox ยังติ๊ก ค่าที่กรอกคงเดิม", async ({
  page,
  context,
  request,
  baseURL,
  evidence,
}) => {
  test.setTimeout(120_000)
  const customer = await openCheckout(page, context, baseURL!, request)
  await fill(page, { ...SHIPPING, "shipping-email-input": customer.email })
  const checkbox = page.getByTestId("billing-address-checkbox")
  await expect(checkbox).toBeChecked()
  // ทำให้ Medusa ตอบ error จริง (ไม่ใช่ mock): ประเทศ hidden ที่ไม่อยู่ใน region → POST /store/carts/:id ล้ม → ข้อความไทยระดับฟอร์ม
  // (กรณี 500 ของ Medusa ตรวจใน unit `set-addresses-field-errors.test.ts` — Medusa ถูกเรียกจากฝั่ง server ของ Next ที่ page.route ไม่เห็น)
  await page.locator('input[type="hidden"][name="shipping_address.country_code"]').evaluate((el) => {
    ;(el as HTMLInputElement).value = "zz"
  })
  const done = page.waitForResponse((res) => isServerAction(res.request(), (body) => body.includes(customer.email)))
  await page.getByTestId("submit-address-button").click()
  await done

  await expect(page.getByTestId("address-error-message")).toHaveText(THAI)
  await expect(page).toHaveURL(/step=address/)
  await expect(checkbox).toBeChecked()
  for (const [id, value] of Object.entries(SHIPPING)) await expect(page.getByTestId(id), id).toHaveValue(value)
  await expect(page.getByTestId("shipping-email-input")).toHaveValue(customer.email)
  await expect(page.locator('[data-testid$="-input-error"]')).toHaveCount(0)
  await evidence("03-api-error-values-kept")
})

// SFUI-28 (spec 09 กฎ 112, AC-295): regression — หลังบันทึกแล้วกลับมาแก้ไข ช่อง billing = ที่อยู่ที่บันทึก
// (ผ่านบน develop ด้วย: การบันทึก (redirect ไป step=delivery) ทำให้ Addresses mount ใหม่ แล้ว defaultValues อ่าน cart ใหม่ — review #766 2026-12-07;
// edit-address-button/back ไม่ mount ใหม่ — test ถัดไปพิสูจน์ red)
test("AC-295: บันทึกแบบติ๊ก → แก้ไข (ไม่ reload) → เลิกติ๊ก → ช่อง billing = ที่อยู่จัดส่งที่บันทึก", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  test.setTimeout(120_000)
  const customer = await openCheckout(page, context, baseURL!, request)
  await fill(page, { ...SHIPPING, "shipping-email-input": customer.email })
  await expect(page.getByTestId("billing-address-checkbox")).toBeChecked()
  await page.getByTestId("submit-address-button").click()
  await expect(page).toHaveURL(/step=delivery/)

  // นับ navigation เต็มหน้า: ต้องไม่ reload (soft navigation ของ Next)
  let loads = 0
  page.on("load", () => loads++)
  await page.getByTestId("edit-address-button").click()
  await expect(page).toHaveURL(/step=address/)
  const checkbox = page.getByTestId("billing-address-checkbox")
  await expect(checkbox).toBeChecked()
  await checkbox.click()
  await expect(checkbox).not.toBeChecked()

  for (const [id, value] of Object.entries(SHIPPING)) {
    const billingId = id === "shipping-postal-code-input" ? "billing-postal-input" : id.replace("shipping-", "billing-")
    await expect(page.getByTestId(billingId), billingId).toHaveValue(value)
  }
  expect(loads, "ไม่ reload หน้า").toBe(0)
})

// SFUI-28 (spec 09 กฎ 112, AC-295 — review #766 2026-12-07): edit-address-button (router.push) ไม่ mount Addresses ใหม่
// → cart.billing_address ที่เปลี่ยนจากแท็บอื่นขณะ Addresses ยัง mount อยู่ ต้องตามมาที่ช่อง billing (develop: ค้างเป็นค่าเดิม)
// ช่อง shipping/อีเมลในกรณีนี้ assert ใน AC-298 (CORE-116)
test("AC-295: บันทึก A → แท็บที่สองบันทึก B → แท็บแรกกดแก้ไข → เลิกติ๊ก → ช่อง billing = B", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  test.setTimeout(120_000)
  const customer = await openCheckout(page, context, baseURL!, request)
  await fill(page, { ...SHIPPING, "shipping-email-input": customer.email })
  await expect(page.getByTestId("billing-address-checkbox")).toBeChecked()
  await page.getByTestId("submit-address-button").click()
  await expect(page).toHaveURL(/step=delivery/)

  const B = {
    "shipping-first-name-input": "สมหญิง",
    "shipping-last-name-input": "รักดี",
    "shipping-address-input": "11 ถนนสีลม",
    "shipping-address-2-input": "สีลม",
    "shipping-city-input": "บางรัก",
    "shipping-province-input": "กรุงเทพมหานคร",
    "shipping-postal-code-input": "10500",
  }
  const other = await context.newPage()
  await other.goto(`/${CC}/checkout?step=address`)
  await expect(other.getByTestId("submit-address-button")).toBeEnabled()
  await fill(other, B)
  await expect(other.getByTestId("billing-address-checkbox")).toBeChecked()
  await other.getByTestId("submit-address-button").click()
  await expect(other).toHaveURL(/step=delivery/)
  await other.close()

  await page.getByTestId("edit-address-button").click()
  await expect(page).toHaveURL(/step=address/)
  const checkbox = page.getByTestId("billing-address-checkbox")
  await checkbox.click()
  await expect(checkbox).not.toBeChecked()
  for (const [id, value] of Object.entries(B)) {
    const billingId = id === "shipping-postal-code-input" ? "billing-postal-input" : id.replace("shipping-", "billing-")
    await expect(page.getByTestId(billingId), billingId).toHaveValue(value)
  }
})

// CORE-116 (spec 01 กฎข้อ 177, AC-298): ช่อง shipping_address.* และอีเมลตาม cart ที่บันทึกล่าสุดจากอีกแท็บ — ShippingAddress ไม่ mount
// ตอนฟอร์มปิด และ edit-address-button (router.push) ไม่ mount Addresses ใหม่ (develop: ช่องค้างเป็นค่า A)
// กรณีควบคุมกฎ 110e (พิมพ์ค้าง + cart refresh ค่าเดิม ไม่ถูกทับ) คือ core-4j-checkout-discount-address และ unit core-116-shipping-sync
test("AC-298: บันทึก A → แท็บที่สองบันทึก B + อีเมลใหม่ → แท็บแรกกดแก้ไข → ช่อง shipping = B, อีเมล = ใหม่ ไม่ reload", async ({
  page,
  context,
  request,
  baseURL,
  evidence,
}) => {
  test.setTimeout(120_000)
  const customer = await openCheckout(page, context, baseURL!, request)
  await fill(page, { ...SHIPPING, "shipping-email-input": customer.email })
  await expect(page.getByTestId("billing-address-checkbox")).toBeChecked()
  await page.getByTestId("submit-address-button").click()
  await expect(page).toHaveURL(/step=delivery/)

  const B = {
    "shipping-first-name-input": "สมหญิง",
    "shipping-last-name-input": "รักดี",
    "shipping-address-input": "11 ถนนสีลม",
    "shipping-address-2-input": "สีลม",
    "shipping-city-input": "บางรัก",
    "shipping-province-input": "กรุงเทพมหานคร",
    "shipping-postal-code-input": "10500",
  }
  const newEmail = `core116-${Date.now()}@example.com`
  const other = await context.newPage()
  await other.goto(`/${CC}/checkout?step=address`)
  await expect(other.getByTestId("submit-address-button")).toBeEnabled()
  await fill(other, { ...B, "shipping-email-input": newEmail })
  await expect(other.getByTestId("billing-address-checkbox")).toBeChecked()
  await other.getByTestId("submit-address-button").click()
  await expect(other).toHaveURL(/step=delivery/)
  await other.close()

  let loads = 0
  page.on("load", () => loads++)
  await page.getByTestId("edit-address-button").click()
  await expect(page).toHaveURL(/step=address/)
  for (const [id, value] of Object.entries(B)) await expect(page.getByTestId(id), id).toHaveValue(value)
  await expect(page.getByTestId("shipping-email-input")).toHaveValue(newEmail)
  expect(loads, "ไม่ reload หน้า").toBe(0)
  await evidence("ac-298-shipping-synced-from-other-tab")
})

test("AC-298 digital-only: แท็บที่สองบันทึกอีเมลใหม่ → แท็บแรกกดแก้ไข → billing-email-input = ใหม่ ไม่มีช่อง shipping", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const customer = await createCustomer(request, pk)
  const voucher = await createVoucher(request, admin, 1)
  await signInAs(context, baseURL!, customer)
  await page.goto(`/${CC}/products/${voucher.handle}`)
  await addToCartFromPdp(page, { request, pk, customer })
  await page.goto(`/${CC}/checkout?step=address`)
  await expect(page.getByTestId("submit-address-button")).toBeEnabled()
  await expect(page.getByTestId("shipping-first-name-input")).toHaveCount(0)

  const BILLING = {
    "billing-first-name-input": "สมชาย",
    "billing-last-name-input": "ใจดี",
    "billing-address-input": "99 ถนนสุขุมวิท",
    "billing-address-2-input": "คลองเตยเหนือ",
    "billing-city-input": "วัฒนา",
    "billing-province-input": "กรุงเทพมหานคร",
    "billing-postal-input": "10110",
  }
  await fill(page, { ...BILLING, "billing-email-input": customer.email })
  await page.getByTestId("submit-address-button").click()
  await expect(page).toHaveURL(/step=payment/)

  const newEmail = `core116-digital-${Date.now()}@example.com`
  const other = await context.newPage()
  await other.goto(`/${CC}/checkout?step=address`)
  await expect(other.getByTestId("submit-address-button")).toBeEnabled()
  await fill(other, { "billing-email-input": newEmail })
  await other.getByTestId("submit-address-button").click()
  await expect(other).toHaveURL(/step=payment/)
  await other.close()

  let loads = 0
  page.on("load", () => loads++)
  await page.getByTestId("edit-address-button").click()
  await expect(page).toHaveURL(/step=address/)
  await expect(page.getByTestId("billing-email-input")).toHaveValue(newEmail)
  await expect(page.getByTestId("billing-first-name-input")).toHaveValue(BILLING["billing-first-name-input"])
  await expect(page.getByTestId("shipping-first-name-input")).toHaveCount(0)
  expect(loads, "ไม่ reload หน้า").toBe(0)
})

// CORE-117 (spec 01 กฎข้อ 178, AC-299): checkbox same_as_billing ตามสถานะที่บันทึกใน cart เมื่อพลิกจากอีกแท็บขณะ Addresses ยัง mount
// (edit-address-button/router.push ไม่ mount ใหม่ — develop: checkbox ค้างค่าเดิม) และ cart refresh ที่สถานะเดิมไม่ทับการติ๊ก/เลิกติ๊กค้าง
const C_BILLING = {
  "billing-first-name-input": "บริษัท ทดสอบ",
  "billing-last-name-input": "จำกัด",
  "billing-address-input": "7 ถนนสีลม",
  "billing-address-2-input": "สีลม",
  "billing-city-input": "บางรัก",
  "billing-province-input": "กรุงเทพมหานคร",
  "billing-postal-input": "10500",
}

/** ตั้ง checkbox ให้ตรง `same` (ไม่ติ๊ก → กรอก billing C) แล้วบันทึก */
const saveAddresses = async (page: Page, same: boolean) => {
  const checkbox = page.getByTestId("billing-address-checkbox")
  if ((await checkbox.getAttribute("aria-checked")) !== String(same)) await checkbox.click()
  await expect(checkbox).toHaveAttribute("aria-checked", String(same))
  if (!same) await fill(page, C_BILLING)
  await page.getByTestId("submit-address-button").click()
  await expect(page).toHaveURL(/step=delivery/)
}

/** แท็บที่สอง (cookie เดียวกัน) บันทึกที่อยู่จัดส่งเดิมด้วยสถานะ `same` */
const saveFromOtherTab = async (context: Parameters<typeof signInAs>[0], same: boolean) => {
  const other = await context.newPage()
  await other.goto(`/${CC}/checkout?step=address`)
  await expect(other.getByTestId("submit-address-button")).toBeEnabled()
  await saveAddresses(other, same)
  await other.close()
}

/** ใส่โค้ดส่วนลด → cart refresh (แบบ core-4j-checkout-discount-address) */
const applyDiscount = async (page: Page, code: string) => {
  await openDiscountDialog(page)
  await page.getByTestId("discount-input").fill(code)
  await page.getByTestId("discount-apply-button").click()
  await expect(page.getByTestId("discount-row")).toHaveCount(1)
}

/** สร้างโค้ดส่วนลดของ test แล้วลบใน finally (CORE-53 กฎข้อ 111d: cleanup ล้มไม่กลบ error) */
const withPromotion = async (request: Parameters<typeof publishableKey>[0], run: (code: string) => Promise<void>) => {
  const admin = await adminHeaders(request)
  const promo = await createPromotion(request, admin, "core117")
  try {
    await run(promo.code)
  } finally {
    const res = await request.delete(`${BACKEND_URL}/admin/promotions/${promo.promotionId}`, { headers: admin })
    expect.soft(res.ok(), `ลบ promotion ของ test: ${res.status()}`).toBe(true)
  }
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 375, height: 812 },
]) {
  test.describe(`AC-299 (${viewport.width}×${viewport.height})`, () => {
    test.use({ viewport, evidenceTarget: { feature: "r58", taskId: "CORE-117" } })

    test("(a) บันทึก A แบบติ๊ก → แท็บสองเลิกติ๊กบันทึก C → แท็บแรกกดแก้ไข → ไม่ติ๊ก ช่อง billing = C ไม่ reload", async ({
      page,
      context,
      request,
      baseURL,
      evidence,
    }) => {
      test.setTimeout(120_000)
      const customer = await openCheckout(page, context, baseURL!, request)
      await fill(page, { ...SHIPPING, "shipping-email-input": customer.email })
      await saveAddresses(page, true)
      await saveFromOtherTab(context, false)

      let loads = 0
      page.on("load", () => loads++)
      await page.getByTestId("edit-address-button").click()
      await expect(page).toHaveURL(/step=address/)
      await expect(page.getByTestId("billing-address-checkbox")).toHaveAttribute("aria-checked", "false")
      for (const [id, value] of Object.entries(C_BILLING)) await expect(page.getByTestId(id), id).toHaveValue(value)
      expect(loads, "ไม่ reload หน้า").toBe(0)
      if (viewport.width === 1280) await evidence("ac-299-a-unchecked-from-other-tab")
    })

    test("(b) บันทึกแบบเลิกติ๊ก (C) → แท็บสองติ๊กบันทึก → แท็บแรกกดแก้ไข → ติ๊ก ไม่มีช่อง billing ไม่ reload", async ({
      page,
      context,
      request,
      baseURL,
    }) => {
      test.setTimeout(120_000)
      const customer = await openCheckout(page, context, baseURL!, request)
      await fill(page, { ...SHIPPING, "shipping-email-input": customer.email })
      await saveAddresses(page, false)
      await saveFromOtherTab(context, true)

      let loads = 0
      page.on("load", () => loads++)
      await page.getByTestId("edit-address-button").click()
      await expect(page).toHaveURL(/step=address/)
      await expect(page.getByTestId("billing-address-checkbox")).toHaveAttribute("aria-checked", "true")
      await expect(page.getByTestId("billing-first-name-input")).toHaveCount(0)
      expect(loads, "ไม่ reload หน้า").toBe(0)
    })

    test("(c) ฟอร์มปิด: แท็บสองเลิกติ๊กบันทึก C → แท็บแรกใส่โค้ด → สรุปใบเสร็จ = C → กดแก้ไข → ไม่ติ๊ก", async ({
      page,
      context,
      request,
      baseURL,
      evidence,
    }) => {
      test.setTimeout(120_000)
      await withPromotion(request, async (code) => {
        const customer = await openCheckout(page, context, baseURL!, request)
        await fill(page, { ...SHIPPING, "shipping-email-input": customer.email })
        await saveAddresses(page, true)
        await saveFromOtherTab(context, false)

        let loads = 0
        page.on("load", () => loads++)
        await applyDiscount(page, code)
        const summary = page.getByTestId("billing-address-summary")
        await expect(summary).toContainText(C_BILLING["billing-first-name-input"])
        await expect(summary).not.toContainText(SHIPPING["shipping-first-name-input"])
        if (viewport.width === 1280) await evidence("ac-299-c-summary-follows-cart")
        await page.getByTestId("edit-address-button").click()
        await expect(page).toHaveURL(/step=address/)
        await expect(page.getByTestId("billing-address-checkbox")).toHaveAttribute("aria-checked", "false")
        expect(loads, "ไม่ reload หน้า").toBe(0)
      })
    })

    test("(d) กรณีควบคุม: เลิกติ๊กค้าง/ติ๊กค้าง (ไม่บันทึก) → ใส่โค้ด (สถานะที่บันทึกเดิม) → checkbox คงตามผู้ใช้", async ({
      page,
      context,
      request,
      baseURL,
    }) => {
      test.setTimeout(180_000)
      await withPromotion(request, async (code) => {
        // บันทึกแบบติ๊ก → แก้ไข → เลิกติ๊กค้าง → ใส่โค้ด
        const customer = await openCheckout(page, context, baseURL!, request)
        await fill(page, { ...SHIPPING, "shipping-email-input": customer.email })
        await saveAddresses(page, true)
        await page.getByTestId("edit-address-button").click()
        await expect(page).toHaveURL(/step=address/)
        const checkbox = page.getByTestId("billing-address-checkbox")
        await checkbox.click()
        await expect(checkbox).toHaveAttribute("aria-checked", "false")
        await applyDiscount(page, code)
        await expect(checkbox).toHaveAttribute("aria-checked", "false")
        await expect(page.getByTestId("billing-first-name-input")).toBeVisible()

        // กลับกัน (cart ใหม่ของลูกค้าใหม่): บันทึกแบบเลิกติ๊ก → แก้ไข → ติ๊กค้าง → ใส่โค้ด
        await context.clearCookies()
        const second = await openCheckout(page, context, baseURL!, request)
        await fill(page, { ...SHIPPING, "shipping-email-input": second.email })
        await saveAddresses(page, false)
        await page.getByTestId("edit-address-button").click()
        await expect(page).toHaveURL(/step=address/)
        await expect(checkbox).toHaveAttribute("aria-checked", "false")
        await checkbox.click()
        await expect(checkbox).toHaveAttribute("aria-checked", "true")
        await applyDiscount(page, code)
        await expect(checkbox).toHaveAttribute("aria-checked", "true")
        await expect(page.getByTestId("billing-first-name-input")).toHaveCount(0)
      })
    })
  })
}

test.describe("ไม่มี JS (กฎ 101)", () => {
  test.use({ javaScriptEnabled: false })

  test("HTML ไม่มี novalidate; ตำบลช่องว่างล้วน (ผ่าน required ของ browser) → server ตอบ error ใต้ช่อง ไม่บันทึก", async ({
    page,
    context,
    request,
    baseURL,
  }) => {
    test.setTimeout(120_000)
    const pk = await publishableKey(request, await adminHeaders(request))
    const customer = await createCustomer(request, pk)
    // ไม่มี JS กด add-to-cart ไม่ได้ → สร้าง cart ผ่าน Store API ด้วย token ของเจ้าของ แล้วผูก cookie ของ storefront
    const headers = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
    const post = async (path: string, data: unknown) => {
      const res = await request.post(`${BACKEND_URL}${path}`, { headers, data })
      expect(res.status(), path).toBe(200)
      return res.json()
    }
    const { regions } = await (await request.get(`${BACKEND_URL}/store/regions`, { headers })).json()
    const region = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((c) => c.iso_2 === CC))
    const { cart } = await post("/store/carts", { region_id: region.id })
    const { variantId } = await variantOf(request, pk, "t-shirt")
    await post(`/store/carts/${cart.id}/line-items`, { variant_id: variantId, quantity: 1 })
    await signInAs(context, baseURL!, customer)
    await context.addCookies([{ name: "_medusa_cart_id", value: cart.id, url: baseURL! }])

    await page.goto(`/${CC}/checkout?step=address`)
    const form = page.locator("form", { has: page.getByTestId("submit-address-button") })
    expect(await form.getAttribute("novalidate"), "HTML จาก server ไม่มี novalidate").toBeNull()
    const shippingOf = async () =>
      (await (await request.get(`${BACKEND_URL}/store/carts/${cart.id}?fields=id,*shipping_address`, { headers })).json()).cart
        .shipping_address ?? null
    const before = await shippingOf()
    await fill(page, { ...SHIPPING, "shipping-address-2-input": "   ", "shipping-email-input": customer.email })
    await page.getByTestId("submit-address-button").click()

    await expect(page.getByTestId("shipping-address-2-input-error")).toHaveText(await missing(page, "shipping-address-2-input"))
    await expect(page.getByTestId("shipping-address-2-input")).toHaveAttribute("aria-invalid", "true")
    await expect(page.getByTestId("address-error-message")).toHaveCount(0)
    expect(await shippingOf(), "ไม่บันทึกที่อยู่ลง cart").toEqual(before)
  })
})
