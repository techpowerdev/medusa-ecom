import { APIRequestContext, BrowserContext, Page, Route } from "@playwright/test"

import { PROMOTION_ENDED_MESSAGE, REFUNDED_NOTICE } from "../src/lib/util/checkout-error"
import { convertToLocale } from "../src/lib/util/money"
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
  publishableKey,
  signInAs,
} from "./support/medusa"
import { isPlaceOrderBody, isServerAction } from "./support/server-action"
import { CARD_PROVIDER, HAS_STRIPE_UI, cartPaymentState, continueToReview, fillCard, sessionIntentId } from "./support/stripe"
import { THAI } from "./support/thai-text"

// FS-28 (spec 03 กฎข้อ 33, AC-35 e2e): flash หมดเวลาแล้วแต่ cart ยังมีส่วนลด → storefront ให้ Medusa คำนวณ cart ใหม่ตอนโหลดหน้า (ข้อ b)
// และ complete ได้ 409 PROMOTION_ENDED (FS-27) → ข้อความไทย (ข้อ a); บัตรที่ตัดเงินแล้ว → คืนเงินเต็มจำนวนผ่าน webhook ไม่มี orphan (PAY-28)
// สินค้า/แคมเปญเฉพาะของแต่ละ test ปิดแคมเปญ/ลบโปรโมชันเมื่อจบ; หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r51", taskId: "FS-28" } })

const MANUAL = "pp_system_default"

let admin: Headers
let pk: string

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
})

type Ctx = { customer: Customer; store: Headers; cartId: string }

/** สินค้าใหม่ + แคมเปญ flash ที่เริ่มแล้ว (ลด 20%) → ลูกค้าใหม่ที่ cart มี line flash 1 ชิ้นพร้อมจ่าย */
async function flashCart(context: BrowserContext, request: APIRequestContext, baseURL: string, tag: string) {
  const { productId, variantId } = await createFlashProduct(request, admin, tag, 100)
  const campaignId = await createFlashCampaign(request, admin, tag, productId, { show_countdown: true })
  const customer = await createCustomer(request, pk)
  const store = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  await signInAs(context, baseURL, customer)
  const cartId = await cartReadyForPayment(request, pk, customer, { variant: variantId, quantity: 1 })
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
  return { ctx: { customer, store, cartId } as Ctx, productId, campaignId }
}

type ApiCart = { total: number; items: { adjustments?: { promotion_id: string }[] }[] }
const apiCart = async (request: APIRequestContext, c: Ctx): Promise<ApiCart> =>
  (await ok(await request.get(`${BACKEND_URL}/store/carts/${c.cartId}?fields=id,total,*items.adjustments`, { headers: c.store }), "cart"))
    .cart

const adjustmentCount = (cart: ApiCart) => cart.items.reduce((n, i) => n + (i.adjustments?.length ?? 0), 0)

/**
 * FlashEndedRefresh จำ key `fs28-flash-refresh:<cart id>:…` ใน sessionStorage (คงอยู่ข้าม reload ของ tab) เมื่อคำนวณใหม่สำเร็จเท่านั้น —
 * ใช้รอผลของ action ของหน้าแทนการ reload ทับ action ที่ยังค้าง (response ของ server action เป็น stream: `Response.finished()` ไม่จบเสมอ)
 */
const recalculatedInTab = (page: Page, cartId: string) =>
  page.evaluate((id) => Object.keys(window.sessionStorage).some((k) => k.startsWith(`fs28-flash-refresh:${id}:`)), cartId)

