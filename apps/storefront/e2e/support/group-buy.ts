import { APIRequestContext, APIResponse } from "@playwright/test"

import { BACKEND_URL, expect } from "./fixtures"
import {
  Customer,
  Headers,
  STOREFRONT_COUNTRY,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  publishableKey,
  statusDetail,
  variantIdsByOption,
  variantOf,
} from "./medusa"

// PAY-3b1: เตรียม draft order ของ group buy ผ่าน API (spec 04) — แคมเปญ active + pool group + ลูกค้า join ด้วย cart ของตัวเอง

const HOUR = 60 * 60 * 1000

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- payload ของ admin/store API ใน e2e
async function ok(res: APIResponse, what: string, status = 200): Promise<any> {
  expect(res.status(), await statusDetail(res, what, status)).toBe(status)
  return res.json()
}

export type GroupBuyOrderCtx = {
  admin: Headers
  pk: string
  customer: Customer
  groupId: string
  membershipId: string
  orderId: string
}

/**
 * ลูกค้าใหม่ join กลุ่ม (membership `joined`); `succeed` → admin succeed กลุ่ม (GB-4 สร้าง payment collection, `awaiting_payment`)
 * `handle` = สินค้าของแคมเปญ (ค่าเริ่มต้น t-shirt ของ seed)
 */
export async function groupBuyOrder(
  request: APIRequestContext,
  succeed: boolean,
  handle = "t-shirt",
  // SFUI-24d: `shipping` → cart มีที่อยู่ + ค่าส่ง "Standard" (แบบหน้า /g) — draft order มี shipping method; `quantity` ของ cart
  { shipping = false, quantity = 1 }: { shipping?: boolean; quantity?: number } = {}
): Promise<GroupBuyOrderCtx> {
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const { productId, variantId } = await variantOf(request, pk, handle)
  const base = `${BACKEND_URL}/admin/group-buy`
  const { campaign } = await ok(
    await request.post(`${base}/campaigns`, {
      headers: admin,
      data: {
        name: `PAY-3b ${Date.now()}`,
        target_type: "orders",
        target_value: 5,
        group_mode: "pool",
        ends_at: new Date(Date.now() + 48 * HOUR).toISOString(),
        application_method: {
          type: "percentage",
          target_type: "items",
          allocation: "each",
          max_quantity: 10,
          value: 10,
          target_rules: [{ attribute: "items.product.id", operator: "in", values: [productId] }],
        },
        rules: [{ attribute: "currency_code", operator: "in", values: ["thb"] }],
      },
    }),
    "create campaign"
  )
  await ok(await request.post(`${base}/campaigns/${campaign.id}/status`, { headers: admin, data: { status: "active" } }), "activate")
  const { group } = await ok(
    await request.post(`${base}/campaigns/${campaign.id}/groups`, { headers: admin, data: { name: "Pool PAY-3b" } }),
    "create pool group",
    201
  )

  const customer = await createCustomer(request, pk)
  const headers = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  const cartId = shipping
    ? await cartReadyForPayment(request, pk, customer, { variant: variantId, quantity })
    : await bareCart(request, headers, variantId, quantity)
  const { membership } = await ok(
    await request.post(`${BACKEND_URL}/store/group-buy/groups/${group.join_token}/join`, { headers, data: { cart_id: cartId } }),
    "join",
    201
  )
  if (succeed) {
    await ok(await request.post(`${base}/groups/${group.id}/succeed`, { headers: admin }), "succeed")
  }
  return { admin, pk, customer, groupId: group.id, membershipId: membership.id, orderId: membership.order_id }
}

/** cart ที่มีแต่สินค้า (ไม่มีที่อยู่/ค่าส่ง) */
async function bareCart(request: APIRequestContext, headers: Headers, variantId: string, quantity: number): Promise<string> {
  const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers }), "regions")
  const region = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((c) => c.iso_2 === STOREFRONT_COUNTRY))
  const { cart } = await ok(
    await request.post(`${BACKEND_URL}/store/carts`, {
      headers,
      data: { region_id: region.id, items: [{ variant_id: variantId, quantity }] },
    }),
    "create cart"
  )
  return cart.id
}

/** ลูกค้าออกจากกลุ่ม → membership `cancelled` */
export async function leaveGroup(request: APIRequestContext, ctx: GroupBuyOrderCtx) {
  await ok(
    await request.post(`${BACKEND_URL}/store/group-buy/memberships/${ctx.membershipId}/leave`, {
      headers: { authorization: `Bearer ${ctx.customer.token}`, "x-publishable-api-key": ctx.pk },
    }),
    "leave"
  )
}

