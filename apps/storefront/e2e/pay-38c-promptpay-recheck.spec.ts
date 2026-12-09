import { APIRequestContext, BrowserContext, Page } from "@playwright/test"

import {
  STOCK_CHECK_FAILED_MESSAGE,
  STOCK_CHECK_INSUFFICIENT_MESSAGE,
  STOCK_CHECK_QR_CANCELED_MESSAGE,
  STOCK_CHECK_QR_FAILED_MESSAGE,
} from "../src/lib/util/insufficient-inventory"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashProduct } from "./support/flash-sale"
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
import { holdStockCheck, isStockCheckResult } from "./support/server-action"
import {
  HAS_STRIPE_UI,
  PROMPTPAY_PROVIDER,
  authorizePromptPay,
  continueToReview,
  retrievePaymentIntent,
  sessionIntentId,
} from "./support/stripe"
import { stripeApi } from "./support/stripe-api"
import { THAI } from "./support/thai-text"

// PAY-38c (spec 06 กฎข้อ 38i, AC-320; ADR-047 ภาคผนวก): ตรวจสต็อกซ้ำทุก 15 วินาทีระหว่างแสดง QR พร้อมเพย์
// ของหมดระหว่างแสดง QR → ซ่อน QR + ยกเลิก PaymentIntent ก่อนลูกค้าสแกน (ไม่มีการตัด/คืนเงินใน Stripe)
// Stripe test mode จริง; สินค้า stock 1 เฉพาะของแต่ละ test (helper ของ flash-sale ที่ตั้ง location-levels — ไม่สร้างแคมเปญ)
test.use({ evidenceTarget: { feature: "r59", taskId: "PAY-38c" } })

const NEED_UI = "ต้องตั้ง STRIPE_API_KEY (sk_test_) + NEXT_PUBLIC_STRIPE_KEY (pk_test_) ของบัญชี Stripe เดียวกัน"
const STOCK_MESSAGES = [
  STOCK_CHECK_INSUFFICIENT_MESSAGE,
  STOCK_CHECK_FAILED_MESSAGE,
  STOCK_CHECK_QR_CANCELED_MESSAGE,
  STOCK_CHECK_QR_FAILED_MESSAGE,
]

type Ctx = { admin: Headers; pk: string; productId: string; variantId: string; a: Customer; cartId: string; intentId: string }

const storeHeaders = (pk: string, customer: Customer) => ({
  authorization: `Bearer ${customer.token}`,
  "x-publishable-api-key": pk,
})

async function stripeRefunds(intentId: string): Promise<unknown[]> {
  return (await stripeApi<{ data: unknown[] }>("GET", `/v1/refunds?payment_intent=${intentId}`)).data
}

async function orderCount(request: APIRequestContext, pk: string, customer: Customer): Promise<number> {
  const res = await request.get(`${BACKEND_URL}/store/orders?fields=id`, { headers: storeHeaders(pk, customer) })
  return (await ok(res, "store orders")).orders.length
}

/** ตั้ง `stocked_quantity` ของ variant เดียวของสินค้า (admin API) */
async function setStocked(request: APIRequestContext, admin: Headers, productId: string, stocked: number) {
  const get = async (path: string) => ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), path)
  const { product } = await get(`/admin/products/${productId}?fields=id,*variants.inventory_items`)
  const { stock_locations } = await get("/admin/stock-locations?limit=1")
  const item = product.variants[0].inventory_items[0].inventory_item_id
  await ok(
    await request.post(`${BACKEND_URL}/admin/inventory-items/${item}/location-levels/${stock_locations[0].id}`, {
      headers: admin,
      data: { stocked_quantity: stocked },
    }),
    "update stock level"
  )
}

/** จดว่าเคยมีข้อความ STOCK_CHECK_* ใน DOM ไหม (exposeFunction อยู่รอดข้าม navigation ไปหน้า confirmed) */
async function trackStockMessages(page: Page) {
  const seen = { stockMessage: false }
  await page.exposeFunction("__pay38cSeen", () => {
    seen.stockMessage = true
  })
  await page.addInitScript((messages: string[]) => {
    new MutationObserver(() => {
      const text = document.body?.textContent ?? ""
      if (messages.some((m) => text.includes(m))) (window as unknown as { __pay38cSeen: () => void }).__pay38cSeen()
    }).observe(document, { childList: true, subtree: true, characterData: true })
  }, STOCK_MESSAGES)
  return seen
}

/** ลูกค้า A (สินค้า stock 1) ไปถึงขั้น review พร้อมเพย์ แล้วกดแสดง QR — คืน PI ของ QR */
async function qrShown(page: Page, context: BrowserContext, request: APIRequestContext, baseURL: string): Promise<Ctx> {
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const { productId, variantId } = await createFlashProduct(request, admin, "PAY38C", 1)
  const a = await createCustomer(request, pk)
  await signInAs(context, baseURL, a)
  const cartId = await cartReadyForPayment(request, pk, a, { variant: variantId, quantity: 1 })
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
  await page.goto(`/${CC}/checkout?step=payment`)
  await page.getByTestId(`payment-option-${PROMPTPAY_PROVIDER}`).click()
  await continueToReview(page)
  await page.getByTestId("submit-order-button").click()
  await expect(page.getByTestId("promptpay-qr")).toBeVisible({ timeout: 30_000 })
  const intentId = await sessionIntentId(request, pk, a, cartId, PROMPTPAY_PROVIDER)
  return { admin, pk, productId, variantId, a, cartId, intentId }
}

