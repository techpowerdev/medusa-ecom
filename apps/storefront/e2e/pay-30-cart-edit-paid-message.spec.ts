import fs from "node:fs"
import path from "node:path"

import { Route } from "@playwright/test"

import { CART_EDIT_PAID_MESSAGE } from "../src/lib/util/checkout-error"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, ok, publishableKey, signInAs } from "./support/medusa"
import { chooseOption } from "./support/select"
import { isPlaceOrderBody, isServerAction } from "./support/server-action"
import {
  CARD_PROVIDER,
  HAS_STRIPE_UI,
  cartIdOf,
  cartPaymentState,
  checkoutToPayment,
  continueToReview,
  fillCard,
  retrievePaymentIntent,
  sessionIntentId,
} from "./support/stripe"
import { THAI } from "./support/thai-text"

// PAY-30 (spec 06 กฎข้อ 32, AC-232 e2e — ต่อจาก AC-40 ของ PAY-28): จ่ายบัตร 4242 ขั้น review โดย abort placeOrder ของ storefront
// → หน้า /th/cart ที่เปิดไว้ในแท็บที่สองก่อนจ่าย เลือกจำนวนใหม่ → `POST /store/carts/:id/line-items/:id` ได้ 409 PAYMENT_ALREADY_COMPLETED
// → `product-error-message` = CART_EDIT_PAID_MESSAGE (ไม่ใช่ UPDATE_QUANTITY_FAILED) และ webhook complete cart เป็น order ยอดเดิม 1 รายการ
test.use({ evidenceTarget: { feature: "r56", taskId: "PAY-30" } })

let pk: string

// fallback ของ changeLineQuantity จาก code จริง — `item/index.tsx` เป็น client component (import ใน Playwright ไม่ได้) จึงอ่านค่าจาก source
const UPDATE_QUANTITY_FAILED = fs
  .readFileSync(path.join(__dirname, "../src/modules/cart/components/item/index.tsx"), "utf8")
  .match(/export const UPDATE_QUANTITY_FAILED = "([^"]+)"/)![1]

/** body ของ `updateLineItem({ lineId, quantity })` — หน้า /cart ยิง action อื่นเองได้ จึงเลือกจาก argument */
const isUpdateBody = (quantity: number) => (body: string) => {
  try {
    const [arg] = JSON.parse(body)
    return typeof arg?.lineId === "string" && arg?.quantity === quantity
  } catch {
    return false
  }
}

test.beforeAll(async ({ request }) => {
  test.skip(!HAS_STRIPE_UI, "ต้องตั้ง STRIPE_API_KEY (sk_test_) + NEXT_PUBLIC_STRIPE_KEY (pk_test_) ของบัญชี Stripe เดียวกัน")
  pk = await publishableKey(request, await adminHeaders(request))
})

test("AC-232: จ่ายบัตรแล้วรอ webhook → แท็บตะกร้าแก้จำนวนได้ข้อความไทย 30d, ได้ order ยอดเดิม 1 รายการ", async ({
  page,
  context,
  request,
  baseURL,
  step,
}, testInfo) => {
  test.setTimeout(240_000)
  const customer = await createCustomer(request, pk)
  const store = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  await signInAs(context, baseURL!, customer)

  let cartId = ""
  let intentId = ""
  let total = 0
  await step("ขั้น review ด้วยบัตร 4242", async () => {
    await checkoutToPayment(page, context, request, pk, customer, CC, "t-shirt")
    cartId = await cartIdOf(context)
    await page.getByTestId(`payment-option-${CARD_PROVIDER}`).click()
    intentId = await sessionIntentId(request, pk, customer, cartId, CARD_PROVIDER)
    await fillCard(page, "4242424242424242")
    await continueToReview(page)
    total = (await ok(await request.get(`${BACKEND_URL}/store/carts/${cartId}?fields=id,total`, { headers: store }), "cart")).cart.total
  })

  const cartTab = await context.newPage()
  await step("เปิดหน้า /th/cart ในแท็บที่สองก่อนจ่าย", async () => {
    await cartTab.goto(`/${CC}/cart`)
    await expect(cartTab.getByTestId("product-select-button")).toBeVisible()
  })

  // placeOrder(cartId, undefined, cc) หลัง PI succeeded — abort ที่ browser ให้ webhook เป็นทางเดียวที่ complete cart
  // PAY-38b1: ไม่จับ checkCartInventory(cartId) ก่อนตัดเงิน (body `[cartId]`)
  let placeOrderBlocked!: () => void
  const blocked = new Promise<void>((resolve) => (placeOrderBlocked = resolve))
  await page.route("**/*", (route: Route) => {
    if (isServerAction(route.request(), (body) => isPlaceOrderBody(body, cartId))) {
      placeOrderBlocked()
      return route.abort()
    }
    return route.fallback()
  })

  await step("ยืนยันคำสั่งซื้อ → Stripe ตัดเงิน (PI succeeded) แต่ placeOrder ถูก block", async () => {
    await page.getByTestId("submit-order-button").click()
    await blocked
    expect((await retrievePaymentIntent(request, intentId)).status).toBe("succeeded")
  })

  await step("แท็บตะกร้าเลือกจำนวน 2 ระหว่างรอ webhook → product-error-message ข้อความไทยของกฎข้อ 30d", async () => {
    const updated = cartTab.waitForResponse((res) => isServerAction(res.request(), isUpdateBody(2)))
    await chooseOption(cartTab.getByTestId("product-select-button"), "2", { waitValue: false })
    expect((await updated).status(), "server action ของ updateLineItem").toBe(200)
    const error = cartTab.getByTestId("product-error-message")
    await expect(error).toHaveText(CART_EDIT_PAID_MESSAGE)
    await expect(error).toHaveText(THAI)
    await expect(error).not.toHaveText(UPDATE_QUANTITY_FAILED)
    await testInfo.attach("product-error-paid", { body: await cartTab.screenshot(), contentType: "image/png" })
  })

  await step("ภายใน 30 วินาที webhook complete cart: order 1 รายการยอดเดิม จำนวนเดิม", async () => {
    await expect
      .poll(async () => (await cartPaymentState(request, pk, customer, cartId)).completed_at, { timeout: 30_000 })
      .not.toBeNull()
    const { orders } = await ok(
      await request.get(`${BACKEND_URL}/store/orders?fields=id,total,payment_status,*items`, { headers: store }),
      "store orders"
    )
    expect(orders).toHaveLength(1)
    expect(orders[0].total).toBe(total)
    expect(orders[0].payment_status).toBe("captured")
    expect(orders[0].items.map((item: { quantity: number }) => item.quantity)).toEqual([1])
  })
})
