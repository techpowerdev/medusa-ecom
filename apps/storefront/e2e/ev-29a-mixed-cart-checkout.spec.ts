import { expect, test } from "./support/fixtures"
import { Json, waitDelivered } from "./support/evoucher"
import { STOREFRONT_COUNTRY as CC } from "./support/medusa"
import {
  DIGITAL_TYPE_CODE,
  PayMethod,
  STANDARD_TYPE_CODE,
  addShirtAndVoucher,
  adminOrder,
  captureAndWait,
  cartShippingOptions,
  chooseDelivery,
  confirmedOrderId,
  dataValue,
  deliveryOptionIds,
  fillShippingAddress,
  fulfillAndShipLines,
  fulfillmentOf,
  lineSum,
  payAndSubmit,
  productRows,
  setupMixedCart,
  storeCart,
} from "./support/mixed-cart"
import { HAS_STRIPE_UI, authorizePromptPay, cartIdOf } from "./support/stripe"

// EV-29a (spec 02 กฎข้อ 44 + กฎข้อ 24d, AC-308): ตะกร้าผสม (เสื้อ + e-voucher) ผ่าน UI จนจ่ายเงินและได้รหัส voucher
// ชุด: manual @1280×720, manual @375×812, บัตร @1280, พร้อมเพย์ @375 (บัตร/พร้อมเพย์ skip เมื่อไม่มี Stripe test key)
// ห้าม waitForLoadState("networkidle") (prod build ไม่เคยนิ่ง); ข้อความ expect/ชื่อ step ไม่มี body/อีเมล/รหัส voucher (spec 07 กฎข้อ 30d4)
test.use({ evidenceTarget: { feature: "r59", taskId: "EV-29a" } })

const DESKTOP = { width: 1280, height: 720 }
const MOBILE = { width: 375, height: 812 }
const STANDARD_PRICE = 10

const CASES: { name: string; method: PayMethod; viewport: { width: number; height: number } }[] = [
  { name: "manual @1280", method: "manual", viewport: DESKTOP },
  { name: "manual @375", method: "manual", viewport: MOBILE },
  { name: "บัตร @1280", method: "card", viewport: DESKTOP },
  { name: "พร้อมเพย์ @375", method: "promptpay", viewport: MOBILE },
]

