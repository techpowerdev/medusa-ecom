import { Locator, Page } from "@playwright/test"

import { ADDRESS_DELETE_FAILED_MESSAGE } from "../src/lib/util/error-message"
import { fieldErrorMessage } from "../src/lib/util/field-validation"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import { addAddresses } from "./support/group-buy"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  placeOrder,
  publishableKey,
  signInAs,
  type Customer,
} from "./support/medusa"
import { addToCartFromPdp, isServerAction } from "./support/server-action"

// SFUI-20a (spec 09 กฎ 69, AC-62 — owner 2026-11-28: จังหวัดบังคับกรอก): ช่องจังหวัดทั้ง 5 ฟอร์ม `required` + `*`;
// ว่าง → error ระดับช่อง (กฎ 32b) จาก label จริง ไม่ส่ง server action; ช่องว่างล้วน → error ใต้ช่องจาก schema ทุกฟอร์ม (SFUI-26d/26e/26f — spec 09 กฎ 96, 102a)
test.use({ evidenceTarget: { feature: "storefront-consistency", taskId: "SFUI-20a" } })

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

/** ช่องจังหวัด required + label มี `*`; ส่งตอนว่าง → `<id>-error` = fieldErrorMessage จาก label จริง และไม่มี server action */
async function expectRequiredProvince(page: Page, scope: Locator, id: string, submit: Locator, value = "") {
  const input = scope.getByTestId(id)
  await expect(input, id).toHaveAttribute("required", "")
  await expect(scope.getByTestId(`${id}-label`).locator('[aria-hidden="true"]'), `${id} label *`).toHaveText("*")
  await input.fill(value)
  const expected = fieldErrorMessage(VALUE_MISSING, { label: await labelText(scope, id), control: "input" })
  expect(expected, `${id} มีข้อความ error`).toBeTruthy()
  // นับ server action ตั้งแต่คลิกจน error ใต้ช่องขึ้น (submit ที่ผ่าน validation จะยิง request ทันทีที่คลิก)
  let actions = 0
  const onRequest = (request: Parameters<typeof isServerAction>[0]) => {
    if (isServerAction(request)) actions++
  }
  page.on("request", onRequest)
  await submit.click()
  await expect(scope.getByTestId(`${id}-error`)).toHaveText(expected!)
  await expect(input).toBeFocused()
  page.off("request", onRequest)
  expect(actions, `${id}: ไม่ส่ง server action`).toBe(0)
}

const SHIPPING = {
  "shipping-first-name-input": "สมหญิง",
  "shipping-last-name-input": "รักไทย",
  "shipping-address-input": "99/1 หมู่ 2",
  "shipping-address-2-input": "คลองเตยเหนือ",
  "shipping-city-input": "วัฒนา",
  "shipping-postal-code-input": "10110",
  "shipping-phone-input": "0812345678", // SFUI-30 (spec 09 กฎ 114b): เบอร์ของที่อยู่จัดส่งบังคับ
}
const BILLING = {
  "billing-first-name-input": "สมหญิง",
  "billing-last-name-input": "รักไทย",
  "billing-address-input": "7 ถนนสีลม",
  "billing-address-2-input": "สุริยวงศ์",
  "billing-city-input": "บางรัก",
  "billing-postal-input": "10500",
}
const ACCOUNT = {
  "first-name-input": "สมหญิง",
  "last-name-input": "รักไทย",
  "address-1-input": "99/1 หมู่ 2",
  "address-2-input": "คลองเตยเหนือ",
  "city-input": "วัฒนา",
  "postal-code-input": "10110",
  "phone-input": "0812345678", // SFUI-30 (spec 09 กฎ 114a): ทุกที่อยู่ในบัญชีต้องมีเบอร์
}

