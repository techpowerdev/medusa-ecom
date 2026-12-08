import { APIRequestContext, BrowserContext, Page } from "@playwright/test"

import { FLASH_LIMIT_EXCEEDED_MESSAGE, FLASH_SOLD_OUT_MESSAGE } from "../src/lib/util/checkout-error"
import { STOCK_CHECK_INSUFFICIENT_MESSAGE } from "../src/lib/util/insufficient-inventory"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import { StockedProduct, setStock } from "./support/group-buy"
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
import { isCartIdOnlyBody, isServerAction } from "./support/server-action"
import {
  CARD_PROVIDER,
  HAS_STRIPE_UI,
  PROMPTPAY_PROVIDER,
  continueToReview,
  fillCard,
  retrievePaymentIntent,
  sessionIntentId,
  waitUntilHittable,
} from "./support/stripe"
import { stripeApi } from "./support/stripe-api"
import { THAI } from "./support/thai-text"

// PAY-38b2 (spec 06 กฎข้อ 38c2–e, AC-317; ADR-047): ของ/สิทธิ์ flash หมด "ระหว่าง" ลูกค้าอยู่ขั้น review → กดจ่าย
// → storefront ตรวจ `GET /store/carts/:id/inventory-availability` ก่อนเรียก Stripe → ไม่ตัดเงิน ไม่มีคืนเงิน + ข้อความไทยตามเหตุ
// (ก)(ค) บัตร สต็อกหมด → ตั้งกลับ → จ่ายได้ · (ข)(ค) พร้อมเพย์ สต็อกหมด → ไม่แสดง QR → ตั้งกลับ → QR แสดง
// (ง) flash total_cap เต็ม (บัตร) → คิดราคาใหม่ → จ่ายใหม่ที่ราคาปกติ · (จ) สิทธิ์ต่อคนเกิน (พร้อมเพย์) → คิดราคาใหม่
// Stripe test mode จริง; สินค้า/แคมเปญเฉพาะของแต่ละ test (ปิดแคมเปญเมื่อจบ); หา element ด้วย data-testid (ADR-014)
// ชื่อ step/ข้อความ expect ไม่มีอีเมล/client secret (spec 07 กฎข้อ 30d4)
test.use({ evidenceTarget: { feature: "r59", taskId: "PAY-38b2" } })

const NEED_UI = "ต้องตั้ง STRIPE_API_KEY (sk_test_) + NEXT_PUBLIC_STRIPE_KEY (pk_test_) ของบัญชี Stripe เดียวกัน"
const PAID = ["succeeded", "requires_capture", "processing"]
const CONFIRMED = /\/order\/[^/]+\/confirmed/

let admin: Headers
let pk: string

test.beforeAll(async ({ request }) => {
  test.skip(!HAS_STRIPE_UI, NEED_UI)
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
})

type Ctx = { customer: Customer; store: Headers; cartId: string }

const storeHeaders = (customer: Customer): Headers => ({ authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk })

/** inventory item + location ของ variant ที่ `createFlashProduct` สร้าง (location แรก — ตัวเดียวกับที่ helper ตั้ง stock) */
async function stockOf(request: APIRequestContext, productId: string, variantId: string): Promise<StockedProduct> {
  const get = async (path: string) => ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), path)
  const { variant } = await get(`/admin/products/${productId}/variants/${variantId}?fields=inventory_items.inventory_item_id`)
  const { stock_locations } = await get("/admin/stock-locations?limit=1")
  return { run: "", handle: "", productId, inventoryItemId: variant.inventory_items[0].inventory_item_id, locationId: stock_locations[0].id }
}

/** ลูกค้าใหม่ login ใน browser + cart 1 ชิ้นของ `variantId` พร้อมจ่าย (ที่อยู่/ขนส่งครบ) เป็น cart ของ cookie */
async function newCustomerCart(context: BrowserContext, request: APIRequestContext, baseURL: string, variantId: string): Promise<Ctx> {
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL, customer)
  const cartId = await cartReadyForPayment(request, pk, customer, { variant: variantId, quantity: 1 })
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
  return { customer, store: storeHeaders(customer), cartId }
}

/** เลือกวิธีชำระที่ขั้น payment (บัตร: กรอก 4242) แล้วไปขั้น review — คืน PaymentIntent ของ session */
async function toReview(page: Page, request: APIRequestContext, c: Ctx, provider: string): Promise<string> {
  await page.goto(`/${CC}/checkout?step=payment`)
  await page.getByTestId(`payment-option-${provider}`).click()
  const intent = await sessionIntentId(request, pk, c.customer, c.cartId, provider)
  if (provider === CARD_PROVIDER) await fillCard(page, "4242424242424242")
  await continueToReview(page)
  await expect(page.getByTestId("submit-order-button")).toBeEnabled()
  return intent
}