for (const { name, method, viewport } of CASES) {
  test.describe(`AC-308 ตะกร้าผสม ${name}`, () => {
    test.use({ viewport })

    test(`เสื้อ + voucher จ่าย ${method} → order มี Standard, ได้รหัส voucher, ส่งเสื้อได้`, async ({
      page,
      context,
      request,
      baseURL,
      step,
      evidence,
    }) => {
      test.skip(
        method !== "manual" && !HAS_STRIPE_UI,
        "ต้องตั้ง STRIPE_API_KEY (sk_test_) + NEXT_PUBLIC_STRIPE_KEY (pk_test_) ของบัญชี Stripe เดียวกัน"
      )
      test.setTimeout(300_000)
      // evidence เฉพาะชุดหลัก (manual @1280) — งบ ≤ 5 รูปต่อโฟลเดอร์
      const shoot = async (shot: string) => {
        if (method === "manual" && viewport === DESKTOP) await evidence(shot)
      }
      const ctx = await setupMixedCart(request, context, baseURL!)

      await step("(1) PDP เพิ่ม voucher + เสื้อ → /th/cart 2 แถวแยกด้วย data-requires-shipping, ค่าส่งค้าง", async () => {
        await addShirtAndVoucher(page, ctx)
        await expect(page.getByTestId("product-row")).toHaveCount(2)
        await expect(productRows(page, true)).toHaveCount(1)
        await expect(productRows(page, false)).toHaveCount(1)
        const cart = await storeCart(request, ctx, await cartIdOf(context))
        const voucherLine = cart.items.find((i: Json) => i.variant_id === ctx.voucher.variantId)
        await expect(productRows(page, false)).toHaveAttribute("data-line-id", voucherLine.id)
        await expect(page.getByTestId("cart-shipping")).toHaveAttribute("data-pending", "true")
        await shoot("01-cart-mixed")
      })

      await step("(2) step=address กรอกที่อยู่จัดส่ง → step=delivery มีเฉพาะ option type standard", async () => {
        await page.getByTestId("checkout-button").click()
        await expect(page).toHaveURL(/[?&]step=address(&|$)/)
        await fillShippingAddress(page, ctx.customer)
        await expect(page).toHaveURL(/[?&]step=delivery(&|$)/, { timeout: 30_000 })
      })

      let standardId = ""
      await step("(2) delivery-option-radio = option ที่ type.code standard จาก GET /store/shipping-options", async () => {
        const options = await cartShippingOptions(request, ctx, await cartIdOf(context))
        const standard = options.filter((o) => o.code === STANDARD_TYPE_CODE)
        expect(standard, "มี option standard").toHaveLength(1)
        expect(options.some((o) => o.code === DIGITAL_TYPE_CODE), "API คืน option digital ด้วย (ต้องถูกกรองใน UI)").toBe(true)
        expect(standard[0].amount, "ราคา Standard").toBe(STANDARD_PRICE)
        standardId = standard[0].id
        expect(await deliveryOptionIds(page)).toEqual([standardId])
        await shoot("02-delivery-standard-only")
      })

      let expectedTotal = 0
      await step("(3) เลือก Standard → step=payment ค่าส่ง 10 ไม่ค้าง, ยอดรวม = Σ line + 10", async () => {
        await chooseDelivery(page, standardId)
        const cart = await storeCart(request, ctx, await cartIdOf(context))
        expectedTotal = lineSum(cart.items) + STANDARD_PRICE
        const shipping = page.getByTestId("cart-shipping")
        await expect(shipping).toHaveAttribute("data-value", String(STANDARD_PRICE))
        await expect(shipping).not.toHaveAttribute("data-pending")
        await expect(page.getByTestId("cart-total")).toHaveAttribute("data-value", String(expectedTotal))
      })

      await step(`จ่าย ${method} แล้วถึงหน้า confirmed`, async () => {
        const intentId = await payAndSubmit(page, context, request, ctx, method)
        if (intentId) await authorizePromptPay(context, request, intentId)
      })

      let orderId = ""
      await step("(3) หน้า confirmed: cart-total = Σ line + 10", async () => {
        orderId = await confirmedOrderId(page)
        expect(await dataValue(page, "cart-total")).toBe(expectedTotal)
        expect(await dataValue(page, "cart-shipping")).toBe(STANDARD_PRICE)
        await shoot("03-order-confirmed")
      })

      await step("(4) admin API: shipping method = Standard, shipping_total 10, tax = total × 7/107", async () => {
        const order = await adminOrder(request, ctx.admin, orderId)
        expect(order.shipping_methods.map((m: Json) => m.shipping_option_id)).toEqual([standardId])
        expect(order.shipping_total).toBe(STANDARD_PRICE)
        expect(order.total).toBe(expectedTotal)
        expect(Math.abs(order.tax_total - (order.total * 7) / 107)).toBeLessThanOrEqual(0.01)
      })

      await step("(5) capture → code delivered, fulfillment digital_digital เฉพาะ voucher และ shipped_at", async () => {
        await captureAndWait(request, ctx.admin, orderId, method)
        await waitDelivered(request, ctx.admin, orderId, 1)
        const order = await adminOrder(request, ctx.admin, orderId)
        const voucherLine = order.items.find((i: Json) => !i.requires_shipping)
        await expect
          .poll(
            async () =>
              ((await adminOrder(request, ctx.admin, orderId)).fulfillments ?? [])
                .filter((f: Json) => f.provider_id === "digital_digital" && !f.canceled_at)
                .map((f: Json) => ({ lines: f.items.map((i: Json) => i.line_item_id), shipped: !!f.shipped_at })),
            { message: "fulfillment digital_digital", timeout: 30_000 }
          )
          .toEqual([{ lines: [voucherLine.id], shipped: true }])
      })

      await step("(5) /th/account/vouchers มี voucher-card 1 ใบ", async () => {
        await page.goto(`/${CC}/account/vouchers`)
        await expect(page.getByTestId("voucher-card")).toHaveCount(1, { timeout: 15_000 })
        await shoot("04-account-vouchers")
      })

      await step("(6) admin fulfill + ship เสื้อ (manual_manual) → fulfillment_status shipped", async () => {
        const order = await adminOrder(request, ctx.admin, orderId)
        const shirt = order.items.find((i: Json) => i.requires_shipping)
        await fulfillAndShipLines(request, ctx.admin, orderId, [{ id: shirt.id, quantity: shirt.quantity }])
        const after = await adminOrder(request, ctx.admin, orderId)
        expect(fulfillmentOf(after, shirt.id)?.provider_id).toBe("manual_manual")
        expect(after.fulfillment_status).toBe("shipped")
      })
    })
  })
}
