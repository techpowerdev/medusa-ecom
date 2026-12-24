import { APIRequestContext, BrowserContext, Page, Route } from "@playwright/test"

import { CART_EDIT_PAID_MESSAGE } from "../src/lib/util/checkout-error"
import { convertToLocale } from "../src/lib/util/money"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  Customer,
  Headers,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  publishableKey,
  shippingOptionId,
  signInAs,
} from "./support/medusa"
import { chooseOption } from "./support/select"
import { isCartIdActionBody, isServerAction, waitForServerAction } from "./support/server-action"
import {
  CARD_PROVIDER,
  HAS_STRIPE_UI,
  PROMPTPAY_PROVIDER,
  authorizePromptPay,
  cartPaymentState,
  continueToReview,
  fillCard,
  retrievePaymentIntent,
  sessionIntentId,
} from "./support/stripe"
import { THAI } from "./support/thai-text"

// PAY-27 (spec 06 กฎข้อ 29, AC-39 e2e — owner Q-R51-6 = ค): ยอด cart เปลี่ยนระหว่างขั้น review (ใส่/ลบโค้ด) → Medusa ลบ session
// 27a (กฎข้อ 29a/e/i): ไม่ redirect ฝั่ง server, session ที่หายได้ notice `review-payment-reset-notice` + ลิงก์เลือกวิธีใหม่ — (f)(g)
// 27b (กฎข้อ 29b–d, f–h): พร้อมเพย์ที่แสดง QR อยู่ → ตรวจ PI เดิมแล้วสร้าง session + QR ใหม่อัตโนมัติพร้อม `promptpay-amount-changed` — (a)–(e);
// (h) บัตร Stripe ย้ายมาจาก 27a (ขนาด diff); (c) ใช้ guard ของ PAY-28 (409 PAYMENT_ALREADY_COMPLETED)
test.use({ evidenceTarget: { feature: "r51", taskId: "PAY-27" } })

const NEED_UI = "ต้องตั้ง STRIPE_API_KEY (sk_test_) + NEXT_PUBLIC_STRIPE_KEY (pk_test_) ของบัญชี Stripe เดียวกัน"
const MANUAL = "pp_system_default"
const STEP_PAYMENT = /[?&]step=payment(&|$)/
const STEP_REVIEW = /[?&]step=review(&|$)/

let admin: Headers
let pk: string
let promo: { code: string; id: string }

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
  const code = `PAY27${Date.now()}`
  const { promotion } = await ok(
    await request.post(`${BACKEND_URL}/admin/promotions`, {
      headers: admin,
      data: {
        code,
        type: "standard",
        status: "active",
        is_automatic: false,
        application_method: { type: "fixed", target_type: "order", allocation: "across", value: 50, currency_code: "thb" },
      },
    }),
    "create promotion"
  )
  promo = { code, id: promotion.id }
})

test.afterAll(async ({ request }) => {
  const res = await request.delete(`${BACKEND_URL}/admin/promotions/${promo.id}`, { headers: admin })
  expect(res.ok(), `ลบ promotion ของ test: ${res.status()}`).toBe(true)
})

type Ctx = { customer: Customer; store: Headers; cartId: string }

/** ลูกค้าใหม่ + cart พร้อมจ่าย → เลือก `provider` ที่ขั้น payment (บัตร: กรอก 4242) แล้วไปขั้น review (พร้อมเพย์: กดจนเห็น QR) */
async function atReview(page: Page, context: BrowserContext, request: APIRequestContext, baseURL: string, provider: string): Promise<Ctx> {
  const customer = await createCustomer(request, pk)
  const store = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  await signInAs(context, baseURL, customer)
  const cartId = await cartReadyForPayment(request, pk, customer)
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
  await page.goto(`/${CC}/checkout?step=payment`)
  await choosePayment(page, provider)
  if (provider === PROMPTPAY_PROVIDER) {
    await page.getByTestId("submit-order-button").click()
    await expect(page.getByTestId("promptpay-qr")).toBeVisible({ timeout: 30_000 })
  }
  return { customer, store, cartId }
}