test("AC-62: checkout — จังหวัดว่าง/ช่องว่างล้วน → error ใต้ช่อง (จัดส่ง/ใบเสร็จ/ที่อยู่ที่บันทึกไว้ที่ไม่มีจังหวัด)", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  test.setTimeout(150_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  // ที่อยู่ที่บันทึกไว้ก่อนรอบ 50 (ไม่มีจังหวัด) — แสดง/เลือกได้ แต่ส่งไม่ได้จนกรอกจังหวัด (กฎ 69)
  await addAddresses(request, pk, customer, [
    { first_name: "สมชาย", last_name: "ใจดี", address_1: "11 ถนนพระราม 4", address_2: "คลองเตย", city: "คลองเตย", postal_code: "10110", phone: "0812345678" },
  ])
  await signInAs(context, baseURL!, customer)
  await page.goto(`/${CC}/products/t-shirt`)
  await addToCartFromPdp(page, { request, pk, customer })
  await page.goto(`/${CC}/checkout?step=address`)
  const main = page.locator("main")
  const submit = page.getByTestId("submit-address-button")

  await step("ที่อยู่ที่บันทึกไว้ไม่มีจังหวัด → เลือกแล้วส่ง → error ใต้ shipping-province-input", async () => {
    await page.getByTestId("shipping-address-select").click()
    await page.getByTestId("shipping-address-option").first().click()
    await expect(page.getByTestId("shipping-first-name-input")).toHaveValue("สมชาย")
    await expect(page.getByTestId("shipping-province-input")).toHaveValue("")
    await expectRequiredProvince(page, main, "shipping-province-input", submit)
    await expect(page).toHaveURL(/step=address/)
  })

  await step("ที่อยู่ใบเสร็จแยก: billing-province-input ว่าง → error ใต้ช่อง", async () => {
    await fill(main, SHIPPING)
    await page.getByTestId("shipping-province-input").fill("กรุงเทพมหานคร")
    await page.getByTestId("shipping-email-input").fill(customer.email)
    await page.getByTestId("billing-address-checkbox").click()
    await fill(main, BILLING)
    await expectRequiredProvince(page, main, "billing-province-input", submit)
  })

  // SFUI-26f (spec 09 กฎ 96, 102a, AC-269): ช่องว่างล้วน → error ใต้ช่องจาก schema (ข้อความเดียวกับช่องว่าง) ไม่ส่ง server action ไม่มี address-error-message
  await step("จังหวัดเป็นช่องว่างล้วน → error ใต้ billing-province-input", async () => {
    await expectRequiredProvince(page, main, "billing-province-input", submit, "   ")
    await expect(page.getByTestId("address-error-message")).toHaveCount(0)
    await expect(page).toHaveURL(/step=address/)
  })

  await step("กรอกจังหวัดแล้วส่ง → ไปขั้นจัดส่ง", async () => {
    await page.getByTestId("billing-province-input").fill("กรุงเทพมหานคร")
    await submit.click()
    await expect(page).toHaveURL(/step=delivery/, { timeout: 30_000 })
  })
})