/** นับ server action `applyPromotions(codes)` ของหน้า (body = `[[...codes]]` ของโค้ดลูกค้า — cart ของ test ไม่มีโค้ด) */
const countRecalculations = (page: Page) => {
  const seen = { count: 0 }
  page.on("request", (r) => {
    if (isServerAction(r, (body) => body === "[[]]")) seen.count++
  })
  return seen
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 375, height: 812 },
]) {
  test(`(a) ${viewport.width}px: flash หมดแล้ว เปิด /th/cart → cart-flash-ended-notice, ไม่มีราคาขีดฆ่า, cart-total = ราคาเต็ม; reload ไม่คำนวณซ้ำ`, async ({
    page,
    context,
    request,
    baseURL,
    evidence,
  }) => {
    test.setTimeout(180_000)
    await page.setViewportSize(viewport)
    const { ctx, campaignId } = await flashCart(context, request, baseURL!, "FS28A")
    try {
      expect(adjustmentCount(await apiCart(request, ctx)), "cart เริ่มด้วยส่วนลด flash").toBeGreaterThan(0)
      await endFlashCampaign(request, admin, campaignId)
      const recalculations = countRecalculations(page)

      await page.goto(`/${CC}/cart`)
      const notice = page.getByTestId("cart-flash-ended-notice")
      await expect(notice).toBeVisible({ timeout: 10_000 })
      await expect(notice).toHaveText(THAI)
      await expect(notice).toHaveAttribute("role", "status")
      const after = await apiCart(request, ctx)
      expect(adjustmentCount(after)).toBe(0)
      await expect(page.getByTestId("product-row").getByTestId("product-unit-original-price")).toHaveCount(0)
      await expect(page.getByTestId("cart-total")).toHaveText(convertToLocale({ amount: after.total, currency_code: "thb" }))
      await evidence(`01-cart-flash-ended-${viewport.width}`)
      expect(recalculations.count).toBe(1)

      await page.reload()
      await expect(page.getByTestId("product-row")).toHaveCount(1)
      await expect(page.getByTestId("cart-total")).toHaveText(convertToLocale({ amount: after.total, currency_code: "thb" }))
      expect(recalculations.count, "reload → ไม่คำนวณซ้ำ (sessionStorage)").toBe(1)
    } finally {
      await endFlashCampaign(request, admin, campaignId)
    }
  })
}

test("(b) promotion อัตโนมัติที่ไม่ใช่ flash → ไม่มี cart-flash-ended-notice และคำนวณใหม่ไม่เกิน 1 ครั้งตลอดการ reload 3 ครั้ง", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  test.setTimeout(180_000)
  const { productId, variantId } = await createFlashProduct(request, admin, "FS28B", 100)
  const { promotion } = await ok(
    await request.post(`${BACKEND_URL}/admin/promotions`, {
      headers: admin,
      data: {
        code: `FS28B-AUTO-${Date.now()}`,
        type: "standard",
        status: "active",
        is_automatic: true,
        application_method: {
          type: "percentage",
          target_type: "items",
          allocation: "across",
          value: 10,
          target_rules: [{ attribute: "items.product.id", operator: "in", values: [productId] }],
        },
      },
    }),
    "automatic promotion"
  )
  try {
    const customer = await createCustomer(request, pk)
    await signInAs(context, baseURL!, customer)
    const cartId = await cartReadyForPayment(request, pk, customer, { variant: variantId, quantity: 1 })
    await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])
    const ctx = { customer, store: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }, cartId }
    expect(adjustmentCount(await apiCart(request, ctx))).toBeGreaterThan(0)
    const recalculations = countRecalculations(page)

    await page.goto(`/${CC}/cart`)
    await expect(page.getByTestId("product-row")).toHaveCount(1)
    await expect.poll(() => recalculations.count, { timeout: 10_000 }).toBe(1)
    // รอผลของ action (สำเร็จ = จำแล้ว) ก่อน reload — ไม่งั้น reload ตัด action ทิ้งก่อนจำ แล้วโหลดถัดไปคำนวณซ้ำ (ไม่ใช่สิ่งที่ข้อนี้ทดสอบ)
    await expect.poll(() => recalculatedInTab(page, cartId), { timeout: 10_000 }).toBe(true)
    for (let i = 0; i < 3; i++) {
      await page.reload()
      await expect(page.getByTestId("product-row")).toHaveCount(1)
    }
    await expect(page.getByTestId("cart-flash-ended-notice")).toHaveCount(0)
    expect(recalculations.count).toBeLessThanOrEqual(1)
    expect(adjustmentCount(await apiCart(request, ctx)), "ส่วนลดอัตโนมัติที่ไม่ใช่ flash ยังอยู่").toBeGreaterThan(0)
  } finally {
    const res = await request.delete(`${BACKEND_URL}/admin/promotions/${promotion.id}`, { headers: admin })
    expect(res.ok(), `ลบ promotion ของ test: ${res.status()}`).toBe(true)
  }
})

