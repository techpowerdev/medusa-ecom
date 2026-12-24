import { APIRequestContext, APIResponse, BrowserContext, expect } from "@playwright/test"
import crypto from "node:crypto"

import { adminToken } from "./admin-auth"
import { BACKEND_URL } from "./fixtures"

// CORE-6: เตรียมข้อมูล/ตรวจผลผ่าน API ของ Medusa (admin + store) ให้ e2e
// credential ของ admin อ่านจาก env ใน support/admin-auth.ts ที่เดียว (SEC-2a — ไม่ผ่าน request ของ Playwright)

export type Headers = Record<string, string>

export const STOREFRONT_COUNTRY = "th"

/** SEC-2a (spec 07 กฎข้อ 30b): token ได้จาก `adminToken()` (Node fetch) — `request` คงไว้ให้ผู้เรียกเดิมไม่ต้องแก้ */
export async function adminHeaders(_request: APIRequestContext): Promise<Headers> {
  return { authorization: `Bearer ${await adminToken()}` }
}

export async function publishableKey(request: APIRequestContext, admin: Headers): Promise<string> {
  if (process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY) {
    return process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
  }
  const res = await request.get(`${BACKEND_URL}/admin/api-keys?type=publishable&revoked_at=null`, {
    headers: admin,
  })
  return (await res.json()).api_keys[0].token
}

export type Customer = { email: string; password: string; token: string }

/** สมัคร customer ใหม่ผ่าน auth route ของ Medusa (email ไม่ซ้ำต่อการรัน; ส่ง `email` เองได้ เช่น อีเมลยาวของ CORE-38) */
export async function createCustomer(
  request: APIRequestContext,
  pk: string,
  email = `e2e-core6-${Date.now()}-${crypto.randomInt(1e6)}@example.com`
): Promise<Customer> {
  const password = crypto.randomBytes(12).toString("hex")
  const reg = await request.post(`${BACKEND_URL}/auth/customer/emailpass/register`, {
    data: { email, password },
  })
  expect(reg.status(), "customer register").toBe(200)
  const created = await request.post(`${BACKEND_URL}/store/customers`, {
    headers: { authorization: `Bearer ${(await reg.json()).token}`, "x-publishable-api-key": pk },
    data: { email, first_name: "Somchai", last_name: "Jaidee" },
  })
  expect(created.status(), "create customer").toBe(200)
  const login = await request.post(`${BACKEND_URL}/auth/customer/emailpass`, {
    data: { email, password },
  })
  return { email, password, token: (await login.json()).token }
}

/** ล็อกอินแบบเดียวกับ storefront: cookie `_medusa_jwt` (httpOnly) ที่ server action อ่าน */
export async function signInAs(context: BrowserContext, baseURL: string, customer: Customer) {
  await context.addCookies([{ name: "_medusa_jwt", value: customer.token, url: baseURL }])
}

export async function variantOf(
  request: APIRequestContext,
  pk: string,
  handle: string
): Promise<{ productId: string; variantId: string }> {
  const res = await request.get(`${BACKEND_URL}/store/products?handle=${handle}&fields=id,*variants`, {
    headers: { "x-publishable-api-key": pk },
  })
  const [product] = (await res.json()).products
  return { productId: product.id, variantId: product.variants[0].id }
}

/** id ของ variant ตามค่าของ option แรก (เช่นไซซ์ของ t-shirt ใน seed: S/M/L) — CORE-25 */
export async function variantIdsByOption(
  request: APIRequestContext,
  pk: string,
  handle: string
): Promise<Record<string, string>> {
  const res = await request.get(
    `${BACKEND_URL}/store/products?handle=${handle}&fields=id,*variants,*variants.options`,
    { headers: { "x-publishable-api-key": pk } }
  )
  const [product] = (await res.json()).products
  return Object.fromEntries(
    (product.variants as { id: string; options: { value: string }[] }[]).map((v) => [v.options[0].value, v.id])
  )
}

/** id ของ shipping option ตามชื่อใน seed สำหรับ cart ปัจจุบันของ browser (cookie `_medusa_cart_id`) */
export async function shippingOptionId(
  request: APIRequestContext,
  context: BrowserContext,
  pk: string,
  customer: Customer,
  name: string
): Promise<string> {
  const cartId = (await context.cookies()).find((c) => c.name === "_medusa_cart_id")?.value
  expect(cartId, "cart cookie").toBeTruthy()
  const res = await request.get(`${BACKEND_URL}/store/shipping-options?cart_id=${cartId}`, {
    headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk },
  })
  const option = (await res.json()).shipping_options.find((o: { name: string }) => o.name === name)
  expect(option, `shipping option ${name}`).toBeTruthy()
  return option.id
}