// SFUI-26d (spec 09 กฎ 96, 102a, AC-269): ช่องว่างล้วนใน modal → error ใต้ช่องจาก schema (ข้อความเดียวกับช่องว่าง) ไม่ส่ง server action ไม่มี address-error
test("AC-62: บัญชี — modal เพิ่ม/แก้ที่อยู่ และที่อยู่ใบเสร็จของโปรไฟล์: จังหวัดบังคับ; ช่องว่างล้วนใน modal → error ใต้ช่อง", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  test.setTimeout(150_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await addAddresses(request, pk, customer, [
    { first_name: "สมชาย", last_name: "ใจดี", address_1: "11 ถนนพระราม 4", address_2: "คลองเตย", city: "คลองเตย", postal_code: "10110", phone: "0812345678" },
  ])
  await signInAs(context, baseURL!, customer)

  await step("modal เพิ่มที่อยู่: state-input ว่าง → error ใต้ช่อง; ช่องว่างล้วน → error ใต้ช่องเช่นกัน", async () => {
    await page.goto(`/${CC}/account/addresses`)
    await page.getByTestId("add-address-button").click()
    const modal = page.getByTestId("add-address-modal")
    await expect(modal).toBeVisible()
    await fill(modal, ACCOUNT)
    await expectRequiredProvince(page, modal, "state-input", modal.getByTestId("save-button"))
    await expectRequiredProvince(page, modal, "state-input", modal.getByTestId("save-button"), "   ")
    await expect(modal.getByTestId("address-error")).toHaveCount(0)
    await modal.getByTestId("cancel-button").click()
    await expect(modal).toBeHidden()
  })

  await step("modal แก้ที่อยู่ (ที่อยู่เดิมไม่มีจังหวัด): state-input ว่าง → error ใต้ช่อง", async () => {
    await page.getByTestId("address-edit-button").first().click()
    const modal = page.getByTestId("edit-address-modal")
    await expect(modal).toBeVisible()
    await expect(modal.getByTestId("state-input")).toHaveValue("")
    await expectRequiredProvince(page, modal, "state-input", modal.getByTestId("save-button"))
    await modal.getByTestId("cancel-button").click()
  })

  await step("ที่อยู่ใบเสร็จของโปรไฟล์: billing-province-input ว่าง → error ใต้ช่อง", async () => {
    await page.goto(`/${CC}/account/profile`)
    const billing = page.getByTestId("account-billing-address-editor")
    await billing.getByTestId("edit-button").click()
    await expect(billing.getByTestId("edit-panel")).toHaveAttribute("data-open", "true")
    await fill(billing, {
      "billing-first-name-input": "สมหญิง",
      "billing-last-name-input": "รักไทย",
      "billing-address-1-input": "7 ถนนสีลม",
      "billing-address-2-input": "สุริยวงศ์",
      "billing-city-input": "บางรัก",
      "billing-postcal-code-input": "10500",
      "billing-phone-input": "0812345678",
    })
    await expectRequiredProvince(page, billing, "billing-province-input", billing.getByTestId("save-button"))
  })

  // SFUI-26e (spec 09 กฎ 96, 102a, 106, AC-269): ฟอร์มใบเสร็จของโปรไฟล์ย้ายเป็น RHF + zod แล้ว — ช่องว่างล้วนและ zero-width
  // (escape `\uXXXX` — บทเรียน CORE-58) เป็น error ใต้ช่องจาก schema ไม่ส่ง server action ไม่มี error-message ระดับฟอร์ม และไม่บันทึก
  await step("ที่อยู่ใบเสร็จของโปรไฟล์: จังหวัดช่องว่างล้วน/zero-width → billing-province-input-error ใต้ช่อง ไม่มี error-message และไม่บันทึก", async () => {
    const billing = page.getByTestId("account-billing-address-editor")
    const billingAddresses = async () =>
      (await ok(await request.get(`${BACKEND_URL}/store/customers/me/addresses`, { headers: headersOf(pk, customer) }), "addresses"))
        .addresses.filter((a: { is_default_billing: boolean }) => a.is_default_billing)
    for (const blank of ["   ", "\u200B \u2060"]) {
      await expectRequiredProvince(page, billing, "billing-province-input", billing.getByTestId("save-button"), blank)
      await expect(billing.getByTestId("error-message").locator('[data-slot="alert"]')).toHaveCount(0)
      expect(await billingAddresses(), "ไม่บันทึกที่อยู่ใบเสร็จ").toEqual([])
    }
  })
})

// SFUI-20b (spec 09 กฎ 70, AC-63 — ADR-034 D5, owner: ซ่อนประเทศ ส่ง th): ทั้ง 5 ฟอร์มไม่มีช่องประเทศ มี hidden `country_code` = th
const OLD_COUNTRY_TESTIDS = ["shipping-country-select", "billing-country-select", "country-select", "billing-country-code-select"]
const headersOf = (pk: string, customer: Customer) => ({ authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk })

/** ฟอร์มไม่มี testid ประเทศเดิม, ไม่มี combobox ที่ชื่อ/label เป็นประเทศ, มี hidden `name` = th */
async function expectHiddenCountry(scope: Locator, name: string) {
  for (const id of OLD_COUNTRY_TESTIDS) await expect(scope.getByTestId(id), id).toHaveCount(0)
  await expect(scope.getByRole("combobox", { name: /ประเทศ/ })).toHaveCount(0)
  await expect(scope.locator(`input[type="hidden"][name="${name}"]`)).toHaveValue("th")
}

/** SFUI-N17 (spec 09 กฎ 131d): กดลบที่อยู่ → ยืนยันใน AlertDialog (เมาส์ หรือคีย์บอร์ด: Enter → Tab ถึง address-delete-confirm → Enter) */
async function deleteAddress(page: Page, button: Locator, how: "mouse" | "keyboard" = "mouse") {
  const confirm = page.getByTestId("address-delete-confirm")
  if (how === "keyboard") {
    await button.focus()
    await page.keyboard.press("Enter")
    await expect(page.getByTestId("address-delete-cancel")).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(confirm).toBeFocused()
    await page.keyboard.press("Enter")
  } else {
    await button.click()
    await confirm.click()
  }
  await expect(page.getByTestId("address-delete-dialog")).toHaveCount(0)
}

const SAVED_TH = {
  first_name: "สมศรี",
  last_name: "มีสุข",
  address_1: "55 ถนนเพชรบุรี",
  address_2: "มักกะสัน",
  city: "ราชเทวี",
  province: "กรุงเทพมหานคร",
  postal_code: "10400",
  phone: "0812345678",
}