test("(c) manual: flash หมดระหว่างขั้น review → complete ได้ PROMOTION_ENDED → ข้อความกฎข้อ 33a, cart-total ราคาปกติ, review-payment-reset-notice", async ({
  page,
  context,
  request,
  baseURL,
  evidence,
}) => {
  test.setTimeout(180_000)
  const { ctx, campaignId } = await flashCart(context, request, baseURL!, "FS28C")
  try {
    await page.goto(`/${CC}/checkout?step=payment`)
    await page.getByTestId(`payment-option-${MANUAL}`).click()
    await continueToReview(page)
    const discounted = (await apiCart(request, ctx)).total
    // complete จริงของ backend (FS-27) — แคมเปญหมดเวลาหลังหน้า review โหลดแล้ว (แทน route mock: server action ยิงจากฝั่ง Next)
    await endFlashCampaign(request, admin, campaignId)

    await page.getByTestId("submit-order-button").click()
    const message = page.getByTestId("checkout-promotion-ended")
    await expect(message).toHaveText(PROMOTION_ENDED_MESSAGE, { timeout: 15_000 })
    await expect(message).toHaveText(THAI)
    await expect(page.getByTestId("review-payment-reset-notice")).toBeVisible({ timeout: 15_000 })
    const after = await apiCart(request, ctx)
    expect(after.total).toBeGreaterThan(discounted)
    await expect(page.getByTestId("cart-total")).toHaveText(convertToLocale({ amount: after.total, currency_code: "thb" }))
    await expect(message).toHaveText(PROMOTION_ENDED_MESSAGE)
    await expect(page).toHaveURL(/[?&]step=review(&|$)/)
    await evidence("02-review-promotion-ended-manual")
    const { orders } = await ok(await request.get(`${BACKEND_URL}/store/orders?fields=id`, { headers: ctx.store }), "orders")
    expect(orders).toHaveLength(0)
  } finally {
    await endFlashCampaign(request, admin, campaignId)
  }
})

/** payment ของ session และยอด refund ผ่าน `GET /admin/payments/:id` (แบบ fs-24) — ยังไม่มี payment = { payments: 0 } */
async function paymentRefunds(request: APIRequestContext, sessionId: string) {
  const { payments } = await ok(
    await request.get(`${BACKEND_URL}/admin/payments?payment_session_id=${sessionId}&fields=id`, { headers: admin }),
    "admin payments"
  )
  if (payments.length !== 1) return { payments: payments.length }
  const { payment } = await ok(
    await request.get(`${BACKEND_URL}/admin/payments/${payments[0].id}?fields=id,amount,*refunds`, { headers: admin }),
    "admin payment"
  )
  return { payments: 1, amount: Number(payment.amount), refunds: (payment.refunds as { amount: number }[]).map((r) => Number(r.amount)) }
}

