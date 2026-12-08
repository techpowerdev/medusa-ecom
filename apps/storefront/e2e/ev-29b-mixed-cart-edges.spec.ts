import { APIRequestContext, APIResponse, BrowserContext, Page } from "@playwright/test"

import { SHIPPING_PENDING_TEXT } from "../src/lib/util/shipping-pending"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { Json, call, waitDelivered } from "./support/evoucher"
import { STOREFRONT_COUNTRY as CC } from "./support/medusa"
import {
  DIGITAL_TYPE_CODE,
  MANUAL_PROVIDER,
  MixedCartCtx,
  SHIRT_HANDLE,
  STANDARD_TYPE_CODE,
  addFromPdp,
  addShirtAndVoucher,
  adminOrder,
  captureAndWait,
  cartShippingOptions,
  chooseDelivery,
  confirmedOrderId,
  dataValue,
  fillShippingAddress,
  lineSum,
  payAndSubmit,
  productRows,
  setupMixedCart,
  storeCart,
} from "./support/mixed-cart"
import { cartIdOf } from "./support/stripe"

// EV-29b (spec 02 กฎข้อ 45 + กฎข้อ 24d, AC-309 (2)): ตะกร้าผสม (เสื้อ + e-voucher) กรณีขอบ — prod build, manual payment, 1280×720 (ไม่ใช้ Stripe)
// E2 (D2) method Digital ค้างบน cart ผสม → ค่าส่ง "คำนวณในขั้นถัดไป" · E3/E4 ลบ line หลังเลือก Standard · E5 เพิ่ม voucher หลังเลือก Standard ·
// complete ผ่าน API โดยไม่มี Standard → 400 · C1 order ผสมที่ voucher delivered: ยกเลิก 400 / คืนเงินบางส่วน 200
// ห้าม waitForLoadState("networkidle"); ข้อความ expect/ชื่อ step ไม่มี body/อีเมล/รหัส voucher (spec 07 กฎข้อ 30d4)
test.use({ evidenceTarget: { feature: "r59", taskId: "EV-29b" }, viewport: { width: 1280, height: 720 } })

const STANDARD_PRICE = 10

/** สถานะของ response ตรงที่คาด — body ใส่ในข้อความเฉพาะเมื่อไม่ตรง (กฎข้อ 30d4) */
async function expectStatus(res: APIResponse, expected: number, what: string) {
  const status = res.status()
  expect(status, status === expected ? what : `${what}: ${await res.text()}`).toBe(expected)
}

/** id ของ option Standard / Digital ของ cart จาก `GET /store/shipping-options` */
async function optionIds(request: APIRequestContext, ctx: MixedCartCtx, cartId: string) {
  const options = await cartShippingOptions(request, ctx, cartId)
  const standard = options.find((o) => o.code === STANDARD_TYPE_CODE)
  const digital = options.find((o) => o.code === DIGITAL_TYPE_CODE)
  expect(standard, "มี option standard").toBeTruthy()
  expect(digital, "มี option digital").toBeTruthy()
  return { standardId: standard!.id, digitalId: digital!.id }
}

/** `/th/cart` → checkout-button → กรอกที่อยู่จัดส่ง → step=delivery */
async function toDelivery(page: Page, ctx: MixedCartCtx) {
  await page.goto(`/${CC}/cart`)
  await page.getByTestId("checkout-button").click()
  await expect(page).toHaveURL(/[?&]step=address(&|$)/)
  await fillShippingAddress(page, ctx.customer)
  await expect(page).toHaveURL(/[?&]step=delivery(&|$)/, { timeout: 30_000 })
}

/** เสื้อ + voucher จาก PDP → ที่อยู่ → เลือก Standard → step=payment */
async function mixedToPayment(page: Page, context: BrowserContext, request: APIRequestContext, ctx: MixedCartCtx) {
  await addShirtAndVoucher(page, ctx)
  await toDelivery(page, ctx)
  const cartId = await cartIdOf(context)
  const { standardId } = await optionIds(request, ctx, cartId)
  await chooseDelivery(page, standardId)
  return { cartId, standardId }
}