test("AC-63: checkout — ไม่มีช่องประเทศ, ส่งแล้ว cart.country_code = th และที่อยู่ที่บันทึกไว้ (th) จับคู่กับ shipping-address-select ทั้งก่อนส่งและหลัง reload", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  test.setTimeout(150_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await addAddresses(request, pk, customer, [SAVED_TH])
  await signInAs(context, baseURL!, customer)
  await page.goto(`/${CC}/products/t-shirt`)
  await addToCartFromPdp(page, { request, pk, customer })
  await page.goto(`/${CC}/checkout?step=address`)
  const main = page.locator("main")
  const trigger = page.getByTestId("shipping-address-select")
  const expectSelected = async () => {
    await expect(trigger).toContainText(SAVED_TH.address_1)
    await expect(trigger.locator("[data-placeholder]")).toHaveCount(0)
    expect(await trigger.getAttribute("data-placeholder")).toBeNull()
  }

  await step("ฟอร์มจัดส่ง + ใบเสร็จไม่มีช่องประเทศ มี hidden th", async () => {
    await expectHiddenCountry(main, "shipping_address.country_code")
    await page.getByTestId("billing-address-checkbox").click()
    await expectHiddenCountry(main, "billing_address.country_code")
    await page.getByTestId("billing-address-checkbox").click()
  })

  await step("เลือกที่อยู่ที่บันทึกไว้ → trigger แสดงที่อยู่นั้น (ไม่ใช่ placeholder)", async () => {
    await trigger.click()
    await page.getByTestId("shipping-address-option").first().click()
    await expect(page.getByTestId("shipping-first-name-input")).toHaveValue(SAVED_TH.first_name)
    await expectSelected()
  })

  await step("ส่ง → cart.shipping_address/billing_address.country_code = th (API)", async () => {
    await page.getByTestId("shipping-email-input").fill(customer.email)
    await page.getByTestId("submit-address-button").click()
    await expect(page).toHaveURL(/step=delivery/, { timeout: 30_000 })
    const id = (await context.cookies()).find((c) => c.name === "_medusa_cart_id")!.value
    const { cart } = await ok(
      await request.get(`${BACKEND_URL}/store/carts/${id}?fields=id,*shipping_address,*billing_address`, { headers: headersOf(pk, customer) }),
      "cart"
    )
    expect(cart.shipping_address.country_code).toBe("th")
    expect(cart.billing_address.country_code).toBe("th")
  })

  await step("reload ที่ขั้นที่อยู่ (cart มีที่อยู่นั้นแล้ว) → trigger ยังแสดงที่อยู่ที่บันทึกไว้", async () => {
    await page.goto(`/${CC}/checkout?step=address`)
    await expect(page.getByTestId("shipping-first-name-input")).toHaveValue(SAVED_TH.first_name)
    await expectSelected()
  })
})

test("AC-63: บัญชี — modal เพิ่ม/แก้ที่อยู่ และที่อยู่ใบเสร็จของโปรไฟล์ไม่มีช่องประเทศ บันทึกแล้ว country_code = th", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  test.setTimeout(150_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)
  const addresses = async () =>
    (await ok(await request.get(`${BACKEND_URL}/store/customers/me/addresses`, { headers: headersOf(pk, customer) }), "addresses"))
      .addresses as { address_1: string; country_code: string; is_default_billing: boolean }[]

  await step("modal เพิ่มที่อยู่ (เดิมขึ้น 'กรุณาเลือกประเทศ') บันทึกสำเร็จ → country_code = th", async () => {
    await page.goto(`/${CC}/account/addresses`)
    await page.getByTestId("add-address-button").click()
    const modal = page.getByTestId("add-address-modal")
    await expect(modal).toBeVisible()
    await expectHiddenCountry(modal, "country_code")
    await fill(modal, { ...ACCOUNT, "state-input": "กรุงเทพมหานคร" })
    await modal.getByTestId("save-button").click()
    await expect(modal).toBeHidden({ timeout: 15_000 })
    await expect.poll(async () => (await addresses()).map((a) => [a.address_1, a.country_code])).toEqual([[ACCOUNT["address-1-input"], "th"]])
  })

  await step("modal แก้ที่อยู่: ไม่มีช่องประเทศ บันทึกแล้วยังเป็น th", async () => {
    await page.getByTestId("address-edit-button").first().click()
    const modal = page.getByTestId("edit-address-modal")
    await expect(modal).toBeVisible()
    await expectHiddenCountry(modal, "country_code")
    await modal.getByTestId("address-1-input").fill("100 ถนนสาทร")
    await modal.getByTestId("save-button").click()
    await expect(modal).toBeHidden({ timeout: 15_000 })
    await expect.poll(async () => (await addresses()).map((a) => [a.address_1, a.country_code])).toEqual([["100 ถนนสาทร", "th"]])
  })

  await step("ที่อยู่ใบเสร็จของโปรไฟล์: ไม่มีช่องประเทศ บันทึกแล้ว country_code = th", async () => {
    await page.goto(`/${CC}/account/profile`)
    const billing = page.getByTestId("account-billing-address-editor")
    await billing.getByTestId("edit-button").click()
    await expect(billing.getByTestId("edit-panel")).toHaveAttribute("data-open", "true")
    await expectHiddenCountry(billing, "country_code")
    await fill(billing, {
      "billing-first-name-input": "สมหญิง",
      "billing-last-name-input": "รักไทย",
      "billing-address-1-input": "7 ถนนสีลม",
      "billing-address-2-input": "สุริยวงศ์",
      "billing-city-input": "บางรัก",
      "billing-province-input": "กรุงเทพมหานคร",
      "billing-postcal-code-input": "10500",
      "billing-phone-input": "0812345678",
    })
    await billing.getByTestId("save-button").click()
    await expect.poll(async () => (await addresses()).find((a) => a.is_default_billing)?.country_code, { timeout: 15_000 }).toBe("th")
  })
})