test("(d) บัตร 4242: flash หมดระหว่าง complete → checkout-refunded-notice → ไปตะกร้าทันที (ก่อน webhook) → refund เต็มจำนวนใน 30 วินาที ไม่มี order → ราคาปกติ", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  test.skip(!HAS_STRIPE_UI, "ต้องตั้ง STRIPE_API_KEY (sk_test_) + NEXT_PUBLIC_STRIPE_KEY (pk_test_) ของบัญชี Stripe เดียวกัน")
  test.setTimeout(240_000)
  const { ctx, campaignId } = await flashCart(context, request, baseURL!, "FS28D")
  try {
    let sessionId = ""
    let paid = 0
    await step("ขั้น review ด้วยบัตร 4242 (ราคา flash)", async () => {
      await page.goto(`/${CC}/checkout?step=payment`)
      await page.getByTestId(`payment-option-${CARD_PROVIDER}`).click()
      await sessionIntentId(request, pk, ctx.customer, ctx.cartId, CARD_PROVIDER)
      sessionId = (await cartPaymentState(request, pk, ctx.customer, ctx.cartId)).sessions.find((s) => s.provider_id === CARD_PROVIDER)!.id
      await fillCard(page, "4242424242424242")
      await continueToReview(page)
      paid = (await apiCart(request, ctx)).total
    })

    await step("หน่วง placeOrder จนแคมเปญหมดเวลาแล้วปล่อย → checkout-refunded-notice", async () => {
      // placeOrder(cartId, undefined, cc) หลัง PI succeeded — ตั้ง ends_at เป็นอดีตก่อนปล่อยให้ complete ถึง backend
      // PAY-38b1: ไม่จับ checkCartInventory(cartId) ก่อนตัดเงิน (body `[cartId]`) — แคมเปญต้องหมดหลังตรวจผ่านและตัดเงินแล้ว
      await page.route("**/*", async (route: Route) => {
        if (!isServerAction(route.request(), (body) => isPlaceOrderBody(body, ctx.cartId))) return route.fallback()
        await endFlashCampaign(request, admin, campaignId)
        return route.fallback()
      })
      await page.getByTestId("submit-order-button").click()
      const notice = page.getByTestId("checkout-refunded-notice")
      await expect(notice).toHaveText(REFUNDED_NOTICE, { timeout: 60_000 })
      await expect(notice).toHaveText(THAI)
      await page.unroute("**/*")
    })

    await step("ไปตะกร้าทันที (ก่อน webhook ~5 วินาที) → session เดิมไม่ถูกลบ", async () => {
      await page.goto(`/${CC}/cart`)
      await expect(page.getByTestId("product-row")).toHaveCount(1)
      const { sessions } = await cartPaymentState(request, pk, ctx.customer, ctx.cartId)
      expect(sessions.map((s) => s.id), "session ของบัตรยังอยู่ (PAY-28 guard ไม่ให้ลบ)").toContain(sessionId)
    })

    await step("ภายใน 30 วินาที refund เต็มจำนวน และไม่มี order", async () => {
      await expect
        .poll(() => paymentRefunds(request, sessionId), { timeout: 30_000 })
        .toEqual({ payments: 1, amount: paid, refunds: [paid] })
      const { orders } = await ok(await request.get(`${BACKEND_URL}/store/orders?fields=id`, { headers: ctx.store }), "orders")
      expect(orders).toHaveLength(0)
    })

    await step("หลังคืนเงิน reload /th/cart → ราคาปกติ (ไม่มีส่วนลด flash)", async () => {
      // ผู้ลบ adjustment คือหน้า /cart เอง (FlashEndedRefresh → applyPromotions) — webhook คืนเงินไม่คำนวณ promotion ใหม่ และหลัง refund ขึ้นใน
      // admin API แล้ว guard PAY-28 อาจยังตอบ 409 PAYMENT_ALREADY_COMPLETED หรือ Medusa ตอบ 409 lock (webhook ถือ lock ของ cart) → ไม่จำ reload ถัดไปคำนวณใหม่
      // แต่ละรอบ: reload แล้วรอผลของ action คำนวณใหม่ของหน้านั้นก่อนอ่าน — ไม่ reload ทับ action ที่ค้าง — แล้วตัดสินจาก API + UI ในรอบเดียวกัน
      // (CI #659: เดิม poll จบด้วย API อย่างเดียว ขณะที่หน้าที่เหลือถูก render ก่อน action ของ reload ก่อนหน้าลบ adjustment → ค้างราคา flash)
      const settledState = async () => {
        await page.reload()
        await expect(page.getByTestId("product-row")).toHaveCount(1)
        // ให้ action ของหน้านี้ตัดสินก่อน: สำเร็จ = key ใน sessionStorage (ของหน้านี้หรือหน้าก่อน); ล้ม (409 ระหว่างคืนเงิน/lock) = ไม่มี key → รอบถัดไป
        const done = await expect
          .poll(() => recalculatedInTab(page, ctx.cartId), { timeout: 8_000 })
          .toBe(true)
          .then(() => true, () => false)
        if (!done) return "ยังคำนวณใหม่ไม่สำเร็จ"
        const cart = await apiCart(request, ctx)
        if (adjustmentCount(cart) > 0) return "ยังมี adjustment"
        const expected = convertToLocale({ amount: cart.total, currency_code: "thb" })
        // หน้านี้คำนวณเอง → router.refresh นำยอดใหม่มา; หน้าที่ render หลังคำนวณแล้วแสดงยอดใหม่ทันที
        return await expect(page.getByTestId("cart-total"))
          .toHaveText(expected)
          .then(() => "ok", () => "UI ยังไม่ตรง API")
      }
      await expect.poll(settledState, { timeout: 60_000, intervals: [1_000] }).toBe("ok")
      expect((await apiCart(request, ctx)).total).toBeGreaterThan(paid)
    })
  } finally {
    await endFlashCampaign(request, admin, campaignId)
  }
})