export type TeamGroupCtx = { admin: Headers; pk: string; variantId: string; regionId: string; groupId: string; token: string }

/**
 * GB-7a1 (AC-16a): แคมเปญ team `target_type=people` (`target_value`) + ทีมที่ลูกค้าคนแรกสร้างผ่าน store route (GB-3)
 * — สร้างทีมอย่างเดียว ไม่ join (กฎข้อ 29g); สมาชิกเข้าร่วมด้วย `joinAsNewCustomer`
 */
export async function teamGroup(
  request: APIRequestContext,
  targetValue: number
): Promise<TeamGroupCtx & { promotionCampaignId: string }> {
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const { productId, variantId } = await variantOf(request, pk, "t-shirt")
  const base = `${BACKEND_URL}/admin/group-buy`
  const { campaign } = await ok(
    await request.post(`${base}/campaigns`, {
      headers: admin,
      data: {
        name: `GB-7a1 ${Date.now()}`,
        target_type: "people",
        target_value: targetValue,
        group_mode: "team",
        team_duration_hours: 24,
        ends_at: new Date(Date.now() + 48 * HOUR).toISOString(),
        application_method: {
          type: "percentage",
          target_type: "items",
          allocation: "each",
          max_quantity: 10,
          value: 10,
          target_rules: [{ attribute: "items.product.id", operator: "in", values: [productId] }],
        },
        rules: [{ attribute: "currency_code", operator: "in", values: ["thb"] }],
      },
    }),
    "create campaign"
  )
  await ok(await request.post(`${base}/campaigns/${campaign.id}/status`, { headers: admin, data: { status: "active" } }), "activate")
  const creator = await createCustomer(request, pk)
  const { group } = await ok(
    await request.post(`${BACKEND_URL}/store/group-buy/groups`, {
      headers: { authorization: `Bearer ${creator.token}`, "x-publishable-api-key": pk },
      data: { campaign_id: campaign.id },
    }),
    "create team",
    201
  )
  const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers: { "x-publishable-api-key": pk } }), "regions")
  const region = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((c) => c.iso_2 === STOREFRONT_COUNTRY))
  // GB-24: id ของ Medusa campaign (ช่วงเวลา starts_at/ends_at ของแคมเปญ — ADR-004)
  const promotionCampaignId: string = campaign.campaign.id
  return { admin, pk, variantId, regionId: region.id, groupId: group.id, token: group.join_token, promotionCampaignId }
}

/** ลูกค้าใหม่ join กลุ่มด้วย cart ของตัวเอง (membership `joined`) */
export async function joinAsNewCustomer(request: APIRequestContext, ctx: TeamGroupCtx) {
  const customer = await createCustomer(request, ctx.pk)
  const headers = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": ctx.pk }
  const { cart } = await ok(
    await request.post(`${BACKEND_URL}/store/carts`, {
      headers,
      data: { region_id: ctx.regionId, items: [{ variant_id: ctx.variantId, quantity: 1 }] },
    }),
    "create cart"
  )
  await ok(
    await request.post(`${BACKEND_URL}/store/group-buy/groups/${ctx.token}/join`, { headers, data: { cart_id: cart.id } }),
    "join",
    201
  )
}

export type PoolGroupCtx = TeamGroupCtx & { variants: Record<string, string> }