// SFUI-N1 (spec 09 กฎ 115d, AC-489): autoComplete ของที่อยู่ในบัญชีชุดเดียวกับ checkout — city = address-level2, postal_code = postal-code
test("AC-489: บัญชี — city-input ของ modal เพิ่ม/แก้ที่อยู่ และ billing-city-input/billing-postcal-code-input ของโปรไฟล์มี autocomplete ตาม token ของ HTML", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await addAddresses(request, pk, customer, [SAVED_TH])
  await signInAs(context, baseURL!, customer)

  await step("modal เพิ่มที่อยู่", async () => {
    await page.goto(`/${CC}/account/addresses`)
    await page.getByTestId("add-address-button").click()
    const modal = page.getByTestId("add-address-modal")
    await expect(modal).toBeVisible()
    await expect(modal.getByTestId("city-input")).toHaveAttribute("autocomplete", "address-level2")
    await expect(modal.getByTestId("postal-code-input")).toHaveAttribute("autocomplete", "postal-code")
    await modal.getByTestId("cancel-button").click()
    await expect(modal).toBeHidden()
  })

  await step("modal แก้ที่อยู่", async () => {
    await page.getByTestId("address-edit-button").first().click()
    const modal = page.getByTestId("edit-address-modal")
    await expect(modal).toBeVisible()
    await expect(modal.getByTestId("city-input")).toHaveAttribute("autocomplete", "address-level2")
    await expect(modal.getByTestId("postal-code-input")).toHaveAttribute("autocomplete", "postal-code")
    await modal.getByTestId("cancel-button").click()
  })

  await step("ที่อยู่ใบเสร็จของโปรไฟล์", async () => {
    await page.goto(`/${CC}/account/profile`)
    const billing = page.getByTestId("account-billing-address-editor")
    await billing.getByTestId("edit-button").click()
    await expect(billing.getByTestId("edit-panel")).toHaveAttribute("data-open", "true")
    await expect(billing.getByTestId("billing-city-input")).toHaveAttribute("autocomplete", "address-level2")
    await expect(billing.getByTestId("billing-postcal-code-input")).toHaveAttribute("autocomplete", "postal-code")
  })
})

