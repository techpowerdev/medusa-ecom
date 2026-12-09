import { APIRequestContext, BrowserContext, Locator, Page } from "@playwright/test"

import { expect } from "./fixtures"
import { Json, Voucher, call, createVoucher } from "./evoucher"
import {
  STOREFRONT_COUNTRY as CC,
  Customer,
  Headers,
  adminHeaders,
  createCustomer,
  publishableKey,
  signInAs,
} from "./medusa"
import { addToCartFromPdp } from "./server-action"
import { CARD_PROVIDER, PROMPTPAY_PROVIDER, cartIdOf, continueToReview, fillCard, sessionIntentId } from "./stripe"

// EV-29a/EV-29b (spec 02 กฎข้อ 44–45, AC-308/309): ตะกร้าผสม (สินค้าจัดส่ง + e-voucher) — ย้ายจาก support ของ qa (รอบ 59)
// ข้อความ expect/ชื่อ step ห้ามมี body/อีเมล/รหัส voucher (spec 07 กฎข้อ 30d4) — `call` ใส่ body เฉพาะเมื่อ status ไม่ตรง

export const MANUAL_PROVIDER = "pp_system_default"
/** type.code ของ shipping option ใน seed (spec 02 กฎข้อ 8) */
export const STANDARD_TYPE_CODE = "standard"
export const DIGITAL_TYPE_CODE = "digital-delivery"
/** handle ของสินค้าที่ต้องจัดส่งใน seed */
export const SHIRT_HANDLE = "t-shirt"

export type MixedCartCtx = {
  admin: Headers
  pk: string
  customer: Customer
  /** header ของ store API ด้วย token ของลูกค้า (เจ้าของ cart — CORE-6/CORE-12) */
  store: Headers
  voucher: Voucher
}

/** admin + ลูกค้าที่ login ใน browser แล้ว + voucher ที่มี pool และ `codes` code พร้อม */
export async function setupMixedCart(
  request: APIRequestContext,
  context: BrowserContext,
  baseURL: string,
  codes = 2
): Promise<MixedCartCtx> {
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL, customer)
  const voucher = await createVoucher(request, admin, codes)
  const store = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  return { admin, pk, customer, store, voucher }
}

/** เพิ่มสินค้าจาก PDP (server action ของจริง) */
export async function addFromPdp(page: Page, ctx: MixedCartCtx, handle: string) {
  await page.goto(`/${CC}/products/${handle}`)
  await addToCartFromPdp(page, { request: page.request, pk: ctx.pk, customer: ctx.customer })
}

/** เสื้อ + voucher ลงตะกร้าจาก PDP แล้วเปิด `/th/cart` (ลำดับ: voucher ก่อน แบบ qa) */
export async function addShirtAndVoucher(page: Page, ctx: MixedCartCtx) {
  await addFromPdp(page, ctx, ctx.voucher.handle)
  await addFromPdp(page, ctx, SHIRT_HANDLE)
  await page.goto(`/${CC}/cart`)
}

/** `product-row` ตาม `data-requires-shipping` (กฎข้อ 44) */
export const productRows = (page: Page, requiresShipping: boolean): Locator =>
  page.locator(`[data-testid="product-row"][data-requires-shipping="${requiresShipping}"]`)

/** กรอกฟอร์มที่อยู่จัดส่ง (ขั้น address) แล้วกดบันทึก — อีเมลเติมจากลูกค้าที่ login (ไม่ fill อีเมล: ชื่อ step ลง report) */
export async function fillShippingAddress(page: Page, customer: Customer) {
  await expect(page.getByTestId("shipping-first-name-input")).toBeVisible()
  await page.getByTestId("shipping-first-name-input").fill("Somchai")
  await page.getByTestId("shipping-last-name-input").fill("Jaidee")
  await page.getByTestId("shipping-address-input").fill("1 Sukhumvit Rd")
  await page.getByTestId("shipping-address-2-input").fill("คลองเตยเหนือ")
  await page.getByTestId("shipping-postal-code-input").fill("10110")
  await page.getByTestId("shipping-city-input").fill("Bangkok")
  await page.getByTestId("shipping-province-input").fill("กรุงเทพมหานคร")
  await page.getByTestId("shipping-phone-input").fill("0812345678") // SFUI-30 (spec 09 กฎ 114b): เบอร์ของที่อยู่จัดส่งบังคับ
  await expect(page.getByTestId("shipping-email-input")).toHaveValue(customer.email)
  await page.getByTestId("submit-address-button").click()
}

export type CartShippingOption = { id: string; code: string | null; amount: number | null }

/** `GET /store/shipping-options?cart_id=` ของ Medusa (ยังไม่กรองตาม profile — CORE-32) พร้อม type.code และราคาที่คำนวณ */
export async function cartShippingOptions(
  request: APIRequestContext,
  ctx: MixedCartCtx,
  cartId: string
): Promise<CartShippingOption[]> {
  const { shipping_options } = await call(
    request,
    ctx.store,
    `/store/shipping-options?cart_id=${cartId}&fields=+type.code,+calculated_price.calculated_amount`
  )
  return shipping_options.map((o: Json) => ({
    id: o.id,
    code: o.type?.code ?? null,
    amount: o.calculated_price?.calculated_amount ?? o.amount ?? null,
  }))
}

