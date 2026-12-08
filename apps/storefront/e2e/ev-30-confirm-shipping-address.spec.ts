import { BrowserContext, Page } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createVoucher } from "./support/evoucher"
import {
  STOREFRONT_COUNTRY as CC,
  Customer,
  adminHeaders,
  createCustomer,
  publishableKey,
  shippingOptionId,
  signInAs,
} from "./support/medusa"
import { addToCartFromPdp, waitForServerAction } from "./support/server-action"
import { expectThai } from "./support/thai-text"

// EV-30 (spec 02 กฎข้อ 46, AC-310 (2)): cart digital-only ใช้ที่อยู่ใบเสร็จเป็น shipping_address (กฎข้อ 24b) พร้อม marker
// `shipping_address.metadata.billing_copy = true` → เพิ่มสินค้าที่ต้องจัดส่งทีหลัง ต้องยืนยันที่อยู่จัดส่งที่ขั้น address ก่อน (prod build, manual payment)
test.use({ evidenceTarget: { feature: "r59", taskId: "EV-30" } })

const MANUAL = "pp_system_default"
const BILLING_FIRST_NAME = "สมชาย"

const cartIdOf = async (context: BrowserContext) => {
  const id = (await context.cookies()).find((c) => c.name === "_medusa_cart_id")?.value
  expect(id, "cart cookie").toBeTruthy()
  return id!
}

/** marker ที่ storefront อ่านได้: Store API + `*shipping_address` (กฎข้อ 46b — `+shipping_address.metadata` ถูก allow-list ตัดทิ้ง) */
async function billingCopyMarker(page: Page, context: BrowserContext, pk: string, customer: Customer) {
  const res = await page.request.get(
    `${BACKEND_URL}/store/carts/${await cartIdOf(context)}?fields=id,*shipping_address`,
    { headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk } }
  )
  expect(res.status(), "GET /store/carts/:id").toBe(200)
  return (await res.json()).cart.shipping_address?.metadata?.billing_copy
}