/** GB-7a2 (AC-28): แคมเปญ pool สินค้าเดียว (t-shirt) + pool group — ข้อจำกัดต่อคน/ต่อกลุ่มตามที่ส่ง */
export async function poolGroup(
  request: APIRequestContext,
  limits: { max_units_per_person?: number; max_people_per_group?: number } = {}
): Promise<PoolGroupCtx> {
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const { productId, variantId } = await variantOf(request, pk, "t-shirt")
  const variants = await variantIdsByOption(request, pk, "t-shirt")
  const base = `${BACKEND_URL}/admin/group-buy`
  const { campaign } = await ok(
    await request.post(`${base}/campaigns`, {
      headers: admin,
      data: {
        name: `GB-7a2 ${Date.now()}`,
        target_type: "orders",
        target_value: 5,
        group_mode: "pool",
        ends_at: new Date(Date.now() + 48 * HOUR).toISOString(),
        ...limits,
        application_method: {
          type: "percentage",
          target_type: "items",
          allocation: "each",
          max_quantity: 10,
          value: 10,
          target_rules: [{ attribute: "items.product.id", operator: "in", values: [productId] }],
        },
        rules: [{ attribute: "currency_code", operator: "in", values: ["thb"] }],
      },
    }),
    "create campaign"
  )
  await ok(await request.post(`${base}/campaigns/${campaign.id}/status`, { headers: admin, data: { status: "active" } }), "activate")
  const { group } = await ok(
    await request.post(`${base}/campaigns/${campaign.id}/groups`, { headers: admin, data: { name: "Pool GB-7a2" } }),
    "create pool group",
    201
  )
  const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers: { "x-publishable-api-key": pk } }), "regions")
  const region = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((c) => c.iso_2 === STOREFRONT_COUNTRY))
  return { admin, pk, variantId, variants, regionId: region.id, groupId: group.id, token: group.join_token }
}

export type AddressInput = {
  first_name: string
  last_name: string
  address_1: string
  /** SFUI-18c/20a: ตำบล และจังหวัด (บังคับในฟอร์มตั้งแต่รอบ 49/50 — fixture ที่ส่งผ่านฟอร์มต้องมี) */
  address_2?: string
  province?: string
  city: string
  postal_code: string
  phone: string
}

/** ที่อยู่ที่บันทึกไว้ของลูกค้า (ประเทศไทย) — คืน id ตามลำดับที่ส่ง */
export async function addAddresses(request: APIRequestContext, pk: string, customer: Customer, list: AddressInput[]) {
  const headers = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  const ids: string[] = []
  for (const a of list) {
    const { customer: c } = await ok(
      await request.post(`${BACKEND_URL}/store/customers/me/addresses`, {
        headers,
        data: { ...a, country_code: STOREFRONT_COUNTRY },
      }),
      "add address"
    )
    ids.push(c.addresses.find((x: { address_1: string }) => x.address_1 === a.address_1).id)
  }
  return ids
}

/** cart ของลูกค้าผ่าน store API (token ของเจ้าของ cart) — คืน id */
export async function cartWithItems(
  request: APIRequestContext,
  ctx: Pick<TeamGroupCtx, "pk" | "regionId">,
  customer: Customer,
  items: { variant_id: string; quantity: number }[]
): Promise<string> {
  const { cart } = await ok(
    await request.post(`${BACKEND_URL}/store/carts`, {
      headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": ctx.pk },
      data: { region_id: ctx.regionId, items },
    }),
    "create cart"
  )
  return cart.id
}

/** join ผ่าน store API ด้วย cart ใหม่ของลูกค้าคนนี้ */
export async function joinWith(
  request: APIRequestContext,
  ctx: TeamGroupCtx,
  customer: Customer,
  items: { variant_id: string; quantity: number }[]
) {
  const cartId = await cartWithItems(request, ctx, customer, items)
  await ok(
    await request.post(`${BACKEND_URL}/store/group-buy/groups/${ctx.token}/join`, {
      headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": ctx.pk },
      data: { cart_id: cartId },
    }),
    "join",
    201
  )
}

export type StockedProduct = { run: string; productId: string; handle: string; inventoryItemId: string; locationId: string }

/** prefix ของ handle สินค้าที่ `stockedProduct` สร้าง (ใช้กับ `expectNoneLeft`) */
export const STOCKED_HANDLE_PREFIX = "gb22-"

/**
 * GB-22: สินค้าของ test เอง (manage_inventory, stock ตามที่กำหนด) — แก้ stock ได้โดยไม่กระทบ test อื่นที่ใช้ seed
 * ผู้เรียกต้องลบใน `finally` (`DELETE /admin/products/<productId>` ผ่าน `deleteAllThenExpectOk` — spec 03 กฎข้อ 23b)
 * GB-N11: `thumbnail` = รูปของสินค้า (ไม่ส่ง = ไม่มีรูปแบบเดิม)
 */
