import { APIRequestContext, Page } from "@playwright/test"

import { FLASH_REFUNDED_NOTICE } from "../src/lib/util/checkout-error"
import { convertToLocale } from "../src/lib/util/money"
import { FLASH_ALLOCATION_CHANGED_NOTICE } from "../src/lib/util/flash-sale"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import {
  STOREFRONT_COUNTRY as CC,
  Customer,
  Headers,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  placeOrder,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { holdStockCheck } from "./support/server-action"
import { CARD_PROVIDER, HAS_STRIPE_UI, continueToReview, fillCard, sessionIntentId } from "./support/stripe"

// FS-38 (spec 03 กฎข้อ 43, AC-45 e2e — qa FS-35 O-1): race ทางบัตรจริงกับ Stripe test mode
// ลูกค้าอยู่ขั้น review ด้วยบัตร 4242 (flash 2 หน่วย, limit 2) แล้วใช้สิทธิ์ 1 ชิ้นจาก cart อื่นผ่าน API (แบบสองแท็บ)
// → กดสั่งซื้อ → complete ล้ม FLASH_LIMIT_EXCEEDED + คืนเงิน → `checkout-refunded-notice` → เปิด /th/cart ทันที
// ระหว่าง compensation/webhook คืนเงินยังไม่จบ การคำนวณใหม่ได้ 409 PAYMENT_ALREADY_COMPLETED → ลองใหม่จนสำเร็จ
// ภายใน 15 วินาทีแถวต้องเป็น ราคาแฟลชเซล × 1 / ราคาปกติ × 1 และ cart-total = total ของ API โดยไม่ reload
// PAY-38b1 (spec 06 กฎข้อ 38h): ใช้สิทธิ์ "ระหว่าง" ผลตรวจก่อนตัดเงิน (available) กับการตัดเงิน (`holdStockCheck`) — ก่อนกดจะถูกกันก่อนตัดเงิน
// สินค้า/แคมเปญเฉพาะของ test นี้ ปิดแคมเปญเมื่อจบ; หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r52", taskId: "FS-38" } })

let admin: Headers
let pk: string

test.beforeAll(async ({ request }) => {
  test.skip(!HAS_STRIPE_UI, "ต้องตั้ง STRIPE_API_KEY (sk_test_) + NEXT_PUBLIC_STRIPE_KEY (pk_test_) ของบัญชี Stripe เดียวกัน")
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
})

const storeHeaders = (customer: Customer) => ({ authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk })

async function atCardReview(page: Page, request: APIRequestContext, customer: Customer, cartId: string) {
  await page.goto(`/${CC}/checkout?step=payment`)
  await page.getByTestId(`payment-option-${CARD_PROVIDER}`).click()
  await sessionIntentId(request, pk, customer, cartId, CARD_PROVIDER)
  await fillCard(page, "4242424242424242")
  await continueToReview(page)
  await expect(page.getByTestId("submit-order-button")).toBeEnabled()
}

test("AC-45: หลัง race ทางบัตร (FLASH_LIMIT_EXCEEDED + คืนเงิน) เปิด /th/cart ทันที → ภายใน 15 วินาทีแถว × 1 / × 1 และยอด = API โดยไม่ reload", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(240_000)
  const { productId, variantId } = await createFlashProduct(request, admin, "FS38", 100)
  const campaignId = await createFlashCampaign(request, admin, "FS38", productId, { per_customer_limit: 2 })
  try {
    const customer = await createCustomer(request, pk)
    const store = storeHeaders(customer)
    await signInAs(context, baseURL!, customer)
    const cartId = await cartReadyForPayment(request, pk, customer, { variant: variantId, quantity: 2 })
    await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])
    const allocation = async (): Promise<{ lines: { flash_units: number }[]; stale: boolean }> =>
      ok(await request.get(`${BACKEND_URL}/store/customers/me/flash-sales/allocations?cart_id=${cartId}`, { headers: store }), "allocations")

    await step("ขั้น review ด้วยบัตร 4242 (flash 2 หน่วย)", async () => {
      expect((await allocation()).lines.map((l) => l.flash_units)).toEqual([2])
      await atCardReview(page, request, customer, cartId)
    })

    await step("กดสั่งซื้อ — ใช้สิทธิ์ 1 ชิ้นจาก cart อื่นผ่าน API หลังตรวจผ่าน ก่อนตัดเงิน → checkout-refunded-notice (FLASH_*)", async () => {
      const { released } = await holdStockCheck(page, async () => {
        await placeOrder(request, pk, customer, { variant: variantId, quantity: 1 })
        expect((await allocation()).stale).toBe(true)
      })
      await page.getByTestId("submit-order-button").click()
      await released
      await expect(page.getByTestId("checkout-refunded-notice")).toHaveText(FLASH_REFUNDED_NOTICE, { timeout: 60_000 })
    })

    // นับ navigation ของเอกสาร — "ไม่ reload" = มีเฉพาะการเปิด /th/cart ครั้งเดียว
    let documents = 0
    page.on("request", (r) => {
      if (r.isNavigationRequest() && r.resourceType() === "document" && r.frame() === page.mainFrame()) documents++
    })

    await step("เปิด /th/cart ทันที → ภายใน 15 วินาที แถว ราคาแฟลชเซล × 1 / ราคาปกติ × 1 และ notice", async () => {
      const opened = Date.now()
      await page.goto(`/${CC}/cart`)
      const row = page.getByTestId("cart-container").getByTestId("product-row")
      await expect(row.getByTestId("product-unit-price-flash")).toHaveAttribute("data-quantity", "1", {
        timeout: Math.max(1_000, 15_000 - (Date.now() - opened)),
      })
      await expect(row.getByTestId("product-unit-price-regular")).toHaveAttribute("data-quantity", "1")
      await expect(page.getByTestId("cart-flash-allocation-changed-notice")).toHaveText(FLASH_ALLOCATION_CHANGED_NOTICE)
      expect(Date.now() - opened, "ภายใน 15 วินาทีนับจากเปิด /th/cart").toBeLessThanOrEqual(15_000)
    })

    await step("cart-total = total ของ API (allocation 1 หน่วย) และไม่มีการ reload", async () => {
      expect((await allocation()).lines.map((l) => l.flash_units)).toEqual([1])
      const { cart } = await ok(await request.get(`${BACKEND_URL}/store/carts/${cartId}?fields=id,total`, { headers: store }), "cart")
      await expect(page.getByTestId("cart-total")).toHaveText(convertToLocale({ amount: cart.total, currency_code: "thb" }))
      expect(documents, "เปิดเอกสารครั้งเดียว (ไม่ reload)").toBe(1)
      await evidence("01-cart-repriced-after-card-race")
    })
  } finally {
    await endFlashCampaign(request, admin, campaignId)
  }
})
