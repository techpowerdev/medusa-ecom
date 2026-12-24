import type { APIRequestContext } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  type Customer,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
} from "./support/medusa"

// CORE-N19: spec 01 AC-568 (กฎข้อ 199 — ต่อกฎข้อ 164f) — เปิด `/<cc>/checkout` (+ query) โดยไม่มี cookie `_medusa_jwt`
// → หน้า login พร้อม `return_to` = path + query เดิม (ไม่ใช่ 404); login แล้วกลับ checkout ของตะกร้าที่กู้คืน (กฎข้อ 165, CORE-29)
// มี JWT ที่ใช้ได้แต่ไม่มี cart → 404 เดิม; หา element ด้วย data-testid เท่านั้น; ข้อมูลตั้งต้นจาก seed (CORE-2): t-shirt, Standard
// AC-568 อ้าง testid `checkout-form` ที่ไม่มีในโค้ด → ตรวจว่าฟอร์ม checkout แสดงด้วย testid เดิมของหน้า: `addresses-heading` (CheckoutForm)
// + `checkout-summary-heading` (CheckoutSummary)
test.use({ evidenceTarget: { feature: "r73", taskId: "CORE-N19" } })

const FROM = `/${CC}/checkout?step=payment`

async function newCustomer(request: APIRequestContext) {
  const pk = await publishableKey(request, await adminHeaders(request))
  return { pk, customer: await createCustomer(request, pk) }
}

/** cart ที่มีสินค้า 1 ชิ้น (helper เดิม) + ชี้ `metadata.active_cart_id` ให้ login กู้ตะกร้าคืน (CORE-29) */
async function customerWithCart(request: APIRequestContext): Promise<Customer> {
  const { pk, customer } = await newCustomer(request)
  const cartId = await cartReadyForPayment(request, pk, customer)
  await ok(
    await request.post(`${BACKEND_URL}/store/customers/me`, {
      headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk },
      data: { metadata: { active_cart_id: cartId } },
    }),
    "set active_cart_id"
  )
  return customer
}

test("AC-568: /checkout ไม่มี JWT → login พร้อม return_to → login แล้วกลับ checkout ของตะกร้าเดิม", async ({
  page,
  request,
  step,
  evidence,
}) => {
  const customer = await customerWithCart(request)

  await step("เปิด /th/checkout?step=payment ใน context ที่ไม่มี cookie → หน้า login พร้อม return_to", async () => {
    const res = await page.goto(FROM)
    expect(res?.status(), "ไม่ใช่ 404").not.toBe(404)
    await expect(page).toHaveURL(
      (url) => url.pathname === `/${CC}/account` && url.search === `?return_to=${encodeURIComponent(FROM)}`,
      { timeout: 15_000 }
    )
    await expect(page.getByTestId("login-page")).toBeVisible()
    await evidence("01-checkout-no-session-login")
  })

  await step("login ด้วยลูกค้าที่มี cart สินค้า 1 ชิ้น → /th/checkout และเห็นฟอร์ม checkout", async () => {
    await page.getByTestId("email-input").fill(customer.email)
    await page.getByTestId("password-input").fill(customer.password)
    await page.getByTestId("sign-in-button").click()
    await expect(page).toHaveURL((url) => url.pathname === `/${CC}/checkout`, { timeout: 30_000 })
    await expect(page.getByTestId("addresses-heading")).toBeVisible({ timeout: 15_000 })
    await expect(page.getByTestId("checkout-summary-heading")).toBeVisible()
    await evidence("02-checkout-after-login")
  })
})

test("AC-568: มี JWT ที่ใช้ได้แต่ไม่มี cart → /checkout ยังเป็น 404 เดิม", async ({ page, context, request, baseURL }) => {
  const { customer } = await newCustomer(request)
  await signInAs(context, baseURL!, customer)
  const res = await page.goto(FROM)
  expect(res?.status()).toBe(404)
  expect(new URL(page.url()).pathname).toBe(`/${CC}/checkout`)
})