/**
 * กดปุ่มจ่าย/แสดง QR ครั้งเดียว แล้วรอ response ของ server action `checkCartInventory(cartId)` (ด่านก่อนตัดเงิน)
 * body `["cart_…"]` (`isCartIdOnlyBody`) — ก่อน QR แสดงไม่มี poll `getPromptPayState` ที่ body เหมือนกัน จึงเป็นการตรวจของการกดนี้;
 * ไม่อ่าน body ของ response (Chromium คืน "No data found for resource" กับ response ของ server action บางครั้ง) — ผลตรวจดูจาก UI/Stripe
 */
async function pressPay(page: Page) {
  const checked = page.waitForResponse((res) => isServerAction(res.request(), isCartIdOnlyBody))
  const button = page.getByTestId("submit-order-button")
  await waitUntilHittable(button)
  await button.click()
  expect((await checked).status(), "server action ของ checkCartInventory").toBe(200)
}

async function refunds(intentId: string): Promise<unknown[]> {
  return (await stripeApi<{ data: unknown[] }>("GET", `/v1/refunds?payment_intent=${intentId}`)).data
}

/** PI ไม่ถูกตัดเงิน (ไม่อยู่ในสถานะจ่ายแล้ว ไม่มี charge) และไม่มีรายการคืนเงิน */
async function expectNotCharged(request: APIRequestContext, intentId: string) {
  const intent = (await retrievePaymentIntent(request, intentId)) as unknown as { status: string; latest_charge: string | null }
  expect(PAID, "PI ต้องไม่อยู่ในสถานะจ่ายแล้ว").not.toContain(intent.status)
  expect(intent.latest_charge, "PI ไม่มี charge").toBeNull()
  expect(await refunds(intentId), "ไม่มีรายการคืนเงินของ PI").toEqual([])
  return intent
}

const storeOrders = async (request: APIRequestContext, c: Ctx): Promise<{ id: string; total: number }[]> =>
  (await ok(await request.get(`${BACKEND_URL}/store/orders?fields=id,total`, { headers: c.store }), "orders")).orders

type CartLine = { unit_price: number; total: number; quantity: number }
const storeCart = async (request: APIRequestContext, c: Ctx): Promise<{ total: number; items: CartLine[] }> =>
  (await ok(await request.get(`${BACKEND_URL}/store/carts/${c.cartId}?fields=id,total,*items`, { headers: c.store }), "cart")).cart

/** request ไป Stripe ที่ confirm PI (browser) — ใช้ยืนยันว่า PI เดิม "ไม่เคย confirm" */
function trackConfirms(page: Page): string[] {
  const confirms: string[] = []
  page.on("request", (r) => {
    const id = r.url().match(/api\.stripe\.com\/v1\/payment_intents\/(pi_[^/]+)\/confirm/)?.[1]
    if (id && r.method() === "POST") confirms.push(id)
  })
  return confirms
}

test("AC-317 (ก)(ค) บัตร: สต็อกหมดระหว่างขั้น review → ไม่ตัดเงิน + ข้อความไทย → ตั้งสต็อกกลับ → จ่ายได้", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(240_000)
  const { productId, variantId } = await createFlashProduct(request, admin, "PAY38-card", 1)
  const stock = await stockOf(request, productId, variantId)
  const c = await newCustomerCart(context, request, baseURL!, variantId)

  let intent = ""
  await step("ขั้น review ด้วยบัตร 4242 แล้ว admin ตั้ง stocked_quantity = 0", async () => {
    intent = await toReview(page, request, c, CARD_PROVIDER)
    await setStock(request, admin, stock, 0)
  })

  await step("กดสั่งซื้อ → stripe-payment-error-message = STOCK_CHECK_INSUFFICIENT_MESSAGE (ไม่ตัดเงิน)", async () => {
    await pressPay(page)
    const error = page.getByTestId("stripe-payment-error-message")
    await expect(error).toHaveText(STOCK_CHECK_INSUFFICIENT_MESSAGE)
    await expect(error).toHaveText(THAI)
    await expect(page.getByTestId("checkout-refunded-notice")).toHaveCount(0)
    await expect(page).not.toHaveURL(CONFIRMED)
    await evidence("01-card-stock-insufficient")
  })

  await step("Stripe: PI ไม่มี charge ไม่มี refund; ลูกค้าไม่มี order", async () => {
    await expectNotCharged(request, intent)
    expect(await storeOrders(request, c)).toHaveLength(0)
  })

  await step("(ค) ตั้งสต็อกกลับเป็น 1 แล้วกดใหม่ → หน้า confirmed และ PI succeeded", async () => {
    await setStock(request, admin, stock, 1)
    await pressPay(page)
    await expect(page).toHaveURL(CONFIRMED, { timeout: 60_000 })
    expect((await retrievePaymentIntent(request, intent)).status).toBe("succeeded")
    expect(await storeOrders(request, c)).toHaveLength(1)
  })
})