// qa #984 D2 (spec 09 กฎ 115b, AC-487 (b)): ระหว่างลบที่อยู่ spinner ในปุ่ม "ลบ" aria-hidden — ชื่อปุ่ม = "ลบ" ไม่มี "กำลังโหลด"/status ซ้อน
test("AC-487 (b): address-delete-button ระหว่างลบ — spinner aria-hidden ชื่อปุ่ม ลบ ไม่มี status ในปุ่ม", async ({ page, context, request, baseURL }) => {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await addAddresses(request, pk, customer, [SAVED_TH])
  await signInAs(context, baseURL!, customer)
  await page.goto(`/${CC}/account/addresses`)
  const button = page.getByTestId("address-delete-button").first()
  await expect(button).toHaveAccessibleName("ลบ")

  let release!: () => void
  const released = new Promise<void>((resolve) => (release = resolve))
  let held = 0
  await page.route("**/*", async (route) => {
    if (held === 0 && isServerAction(route.request())) {
      held++
      await released
      return route.fallback()
    }
    return route.fallback()
  })
  await deleteAddress(page, button)
  await expect.poll(() => held).toBe(1)
  const spinner = button.locator("svg.animate-spin")
  await expect(spinner).toHaveCount(1)
  await expect(spinner).toHaveAttribute("aria-hidden", "true")
  await expect(button).toHaveAccessibleName("ลบ")
  await expect(button.getByRole("status")).toHaveCount(0)
  release()
  await expect(page.getByTestId("address-delete-button")).toHaveCount(0, { timeout: 15_000 })
})

// SFUI-N4 (spec 09 กฎ 118b, AC-500 (3)): ระหว่างลบที่อยู่ ปุ่ม "ลบ" aria-busy="true" + disabled (กันกดซ้ำ); จบแล้วไม่มีปุ่มลบที่ค้าง aria-busy
test("AC-500 (3): address-delete-button ระหว่างลบ aria-busy=true + disabled, จบแล้วไม่มี aria-busy", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await addAddresses(request, pk, customer, [SAVED_TH, { ...SAVED_TH, address_1: "77 ถนนพหลโยธิน" }])
  await signInAs(context, baseURL!, customer)
  await page.goto(`/${CC}/account/addresses`)
  const buttons = page.getByTestId("address-delete-button")
  await expect(buttons).toHaveCount(2)
  const button = buttons.first()
  await expect(button).not.toHaveAttribute("aria-busy")
  await expect(button).toBeEnabled()

  let release!: () => void
  const released = new Promise<void>((resolve) => (release = resolve))
  let held = 0
  await page.route("**/*", async (route) => {
    if (held === 0 && isServerAction(route.request())) {
      held++
      await released
    }
    return route.fallback()
  })

  await step("ระหว่างลบ (server action ค้าง): aria-busy=true + disabled", async () => {
    await deleteAddress(page, button)
    await expect.poll(() => held).toBe(1)
    await expect(button).toHaveAttribute("aria-busy", "true")
    await expect(button).toBeDisabled()
    release()
  })

  await step("ลบจบ: เหลือที่อยู่เดียว และไม่มีปุ่มลบที่มี aria-busy", async () => {
    await expect(buttons).toHaveCount(1, { timeout: 15_000 })
    await expect(page.locator('[data-testid="address-delete-button"][aria-busy]')).toHaveCount(0)
    await expect(buttons.first()).toBeEnabled()
  })
})

// SFUI-N10 (spec 09 กฎ 124, AC-541 — qa #1015 D1): server action ของการลบล้ม (route ตอบ 500 แบบ core-19c) → ปุ่มไม่ค้าง busy,
// มีข้อความใต้ปุ่ม และการ์ดเท่าเดิม; ปล่อย route แล้วกดอีกครั้ง → ข้อความหาย การ์ดลด 1 (หาด้วย data-testid เท่านั้น)
for (const viewport of [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
] as const) {
  test(`AC-541 (${viewport.width}px): ลบที่อยู่ล้ม → address-delete-error + ปุ่มกดได้; กดใหม่สำเร็จ การ์ดลด 1`, async ({
    page,
    context,
    request,
    baseURL,
    step,
  }) => {
    await page.setViewportSize(viewport)
    const pk = await publishableKey(request, await adminHeaders(request))
    const customer = await createCustomer(request, pk)
    await addAddresses(request, pk, customer, [SAVED_TH, { ...SAVED_TH, address_1: "77 ถนนพหลโยธิน" }])
    await signInAs(context, baseURL!, customer)
    await page.goto(`/${CC}/account/addresses`)
    const cards = page.getByTestId("address-container")
    await expect(cards).toHaveCount(2)
    const button = page.getByTestId("address-delete-button").first()
    const error = page.getByTestId("address-delete-error")

    let failed = 0
    await page.route("**/*", async (route) => {
      if (failed === 0 && isServerAction(route.request())) {
        failed++
        return route.fulfill({ status: 500, contentType: "text/plain", body: "Internal Server Error" })
      }
      return route.fallback()
    })

    await step("server action ตอบ 500: ข้อความใต้ปุ่ม, ปุ่มไม่มี aria-busy และกดได้, การ์ดเท่าเดิม", async () => {
      await deleteAddress(page, button)
      await expect.poll(() => failed).toBe(1)
      await expect(button).not.toHaveAttribute("aria-busy", /.*/, { timeout: 5000 })
      await expect(button).toBeEnabled()
      await expect(error).toBeVisible()
      await expect(error).toHaveText(ADDRESS_DELETE_FAILED_MESSAGE)
      await expect(error).toHaveAttribute("role", "alert")
      await expect(cards).toHaveCount(2)
    })

    await step("ปล่อย route แล้วกดอีกครั้ง: ข้อความหาย และการ์ดลด 1", async () => {
      await page.unrouteAll({ behavior: "wait" })
      await deleteAddress(page, button)
      await expect(cards).toHaveCount(1, { timeout: 15_000 })
      await expect(error).toHaveCount(0)
      await expect(page.locator('[data-testid="address-delete-button"][aria-busy]')).toHaveCount(0)
    })
  })
}

