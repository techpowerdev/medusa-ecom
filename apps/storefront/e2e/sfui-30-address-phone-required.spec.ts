import type { APIRequestContext, Locator, Page } from "@playwright/test"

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
import { addToCartFromPdp, isServerAction } from "./support/server-action"

// SFUI-30 (spec 09 กฎ 114, AC-302): ทุกที่อยู่ที่บันทึกในบัญชีต้องมีเบอร์ — สมุดที่อยู่ (เพิ่ม/แก้), ที่อยู่ใบเสร็จของโปรไฟล์ (regression)
// และ checkout: เบอร์ของที่อยู่จัดส่งบังคับ ส่วนที่อยู่ใบเสร็จของ cart ไม่บังคับ; หา element ด้วย data-testid เท่านั้น
test.use({ viewport: { width: 1280, height: 720 }, evidenceTarget: { feature: "r59", taskId: "SFUI-30" } })

const THAI = /[฀-๿]/
const PHONE_MISSING = "กรุณากรอกเบอร์โทรศัพท์"
const PHONE = "0812345678"

const headersOf = (pk: string, customer: Customer) => ({ authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk })
const storedAddresses = async (request: APIRequestContext, pk: string, customer: Customer) =>
  (await ok(await request.get(`${BACKEND_URL}/store/customers/me`, { headers: headersOf(pk, customer) }), "customers/me")).customer
    .addresses as { id: string; phone: string | null }[]

const fill = async (scope: Locator, values: Record<string, string>) => {
  for (const [id, value] of Object.entries(values)) await scope.getByTestId(id).fill(value)
}

/** นับ request server action ระหว่าง `run` (รอ 500ms ให้ request ที่อาจยิงแล้วถูกนับ) */
const countActions = async (page: Page, run: () => Promise<void>) => {
  let actions = 0
  const onRequest = (request: Parameters<typeof isServerAction>[0]) => {
    if (isServerAction(request)) actions++
  }
  page.on("request", onRequest)
  await run()
  await page.waitForTimeout(500)
  page.off("request", onRequest)
  return actions
}

const expectRequiredMark = async (scope: Locator, id: string) => {
  await expect(scope.getByTestId(id), `${id} required`).toHaveAttribute("required", "")
  await expect(scope.getByTestId(`${id}-label`).locator('[aria-hidden="true"]'), `${id} label *`).toHaveText("*")
}

const ACCOUNT = {
  "first-name-input": "สมหญิง",
  "last-name-input": "รักดี",
  "address-1-input": "99 ถนนสุขุมวิท",
  "address-2-input": "คลองเตยเหนือ",
  "city-input": "วัฒนา",
  "state-input": "กรุงเทพมหานคร",
  "postal-code-input": "10110",
}
const SAVED = {
  first_name: "สมชาย",
  last_name: "ใจดี",
  address_1: "11 ถนนพระราม 4",
  address_2: "คลองเตย",
  city: "คลองเตย",
  province: "กรุงเทพมหานคร",
  postal_code: "10110",
  phone: PHONE,
}

test("AC-302 (1)(2): สมุดที่อยู่ — เพิ่ม/แก้โดยไม่มีเบอร์ → phone-input-error ไม่ส่ง action ไม่บันทึก; โปรไฟล์ billing-phone-input ยังบังคับ", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await addAddresses(request, pk, customer, [SAVED])
  await signInAs(context, baseURL!, customer)
  const before = await storedAddresses(request, pk, customer)
  expect(before).toHaveLength(1)

  await step("เพิ่มที่อยู่ กรอกทุกช่องยกเว้นเบอร์ → phone-input-error, ไม่มี next-action, จำนวนที่อยู่ไม่เพิ่ม", async () => {
    await page.goto(`/${CC}/account/addresses`)
    await page.getByTestId("add-address-button").click()
    const modal = page.getByTestId("add-address-modal")
    await expect(modal).toBeVisible()
    await expectRequiredMark(modal, "phone-input")
    await fill(modal, ACCOUNT)
    const actions = await countActions(page, async () => {
      await modal.getByTestId("save-button").click()
      await expect(modal.getByTestId("phone-input-error")).toHaveText(PHONE_MISSING)
    })
    expect(actions, "ไม่ส่ง server action").toBe(0)
    await expect(modal.getByTestId("phone-input-error")).toHaveText(THAI)
    await expect(modal.getByTestId("phone-input")).toBeFocused()
    await expect(modal.getByTestId("address-error")).toHaveCount(0)
    expect(await storedAddresses(request, pk, customer), "จำนวนที่อยู่ไม่เพิ่ม").toHaveLength(before.length)
    await evidence("01-add-address-phone-required")
    await modal.getByTestId("cancel-button").click()
    await expect(modal).toBeHidden()
  })

  await step("แก้ที่อยู่ ลบเบอร์แล้วบันทึก → error เดียวกัน เบอร์ใน API ไม่เปลี่ยน", async () => {
    await page.getByTestId("address-edit-button").first().click()
    const modal = page.getByTestId("edit-address-modal")
    await expect(modal).toBeVisible()
    await expectRequiredMark(modal, "phone-input")
    await expect(modal.getByTestId("phone-input")).toHaveValue(PHONE)
    await modal.getByTestId("phone-input").fill("")
    const actions = await countActions(page, async () => {
      await modal.getByTestId("save-button").click()
      await expect(modal.getByTestId("phone-input-error")).toHaveText(PHONE_MISSING)
    })
    expect(actions, "ไม่ส่ง server action").toBe(0)
    expect((await storedAddresses(request, pk, customer)).map((a) => a.phone), "เบอร์ใน API ไม่เปลี่ยน").toEqual([PHONE])
    await modal.getByTestId("cancel-button").click()
    await expect(modal).toBeHidden()
  })

  await step("โปรไฟล์ account-billing-address-editor: billing-phone-input ว่าง → billing-phone-input-error (regression)", async () => {
    await page.goto(`/${CC}/account/profile`)
    const billing = page.getByTestId("account-billing-address-editor")
    await billing.getByTestId("edit-button").click()
    await expect(billing.getByTestId("edit-panel")).toHaveAttribute("data-open", "true")
    await expectRequiredMark(billing, "billing-phone-input")
    await fill(billing, {
      "billing-first-name-input": "สมหญิง",
      "billing-last-name-input": "รักดี",
      "billing-address-1-input": "7 ถนนสีลม",
      "billing-address-2-input": "สุริยวงศ์",
      "billing-city-input": "บางรัก",
      "billing-province-input": "กรุงเทพมหานคร",
      "billing-postcal-code-input": "10500",
      "billing-phone-input": "",
    })
    const actions = await countActions(page, async () => {
      await billing.getByTestId("save-button").click()
      await expect(billing.getByTestId("billing-phone-input-error")).toHaveText(PHONE_MISSING)
    })
    expect(actions, "ไม่ส่ง server action").toBe(0)
    expect(await storedAddresses(request, pk, customer), "ไม่บันทึกที่อยู่ใบเสร็จ").toEqual(before)
  })
})