/** complete ผ่าน Store API ด้วย manual session (token ลูกค้า) — คืน response */
async function completeViaApi(request: APIRequestContext, ctx: MixedCartCtx, cartId: string) {
  const { payment_collection } = await call(request, ctx.store, "/store/payment-collections", { cart_id: cartId })
  await call(request, ctx.store, `/store/payment-collections/${payment_collection.id}/payment-sessions`, {
    provider_id: MANUAL_PROVIDER,
  })
  return request.post(`${BACKEND_URL}/store/carts/${cartId}/complete`, { headers: ctx.store })
}

/** complete ล้มด้วยเหตุ shipping ของ Medusa (`completeCartWorkflow` validate shipping) และลูกค้าไม่มี order */
async function expectCompleteRejected(request: APIRequestContext, ctx: MixedCartCtx, cartId: string, what: string) {
  const res = await completeViaApi(request, ctx, cartId)
  await expectStatus(res, 400, `${what}: complete → 400`)
  const body = await res.json()
  expect(body.message, `${what}: error ของ shipping`).toMatch(/shipping/i)
  const { orders } = await call(request, ctx.store, "/store/orders?fields=id")
  expect(orders, `${what}: ลูกค้าไม่มี order`).toHaveLength(0)
}

/** แถวค่าจัดส่งในหน้า = รอคำนวณ (กฎข้อ 45) */
async function expectShippingPending(page: Page, what: string) {
  const shipping = page.getByTestId("cart-totals").getByTestId("cart-shipping")
  await expect(shipping, `${what}: data-pending`).toHaveAttribute("data-pending", "true")
  await expect(shipping, `${what}: ข้อความ`).toHaveText(SHIPPING_PENDING_TEXT)
}

/** ลบ line ของ /th/cart ตาม data-requires-shipping แล้วรอเหลือ 1 แถว */
async function deleteRow(page: Page, requiresShipping: boolean) {
  await page.goto(`/${CC}/cart`)
  await expect(page.getByTestId("product-row")).toHaveCount(2)
  await productRows(page, requiresShipping).getByTestId("product-delete-button").click()
  await expect(page.getByTestId("product-row")).toHaveCount(1, { timeout: 30_000 })
  await expect(productRows(page, !requiresShipping)).toHaveCount(1)
}

const methodOptionIds = (cart: Json): string[] => (cart.shipping_methods ?? []).map((m: Json) => m.shipping_option_id)