async function choosePayment(page: Page, provider: string) {
  await page.getByTestId(`payment-option-${provider}`).click()
  if (provider === CARD_PROVIDER) await fillCard(page, "4242424242424242")
  await continueToReview(page)
}

const cartTotal = async (request: APIRequestContext, c: Ctx): Promise<number> =>
  (await ok(await request.get(`${BACKEND_URL}/store/carts/${c.cartId}?fields=id,total`, { headers: c.store }), "cart")).cart.total

const storeOrders = async (request: APIRequestContext, c: Ctx) =>
  (await ok(await request.get(`${BACKEND_URL}/store/orders?fields=id,total`, { headers: c.store }), "orders")).orders as {
    id: string
    total: number
  }[]

/** ใส่โค้ดผ่าน `discount-code` แล้วรอ response ของ server action `applyPromotions` */
async function applyCode(page: Page, code = promo.code) {
  const done = page.waitForResponse((r) => isServerAction(r.request(), (body) => body.includes(`"${code}"`)))
  if (await page.getByTestId("discount-input").isHidden()) await page.getByTestId("add-discount-button").click()
  await page.getByTestId("discount-input").fill(code)
  await page.getByTestId("discount-apply-button").click()
  await done
}

/** ลบโค้ดเดียวที่มี: `applyPromotions([])` → body `[[]]` */
async function removeCode(page: Page) {
  const done = page.waitForResponse((r) => isServerAction(r.request(), (body) => body === "[[]]"))
  await page.getByTestId("remove-discount-button").click()
  await done
}

/** QR ใหม่ของ session ใหม่ (PI ต่างจาก `previous`) พร้อมข้อความยอดใหม่ — คืน id ของ PI ใหม่ */
async function expectRenewedQr(page: Page, request: APIRequestContext, c: Ctx, previous: string): Promise<string> {
  const changed = page.getByTestId("promptpay-amount-changed")
  await expect(changed).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId("promptpay-panel")).toBeVisible()
  await expect(page.getByTestId("promptpay-qr")).toBeVisible()
  const total = await cartTotal(request, c)
  await expect(changed).toHaveText(THAI)
  await expect(changed).toContainText(convertToLocale({ amount: total, currency_code: "thb" }))
  await expect(changed).toHaveAttribute("role", "status")
  const intentId = await sessionIntentId(request, pk, c.customer, c.cartId, PROMPTPAY_PROVIDER)
  expect(intentId).not.toBe(previous)
  const intent = (await retrievePaymentIntent(request, intentId)) as unknown as { status: string; amount: number }
  expect(intent.status).toBe("requires_action")
  expect(intent.amount).toBe(Math.round(total * 100))
  expect((await retrievePaymentIntent(request, previous)).status).toBe("canceled")
  return intentId
}

async function expectResetNotice(page: Page) {
  const notice = page.getByTestId("review-payment-reset-notice")
  await expect(notice).toBeVisible({ timeout: 15_000 })
  await expect(notice).toHaveText(THAI)
  await expect(notice).toHaveAttribute("role", "alert")
  await expect(page).toHaveURL(STEP_REVIEW)
  await expect(page.getByTestId("submit-order-button")).toHaveCount(0)
}

/** เลือกวิธีใหม่ผ่าน `review-payment-reselect` แล้วยืนยันคำสั่งซื้อ → order 1 รายการยอดใหม่ (หลังหักโค้ด) */
async function reselectAndPay(page: Page, request: APIRequestContext, c: Ctx, provider: string) {
  const total = await cartTotal(request, c)
  await page.getByTestId("review-payment-reselect").click()
  await expect(page).toHaveURL(STEP_PAYMENT, { timeout: 10_000 })
  await choosePayment(page, provider)
  await page.getByTestId("submit-order-button").click()
  await expect(page).toHaveURL(/\/order\/[^/]+\/confirmed/, { timeout: 60_000 })
  const orders = await storeOrders(request, c)
  expect(orders).toHaveLength(1)
  expect(orders[0].total).toBe(total)
}