test("AC-317 (ข)(ค) พร้อมเพย์: สต็อกหมดระหว่างขั้น review → ไม่แสดง QR ไม่ confirm PI → ตั้งสต็อกกลับ → QR แสดง", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(240_000)
  const confirms = trackConfirms(page)
  const { productId, variantId } = await createFlashProduct(request, admin, "PAY38-pp", 1)
  const stock = await stockOf(request, productId, variantId)
  const c = await newCustomerCart(context, request, baseURL!, variantId)

  let intent = ""
  await step("ขั้น review ด้วยพร้อมเพย์แล้ว admin ตั้ง stocked_quantity = 0", async () => {
    intent = await toReview(page, request, c, PROMPTPAY_PROVIDER)
    await setStock(request, admin, stock, 0)
  })

  await step("กดแสดง QR → promptpay-payment-error-message = STOCK_CHECK_INSUFFICIENT_MESSAGE และไม่มี promptpay-qr", async () => {
    await pressPay(page)
    const error = page.getByTestId("promptpay-payment-error-message")
    await expect(error).toHaveText(STOCK_CHECK_INSUFFICIENT_MESSAGE)
    await expect(error).toHaveText(THAI)
    await expect(page.getByTestId("promptpay-qr")).toHaveCount(0)
    await evidence("02-promptpay-stock-insufficient")
  })

  await step("Stripe: PI requires_payment_method (ไม่เคย confirm) ไม่มี charge/refund; ลูกค้าไม่มี order", async () => {
    const pi = await expectNotCharged(request, intent)
    expect(pi.status).toBe("requires_payment_method")
    expect(confirms, "browser ไม่ได้ confirm PI").toEqual([])
    expect(await storeOrders(request, c)).toHaveLength(0)
  })

  await step("(ค) ตั้งสต็อกกลับเป็น 1 แล้วกดใหม่ → promptpay-qr แสดง (PI เดิมถูก confirm — ไม่ต้องจ่าย)", async () => {
    await setStock(request, admin, stock, 1)
    await pressPay(page)
    await expect(page.getByTestId("promptpay-qr")).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId("promptpay-payment-error-message")).toHaveCount(0)
    expect(confirms).toEqual([intent])
    expect((await retrievePaymentIntent(request, intent)).status).toBe("requires_action")
  })
})

test("AC-317 (ง) flash total_cap เต็มระหว่างขั้น review (บัตร) → ไม่ตัดเงิน + FLASH_SOLD_OUT_MESSAGE → คิดราคาปกติ → จ่ายใหม่ได้", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(300_000)
  const { productId, variantId } = await createFlashProduct(request, admin, "PAY38-cap", 10)
  const campaignId = await createFlashCampaign(request, admin, "PAY38CAP", productId, { total_cap: 1, show_countdown: true })
  try {
    const c = await newCustomerCart(context, request, baseURL!, variantId)
    const regular = (await storeCart(request, c)).items[0].unit_price

    let intent = ""
    await step("ขั้น review ด้วยบัตร 4242 ที่ราคา flash", async () => {
      expect((await storeCart(request, c)).items[0].total, "line ได้ราคา flash (ต่ำกว่าราคาปกติ)").toBeLessThan(regular)
      intent = await toReview(page, request, c, CARD_PROVIDER)
    })

    await step("ลูกค้าอื่นซื้อสิทธิ์ flash สุดท้ายผ่าน API (units_sold = total_cap)", async () => {
      await placeOrder(request, pk, await createCustomer(request, pk), { variant: variantId, quantity: 1 })
    })

    await step("กดสั่งซื้อ → manual-payment-error-message = FLASH_SOLD_OUT_MESSAGE (ไม่ตัดเงิน)", async () => {
      await pressPay(page)
      const notice = page.getByTestId("manual-payment-error-message")
      await expect(notice).toHaveText(FLASH_SOLD_OUT_MESSAGE, { timeout: 15_000 })
      await expect(notice).toHaveText(THAI)
      await expect(page.getByTestId("checkout-refunded-notice")).toHaveCount(0)
      await expect(page.getByTestId("stripe-payment-error-message")).toHaveCount(0)
      await evidence("03-card-flash-sold-out")
    })

    await step("Stripe: PI เดิมไม่มี charge/refund; cart คิดราคาปกติแล้ว; ไม่มี order", async () => {
      await expectNotCharged(request, intent)
      await expect.poll(async () => (await storeCart(request, c)).items[0].total, { timeout: 15_000 }).toBe(regular)
      expect(await storeOrders(request, c)).toHaveLength(0)
    })

    await step("ยอดเปลี่ยน → review-payment-reset-notice (กฎข้อ 29e) → เลือกบัตรใหม่ → order ที่ยอดใหม่ (PI ใหม่ succeeded)", async () => {
      await expect(page.getByTestId("review-payment-reset-notice")).toBeVisible({ timeout: 15_000 })
      await page.getByTestId("review-payment-reselect").click()
      await expect(page).toHaveURL(/[?&]step=payment(&|$)/, { timeout: 10_000 })
      await page.getByTestId(`payment-option-${CARD_PROVIDER}`).click()
      let renewed = ""
      await expect
        .poll(async () => (renewed = await sessionIntentId(request, pk, c.customer, c.cartId, CARD_PROVIDER)), { timeout: 15_000 })
        .not.toBe(intent)
      await fillCard(page, "4242424242424242")
      await continueToReview(page)
      const total = (await storeCart(request, c)).total
      await pressPay(page)
      await expect(page).toHaveURL(CONFIRMED, { timeout: 60_000 })
      const pi = (await retrievePaymentIntent(request, renewed)) as unknown as { status: string; amount: number }
      expect(pi.status).toBe("succeeded")
      expect(pi.amount).toBe(Math.round(total * 100))
      const orders = await storeOrders(request, c)
      expect(orders).toHaveLength(1)
      expect(orders[0].total).toBe(total)
      // PI แรกยังไม่มี charge/refund หลังจ่ายใหม่
      await expectNotCharged(request, intent)
    })
  } finally {
    await endFlashCampaign(request, admin, campaignId)
  }
})