export async function stockedProduct(
  request: APIRequestContext,
  admin: Headers,
  stock: number,
  { thumbnail }: { thumbnail?: string } = {}
): Promise<StockedProduct> {
  const run = `${Date.now()}${Math.floor(Math.random() * 1e6)}`
  const handle = `${STOCKED_HANDLE_PREFIX}${run}`
  const get = async (path: string) => ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), path)
  const { sales_channels } = await get("/admin/sales-channels?name=Default%20Sales%20Channel")
  const { stock_locations } = await get("/admin/stock-locations?limit=1")
  const { shipping_profiles } = await get("/admin/shipping-profiles?type=default")
  const { product } = await ok(
    await request.post(`${BACKEND_URL}/admin/products`, {
      headers: admin,
      data: {
        title: `GB-22 ${handle}`,
        handle,
        ...(thumbnail ? { thumbnail } : {}),
        status: "published",
        shipping_profile_id: shipping_profiles[0].id,
        sales_channels: [{ id: sales_channels[0].id }],
        options: [{ title: "Size", values: ["One"] }],
        variants: [{ title: "One", options: { Size: "One" }, manage_inventory: true, prices: [{ currency_code: "thb", amount: 500 }] }],
      },
    }),
    "create product"
  )
  const { variant } = await get(`/admin/products/${product.id}/variants/${product.variants[0].id}?fields=inventory_items.inventory_item_id`)
  const inventoryItemId: string = variant.inventory_items[0].inventory_item_id
  const locationId: string = stock_locations[0].id
  await ok(
    await request.post(`${BACKEND_URL}/admin/inventory-items/${inventoryItemId}/location-levels`, {
      headers: admin,
      data: { location_id: locationId, stocked_quantity: stock },
    }),
    "create level"
  )
  return { run, productId: product.id, handle, inventoryItemId, locationId }
}

export async function setStock(request: APIRequestContext, admin: Headers, p: StockedProduct, stock: number) {
  await ok(
    await request.post(`${BACKEND_URL}/admin/inventory-items/${p.inventoryItemId}/location-levels/${p.locationId}`, {
      headers: admin,
      data: { stocked_quantity: stock },
    }),
    "update level"
  )
}

export type GroupCampaignOpts = {
  mode: "pool" | "team" | "both"
  discount: { type: "percentage"; value: number } | { type: "fixed"; value: number; currency_code: string }
  target_type: "people" | "orders" | "units"
  target_value: number
  /** อายุแคมเปญ (ค่าเริ่มต้น 1 ชม. — อยู่ต้นรายการ 50 แคมเปญของ `/store/group-buy/campaigns/active`, spec 04 กฎข้อ 28f) */
  endsInMs?: number
  /** GB-N22 (AC-617): เพดานคำสั่งซื้อทั้งแคมเปญ (กฎ 73) — ไม่ส่ง = ไม่ตั้ง */
  max_total_orders?: number
  /** GB-N23 (AC-620): เพดานคนต่อกลุ่ม — ไม่ส่ง = ไม่ตั้ง */
  max_people_per_group?: number
}

/**
 * GB-N12 (spec 04 AC-594): แคมเปญกลุ่ม active ของสินค้า `productId` (ผ่าน admin API) — คืน campaign id
 * ผู้เรียกปิดแคมเปญเมื่อจบ (`POST .../status { status: "ended" }` — แคมเปญ active ลบไม่ได้)
 */
export async function groupCampaignFor(
  request: APIRequestContext,
  productId: string,
  { mode, discount, target_type, target_value, endsInMs = HOUR, max_total_orders, max_people_per_group }: GroupCampaignOpts
): Promise<string> {
  const admin = await adminHeaders(request)
  const base = `${BACKEND_URL}/admin/group-buy`
  const { campaign } = await ok(
    await request.post(`${base}/campaigns`, {
      headers: admin,
      data: {
        name: `GB-N12 ${productId} ${Date.now()}`,
        target_type,
        target_value,
        group_mode: mode,
        ...(mode === "pool" ? {} : { team_duration_hours: 24 }),
        ...(max_total_orders ? { max_total_orders } : {}),
        ...(max_people_per_group ? { max_people_per_group } : {}),
        ends_at: new Date(Date.now() + endsInMs).toISOString(),
        application_method: {
          ...discount,
          target_type: "items",
          allocation: "each",
          max_quantity: 10,
          target_rules: [{ attribute: "items.product.id", operator: "in", values: [productId] }],
        },
        rules: [{ attribute: "currency_code", operator: "in", values: ["thb"] }],
      },
    }),
    "create campaign"
  )
  await ok(await request.post(`${base}/campaigns/${campaign.id}/status`, { headers: admin, data: { status: "active" } }), "activate")
  return campaign.id as string
}