test("(f) manual payment ขั้น review ใส่โค้ด → review-payment-reset-notice → เลือกวิธีใหม่แล้วชำระได้", async ({
  page,
  context,
  request,
  baseURL,
  evidence,
}) => {
  test.setTimeout(180_000)
  const c = await atReview(page, context, request, baseURL!, MANUAL)
  const before = await cartTotal(request, c)
  await applyCode(page)

  await expectResetNotice(page)
  expect(await cartTotal(request, c), "ยอดลดลงจากโค้ด (Medusa ลบ session เพราะยอดเปลี่ยน)").toBeLessThan(before)
  await evidence("01-review-payment-reset-notice")
  await reselectAndPay(page, request, c, MANUAL)
})

test("(g) manual: ใส่โค้ดแล้ว URL ยัง step=review ตลอด 5 วินาที (server ไม่ redirect) → reload → step=payment ไม่มี notice", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  test.setTimeout(180_000)
  await atReview(page, context, request, baseURL!, MANUAL)
  await applyCode(page)

  // ไม่ใช้ timeout ตายตัวรอ — รอการเปลี่ยน URL ไป step=payment แล้วยืนยันว่าไม่เกิดภายใน 5 วินาที
  const left = await page.waitForURL(STEP_PAYMENT, { timeout: 5_000 }).then(
    () => true,
    () => false
  )
  expect(left, "URL ต้องไม่เปลี่ยนเป็น step=payment หลัง action ตอบ").toBe(false)
  await expect(page).toHaveURL(STEP_REVIEW)
  await expect(page.getByTestId("review-payment-reset-notice")).toBeVisible()

  await page.reload()
  await expect(page).toHaveURL(STEP_PAYMENT, { timeout: 5_000 })
  await expect(page.getByTestId("review-payment-reset-notice")).toHaveCount(0)
  await expect(page.locator('[data-testid^="payment-option-"]').first()).toBeVisible()
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 375, height: 812 },
]) {
  test(`(a) ${viewport.width}px: ใส่โค้ดระหว่างแสดง QR → QR ใหม่ยอดใหม่ + promptpay-amount-changed → จ่ายได้ order ยอดใหม่`, async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    test.skip(!HAS_STRIPE_UI, NEED_UI)
    test.setTimeout(240_000)
    await page.setViewportSize(viewport)
    const c = await atReview(page, context, request, baseURL!, PROMPTPAY_PROVIDER)
    const first = await sessionIntentId(request, pk, c.customer, c.cartId, PROMPTPAY_PROVIDER)

    let renewed = ""
    await step("ใส่โค้ด fixed → ภายใน 15 วินาทีเห็น QR ใหม่ของ PI ใหม่ (ยอดใหม่ × 100) และ PI เดิม canceled", async () => {
      await applyCode(page)
      renewed = await expectRenewedQr(page, request, c, first)
      await evidence(`02-promptpay-amount-changed-${viewport.width}`)
    })

    await step("จ่าย PI ใหม่ (test mode) → หน้า confirmed และ order 1 รายการยอดใหม่", async () => {
      const total = await cartTotal(request, c)
      await authorizePromptPay(context, request, renewed)
      await expect(page).toHaveURL(/\/order\/[^/]+\/confirmed/, { timeout: 60_000 })
      const orders = await storeOrders(request, c)
      expect(orders).toHaveLength(1)
      expect(orders[0].total).toBe(total)
    })
  })
}

test("(b) ใส่โค้ดแล้วลบโค้ดติดกัน → QR เดียวของยอดล่าสุด, PI ก่อนหน้า canceled, ไม่ confirm secret เก่า", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  test.skip(!HAS_STRIPE_UI, NEED_UI)
  test.setTimeout(240_000)
  const confirms: string[] = []
  page.on("request", (r) => {
    const id = r.url().match(/api\.stripe\.com\/v1\/payment_intents\/(pi_[^/]+)\/confirm/)?.[1]
    if (id && r.method() === "POST") confirms.push(id)
  })
  const c = await atReview(page, context, request, baseURL!, PROMPTPAY_PROVIDER)
  const first = await sessionIntentId(request, pk, c.customer, c.cartId, PROMPTPAY_PROVIDER)

  await applyCode(page)
  const second = await expectRenewedQr(page, request, c, first)
  await removeCode(page)
  const third = await expectRenewedQr(page, request, c, second)

  expect((await retrievePaymentIntent(request, first)).status).toBe("canceled")
  const { sessions } = await cartPaymentState(request, pk, c.customer, c.cartId)
  expect(sessions.map((s) => s.data?.id)).toEqual([third])
  await expect(page.getByTestId("promptpay-qr")).toHaveCount(1)
  // confirm ทีละ PI ตามลำดับที่เป็นตัวล่าสุด — ไม่มี confirm กับ secret ที่ไม่อยู่ใน props แล้ว
  expect(confirms).toEqual([first, second, third])
})