test.describe("AC-309 ตะกร้าผสม กรณีขอบ (manual @1280)", () => {
  test("E2 (D2) method Digital ค้างบน cart ผสม → ค่าส่งรอคำนวณที่ /th/cart และ checkout, complete ไม่มี Standard → 400", async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    test.setTimeout(240_000)
    const ctx = await setupMixedCart(request, context, baseURL!)
    let cartId = ""
    let digitalId = ""

    await step("เสื้อ + voucher → กรอกที่อยู่ → step=delivery", async () => {
      await addShirtAndVoucher(page, ctx)
      await toDelivery(page, ctx)
      cartId = await cartIdOf(context)
      ;({ digitalId } = await optionIds(request, ctx, cartId))
    })

    await step("API: complete cart ผสมที่ไม่มี shipping method → 400 ไม่มี order", async () => {
      expect(methodOptionIds(await storeCart(request, ctx, cartId)), "ยังไม่มี method").toEqual([])
      await expectCompleteRejected(request, ctx, cartId, "ไม่มี method")
    })

    await step("API: POST /store/carts/:id/shipping-methods ด้วย option Digital (token ลูกค้า)", async () => {
      await call(request, ctx.store, `/store/carts/${cartId}/shipping-methods`, { option_id: digitalId })
      expect(methodOptionIds(await storeCart(request, ctx, cartId)), "method เดียวคือ Digital").toEqual([digitalId])
    })

    await step("/th/cart: cart-shipping data-pending=true \"คำนวณในขั้นถัดไป\" (ไม่ใช่ ฿0)", async () => {
      await page.goto(`/${CC}/cart`)
      await expect(page.getByTestId("product-row")).toHaveCount(2)
      await expectShippingPending(page, "/th/cart")
      await evidence("01-cart-digital-method-pending")
    })

    await step("/th/checkout พาไป step=delivery และ summary ค่าส่งรอคำนวณ", async () => {
      await page.goto(`/${CC}/checkout`)
      await expect(page).toHaveURL(/[?&]step=delivery(&|$)/, { timeout: 30_000 })
      await expectShippingPending(page, "checkout")
      await evidence("02-checkout-digital-method-pending")
    })

    await step("API: complete cart ผสมที่มีแต่ Digital → 400 ไม่มี order", async () => {
      await expectCompleteRejected(request, ctx, cartId, "มีแต่ Digital")
    })
  })

  test("E3 เลือก Standard แล้วลบเสื้อ → ไม่มี shipping method, ยอดรวม = ราคา voucher", async ({
    page,
    context,
    request,
    baseURL,
    step,
  }) => {
    test.setTimeout(240_000)
    const ctx = await setupMixedCart(request, context, baseURL!)
    let cartId = ""

    await step("เสื้อ + voucher → เลือก Standard → step=payment", async () => {
      ;({ cartId } = await mixedToPayment(page, context, request, ctx))
    })

    await step("/th/cart ลบแถว data-requires-shipping=true", async () => {
      await deleteRow(page, true)
    })

    await step("cart ไม่มี shipping method และ cart-total = ราคา voucher", async () => {
      const cart = await storeCart(request, ctx, cartId)
      expect(methodOptionIds(cart), "ไม่มี method").toEqual([])
      const voucherPrice = lineSum(cart.items)
      expect(cart.items.every((i: Json) => i.requires_shipping === false), "เหลือแต่ voucher").toBe(true)
      await expect(page.getByTestId("cart-total")).toHaveAttribute("data-value", String(voucherPrice))
      expect(cart.total, "total ของ API").toBe(voucherPrice)
    })
  })

  test("E4 เลือก Standard แล้วลบ voucher → Standard คงอยู่, ยอดรวม = ราคาเสื้อ + 10", async ({
    page,
    context,
    request,
    baseURL,
    step,
  }) => {
    test.setTimeout(240_000)
    const ctx = await setupMixedCart(request, context, baseURL!)
    let cartId = ""
    let standardId = ""

    await step("เสื้อ + voucher → เลือก Standard → step=payment", async () => {
      ;({ cartId, standardId } = await mixedToPayment(page, context, request, ctx))
    })

    await step("/th/cart ลบแถว data-requires-shipping=false", async () => {
      await deleteRow(page, false)
    })

    await step("Standard คงอยู่ และ cart-total = ราคาเสื้อ + 10", async () => {
      const cart = await storeCart(request, ctx, cartId)
      expect(methodOptionIds(cart), "method = Standard").toEqual([standardId])
      const expected = lineSum(cart.items) + STANDARD_PRICE
      await expect(page.getByTestId("cart-total")).toHaveAttribute("data-value", String(expected))
      await expect(page.getByTestId("cart-shipping")).toHaveAttribute("data-value", String(STANDARD_PRICE))
      await expect(page.getByTestId("cart-shipping")).not.toHaveAttribute("data-pending")
    })
  })

  test("E5 เสื้อ + Standard แล้วเพิ่ม voucher → Standard คงอยู่, ยอดรวม = Σ line + 10", async ({
    page,
    context,
    request,
    baseURL,
    step,
  }) => {
    test.setTimeout(240_000)
    const ctx = await setupMixedCart(request, context, baseURL!)
    let cartId = ""
    let standardId = ""

    await step("เสื้อจาก PDP → ที่อยู่ → เลือก Standard → step=payment", async () => {
      await addFromPdp(page, ctx, SHIRT_HANDLE)
      await toDelivery(page, ctx)
      cartId = await cartIdOf(context)
      ;({ standardId } = await optionIds(request, ctx, cartId))
      await chooseDelivery(page, standardId)
    })

    await step("เพิ่ม voucher จาก PDP → /th/cart 2 แถว", async () => {
      await addFromPdp(page, ctx, ctx.voucher.handle)
      await page.goto(`/${CC}/cart`)
      await expect(productRows(page, true)).toHaveCount(1)
      await expect(productRows(page, false)).toHaveCount(1)
    })

    await step("Standard คงอยู่ และ cart-total = Σ line + 10", async () => {
      const cart = await storeCart(request, ctx, cartId)
      expect(methodOptionIds(cart), "method = Standard").toEqual([standardId])
      const expected = lineSum(cart.items) + STANDARD_PRICE
      await expect(page.getByTestId("cart-total")).toHaveAttribute("data-value", String(expected))
      await expect(page.getByTestId("cart-shipping")).toHaveAttribute("data-value", String(STANDARD_PRICE))
      await expect(page.getByTestId("cart-shipping")).not.toHaveAttribute("data-pending")
    })
  })

  test("C1 order ผสมที่ voucher delivered: admin ยกเลิก → 400, คืนเงินบางส่วน → 200 และ code ยัง delivered", async ({
    page,
    context,
    request,
    baseURL,
    step,
  }) => {
    test.setTimeout(300_000)
    const ctx = await setupMixedCart(request, context, baseURL!)
    let orderId = ""

    await step("เสื้อ + voucher จ่าย manual → หน้า confirmed", async () => {
      await mixedToPayment(page, context, request, ctx)
      await payAndSubmit(page, context, request, ctx, "manual")
      orderId = await confirmedOrderId(page)
    })

    await step("admin capture → code delivered, fulfillment digital_digital มี shipped_at", async () => {
      await captureAndWait(request, ctx.admin, orderId, "manual")
      await waitDelivered(request, ctx.admin, orderId, 1)
      await expect
        .poll(
          async () =>
            ((await adminOrder(request, ctx.admin, orderId)).fulfillments ?? []).filter(
              (f: Json) => f.provider_id === "digital_digital" && !f.canceled_at && !!f.shipped_at
            ).length,
          { message: "fulfillment digital_digital ที่ส่งแล้ว", timeout: 30_000 }
        )
        .toBe(1)
    })

    await step("POST /admin/orders/:id/cancel → 400", async () => {
      const res = await request.post(`${BACKEND_URL}/admin/orders/${orderId}/cancel`, { headers: ctx.admin })
      await expectStatus(res, 400, "ยกเลิก order ที่ส่ง voucher แล้ว")
    })

    await step("POST /admin/payments/:id/refund จำนวน < ยอด → 200 และ code ยัง delivered", async () => {
      const order = await adminOrder(request, ctx.admin, orderId)
      const payment = order.payment_collections[0].payments[0]
      const amount = STANDARD_PRICE
      expect(amount, "คืนบางส่วน").toBeLessThan(order.total)
      const res = await request.post(`${BACKEND_URL}/admin/payments/${payment.id}/refund`, {
        headers: ctx.admin,
        data: { amount },
      })
      await expectStatus(res, 200, "คืนเงินบางส่วน")
      const { codes } = await call(request, ctx.admin, `/admin/evoucher/orders/${orderId}/codes`)
      expect(codes.map((c: Json) => c.status), "สถานะ code หลังคืนเงิน").toEqual(["delivered"])
      const after = await adminOrder(request, ctx.admin, orderId)
      expect(after.status, "order ไม่ถูกยกเลิก").not.toBe("canceled")
    })
  })
})
