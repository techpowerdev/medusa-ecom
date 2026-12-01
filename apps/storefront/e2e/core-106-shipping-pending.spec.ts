import { Locator, Page } from "@playwright/test"

import { SHIPPING_PENDING_TEXT } from "../src/lib/util/shipping-pending"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  Customer,
  adminHeaders,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
  variantOf,
} from "./support/medusa"
import { continueToReview } from "./support/stripe"

// CORE-106: spec 01 AC-237 (กฎข้อ 167) — cart สินค้าจัดส่งที่ยังไม่มีวิธีจัดส่ง: แถว "ค่าจัดส่ง" แสดง SHIPPING_PENDING_TEXT แทน ฿0
// ที่ /th/cart และ /th/checkout?step=address (data-value คง 0 + data-pending="true", ยอดรวมทั้งสิ้น = total ของ API)
// เลือกวิธีจัดส่งแล้ว (ขั้น review) → cart-shipping = ราคา option (สูตร AC-156 เดิม) — หาด้วย getByTestId ภายใน cart-totals เท่านั้น
test.use({ evidenceTarget: { feature: "r56", taskId: "CORE-106" }, viewport: { width: 1280, height: 800 } })

const MANUAL = "pp_system_default"

const dataValue = async (el: Locator) => Number(await el.getAttribute("data-value"))

/** แถวค่าจัดส่งแสดงข้อความรอคำนวณ ค่าดิบ 0 และยอดรวมทั้งสิ้น = total ของ API */
async function expectPending(page: Page, total: number, what: string) {
  const totals = page.getByTestId("cart-totals")
  await expect(totals, what).toBeVisible()
  const shipping = totals.getByTestId("cart-shipping")
  await expect(shipping, `${what}: ข้อความค่าจัดส่ง`).toHaveText(SHIPPING_PENDING_TEXT)
  await expect(shipping, `${what}: data-value`).toHaveAttribute("data-value", "0")
  await expect(shipping, `${what}: data-pending`).toHaveAttribute("data-pending", "true")
  expect(await shipping.textContent(), `${what}: ไม่มี ฿0`).not.toMatch(/฿\s*0(?![\d.,])/)
  const grand = await dataValue(totals.getByTestId("cart-total"))
  expect(Math.abs(grand - total), `${what}: cart-total = total ของ API`).toBeLessThanOrEqual(0.01)
  const rows = (await dataValue(totals.getByTestId("cart-subtotal"))) + (await dataValue(shipping))
  expect(Math.abs(rows - grand), `${what}: subtotal + shipping = total`).toBeLessThanOrEqual(0.01)
}

/** 375: ข้อความรอคำนวณไม่ทับป้าย "ค่าจัดส่ง" ไม่ล้นจอ และ computed style เดียวกับจำนวนเงินแถวอื่น */
async function expectPendingFits375(page: Page, what: string) {
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(page.getByTestId("cart-totals").getByTestId("cart-shipping")).toBeVisible()
  const box = await page.evaluate(() => {
    const root = document.querySelector('[data-testid="cart-totals"]')!
    const value = root.querySelector('[data-testid="cart-shipping"]')!
    const label = value.previousElementSibling!
    const subtotal = root.querySelector('[data-testid="cart-subtotal"]')!
    const rect = (el: Element) => el.getBoundingClientRect()
    const style = (el: Element) => {
      const s = getComputedStyle(el)
      return { fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, color: s.color }
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      label: rect(label),
      value: rect(value),
      valueStyle: style(value),
      subtotalStyle: style(subtotal),
    }
  })
  expect(box.scrollWidth, `${what}: scrollWidth`).toBeLessThanOrEqual(375)
  expect(box.value.right, `${what}: ข้อความอยู่ในจอ`).toBeLessThanOrEqual(375)
  const overlapX = Math.min(box.label.right, box.value.right) - Math.max(box.label.left, box.value.left)
  const overlapY = Math.min(box.label.bottom, box.value.bottom) - Math.max(box.label.top, box.value.top)
  expect(Math.max(0, overlapX) * Math.max(0, overlapY), `${what}: ป้ายกับข้อความไม่ทับกัน`).toBe(0)
  expect(box.valueStyle, `${what}: style เดียวกับ cart-subtotal`).toEqual(box.subtotalStyle)
  await page.setViewportSize({ width: 1280, height: 800 })
}

