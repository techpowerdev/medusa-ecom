import { APIRequestContext } from "@playwright/test"
import crypto from "node:crypto"

import { BACKEND_URL, expect } from "./fixtures"
import { Customer, Headers } from "./medusa"

// EV-5b/EV-7b: เตรียม voucher (product + partner + pool + code) และ order ที่ capture แล้วผ่าน API ของ Medusa

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- payload ของ Medusa API ใน e2e
export type Json = any

export async function call(
  request: APIRequestContext,
  headers: Headers,
  path: string,
  data?: Record<string, unknown>
): Promise<Json> {
  const res = data
    ? await request.post(`${BACKEND_URL}${path}`, { headers, data })
    : await request.get(`${BACKEND_URL}${path}`, { headers })
  // EV-29a (spec 07 กฎข้อ 30d4): ข้อความ expect = ชื่อ step ของ HTML report ทุก run — body (อีเมล/รหัส voucher) ใส่เฉพาะเมื่อ status ไม่ตรง
  const what = `${data ? "POST" : "GET"} ${path}`
  expect(res.status(), res.status() === 200 ? what : `${what}: ${await res.text()}`).toBe(200)
  return res.json()
}

export type Voucher = { variantId: string; handle: string; partnerName: string; partnerId: string; poolId: string }

export type PoolReadyVariant = { productId: string; variantId: string; handle: string }

/**
 * EV-27 (spec 02 กฎข้อ 43g): product + variant ที่ผ่านเงื่อนไขสร้าง pool ของ widget (manage inventory, inventory item เดียว
 * qty 1 ไม่ใช้ร่วม, ไม่มี shipping profile, location level 1 แห่ง) ผ่าน admin API — ใช้ร่วมกับ `createVoucher` และ e2e ที่เปิดฟอร์ม Create pool
 */
export async function createPoolReadyVariant(
  request: APIRequestContext,
  admin: Headers,
  title = `Voucher ev-${Date.now()}-${crypto.randomInt(1e6)}`
): Promise<PoolReadyVariant> {
  const { sales_channels } = await call(request, admin, "/admin/sales-channels?name=Default%20Sales%20Channel")
  const { stock_locations } = await call(request, admin, "/admin/stock-locations?limit=1")
  const { product } = await call(request, admin, "/admin/products", {
    title,
    status: "published",
    sales_channels: [{ id: sales_channels[0].id }],
    options: [{ title: "Value", values: ["500"] }],
    variants: [
      {
        title: "500 THB",
        options: { Value: "500" },
        manage_inventory: true,
        prices: [{ currency_code: "thb", amount: 500 }],
      },
    ],
  })
  const variantId: string = product.variants[0].id
  const { variant } = await call(
    request,
    admin,
    `/admin/products/${product.id}/variants/${variantId}?fields=inventory_items.inventory_item_id`
  )
  const inventoryItemId: string = variant.inventory_items[0].inventory_item_id
  await call(request, admin, `/admin/inventory-items/${inventoryItemId}/location-levels`, {
    location_id: stock_locations[0].id,
    stocked_quantity: 0,
  })
  return { productId: product.id, variantId, handle: product.handle }
}

/** voucher variant (ไม่มี shipping profile) + pool + import `count` code (`code,pin,expires_at?`) ผ่าน admin API (`count` 0 = pool ว่าง ไม่ import) */
export async function createVoucher(
  request: APIRequestContext,
  admin: Headers,
  count = 2,
  pool: { validity_note?: string; expires_at?: string } = {},
  partnerFields: { support_contact?: string } = {}
): Promise<Voucher> {
  const tag = `ev-${Date.now()}-${crypto.randomInt(1e6)}`
  const { variantId, handle } = await createPoolReadyVariant(request, admin, `Voucher ${tag}`)
  const partnerName = `Partner ${tag}`
  const { partner } = await call(request, admin, "/admin/evoucher/partners", { name: partnerName, ...partnerFields })
  const created = await call(request, admin, "/admin/evoucher/pools", {
    partner_id: partner.id,
    variant_id: variantId,
    name: `Pool ${tag}`,
    how_to_use: "แสดง code ที่แคชเชียร์",
    ...(pool.validity_note ? { validity_note: pool.validity_note } : {}),
  })
  const voucher = { variantId, handle, partnerName, partnerId: partner.id, poolId: created.pool.id as string }
  if (count === 0) return voucher
  const expires = pool.expires_at ? `,${pool.expires_at}` : ""
  const imported = await request.post(`${BACKEND_URL}/admin/evoucher/pools/${created.pool.id}/import`, {
    headers: admin,
    multipart: {
      file: {
        name: "codes.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(
          Array.from({ length: count }, (_, i) => `${tag}-${i},${1111 * (i + 1)}${expires}\n`).join("")
        ),
      },
    },
  })
  expect(imported.status(), "import codes").toBe(200)
  return voucher
}