test("(c) จ่าย QR เดิมแล้วก่อนใส่โค้ด → 409 ข้อความกฎข้อ 30d, ไม่สร้าง session ใหม่, ภายใน 30 วินาทีได้ order ยอดเดิม", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  test.skip(!HAS_STRIPE_UI, NEED_UI)
  test.setTimeout(240_000)
  const c = await atReview(page, context, request, baseURL!, PROMPTPAY_PROVIDER)
  const intentId = await sessionIntentId(request, pk, c.customer, c.cartId, PROMPTPAY_PROVIDER)
  const total = await cartTotal(request, c)
  // poll/placeOrder ของหน้า (ระบุ cart ด้วย id อย่างเดียว) ไม่ให้พาไปหน้า confirmed ก่อนตรวจข้อความ — webhook ยัง complete cart เอง
  await page.route("**/*", (route: Route) =>
    isServerAction(route.request(), (body) => isCartIdActionBody(body, c.cartId)) ? route.abort() : route.fallback()
  )
  await authorizePromptPay(context, request, intentId)
  await applyCode(page)
  const error = page.getByTestId("promotion-error")
  await expect(error).toHaveText(CART_EDIT_PAID_MESSAGE)
  await expect(error).toHaveText(THAI)
  await expect(page.getByTestId("promptpay-amount-changed")).toHaveCount(0)

  await expect.poll(async () => (await storeOrders(request, c)).length, { timeout: 30_000 }).toBe(1)
  const [order] = await storeOrders(request, c)
  expect(order.total).toBe(total)
  // `POST /store/carts/:id` และ `POST .../payment-sessions` ยิงจาก server action ฝั่ง Next (browser ไม่เห็น) — ยืนยันจาก cart:
  // ข้อความ 30d มาจาก code PAYMENT_ALREADY_COMPLETED และมี session เดียวของ PI เดิม (ไม่ถูกลบ ไม่มี session ใหม่)
  const { sessions } = await cartPaymentState(request, pk, c.customer, c.cartId)
  expect(sessions.map((s) => s.data?.id)).toEqual([intentId])
})

test("(d) โค้ดที่ใช้ไม่ได้ (ยอดเท่าเดิม) → QR เดิม (PI เดิม) แสดงต่อ ไม่มี promptpay-amount-changed", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  test.skip(!HAS_STRIPE_UI, NEED_UI)
  test.setTimeout(180_000)
  const c = await atReview(page, context, request, baseURL!, PROMPTPAY_PROVIDER)
  const intentId = await sessionIntentId(request, pk, c.customer, c.cartId, PROMPTPAY_PROVIDER)
  const image = await page.getByTestId("promptpay-qr").getAttribute("src")

  await applyCode(page, `PAY27NOPE${Date.now()}`)
  await expect(page.getByTestId("promotion-error")).toBeVisible()
  await expect(page.getByTestId("promptpay-qr")).toHaveAttribute("src", image!)
  await expect(page.getByTestId("promptpay-amount-changed")).toHaveCount(0)
  await expect(page).toHaveURL(STEP_REVIEW)
  expect((await retrievePaymentIntent(request, intentId)).status).toBe("requires_action")
  expect(await sessionIntentId(request, pk, c.customer, c.cartId, PROMPTPAY_PROVIDER)).toBe(intentId)
})