// SFUI-N13 (spec 09 กฎ 127, AC-548 (1) — Q-R69-1 = ข): ปุ่มลบคง disabled + aria-busy ระหว่างลบ (กันกดซ้ำ) แต่เมื่อลบล้ม wrapper คืน focus
// ให้ปุ่ม — Chromium ถอด focus ของปุ่มที่ disabled ไป body ระหว่างรอ (ตรวจในขั้นตอนด้วย) · server action ตัวแรกถูกกั้นจน test ปล่อย แล้วตอบ 500
for (const viewport of [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
] as const) {
  test(`AC-548 (1) (${viewport.width}px): ลบที่อยู่ล้มด้วยคีย์บอร์ด/เมาส์ → focus กลับที่ address-delete-button; ระหว่างรอกดซ้ำไม่ยิง action เพิ่ม`, async ({
    page,
    context,
    request,
    baseURL,
    step,
  }) => {
    await page.setViewportSize(viewport)
    const pk = await publishableKey(request, await adminHeaders(request))
    const customer = await createCustomer(request, pk)
    await addAddresses(request, pk, customer, [SAVED_TH, { ...SAVED_TH, address_1: "77 ถนนพหลโยธิน" }])
    await signInAs(context, baseURL!, customer)
    await page.goto(`/${CC}/account/addresses`)
    const cards = page.getByTestId("address-container")
    await expect(cards).toHaveCount(2)
    const button = page.getByTestId("address-delete-button").first()
    const error = page.getByTestId("address-delete-error")
    const activeTestId = () => page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName)

    let actions = 0
    page.on("request", (req) => {
      if (isServerAction(req)) actions++
    })

    for (const how of ["keyboard", "mouse"] as const) {
      await step(`${how}: ลบ (action ค้าง) → busy + disabled, focus หลุดไป body; กดซ้ำ (Enter/Space + ยิงที่ปุ่มตรง) ไม่ยิง action เพิ่ม`, async () => {
        let release!: () => void
        const released = new Promise<void>((resolve) => (release = resolve))
        let held = 0
        await page.route("**/*", async (route) => {
          if (held === 0 && isServerAction(route.request())) {
            held++
            await released
            return route.fulfill({ status: 500, contentType: "text/plain", body: "Internal Server Error" })
          }
          return route.fallback()
        })
        actions = 0
        await deleteAddress(page, button, how)
        await expect.poll(() => held).toBe(1)
        await expect(button).toHaveAttribute("aria-busy", "true")
        await expect(button).toBeDisabled()
        await expect(error).toHaveCount(0)
        // เงื่อนไขที่ wrapper ต้องคืน focus: ปุ่ม disabled ทำให้ Chromium ย้าย focus ไป body
        await expect.poll(activeTestId).toBe("BODY")
        // คีย์บอร์ดไปที่ body (regression ของพฤติกรรมเดิม) + ยิง click ที่ปุ่มโดยตรง (dispatch และ force) — disabled ต้องกันไว้
        await page.keyboard.press("Enter")
        await page.keyboard.press("Space")
        await button.dispatchEvent("click")
        await button.click({ force: true })
        await page.waitForTimeout(300)
        expect(actions, "server action ระหว่างรอ = 1 (กันกดซ้ำ)").toBe(1)
        release()
      })

      await step(`${how}: ลบล้ม → address-delete-error + focus กลับที่ address-delete-button`, async () => {
        await expect(error).toBeVisible({ timeout: 5000 })
        await expect(error).toHaveText(ADDRESS_DELETE_FAILED_MESSAGE)
        await expect(button).not.toHaveAttribute("aria-busy", /.*/)
        await expect(button).toBeEnabled()
        await expect(button).toBeFocused()
        expect(await activeTestId()).toBe("address-delete-button")
        await expect(cards).toHaveCount(2)
        await page.unrouteAll({ behavior: "wait" })
      })
    }
  })
}