test.describe("PAY-38c: ตรวจสต็อกซ้ำระหว่างแสดง QR พร้อมเพย์ (AC-320)", () => {
  test.skip(!HAS_STRIPE_UI, NEED_UI)

  test("(ก) ลูกค้าอื่นซื้อชิ้นสุดท้ายระหว่างแสดง QR → QR หาย + ข้อความไทย, PI canceled ไม่มี charge/refund, ไม่มี order", async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    test.setTimeout(240_000)
    let ctx!: Ctx

    await step("Given ลูกค้า A แสดง QR พร้อมเพย์ของสินค้า stock 1", async () => {
      ctx = await qrShown(page, context, request, baseURL!)
      expect((await retrievePaymentIntent(request, ctx.intentId)).status, "PI ของ QR รอสแกน").toBe("requires_action")
    })

    await step("When ลูกค้า B ซื้อชิ้นสุดท้ายจนได้ order (Store API ด้วย token ของ B)", async () => {
      const b = await createCustomer(request, ctx.pk)
      await placeOrder(request, ctx.pk, b, { variant: ctx.variantId, quantity: 1 })
    })

    await step("Then ภายใน 30 วินาที QR หายและแสดง STOCK_CHECK_QR_CANCELED_MESSAGE (อักษรไทย)", async () => {
      await expect(page.getByTestId("promptpay-qr")).toHaveCount(0, { timeout: 30_000 })
      const message = page.getByTestId("promptpay-payment-error-message")
      await expect(message).toContainText(STOCK_CHECK_QR_CANCELED_MESSAGE)
      await expect(message).toHaveText(THAI)
      await evidence("01-promptpay-qr-canceled-out-of-stock")
    })

    await step("And PI เดิม canceled ไม่มี charge, ไม่มี refund และ A ไม่มี order", async () => {
      const intent = await stripeApi<{ status: string; latest_charge: string | null }>(
        "GET",
        `/v1/payment_intents/${ctx.intentId}`
      )
      expect(intent.status, "สถานะ PI เดิม").toBe("canceled")
      expect(intent.latest_charge, "latest_charge ของ PI เดิม").toBeNull()
      expect(await stripeRefunds(ctx.intentId), "refund ของ PI เดิม").toEqual([])
      expect(await orderCount(request, ctx.pk, ctx.a), "order ของลูกค้า A").toBe(0)
    })

    await step("And รอต่ออีก 20 วินาทีไม่มี QR ใหม่เปิดเอง", async () => {
      await page.waitForTimeout(20_000)
      await expect(page.getByTestId("promptpay-qr")).toHaveCount(0)
      await expect(page.getByTestId("promptpay-payment-error-message")).toContainText(STOCK_CHECK_QR_CANCELED_MESSAGE)
    })
  })

  test("(ข) ลูกค้าจ่ายระหว่างที่ผลตรวจ (blocked) ยังไม่ถึงหน้า → guard ตอบจ่ายแล้ว ได้ order ไม่มีข้อความสต็อก ไม่มี refund", async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    test.setTimeout(300_000)
    const seen = await trackStockMessages(page)
    let ctx!: Ctx

    await step("Given QR ของ A แสดง แล้วลูกค้า B ซื้อชิ้นสุดท้าย", async () => {
      ctx = await qrShown(page, context, request, baseURL!)
      const b = await createCustomer(request, ctx.pk)
      await placeOrder(request, ctx.pk, b, { variant: ctx.variantId, quantity: 1 })
    })

    await step("When ผลตรวจซ้ำครั้งถัดไป (blocked) ถูกค้างไว้ระหว่าง admin เติมสต็อกให้ขายได้ 1 และ A สแกนจ่าย", async () => {
      const { released } = await holdStockCheck(
        page,
        async () => {
          // order ของ B จองไว้ 1 — stocked 2 = ขายได้อีก 1 ให้ complete ของ A ผ่าน
          await setStocked(request, ctx.admin, ctx.productId, 2)
          await authorizePromptPay(context, request, ctx.intentId)
        },
        { hold: isStockCheckResult }
      )
      await released
    })

    await step("Then ไปหน้า /order/<id>/confirmed, PI succeeded ไม่ถูก cancel, ไม่มี refund และไม่เคยมีข้อความ STOCK_CHECK_*", async () => {
      await expect(page).toHaveURL(new RegExp(`/${CC}/order/[^/]+/confirmed`), { timeout: 90_000 })
      await evidence("02-promptpay-paid-during-recheck")
      expect((await retrievePaymentIntent(request, ctx.intentId)).status, "สถานะ PI ของ A").toBe("succeeded")
      expect(await stripeRefunds(ctx.intentId), "refund ของ PI ของ A").toEqual([])
      expect(seen.stockMessage, "เคยมีข้อความ STOCK_CHECK_* ในหน้า").toBe(false)
    })
  })
})