test("(e) หลัง QR ใหม่ กดแก้วิธีชำระ เลือกบัตร 4242 → ได้ order และ PI พร้อมเพย์ล่าสุด canceled", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  test.skip(!HAS_STRIPE_UI, NEED_UI)
  test.setTimeout(240_000)
  const c = await atReview(page, context, request, baseURL!, PROMPTPAY_PROVIDER)
  const first = await sessionIntentId(request, pk, c.customer, c.cartId, PROMPTPAY_PROVIDER)
  await applyCode(page)
  const renewed = await expectRenewedQr(page, request, c, first)

  await page.getByTestId("edit-payment-button").click()
  await expect(page).toHaveURL(STEP_PAYMENT, { timeout: 10_000 })
  await choosePayment(page, CARD_PROVIDER)
  await page.getByTestId("submit-order-button").click()
  await expect(page).toHaveURL(/\/order\/[^/]+\/confirmed/, { timeout: 60_000 })
  expect(await storeOrders(request, c)).toHaveLength(1)
  expect((await retrievePaymentIntent(request, renewed)).status).toBe("canceled")
})

test("(h) บัตร: ขั้น review มี session บัตร (ยังไม่ confirm) → ใส่โค้ด → notice ไม่ redirect → เลือกบัตรใหม่ 4242 → order ยอดใหม่", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  test.skip(!HAS_STRIPE_UI, NEED_UI)
  test.setTimeout(240_000)
  const c = await atReview(page, context, request, baseURL!, CARD_PROVIDER)
  await applyCode(page)

  await expectResetNotice(page)
  await reselectAndPay(page, request, c, CARD_PROVIDER)
})