/** id ของ `delivery-option-radio` ที่แสดงในขั้น delivery */
export async function deliveryOptionIds(page: Page): Promise<(string | null)[]> {
  const radios = page.getByTestId("delivery-options-container").getByTestId("delivery-option-radio")
  await expect(radios.first()).toBeVisible({ timeout: 30_000 })
  return radios.evaluateAll((els) => els.map((e) => e.getAttribute("data-option-id")))
}

/** เลือก option ในขั้น delivery แล้วไปขั้น payment */
export async function chooseDelivery(page: Page, optionId: string) {
  await page.locator(`[data-testid="delivery-option-radio"][data-option-id="${optionId}"]`).click()
  await page.getByTestId("submit-delivery-option-button").click()
  await expect(page).toHaveURL(/[?&]step=payment(&|$)/, { timeout: 30_000 })
}

/** cart ผ่าน store API (token ลูกค้า) */
export async function storeCart(request: APIRequestContext, ctx: MixedCartCtx, cartId: string): Promise<Json> {
  const { cart } = await call(
    request,
    ctx.store,
    `/store/carts/${cartId}?fields=id,total,item_total,shipping_total,*items,*shipping_methods`
  )
  return cart
}

/** Σ ราคา line (unit_price × quantity) ของ cart/order */
export const lineSum = (items: Json[]): number =>
  items.reduce((sum: number, i: Json) => sum + Number(i.unit_price) * Number(i.quantity), 0)

/** ค่าดิบจาก `data-value` ของ testid (CartTotals) */
export const dataValue = async (page: Page, testId: string) =>
  Number(await page.getByTestId(testId).getAttribute("data-value"))

export type PayMethod = "manual" | "card" | "promptpay"

/**
 * ขั้น payment → review → กดสั่งซื้อ ด้วยวิธีที่เลือก (บัตร 4242 / พร้อมเพย์ test mode) — คืน id ของ PaymentIntent เมื่อเป็นพร้อมเพย์
 * พร้อมเพย์: QR แสดงแล้ว ผู้เรียก `authorizePromptPay` เอง (หน้า confirmed มาจาก webhook)
 */
export async function payAndSubmit(
  page: Page,
  context: BrowserContext,
  request: APIRequestContext,
  ctx: MixedCartCtx,
  method: PayMethod
): Promise<string | undefined> {
  const provider = { manual: MANUAL_PROVIDER, card: CARD_PROVIDER, promptpay: PROMPTPAY_PROVIDER }[method]
  const cartId = await cartIdOf(context)
  await page.getByTestId(`payment-option-${provider}`).click()
  if (method === "card") await fillCard(page, "4242424242424242")
  await continueToReview(page)
  await page.getByTestId("submit-order-button").click()
  if (method !== "promptpay") return undefined
  await expect(page.getByTestId("promptpay-qr")).toBeVisible({ timeout: 30_000 })
  return sessionIntentId(request, ctx.pk, ctx.customer, cartId, PROMPTPAY_PROVIDER)
}

/** รอหน้า confirmed แล้วคืน order id จาก URL */
export async function confirmedOrderId(page: Page): Promise<string> {
  await expect(page.getByTestId("order-complete-container")).toBeVisible({ timeout: 90_000 })
  const match = page.url().match(/\/order\/([^/?]+)\/confirmed/)
  expect(match, "URL หน้า confirmed มี order id").toBeTruthy()
  return match![1]
}

/** order ผ่าน admin API พร้อม shipping method, fulfillment และ payment */
export async function adminOrder(request: APIRequestContext, admin: Headers, orderId: string): Promise<Json> {
  const { order } = await call(
    request,
    admin,
    `/admin/orders/${orderId}?fields=id,total,shipping_total,tax_total,payment_status,fulfillment_status,*items,*shipping_methods,*fulfillments,*fulfillments.items,*payment_collections.payments`
  )
  return order
}

/** manual: admin capture (`POST /admin/payments/:id/capture`) — บัตร/พร้อมเพย์ capture โดย Stripe; ทุกวิธีรอ `payment_status = captured` */
export async function captureAndWait(request: APIRequestContext, admin: Headers, orderId: string, method: PayMethod) {
  if (method === "manual") {
    const order = await adminOrder(request, admin, orderId)
    await call(request, admin, `/admin/payments/${order.payment_collections[0].payments[0].id}/capture`, {})
  }
  await expect
    .poll(async () => (await adminOrder(request, admin, orderId)).payment_status, {
      message: "payment_status ของ order",
      timeout: 60_000,
    })
    .toBe("captured")
}

/** fulfillment ที่ยังไม่ยกเลิกของ line */
export const fulfillmentOf = (order: Json, lineId: string): Json | undefined =>
  (order.fulfillments ?? []).find(
    (f: Json) => !f.canceled_at && f.items.some((i: Json) => i.line_item_id === lineId)
  )

/** admin fulfill + ship เฉพาะ line ที่ระบุ (provider ตาม shipping method ของ order — เสื้อ = manual_manual) คืน fulfillment */
export async function fulfillAndShipLines(
  request: APIRequestContext,
  admin: Headers,
  orderId: string,
  lines: { id: string; quantity: number }[]
): Promise<Json> {
  const items = lines.map(({ id, quantity }) => ({ id, quantity }))
  await call(request, admin, `/admin/orders/${orderId}/fulfillments`, { items })
  const fulfillment = fulfillmentOf(await adminOrder(request, admin, orderId), lines[0].id)
  expect(fulfillment, "fulfillment ของ line").toBeTruthy()
  await call(request, admin, `/admin/orders/${orderId}/fulfillments/${fulfillment.id}/shipments`, { items })
  return fulfillment
}
