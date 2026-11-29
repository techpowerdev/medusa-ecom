import { APIRequestContext, BrowserContext, Page } from "@playwright/test"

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
  signInAs,
} from "./support/medusa"
import { isServerAction } from "./support/server-action"
import { CARD_PROVIDER, continueToReview, fillCard } from "./support/stripe"
import { THAI } from "./support/thai-text"

// PAY-27 (spec 06 กฎข้อ 29, AC-39 e2e — owner Q-R51-6 = ค): ยอด cart เปลี่ยนระหว่างขั้น review (ใส่/ลบโค้ด) → Medusa ลบ session
// 27a (กฎข้อ 29a/e/i): ไม่ redirect ฝั่ง server, session ที่หายได้ notice `review-payment-reset-notice` + ลิงก์เลือกวิธีใหม่ — (f)(g)
// (h) บัตร Stripe อยู่ใน PR ของ 27b (ขนาด diff ของ 27a — ตามที่ session หลักสั่ง)
test.use({ evidenceTarget: { feature: "r51", taskId: "PAY-27" } })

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

/** ลูกค้าใหม่ + cart พร้อมจ่าย → เลือก `provider` ที่ขั้น payment (บัตร: กรอก 4242) แล้วไปขั้น review */
async function atReview(page: Page, context: BrowserContext, request: APIRequestContext, baseURL: string, provider: string): Promise<Ctx> {
  const customer = await createCustomer(request, pk)
  const store = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  await signInAs(context, baseURL, customer)
  const cartId = await cartReadyForPayment(request, pk, customer)
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
  await page.goto(`/${CC}/checkout?step=payment`)
  await choosePayment(page, provider)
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