/**
 * CORE-65: `promoCode` = โค้ดโปรโมชันที่ใช้กับ cart ก่อนจ่าย (ผู้เรียกสร้าง/ลบ promotion เอง)
 * CORE-N13: `legacyAddress` = ที่อยู่แบบเดิมไม่มี address_2/province/phone (AC-51 เท่านั้น — กฎข้อ 193 spec 01)
 */
type CartOptions = { quantity?: number; country?: string; variant?: string; promoCode?: string; legacyAddress?: boolean }

/**
 * CORE-N13 (spec 01 กฎข้อ 193): ที่อยู่ shipping/billing ของ `cartReadyForPayment` — ค่าเริ่มผ่าน `addressSchema` ของฟอร์ม checkout
 * (ช่องบังคับครบ: address_2 = ตำบล/แขวง, province, phone); `legacy` = ที่อยู่ก่อน SFUI-18 (AC-51 ตรวจการแสดงที่อยู่เดิม)
 */
export function cartAddress(country: string, { legacy = false }: { legacy?: boolean } = {}) {
  const base = {
    first_name: "Somchai",
    last_name: "Jaidee",
    address_1: "1 Sukhumvit Rd",
    city: "Bangkok",
    postal_code: "10110",
    country_code: country,
  }
  return legacy ? base : { ...base, address_2: "Khlong Toei Nuea", province: "Bangkok", phone: "0812345678" }
}

const storeHeaders = (pk: string, customer: Customer): Headers => ({
  authorization: `Bearer ${customer.token}`,
  "x-publishable-api-key": pk,
})

/**
 * SEC-2 (spec 07 กฎข้อ 30d4, CI #705): ข้อความของ `expect(x, "<ข้อความ>")` เป็นชื่อ step ใน HTML report ทุก run (ผ่านก็เก็บ) —
 * body ของ response (มีอีเมลของ cart/customer เช่นอีเมลคืนเงินพร้อมเพย์ของ pay-19) ใส่เฉพาะเมื่อ status ไม่ตรง
 */
export const statusDetail = async (res: APIResponse, what: string, status = 200) =>
  res.status() === status ? what : `${what}: ${await res.text()}`

/** status 200 แล้วคืน body (CORE-67: export ให้ spec ใช้ร่วม — เดิมซ้ำใน core-65/66) */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- payload ของ store API ใน e2e
export const ok = async (res: APIResponse, what: string): Promise<any> => {
  expect(res.status(), await statusDetail(res, what)).toBe(200)
  return res.json()
}

/**
 * CORE-19b: สร้าง cart ใหม่ของ customer ผ่าน store API ที่มีสินค้า ที่อยู่ และ shipping "Standard" ครบ
 * (พร้อมขั้น payment ยังไม่มี payment session) คืน id ของ cart
 */
export async function cartReadyForPayment(
  request: APIRequestContext,
  pk: string,
  customer: Customer,
  { quantity = 1, country = STOREFRONT_COUNTRY, variant, promoCode, legacyAddress = false }: CartOptions = {}
): Promise<string> {
  const headers = storeHeaders(pk, customer)

  const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers }), "regions")
  const region = regions.find((r: { countries: { iso_2: string }[] }) =>
    r.countries.some((c) => c.iso_2 === country)
  )
  const variantId = variant ?? (await variantOf(request, pk, "t-shirt")).variantId

  const { cart } = await ok(
    await request.post(`${BACKEND_URL}/store/carts`, { headers, data: { region_id: region.id } }),
    "create cart"
  )
  await ok(
    await request.post(`${BACKEND_URL}/store/carts/${cart.id}/line-items`, {
      headers,
      data: { variant_id: variantId, quantity },
    }),
    "add line item"
  )
  if (promoCode) {
    await ok(
      await request.post(`${BACKEND_URL}/store/carts/${cart.id}/promotions`, {
        headers,
        data: { promo_codes: [promoCode] },
      }),
      "apply promotion"
    )
  }
  const address = cartAddress(country, { legacy: legacyAddress })
  await ok(
    await request.post(`${BACKEND_URL}/store/carts/${cart.id}`, {
      headers,
      data: { email: customer.email, shipping_address: address, billing_address: address },
    }),
    "update cart"
  )
  const { shipping_options } = await ok(
    await request.get(`${BACKEND_URL}/store/shipping-options?cart_id=${cart.id}`, { headers }),
    "shipping options"
  )
  const standard = shipping_options.find((o: { name: string }) => o.name === "Standard")
  await ok(
    await request.post(`${BACKEND_URL}/store/carts/${cart.id}/shipping-methods`, {
      headers,
      data: { option_id: standard.id },
    }),
    "shipping method"
  )
  return cart.id
}