const SHIPPING = {
  "shipping-first-name-input": "สมชาย",
  "shipping-last-name-input": "ใจดี",
  "shipping-address-input": "99 ถนนสุขุมวิท",
  "shipping-address-2-input": "คลองเตยเหนือ",
  "shipping-city-input": "วัฒนา",
  "shipping-province-input": "กรุงเทพมหานคร",
  "shipping-postal-code-input": "10110",
}
const BILLING = {
  "billing-first-name-input": "บริษัท ทดสอบ",
  "billing-last-name-input": "จำกัด",
  "billing-address-input": "7 ถนนสีลม",
  "billing-address-2-input": "สุริยวงศ์",
  "billing-city-input": "บางรัก",
  "billing-province-input": "กรุงเทพมหานคร",
  "billing-postal-input": "10500",
}

test("AC-302 (3): checkout — shipping-phone-input ว่าง → error อยู่ step=address; billing ไม่มีเบอร์บันทึกได้ไป step=delivery", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)
  await page.goto(`/${CC}/products/t-shirt`)
  await addToCartFromPdp(page, { request, pk, customer })
  await page.goto(`/${CC}/checkout?step=address`)
  const main = page.locator("main")
  await expect(page.getByTestId("submit-address-button")).toBeEnabled()

  await step("ที่อยู่จัดส่งครบยกเว้นเบอร์ → shipping-phone-input-error, URL ยัง step=address", async () => {
    await expectRequiredMark(main, "shipping-phone-input")
    await fill(main, { ...SHIPPING, "shipping-email-input": customer.email })
    const actions = await countActions(page, async () => {
      await page.getByTestId("submit-address-button").click()
      await expect(page.getByTestId("shipping-phone-input-error")).toHaveText(PHONE_MISSING)
    })
    expect(actions, "ไม่ส่ง server action").toBe(0)
    await expect(page.getByTestId("shipping-phone-input")).toBeFocused()
    await expect(page).toHaveURL(/step=address/)
    await evidence("02-checkout-shipping-phone-required")
  })

  await step("เลิกติ๊ก billing กรอกครบยกเว้น billing-phone-input + เบอร์จัดส่ง → ไป step=delivery", async () => {
    await page.getByTestId("billing-address-checkbox").click()
    await expect(page.getByTestId("billing-first-name-input")).toBeVisible()
    await expect(page.getByTestId("billing-phone-input")).not.toHaveAttribute("required")
    await expect(page.getByTestId("billing-phone-input-label").locator('[aria-hidden="true"]')).toHaveCount(0)
    await fill(main, { ...BILLING, "billing-phone-input": "", "shipping-phone-input": PHONE })
    await page.getByTestId("submit-address-button").click()
    await expect(page).toHaveURL(/step=delivery/, { timeout: 30_000 })
    const id = (await context.cookies()).find((c) => c.name === "_medusa_cart_id")!.value
    const { cart } = await ok(
      await request.get(`${BACKEND_URL}/store/carts/${id}?fields=id,*shipping_address,*billing_address`, { headers: headersOf(pk, customer) }),
      "cart"
    )
    expect(cart.shipping_address.phone).toBe(PHONE)
    expect(cart.billing_address.address_1).toBe(BILLING["billing-address-input"])
    expect(cart.billing_address.phone ?? "").toBe("")
  })
})