// PAY-N10 (spec 06 กฎข้อ 49, AC-564–565 — test-only regression guard ของ v0.9.0): สองทางที่ลูกค้าทำบ่อยกับ Stripe test mode จริง
// (i) QR แรก (ยอดไม่เปลี่ยน — guard PAY-N6) → เปลี่ยนเป็นบัตร (กฎ 44); (j) QR แสดงอยู่ → แก้จำนวนที่ /cart (hook PAY-N7a) → พร้อมเพย์ใหม่ (กฎ 45)
test.describe("PAY-N10 เปลี่ยนวิธีชำระ/แก้จำนวนระหว่างแสดง QR พร้อมเพย์", () => {
  test.use({ evidenceTarget: { feature: "r72", taskId: "PAY-N10" } })

  test("(i) QR แรก (ยอดไม่เปลี่ยน) กดแก้วิธีชำระ เลือกบัตร 4242 → order 1 รายการ และ PI พร้อมเพย์เดิม canceled", async ({
    page,
    context,
    request,
    baseURL,
    step,
  }) => {
    test.skip(!HAS_STRIPE_UI, NEED_UI)
    test.setTimeout(240_000)
    const c = await atReview(page, context, request, baseURL!, PROMPTPAY_PROVIDER)
    const first = await sessionIntentId(request, pk, c.customer, c.cartId, PROMPTPAY_PROVIDER)
    const total = await cartTotal(request, c)
    // self-check: เส้นทาง QR แรก ไม่ใช่ (e) ที่ผ่าน QR ใหม่จากยอดเปลี่ยน
    await expect(page.getByTestId("promptpay-amount-changed")).toHaveCount(0)

    await step("กดแก้วิธีชำระ → ขั้น payment → บัตร 4242 → ยืนยันคำสั่งซื้อ → หน้า confirmed", async () => {
      await page.getByTestId("edit-payment-button").click()
      await expect(page).toHaveURL(STEP_PAYMENT, { timeout: 10_000 })
      await expect(page.getByTestId("promptpay-amount-changed")).toHaveCount(0)
      await choosePayment(page, CARD_PROVIDER)
      await page.getByTestId("submit-order-button").click()
      await expect(page).toHaveURL(/\/order\/[^/]+\/confirmed/, { timeout: 60_000 })
    })

    await step("order 1 รายการยอดเดิม และ PI พร้อมเพย์เดิม canceled ไม่มี charge", async () => {
      const orders = await storeOrders(request, c)
      expect(orders).toHaveLength(1)
      expect(orders[0].total).toBe(total)
      const intent = (await retrievePaymentIntent(request, first)) as unknown as { status: string; latest_charge: unknown }
      expect(intent.status).toBe("canceled")
      expect(intent.latest_charge ?? null).toBeNull()
    })
  })

  test("(j) QR แสดงอยู่ → แก้จำนวนที่ /cart → PI เดิม canceled → ชำระพร้อมเพย์ใหม่ยอดใหม่ได้ order 1 รายการ", async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    test.skip(!HAS_STRIPE_UI, NEED_UI)
    test.setTimeout(300_000)
    const c = await atReview(page, context, request, baseURL!, PROMPTPAY_PROVIDER)
    const first = await sessionIntentId(request, pk, c.customer, c.cartId, PROMPTPAY_PROVIDER)
    const before = await cartTotal(request, c)

    await step("กลับตะกร้าด้วย back-to-cart-link → แก้จำนวนเป็น 2 → PI เดิม canceled และ session ของ PI เดิมหายจาก cart", async () => {
      await page.getByTestId("back-to-cart-link").click()
      await expect(page).toHaveURL(new RegExp(`/${CC}/cart(\\?|$)`), { timeout: 10_000 })
      const row = page.getByTestId("product-row")
      await expect(row).toHaveCount(1)
      // body ของ `updateLineItem({ lineId, quantity: 2 })` — หน้า /cart ยิง action อื่นเองได้ จึงเลือกจาก argument
      const updated = waitForServerAction(page, (body) => body.includes('"quantity":2'))
      await chooseOption(row.getByTestId("product-select-button"), "2")
      await updated
      await expect
        .poll(async () => (await retrievePaymentIntent(request, first)).status, { timeout: 15_000, intervals: [500] })
        .toBe("canceled")
      const { sessions } = await cartPaymentState(request, pk, c.customer, c.cartId)
      expect(sessions.map((s) => s.data?.id)).not.toContain(first)
      expect(await cartTotal(request, c)).toBeGreaterThan(before)
      await evidence("01-cart-quantity-2-after-qr")
    })

    let renewed = ""
    let total = 0
    await step("ไปชำระเงิน → เลือกพร้อมเพย์ใหม่ → QR ของ PI ใหม่ยอดใหม่ (× 100) requires_action", async () => {
      await page.getByTestId("checkout-button").click()
      await expect(page).toHaveURL(/[?&]step=(payment|delivery)(&|$)/, { timeout: 15_000 })
      // กฎ 49 AC-565: ถ้า refresh ของ cart ล้าง shipping แล้วพาไปขั้น delivery ให้เลือก Standard เดิมต่อ (บันทึกขั้นที่เจอใน report)
      const landed = new URL(page.url()).searchParams.get("step") ?? ""
      test.info().annotations.push({ type: "PAY-N10 (j) checkout-button พาไปขั้น", description: landed })
      if (landed === "delivery") {
        const standardId = await shippingOptionId(request, context, pk, c.customer, "Standard")
        await page.locator(`[data-testid="delivery-option-radio"][data-option-id="${standardId}"]`).click()
        await page.getByTestId("submit-delivery-option-button").click()
        await expect(page).toHaveURL(STEP_PAYMENT, { timeout: 15_000 })
      }
      await choosePayment(page, PROMPTPAY_PROVIDER)
      await page.getByTestId("submit-order-button").click()
      await expect(page.getByTestId("promptpay-qr")).toBeVisible({ timeout: 30_000 })
      total = await cartTotal(request, c)
      renewed = await sessionIntentId(request, pk, c.customer, c.cartId, PROMPTPAY_PROVIDER)
      expect(renewed).not.toBe(first)
      const intent = (await retrievePaymentIntent(request, renewed)) as unknown as { status: string; amount: number }
      expect(intent.status).toBe("requires_action")
      expect(intent.amount).toBe(Math.round(total * 100))
      await evidence("02-promptpay-qr-new-total")
    })

    await step("จ่าย PI ใหม่ (test mode) → หน้า confirmed และ order 1 รายการยอดใหม่", async () => {
      await authorizePromptPay(context, request, renewed)
      await expect(page).toHaveURL(/\/order\/[^/]+\/confirmed/, { timeout: 60_000 })
      const orders = await storeOrders(request, c)
      expect(orders).toHaveLength(1)
      expect(orders[0].total).toBe(total)
    })
  })
})