test("AC-237: ยังไม่มีวิธีจัดส่ง → ค่าจัดส่ง \"คำนวณในขั้นถัดไป\" ที่ /th/cart และขั้นที่อยู่ เลือกแล้ว → ราคา option (1280 + 375)", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(150_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer: Customer = await createCustomer(request, pk)
  const headers = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  const getCart = async (id: string) =>
    (await ok(await request.get(`${BACKEND_URL}/store/carts/${id}`, { headers }), "get cart")).cart

  // cart สินค้าจัดส่ง (t-shirt ของ seed) มีที่อยู่แต่ยังไม่มี shipping method
  const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers }), "regions")
  const region = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((c) => c.iso_2 === CC))
  const { cart } = await ok(
    await request.post(`${BACKEND_URL}/store/carts`, { headers, data: { region_id: region.id } }),
    "create cart"
  )
  const cartId: string = cart.id
  const { variantId } = await variantOf(request, pk, "t-shirt")
  await ok(
    await request.post(`${BACKEND_URL}/store/carts/${cartId}/line-items`, {
      headers,
      data: { variant_id: variantId, quantity: 1 },
    }),
    "add line item"
  )
  const address = {
    first_name: "Somchai",
    last_name: "Jaidee",
    address_1: "1 Sukhumvit Rd",
    city: "Bangkok",
    postal_code: "10110",
    country_code: CC,
  }
  await ok(
    await request.post(`${BACKEND_URL}/store/carts/${cartId}`, {
      headers,
      data: { email: customer.email, shipping_address: address, billing_address: address },
    }),
    "update cart"
  )
  await signInAs(context, baseURL!, customer)
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])

  const pending = await getCart(cartId)
  expect(pending.shipping_methods ?? [], "ยังไม่มี shipping method").toHaveLength(0)
  expect(
    pending.items.every((item: { requires_shipping: boolean }) => item.requires_shipping),
    "สินค้าจัดส่ง"
  ).toBe(true)

  await step("/th/cart: ค่าจัดส่ง = SHIPPING_PENDING_TEXT, data-value 0, ยอดรวม = total ของ API", async () => {
    await page.goto(`/${CC}/cart`)
    await expectPending(page, Number(pending.total), "/th/cart")
    await evidence("01-cart-shipping-pending")
  })

  await step("/th/cart ที่ 375: ไม่ล้น ไม่ทับป้าย style เดียวกับจำนวนเงิน", async () => {
    await expectPendingFits375(page, "/th/cart 375")
  })

  await step("/th/checkout?step=address: ข้อความเดียวกัน", async () => {
    await page.goto(`/${CC}/checkout?step=address`)
    await expectPending(page, Number(pending.total), "checkout address")
    await evidence("02-checkout-address-shipping-pending")
    await expectPendingFits375(page, "checkout address 375")
  })

  await step("เลือกวิธีจัดส่งแล้ว (ขั้น review): cart-shipping = ราคา option และแถวรวมได้ total", async () => {
    const { shipping_options } = await ok(
      await request.get(`${BACKEND_URL}/store/shipping-options?cart_id=${cartId}`, { headers }),
      "shipping options"
    )
    const standard = shipping_options.find((o: { name: string }) => o.name === "Standard")
    expect(standard, "shipping option Standard").toBeTruthy()
    await ok(
      await request.post(`${BACKEND_URL}/store/carts/${cartId}/shipping-methods`, {
        headers,
        data: { option_id: standard.id },
      }),
      "shipping method"
    )
    const chosen = await getCart(cartId)

    await page.goto(`/${CC}/checkout?step=payment`)
    await page.getByTestId(`payment-option-${MANUAL}`).click()
    await continueToReview(page)
    const totals = page.getByTestId("cart-totals")
    const shipping = totals.getByTestId("cart-shipping")
    await expect(shipping).toBeVisible()
    await expect(shipping).not.toHaveAttribute("data-pending", "true")
    await expect(shipping).not.toHaveText(SHIPPING_PENDING_TEXT)
    expect(Math.abs((await dataValue(shipping)) - Number(standard.amount)), "cart-shipping = ราคา option").toBeLessThanOrEqual(
      0.01
    )
    const grand = await dataValue(totals.getByTestId("cart-total"))
    const rows = (await dataValue(totals.getByTestId("cart-subtotal"))) + (await dataValue(shipping))
    expect(Math.abs(rows - grand), "subtotal + shipping = total").toBeLessThanOrEqual(0.01)
    expect(Math.abs(grand - Number(chosen.total)), "cart-total = total ของ API").toBeLessThanOrEqual(0.01)
    await evidence("03-review-shipping-amount")
  })
})