test("AC-317 (จ) สิทธิ์ต่อคนเกินระหว่างขั้น review (พร้อมเพย์) → ไม่แสดง QR ไม่ confirm PI + FLASH_LIMIT_EXCEEDED_MESSAGE → ราคาปกติ", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(240_000)
  const confirms = trackConfirms(page)
  const { productId, variantId } = await createFlashProduct(request, admin, "PAY38-limit", 10)
  const campaignId = await createFlashCampaign(request, admin, "PAY38LIM", productId, {
    per_customer_limit: 1,
    total_cap: 50,
    show_countdown: true,
  })
  try {
    const c = await newCustomerCart(context, request, baseURL!, variantId)
    const regular = (await storeCart(request, c)).items[0].unit_price

    let intent = ""
    await step("ขั้น review ด้วยพร้อมเพย์ที่ราคา flash", async () => {
      expect((await storeCart(request, c)).items[0].total, "line ได้ราคา flash (ต่ำกว่าราคาปกติ)").toBeLessThan(regular)
      intent = await toReview(page, request, c, PROMPTPAY_PROVIDER)
    })

    await step("ลูกค้าคนเดิมใช้สิทธิ์ flash จาก cart อื่นผ่าน API (แบบสองแท็บ)", async () => {
      await placeOrder(request, pk, c.customer, { variant: variantId, quantity: 1 })
    })

    await step("กดแสดง QR → manual-payment-error-message = FLASH_LIMIT_EXCEEDED_MESSAGE และไม่มี promptpay-qr", async () => {
      await pressPay(page)
      const notice = page.getByTestId("manual-payment-error-message")
      await expect(notice).toHaveText(FLASH_LIMIT_EXCEEDED_MESSAGE, { timeout: 15_000 })
      await expect(notice).toHaveText(THAI)
      await expect(page.getByTestId("promptpay-qr")).toHaveCount(0)
      await expect(page.getByTestId("promptpay-payment-error-message")).toHaveCount(0)
    })

    await step("ยอดเปลี่ยน → Medusa ลบ session → review-payment-reset-notice (กฎข้อ 29e) แทน QR ใหม่อัตโนมัติ", async () => {
      await expect(page.getByTestId("review-payment-reset-notice")).toBeVisible({ timeout: 15_000 })
      await expect(page.getByTestId("manual-payment-error-message")).toHaveText(FLASH_LIMIT_EXCEEDED_MESSAGE)
      await expect(page.getByTestId("promptpay-qr")).toHaveCount(0)
      await expect(page.getByTestId("promptpay-amount-changed")).toHaveCount(0)
      await evidence("04-promptpay-flash-limit-exceeded")
    })

    await step("Stripe: PI เดิมไม่เคย confirm ไม่มี charge/refund; cart ราคาปกติ; order มีแค่ของ cart อื่น", async () => {
      await expectNotCharged(request, intent)
      expect(confirms, "browser ไม่ได้ confirm PI").toEqual([])
      await expect.poll(async () => (await storeCart(request, c)).items[0].total, { timeout: 15_000 }).toBe(regular)
      expect(await storeOrders(request, c)).toHaveLength(1)
    })
  } finally {
    await endFlashCampaign(request, admin, campaignId)
  }
})