// SFUI-20c (spec 09 กฎ 71–72, AC-64 — owner: ซ่อนบรรทัดประเทศ): สรุปที่อยู่ทุกจุดไม่มีประเทศ และเมนูข้างไม่มีตัวเลือก region (seed มีไทยประเทศเดียว)
const COUNTRY_WORD = /(^|[^A-Za-z])TH([^A-Za-z]|$)|Thailand|ประเทศไทย/

async function expectNoCountry(box: Locator, where: string) {
  await expect(box, where).toBeVisible()
  const text = await box.innerText()
  expect(text, `${where}: ${text}`).not.toMatch(COUNTRY_WORD)
  await expect(box.getByTestId("address-province-country"), where).toHaveCount(0)
}

test("AC-64: สรุปที่อยู่ (checkout review, หน้าคำสั่งซื้อ, shipping-address-select, การ์ดที่อยู่, current-info ใบเสร็จ) ไม่มีประเทศ และเมนูข้างไม่มีตัวเลือก region", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(150_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await addAddresses(request, pk, customer, [SAVED_TH])
  // ที่อยู่ใบเสร็จของโปรไฟล์ (is_default_billing) — สร้างผ่าน API ประเทศ th
  await ok(
    await request.post(`${BACKEND_URL}/store/customers/me/addresses`, {
      headers: headersOf(pk, customer),
      data: { ...SAVED_TH, address_1: "7 ถนนสีลม", country_code: "th", is_default_billing: true },
    }),
    "billing address"
  )
  const order = await placeOrder(request, pk, customer)
  const cartId = await cartReadyForPayment(request, pk, customer)
  const pc = await ok(await request.post(`${BACKEND_URL}/store/payment-collections`, { headers: headersOf(pk, customer), data: { cart_id: cartId } }), "payment collection")
  await ok(
    await request.post(`${BACKEND_URL}/store/payment-collections/${pc.payment_collection.id}/payment-sessions`, {
      headers: headersOf(pk, customer),
      data: { provider_id: "pp_system_default" },
    }),
    "payment session"
  )
  await signInAs(context, baseURL!, customer)
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])

  await step("checkout review: shipping-address-summary + billing-address-summary", async () => {
    await page.goto(`/${CC}/checkout?step=review`)
    await expectNoCountry(page.getByTestId("shipping-address-summary"), "shipping-address-summary")
    await expectNoCountry(page.getByTestId("billing-address-summary"), "billing-address-summary")
    await evidence("01-checkout-review-no-country")
  })

  await step("รายการ shipping-address-select", async () => {
    await page.goto(`/${CC}/checkout?step=address`)
    await page.getByTestId("shipping-address-select").click()
    const options = page.getByTestId("shipping-address-options")
    await expectNoCountry(options, "shipping-address-options")
    await page.keyboard.press("Escape")
  })

  await step("หน้าคำสั่งซื้อ: shipping-address-summary", async () => {
    await page.goto(`/${CC}/account/orders/details/${order.id}`)
    await expectNoCountry(page.getByTestId("shipping-address-summary"), "order shipping-address-summary")
  })

  await step("การ์ดที่อยู่ในบัญชี", async () => {
    await page.goto(`/${CC}/account/addresses`)
    for (const card of await page.getByTestId("address-container").all()) await expectNoCountry(card, "address-container")
  })

  await step("current-info ของที่อยู่ใบเสร็จในโปรไฟล์", async () => {
    await page.goto(`/${CC}/account/profile`)
    await expectNoCountry(page.getByTestId("account-billing-address-editor").getByTestId("current-info"), "current-info")
  })

  await step("เมนูข้าง (ไทยประเทศเดียว): ไม่มี country-select-button / country-select-arrow", async () => {
    await page.goto(`/${CC}`)
    await page.getByTestId("nav-menu-button").click()
    await expect(page.getByTestId("nav-menu-popup")).toBeVisible()
    await expect(page.getByTestId("country-select-button")).toHaveCount(0)
    await expect(page.getByTestId("country-select-arrow")).toHaveCount(0)
  })
})