/**
 * วาง order ผ่าน store API ด้วย token ของ customer (manual payment ของ seed) คืน id + display_id
 * CORE-20c: `quantity` และ `country` ของ region/ที่อยู่ (ค่าเริ่มต้น 1 และ STOREFRONT_COUNTRY)
 * FS-13: `variant` (ไม่ระบุ = t-shirt ของ seed)
 */
export async function placeOrder(
  request: APIRequestContext,
  pk: string,
  customer: Customer,
  options: CartOptions = {}
): Promise<{ id: string; displayId: number }> {
  return completeCart(request, pk, customer, await cartReadyForPayment(request, pk, customer, options))
}

/** CORE-67: จ่ายด้วย manual payment ของ seed แล้ว complete cart ที่พร้อมจ่าย (จาก `cartReadyForPayment`) คืน id + display_id */
export async function completeCart(
  request: APIRequestContext,
  pk: string,
  customer: Customer,
  cartId: string
): Promise<{ id: string; displayId: number }> {
  const headers = storeHeaders(pk, customer)
  const { payment_collection } = await ok(
    await request.post(`${BACKEND_URL}/store/payment-collections`, {
      headers,
      data: { cart_id: cartId },
    }),
    "payment collection"
  )
  await ok(
    await request.post(
      `${BACKEND_URL}/store/payment-collections/${payment_collection.id}/payment-sessions`,
      { headers, data: { provider_id: "pp_system_default" } }
    ),
    "payment session"
  )
  const completed = await ok(
    await request.post(`${BACKEND_URL}/store/carts/${cartId}/complete`, { headers }),
    "complete cart"
  )
  // ข้อความ = ชื่อ step ของ report (กฎข้อ 30d4) — cart ทั้งก้อนมีอีเมล ใส่ได้แค่ type + error.message (spec 07 กฎข้อ 35b)
  expect(completed.type, completed.type === "order" ? "complete cart คืน order" : `complete cart: ${completed.type}${completed.error?.message ? ` ${completed.error.message}` : ""}`).toBe("order")
  return { id: completed.order.id, displayId: completed.order.display_id }
}

/**
 * CORE-N24 (spec 01 กฎข้อ 204): ร้านมี return reason → ฟอร์มขอคืนบังคับเลือกเหตุผล; id ของ reason ไทยจาก migration script
 * `return-reasons-th` (CORE-N23 — `value` "other") ให้ e2e ที่ส่งฟอร์มเลือก (ไม่พึ่งลำดับของรายการ — test อื่นสร้าง/ลบ reason ของตัวเอง)
 */
export async function seededReturnReasonId(request: APIRequestContext, admin: Headers, value = "other"): Promise<string> {
  const res = await request.get(`${BACKEND_URL}/admin/return-reasons?value=${value}&fields=id,value`, { headers: admin })
  expect(res.status(), await statusDetail(res, "return reasons")).toBe(200)
  const [reason] = (await res.json()).return_reasons as { id: string; value: string }[]
  expect(reason?.value, `return reason "${value}" ของ migration script return-reasons-th`).toBe(value)
  return reason.id
}

/**
 * CORE-20/CORE-55: fulfill + mark as shipped ทุก line ของ order ผ่าน admin API ของ Medusa (เหมือน admin กดในหน้า order)
 * — ลูกค้าขอคืนได้เฉพาะ line ที่ส่งแล้ว (CORE-20b)
 */
export async function fulfillAndShip(request: APIRequestContext, admin: Headers, orderId: string) {
  const { order } = await (
    await request.get(`${BACKEND_URL}/admin/orders/${orderId}?fields=id,*items`, { headers: admin })
  ).json()
  const items = order.items.map((i: { id: string; quantity: number }) => ({ id: i.id, quantity: i.quantity }))
  const fulfilled = await request.post(`${BACKEND_URL}/admin/orders/${orderId}/fulfillments?fields=id,*fulfillments`, {
    headers: admin,
    data: { items },
  })
  expect(fulfilled.status(), await statusDetail(fulfilled, "fulfillment")).toBe(200)
  const fulfillmentId = (await fulfilled.json()).order.fulfillments[0].id
  const shipped = await request.post(`${BACKEND_URL}/admin/orders/${orderId}/fulfillments/${fulfillmentId}/shipments`, {
    headers: admin,
    data: { items },
  })
  expect(shipped.status(), await statusDetail(shipped, "shipment")).toBe(200)
}