/** cart digital-only (ไม่มีที่อยู่/shipping method, AC-3) → complete → capture โดย admin → payment.captured */
export async function placeCapturedOrder(
  request: APIRequestContext,
  admin: Headers,
  pk: string,
  customer: Customer,
  variantId: string,
  quantity = 2
): Promise<string> {
  const store = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  const { regions } = await call(request, store, "/store/regions")
  const { cart } = await call(request, store, "/store/carts", {
    region_id: regions[0].id,
    email: customer.email,
    items: [{ variant_id: variantId, quantity }],
  })
  const { payment_collection } = await call(request, store, "/store/payment-collections", { cart_id: cart.id })
  await call(request, store, `/store/payment-collections/${payment_collection.id}/payment-sessions`, {
    provider_id: "pp_system_default",
  })
  const done = await call(request, store, `/store/carts/${cart.id}/complete`, {})
  // OPS-N3 (spec 07 กฎข้อ 34c): `done` = cart/order ทั้งก้อน (มีอีเมลลูกค้า) — ข้อความ expect ใส่ได้แค่ type + error.message
  expect(
    done.type,
    done.type === "order" ? "complete cart" : `complete cart: ${done.type}${done.error?.message ? ` ${done.error.message}` : ""}`
  ).toBe("order")
  const orderId: string = done.order.id

  const { order } = await call(request, admin, `/admin/orders/${orderId}?fields=*payment_collections.payments`)
  await call(request, admin, `/admin/payments/${order.payment_collections[0].payments[0].id}/capture`, {})
  return orderId
}

/** EV-4 ส่งมอบแบบ async (subscriber payment.captured) — รอจน code ของ order เป็น delivered ครบ */
export const waitDelivered = (request: APIRequestContext, admin: Headers, orderId: string, count: number) =>
  expect
    .poll(
      async () =>
        (await call(request, admin, `/admin/evoucher/orders/${orderId}/codes`)).codes.map(
          (c: { status: string }) => c.status
        ),
      { timeout: 30_000 }
    )
    .toEqual(Array(count).fill("delivered"))

/**
 * EV-22/EV-24 (EV-26 กฎข้อ 42b): ตั้ง stocked_quantity ของ variant โดยตรง — stock เกินจำนวน code (stock คลาดเคลื่อน)
 * ทำให้ checkout ผ่านแต่ claim ได้ไม่ครบตอน capture (ชื่อไม่ใช่ `setStock` เพราะ support/group-buy.ts export ชื่อนั้นคนละ signature)
 */
export async function setVariantStock(request: APIRequestContext, admin: Headers, handle: string, stocked: number) {
  const { products } = await call(
    request,
    admin,
    `/admin/products?handle=${handle}&fields=variants.inventory_items.inventory_item_id`
  )
  const inventoryItemId: string = products[0].variants[0].inventory_items[0].inventory_item_id
  const { stock_locations } = await call(request, admin, "/admin/stock-locations?limit=1")
  await call(request, admin, `/admin/inventory-items/${inventoryItemId}/location-levels/${stock_locations[0].id}`, {
    stocked_quantity: stocked,
  })
}

/** EV-26 (กฎข้อ 42b): item ของ order ที่มีธง backordered ตาม Admin API (`*items` แบบเดียวกับหน้า order ของ dashboard) */
export async function backorderedItems(request: APIRequestContext, admin: Headers, orderId: string): Promise<Json[]> {
  const { order } = await call(request, admin, `/admin/orders/${orderId}?fields=*items`)
  return order.items.filter((i: Json) => i.metadata?.evoucher_backordered === true)
}