async function fillBillingAndSubmit(page: Page, email: string) {
  await page.getByTestId("billing-first-name-input").fill(BILLING_FIRST_NAME)
  await page.getByTestId("billing-last-name-input").fill("ใจดี")
  await page.getByTestId("billing-address-input").fill("99 ถนนสุขุมวิท")
  await page.getByTestId("billing-address-2-input").fill("คลองเตยเหนือ")
  await page.getByTestId("billing-postal-input").fill("10110")
  await page.getByTestId("billing-city-input").fill("วัฒนา")
  await page.getByTestId("billing-province-input").fill("กรุงเทพมหานคร")
  await page.getByTestId("billing-email-input").fill(email)
  const saved = waitForServerAction(page, (body) => body.includes(email))
  await page.getByTestId("submit-address-button").click()
  expect((await saved).headers()["x-action-redirect"]).toMatch(/step=payment/)
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 375, height: 812 },
]) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })

    test("AC-310 (2): voucher ล้วนถึง review → เพิ่มเสื้อ → ต้องยืนยันที่อยู่จัดส่งก่อน delivery (ถามครั้งเดียว)", async ({
      page,
      context,
      browser,
      request,
      baseURL,
      step,
      evidence,
    }) => {
      test.setTimeout(240_000)
      const admin = await adminHeaders(request)
      const pk = await publishableKey(request, admin)
      const customer = await createCustomer(request, pk)
      await signInAs(context, baseURL!, customer)
      const voucher = await createVoucher(request, admin)

      await step("voucher ล้วน: กรอกที่อยู่ใบเสร็จ → payment → review", async () => {
        await page.goto(`/${CC}/products/${voucher.handle}`)
        await addToCartFromPdp(page, { request, pk, customer })
        await page.goto(`/${CC}/checkout?step=address`)
        await fillBillingAndSubmit(page, customer.email)
        await expect(page).toHaveURL(/step=payment/)
        await page.getByTestId(`payment-option-${MANUAL}`).click()
        await page.getByTestId("submit-payment-button").click()
        await expect(page).toHaveURL(/step=review/)
        expect(await billingCopyMarker(page, context, pk, customer), "marker หลังบันทึกที่อยู่ digital-only").toBe(true)
      })

      await step("เพิ่มเสื้อจาก PDP → ปุ่มชำระเงินของ /cart ชี้ step=address", async () => {
        await page.goto(`/${CC}/products/t-shirt`)
        await addToCartFromPdp(page, { request, pk, customer })
        await page.goto(`/${CC}/cart`)
        await expect(page.getByTestId("product-row")).toHaveCount(2)
        await expect(page.getByTestId("checkout-button")).toHaveAttribute("href", /step=address/)
      })

      await step("ปิด JS (cart เดิม marker true): ?step=delivery → step=address + notice ใน HTML", async () => {
        const noJs = await browser.newContext({
          javaScriptEnabled: false,
          viewport,
          baseURL,
          storageState: await context.storageState(),
        })
        try {
          const p = await noJs.newPage()
          const res = await p.goto(`/${CC}/checkout?step=delivery`)
          await expect(p).toHaveURL(/step=address/)
          expect(await res!.text()).toContain('data-testid="shipping-address-confirm-notice"')
          await expect(p.getByTestId("shipping-address-confirm-notice")).toBeVisible()
        } finally {
          await noJs.close()
        }
      })

      for (const target of ["delivery", "review"]) {
        await step(`เปิด ?step=${target} ตรงๆ → step=address + notice ไทย`, async () => {
          await page.goto(`/${CC}/checkout?step=${target}`)
          await expect(page).toHaveURL(/step=address/)
          await expect(page.getByTestId("shipping-address-confirm-notice")).toBeVisible()
          await expectThai(page, ["shipping-address-confirm-notice"])
          await expect(page.getByTestId("shipping-first-name-input")).toHaveValue(BILLING_FIRST_NAME)
        })
      }
      await evidence(`01-confirm-notice-${viewport.width}`)

      await step("กรอกเบอร์แล้วยืนยัน → step=delivery และ marker = false", async () => {
        await page.getByTestId("shipping-phone-input").fill("0812345678")
        const saved = waitForServerAction(page, (body) => body.includes("0812345678"))
        await page.getByTestId("submit-address-button").click()
        expect((await saved).headers()["x-action-redirect"]).toMatch(/step=delivery/)
        await expect(page).toHaveURL(/step=delivery/)
        expect(await billingCopyMarker(page, context, pk, customer), "marker หลังยืนยัน").toBe(false)
      })

      await step("เปิด ?step=address อีกครั้ง → ไม่มี notice (ไม่ถามซ้ำ)", async () => {
        await page.goto(`/${CC}/checkout?step=address`)
        await expect(page.getByTestId("shipping-first-name-input")).toBeVisible()
        await expect(page.getByTestId("shipping-address-confirm-notice")).toHaveCount(0)
      })

      await step("เลือก Standard → step=payment ไม่ถูกพากลับ address", async () => {
        await page.goto(`/${CC}/checkout?step=delivery`)
        const standardId = await shippingOptionId(request, context, pk, customer, "Standard")
        await page.locator(`[data-testid="delivery-option-radio"][data-option-id="${standardId}"]`).click()
        await page.getByTestId("submit-delivery-option-button").click()
        await expect(page).toHaveURL(/step=payment/)
        await page.goto(`/${CC}/checkout?step=payment`)
        await expect(page).toHaveURL(/step=payment/)
        await expect(page.getByTestId("shipping-address-confirm-notice")).toHaveCount(0)
      })
    })
  })
}

test("AC-310 (2): cart ผสมตั้งแต่แรก → ขั้น address ไม่มี notice", async ({ page, context, request, baseURL, step }) => {
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)
  const voucher = await createVoucher(request, admin)

  await step("voucher + เสื้อ → checkout ขั้น address ไม่มี notice", async () => {
    for (const handle of [voucher.handle, "t-shirt"]) {
      await page.goto(`/${CC}/products/${handle}`)
      await addToCartFromPdp(page, { request, pk, customer })
    }
    await page.goto(`/${CC}/cart`)
    await page.getByTestId("checkout-button").click()
    await expect(page).toHaveURL(/step=address/)
    await expect(page.getByTestId("shipping-first-name-input")).toBeVisible()
    await expect(page.getByTestId("shipping-address-confirm-notice")).toHaveCount(0)
  })
})
