"use server"

import { sdk } from "@lib/config"
import { friendlyErrorMessage } from "@lib/util/error-message"
import { isDigitalOnlyCart, safeCountryCode, SHIPPING_BILLING_COPY_KEY } from "@lib/util/digital-checkout"
import medusaError from "@lib/util/medusa-error"
import {
  ActionError,
  ActionResult,
  PaymentSessionResult,
  actionErrorMessage,
  actionFailure,
  paymentSessionResult,
} from "@lib/util/action-result"
import { checkoutConflictCode } from "@lib/util/checkout-error"
import { INSUFFICIENT_INVENTORY, isInsufficientInventory } from "@lib/util/insufficient-inventory"
import { isUncodedMedusaError } from "@lib/util/medusa-api-error"
import { PlaceOrderOutcome, placeOrderOutcome } from "@lib/util/place-order-outcome"
import { trimInvisible } from "@lib/util/trim-invisible"
import { checkoutAddressSchema } from "@lib/forms/checkout-address"
import { type FieldErrorMap, formDataToObject, toFieldErrors } from "@lib/forms/form-data"
import { HttpTypes } from "@medusajs/types"
import { revalidateTag } from "next/cache"
import { redirect } from "next/navigation"
import {
  getAuthHeaders,
  getCacheOptions,
  getCacheTag,
  getCartId,
  removeCartId,
} from "./cookies"
import { getRegion } from "./regions"
import { setCartCookie } from "./active-cart"
import { syncCartAffiliateToken } from "./affiliate"
import { getLocale } from "./locale-actions"
import { createPaymentSession } from "./payment"
import { findOrderIdByCart } from "./orders"
import { medusaFetch } from "./medusa-fetch"
import { expireSession, redirectIfSessionExpired } from "./session"
import { loginPathForAddToCart } from "@lib/util/pending-add-to-cart"
import { ADD_TO_CART_REJECTED } from "@lib/util/add-to-cart-error"
import { CART_ID_RE } from "@lib/util/login-return"
import { isSessionExpiredError } from "@lib/util/login-notice"
import {
  PAYMENT_ALREADY_COMPLETED,
  PAYMENT_COLLECTION_RESET,
  PromptPayPollState,
  promptPayPollState,
} from "@lib/util/payment-session"

/**
 * Retrieves a cart by its ID. If no ID is provided, it will use the cart ID from the cookies.
 * @param cartId - optional - The ID of the cart to retrieve.
 * @param fresh - skip Next's data cache. Client components re-reading the cart after a
 * mutation need it: the mutation's `revalidateTag` runs at the end of its action's response
 * stream, so a read the client starts as soon as the action resolves can still hit the
 * pre-mutation cache entry (CORE-19a).
 * @param distinguishUnreadable - CORE-97 (spec 01 กฎข้อ 153c — ทางของ nav): ไม่มี cookie/404 → `null` (ไม่มี cart)
 * แต่ error อื่น (5xx/network/401) → `undefined` (อ่านไม่ได้) แทนการรวมเป็น `null`; ผู้เรียกอื่นไม่ส่ง → `null` ทุก error เหมือนเดิม
 * @param includeCompleted - PAY-32 (spec 06 กฎข้อ 34a, ADR-045): cart ที่มี `completed_at` = ไม่มี cart (`null`) เว้นผู้เรียกส่ง option นี้
 * (เฉพาะหน้า cart และ checkout ที่ต้องรู้ว่าตะกร้าถูกสั่งซื้อไปแล้ว)
 * @param throwUnauthorized - PAY-32 (กฎข้อ 34b): 401 → throw error เดิม (ให้ server action ไปทาง login ของกฎข้อ 164a) แทน `undefined`
 * @returns The cart object if found, or null if not found.
 */
export async function retrieveCart<Distinguish extends boolean = false>(
  cartId?: string,
  fields?: string,
  {
    fresh = false,
    distinguishUnreadable,
    includeCompleted = false,
    throwUnauthorized = false,
  }: {
    fresh?: boolean
    distinguishUnreadable?: Distinguish
    includeCompleted?: boolean
    throwUnauthorized?: boolean
  } = {}
): Promise<HttpTypes.StoreCart | null | (Distinguish extends true ? undefined : never)> {
  const id = cartId || (await getCartId())
  fields ??=
    "*items, *region, *items.product, *items.variant, *items.thumbnail, *items.metadata, +items.total, +items.requires_shipping, *promotions, +shipping_methods.name" +
    // SFUI-24a (spec 01 กฎข้อ 158f): ภาษีที่ต้องบวกเพิ่มของรายการที่ไม่รวม VAT (price-breakdown)
    ", +items.tax_total, +shipping_methods.total, +shipping_methods.tax_total" +
    // EV-30 (spec 02 กฎข้อ 46b): ทุก column ของ shipping_address รวม metadata (marker billing_copy) — `+shipping_address.metadata`
    // ไม่อยู่ใน allow-list ของ /store/carts จึงถูกตัดทิ้งเงียบๆ
    ", *shipping_address"
  // PAY-32 (กฎข้อ 34a): ขอ `completed_at` เสมอ — ต้องมี `+` ไม่งั้นแทน default fields
  fields += ",+completed_at"

  if (!id) {
    return null
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  const next = {
    ...(await getCacheOptions("carts")),
  }

  return await sdk.client
    .fetch<HttpTypes.StoreCartResponse>(`/store/carts/${id}`, {
      method: "GET",
      query: {
        fields,
      },
      headers,
      ...(fresh ? { cache: "no-store" } : { next, cache: "force-cache" }),
    })
    .then(({ cart }: { cart: HttpTypes.StoreCart }) => (cart.completed_at && !includeCompleted ? null : cart))
    .catch((error: { status?: unknown } | null) => {
      if (throwUnauthorized && isSessionExpiredError(error)) {
        throw error
      }
      return distinguishUnreadable && error?.status !== 404
        ? (undefined as Distinguish extends true ? undefined : never)
        : null
    })
}

const CART_UNAVAILABLE = "ไม่สามารถสร้างหรือเรียกดูตะกร้าสินค้าได้ กรุณาลองใหม่อีกครั้ง"

export async function getOrSetCart(countryCode: string) {
  const region = await getRegion(countryCode)

  if (!region) {
    throw new Error(`ไม่พบภูมิภาคสำหรับประเทศ ${countryCode}`)
  }

  // PAY-32 (กฎข้อ 34b): อ่านสด — สร้าง cart ใหม่เฉพาะ `null` ที่ยืนยันแล้ว (ไม่มี cookie / 404 / complete แล้ว);
  // อ่านล้ม (5xx/network) → ล้มการเพิ่มสินค้า ไม่ถอยไปอ่าน cache ไม่แตะ cookie (กันสร้าง cart ใหม่ทับ cart จริงที่ยังไม่จบ);
  // 401 → throw ให้ addToCart ไปทาง login เดิม (กฎข้อ 164a)
  let cart = await retrieveCart(undefined, "id,region_id,metadata", {
    fresh: true,
    distinguishUnreadable: true,
    throwUnauthorized: true,
  })

  if (cart === undefined) {
    throw new Error(CART_UNAVAILABLE)
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  if (!cart) {
    const locale = await getLocale()
    const cartResp = await sdk.store.cart.create(
      { region_id: region.id, locale: locale || undefined },
      {},
      headers
    )
    cart = cartResp.cart

    // CORE-29 (กฎข้อ 86a): ตั้ง cookie + จำตะกร้าหลักไว้กู้หลัง login ใหม่ — เขียนล้มไม่ทำให้การสร้าง cart ล้ม
    await setCartCookie(cart.id)

    const cartCacheTag = await getCacheTag("carts")
    revalidateTag(cartCacheTag, { expire: 0 })
  }

  if (cart && cart?.region_id !== region.id) {
    await sdk.store.cart.update(cart.id, { region_id: region.id }, {}, headers)
    const cartCacheTag = await getCacheTag("carts")
    revalidateTag(cartCacheTag, { expire: 0 })
  }

  // AF-2: cookie `aff` → cart metadata.affiliate_token
  // AF-3b (กฎ 23): ใช้ metadata จาก cart ที่อ่าน/สร้างข้างบน ไม่อ่าน cart ซ้ำ
  await syncCartAffiliateToken(cart.id, cart.metadata, headers)

  return cart
}

export async function updateCart(data: HttpTypes.StoreUpdateCart) {
  const cartId = await getCartId()

  if (!cartId) {
    throw new Error("ไม่พบตะกร้าสินค้า กรุณาเพิ่มสินค้าลงตะกร้าก่อน")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.cart
    .update(cartId, data, {}, headers)
    .then(async ({ cart }: { cart: HttpTypes.StoreCart }) => {
      const cartCacheTag = await getCacheTag("carts")
      revalidateTag(cartCacheTag, { expire: 0 })

      const fulfillmentCacheTag = await getCacheTag("fulfillment")
      revalidateTag(fulfillmentCacheTag, { expire: 0 })

      return cart
    })
    .catch(medusaError)
}

// PAY-36 (spec 06 กฎข้อ 36a): คืนผลแทน throw (spec 01 กฎข้อ 72) — `redirect` ไปหน้า login (ยังไม่ login / 401) ยัง throw
export async function addToCart({
  variantId,
  quantity,
  countryCode,
  returnTo,
}: {
  variantId: string
  quantity: number
  countryCode: string
  /** CORE-104 (spec 01 กฎข้อ 165a): path + query ของหน้าที่กด — ยังไม่ login/JWT ใช้ไม่ได้ → หน้า login พก `return_to` (ตรวจด้วย safeReturnTo) */
  returnTo?: string
}): Promise<ActionResult<typeof ADD_TO_CART_REJECTED>> {
  if (!variantId) {
    throw new Error("ไม่พบตัวเลือกสินค้าที่จะเพิ่มลงตะกร้า")
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  // CORE-6: ไม่มี guest — ยังไม่ล็อกอินให้ไปหน้า login พร้อม variant ที่ค้างไว้
  const loginPath = loginPathForAddToCart(countryCode, variantId, quantity, { returnTo })
  if (!("authorization" in headers)) {
    redirect(loginPath)
  }

  // CORE-102 (กฎข้อ 164a): มี JWT แต่ backend ตอบ 401 → ล้าง JWT แล้วไปหน้า login เดิมพร้อม notice (ไม่ throw `Unauthorized` เงียบๆ)
  // PAY-36: อ่าน/สร้าง cart ล้ม (CART_UNAVAILABLE, 5xx/network) = ระบบล้ม → "failed"
  let cart: Awaited<ReturnType<typeof getOrSetCart>>
  try {
    cart = await getOrSetCart(countryCode)
  } catch (error) {
    await redirectIfSessionExpired(error, loginPath)
    console.error(error)
    return { error: "failed" }
  }

  try {
    await sdk.store.cart.createLineItem(
      cart.id,
      {
        variant_id: variantId,
        quantity,
      },
      {},
      headers
    )
  } catch (error) {
    await redirectIfSessionExpired(error, loginPath)
    // PAY-36: 4xx อื่น (เกินสต็อก/variant ใช้ไม่ได้) = backend ปฏิเสธ; 403 → unauthorized; 5xx/network → failed
    const status = (error as { status?: unknown } | null)?.status
    if (typeof status === "number" && status >= 400 && status < 500 && status !== 403) {
      console.error(error)
      return { error: ADD_TO_CART_REJECTED }
    }
    return actionFailure(error)
  }

  const cartCacheTag = await getCacheTag("carts")
  revalidateTag(cartCacheTag, { expire: 0 })

  const fulfillmentCacheTag = await getCacheTag("fulfillment")
  revalidateTag(fulfillmentCacheTag, { expire: 0 })

  return { ok: true }
}

// CORE-4i (spec 01 กฎข้อ 72): คืนผลแทนการ throw ผ่าน helper กลาง (แบบ deleteLineItem ของกฎข้อ 68)
export async function updateLineItem({
  lineId,
  quantity,
}: {
  lineId: string
  quantity: number
}): Promise<ActionResult<typeof INSUFFICIENT_INVENTORY | typeof PAYMENT_ALREADY_COMPLETED>> {
  const headers = {
    ...(await getAuthHeaders()),
  }

  // qa #160 D-1: ไม่มี JWT → middleware ล้าง `_medusa_cart_id` ไปแล้ว จึงต้องเช็กก่อน cart id
  if (!("authorization" in headers)) {
    return { error: "unauthorized" }
  }

  const cartId = await getCartId()

  if (!lineId || !cartId) {
    return { error: "failed" }
  }

  try {
    // CORE-82 (กฎข้อ 140, ADR-028): medusaFetch ให้ code ของ error ที่ SDK ทิ้ง; CORE-94: ส่ง header ที่อ่านแล้ว (ไม่อ่าน cookie ซ้ำ)
    await medusaFetch(`/store/carts/${cartId}/line-items/${lineId}`, { quantity }, headers)
  } catch (error) {
    // CORE-48 (กฎข้อ 106a): 400 stock ไม่พอของ Medusa → code ของตัวเอง (ไม่ใช่ 409 ของ CHECKOUT_CONFLICTS) ก่อน helper กลาง
    if (isInsufficientInventory(error)) {
      return { error: INSUFFICIENT_INVENTORY }
    }
    // PAY-30 (spec 06 กฎข้อ 32a): 409 PAYMENT_ALREADY_COMPLETED (guard PAY-28) → ข้อความของกฎข้อ 30d
    return actionFailure(error, [PAYMENT_ALREADY_COMPLETED])
  }

  const cartCacheTag = await getCacheTag("carts")
  revalidateTag(cartCacheTag, { expire: 0 })

  const fulfillmentCacheTag = await getCacheTag("fulfillment")
  revalidateTag(fulfillmentCacheTag, { expire: 0 })

  return { ok: true }
}

// CORE-19d (spec 01 กฎข้อ 68): คืนผลแทนการ throw — Next ใน production ซ่อน error ที่ throw จาก server action
// client จึงแยก 401/403 (`FetchError.status`) ไม่ได้ถ้า throw
// PAY-30 (spec 06 กฎข้อ 32a): 409 PAYMENT_ALREADY_COMPLETED (guard PAY-28) → ข้อความของกฎข้อ 30d
export type DeleteLineItemResult = ActionResult<typeof PAYMENT_ALREADY_COMPLETED>

export async function deleteLineItem(lineId: string): Promise<DeleteLineItemResult> {
  if (!lineId) {
    return { error: "failed" }
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  // qa #160 D-1: ไม่มี JWT (หมดอายุ/ถูกลบ) → middleware ล้าง `_medusa_cart_id` ไปแล้ว จึงต้องเช็กก่อน cart id
  if (!("authorization" in headers)) {
    return { error: "unauthorized" }
  }

  const cartId = await getCartId()

  if (!cartId) {
    return { error: "failed" }
  }

  try {
    // PAY-30 (กฎข้อ 32a, ADR-028): medusaFetch แบบ DELETE ให้ code ของ 409 ที่ SDK ทิ้ง
    await medusaFetch(`/store/carts/${cartId}/line-items/${lineId}`, undefined, headers, { method: "DELETE" })
  } catch (error) {
    return actionFailure(error, [PAYMENT_ALREADY_COMPLETED])
  }

  const cartCacheTag = await getCacheTag("carts")
  revalidateTag(cartCacheTag, { expire: 0 })

  const fulfillmentCacheTag = await getCacheTag("fulfillment")
  revalidateTag(fulfillmentCacheTag, { expire: 0 })

  return { ok: true }
}

// CORE-4i-b (กฎข้อ 72): คืนผลแทนการ throw ผ่าน helper กลาง
export async function setShippingMethod({
  cartId,
  shippingMethodId,
}: {
  cartId: string
  shippingMethodId: string
}): Promise<ActionResult<typeof PAYMENT_ALREADY_COMPLETED>> {
  const headers = {
    ...(await getAuthHeaders()),
  }

  try {
    // PAY-30 (spec 06 กฎข้อ 32a, ADR-028): medusaFetch ให้ code ของ 409 PAYMENT_ALREADY_COMPLETED ที่ SDK ทิ้ง
    await medusaFetch(`/store/carts/${cartId}/shipping-methods`, { option_id: shippingMethodId }, headers)
  } catch (error) {
    return actionFailure(error, [PAYMENT_ALREADY_COMPLETED])
  }

  const cartCacheTag = await getCacheTag("carts")
  revalidateTag(cartCacheTag, { expire: 0 })
  return { ok: true }
}

/** PAY-14 (spec 06 กฎข้อ 16 a2): 404 = collection ถูกถอดแล้ว หรือ session ที่ guard อ่านไว้ถูก compensation ลบระหว่างรอ lock `cart_id` */
const PAYMENT_SESSION_NOT_FOUND = "PAYMENT_SESSION_NOT_FOUND"

/**
 * สร้าง session ผ่าน `createPaymentSession` แล้ว revalidate cart เมื่อสำเร็จ (ผลผ่าน helper กลางของ Q-C2)
 * PAY-9: 409 `PAYMENT_COLLECTION_RESET` / PAY-14: 404 → revalidate cart แล้วคืนเป็น code แยกให้ `initiatePaymentSession` ลองซ้ำ
 */
async function createCartPaymentSession(
  collectionId: string,
  providerId: string
): Promise<PaymentSessionResult | typeof PAYMENT_COLLECTION_RESET | typeof PAYMENT_SESSION_NOT_FOUND> {
  const res = await createPaymentSession(collectionId, providerId)
  const retry =
    res.status === 409 && res.code === PAYMENT_COLLECTION_RESET
      ? PAYMENT_COLLECTION_RESET
      : res.status === 404
        ? PAYMENT_SESSION_NOT_FOUND
        : null
  if (retry) {
    // cart ใน cache ยังชี้ collection ที่ถูกถอดแล้ว (ยิงซ้ำ = 404 จาก ownership) → revalidate ทันทีไม่ว่าการลองซ้ำจะสำเร็จหรือไม่
    revalidateTag(await getCacheTag("carts"), { expire: 0 })
    return retry
  }
  const result = paymentSessionResult(res)
  if ("ok" in result) {
    revalidateTag(await getCacheTag("carts"), { expire: 0 })
  }
  return result
}

/** collection ของ cart ด้วย `POST /store/payment-collections` ของ Medusa (คืน collection ที่ผูกกับ cart อยู่ หรือสร้างใหม่ — แบบ js-sdk) */
async function cartPaymentCollectionId(cartId: string): Promise<string | { error: ActionError }> {
  try {
    const { payment_collection } = await sdk.client.fetch<HttpTypes.StorePaymentCollectionResponse>(
      `/store/payment-collections`,
      { method: "POST", headers: { ...(await getAuthHeaders()) }, body: { cart_id: cartId } }
    )
    return payment_collection.id
  } catch (error) {
    return actionFailure(error)
  }
}

/**
 * CORE-4i-b (กฎข้อ 72, Q-C2 = (ก)): ผลรูปแบบเดียวกับหน้า `/account/orders/:id/pay` — ใช้ `createPaymentSession` (fetch ตรง)
 * แทน `sdk.store.payment.initiatePaymentSession` เพราะ `FetchError` ไม่เก็บ `code` ของ 409 `PAYMENT_ALREADY_COMPLETED`;
 * data ของกฎข้อ 5 (บัตร = card) ใส่ใน `createPaymentSession`; cart ที่ยังไม่มี collection สร้างก่อนด้วย route ของ Medusa (แบบ js-sdk)
 * PAY-9 (spec 06 กฎข้อ 11, ADR-025): 409 `PAYMENT_COLLECTION_RESET` = backend ถอด collection ที่ถูกคืนเงินออกจาก cart แล้ว
 * → ขอ collection ปัจจุบันของ cart จาก route ของ Medusa (ไม่มี = สร้างใหม่) แล้วลองซ้ำ **1 ครั้ง**; ได้ code เดิมอีก → `"failed"`
 * PAY-14 (spec 06 กฎข้อ 16 a2 — ทางที่เลือกแทนการแก้ guard): 404 ทำแบบเดียวกัน — การลองซ้ำผ่าน reset middleware ด้วยสถานะหลัง compensation
 */
export async function initiatePaymentSession(
  cart: HttpTypes.StoreCart,
  { provider_id }: Pick<HttpTypes.StoreInitializePaymentSession, "provider_id">
): Promise<PaymentSessionResult> {
  // PAY-14: 404 และ PAYMENT_COLLECTION_RESET ลองซ้ำได้อย่างละ 1 ครั้ง (404 → reset → session ใหม่ = 3 request)
  const retried = new Set<string>()
  let collectionId = cart.payment_collection?.id
  for (;;) {
    const id = collectionId ?? (await cartPaymentCollectionId(cart.id))
    if (typeof id !== "string") {
      return id
    }
    const result = await createCartPaymentSession(id, provider_id)
    if (typeof result !== "string") {
      return result
    }
    if (retried.has(result)) {
      console.error("payment session failed: retried twice", result, cart.id)
      return { error: "failed" }
    }
    retried.add(result)
    collectionId = undefined
  }
}

/**
 * PAY-6b (spec 06 กฎข้อ 7A, AC-12): สร้าง session PromptPay ใหม่ตอน QR หมดอายุ — 409 `PAYMENT_ALREADY_COMPLETED` (ชำระไปแล้ว)
 * เป็น code ที่ผู้เรียกแยกทาง (CORE-4i-b: ผลผ่าน helper กลาง); PAY-9 `PAYMENT_COLLECTION_RESET` ไม่ลองซ้ำ → `"failed"`
 */
export async function renewPromptPaySession(
  cart: HttpTypes.StoreCart,
  providerId: string
): Promise<PaymentSessionResult> {
  const collectionId = cart.payment_collection?.id
  if (!collectionId) {
    return { error: "failed" }
  }
  const result = await createCartPaymentSession(collectionId, providerId)
  return typeof result === "string" ? { error: "failed" } : result
}

/**
 * PAY-2: สถานะการชำระ PromptPay ของ cart (อ่านอย่างเดียว ไม่ cache) — order ถูกสร้างโดย webhook
 * (spec 06 กฎข้อ 3) storefront แค่ poll จน cart ถูก complete
 */
export async function getPromptPayState(
  cartId: string
): Promise<PromptPayPollState> {
  const headers = {
    ...(await getAuthHeaders()),
  }

  let expired = false
  const cart = await sdk.client
    .fetch<HttpTypes.StoreCartResponse>(`/store/carts/${cartId}`, {
      method: "GET",
      // PAY-6c: `*payment_collection` (อยู่ใน defaults ของ store cart 2.22.1) ให้ captured_amount/refunded_amount เป็นสัญญาณ "คืนเงินแล้ว"
      query: { fields: "id,completed_at,*payment_collection,*payment_collection.payment_sessions" },
      headers,
      cache: "no-store",
    })
    .then(({ cart }) => cart)
    .catch((error) => {
      expired = isSessionExpiredError(error)
      return null
    })

  // PAY-29 (กฎข้อ 31d): 401 = session หมด → ล้าง JWT (spec 01 กฎข้อ 164a) ให้ client ตัดสินจากสถานะ PI; error อื่น → pending เดิม
  if (expired) {
    await expireSession()
    return "unauthorized"
  }
  return promptPayPollState(cart)
}

// CORE-4i (กฎข้อ 72): คืนผลแทนการ throw — 409 PROMOTION_NOT_COMBINABLE เป็น code ที่ UI แยกข้อความ
// PAY-28 (spec 06 กฎข้อ 30d): 409 PAYMENT_ALREADY_COMPLETED = ชำระแล้วรอ webhook แก้ตะกร้าไม่ได้ (ADR-036)
export type ApplyPromotionsResult = ActionResult<
  "PROMOTION_NOT_COMBINABLE" | typeof PAYMENT_ALREADY_COMPLETED,
  { codes: string[] }
>

export async function applyPromotions(codes: string[]): Promise<ApplyPromotionsResult> {
  const headers = {
    ...(await getAuthHeaders()),
  }

  // qa #160 D-1: ไม่มี JWT → middleware ล้าง `_medusa_cart_id` ไปแล้ว จึงต้องเช็กก่อน cart id
  if (!("authorization" in headers)) {
    return { error: "unauthorized" }
  }

  const cartId = await getCartId()

  if (!cartId) {
    return { error: "failed" }
  }

  let cart: HttpTypes.StoreCart
  try {
    // CORE-82 (กฎข้อ 140, ADR-028): medusaFetch ให้ code ของ 409 ที่ SDK ทิ้ง
    // CORE-94 (กฎข้อ 150b): ส่ง header ที่อ่านแล้ว (ไม่อ่าน cookie ซ้ำ)
    cart = (await medusaFetch<HttpTypes.StoreCartResponse>(`/store/carts/${cartId}`, { promo_codes: codes }, headers)).cart
  } catch (error) {
    return actionFailure(error, ["PROMOTION_NOT_COMBINABLE", PAYMENT_ALREADY_COMPLETED])
  }

  const cartCacheTag = await getCacheTag("carts")
  revalidateTag(cartCacheTag, { expire: 0 })

  const fulfillmentCacheTag = await getCacheTag("fulfillment")
  revalidateTag(fulfillmentCacheTag, { expire: 0 })

  // CORE-4g (กฎข้อ 63b): code ที่ใช้ไม่ได้ (เช่น campaign หมดอายุ) Medusa ตอบ 200 แต่ไม่ใส่ใน promotions
  // — คืน code ที่อยู่ใน cart จริงให้ผู้เรียกตรวจ
  return { ok: true, codes: (cart.promotions ?? []).flatMap((p) => (p.code ? [p.code] : [])) }
}

export async function applyGiftCard(code: string) {
  //   const cartId = getCartId()
  //   if (!cartId) return "No cartId cookie found"
  //   try {
  //     await updateCart(cartId, { gift_cards: [{ code }] }).then(() => {
  //       revalidateTag("cart")
  //     })
  //   } catch (error: any) {
  //     throw error
  //   }
}

export async function removeDiscount(code: string) {
  // const cartId = getCartId()
  // if (!cartId) return "No cartId cookie found"
  // try {
  //   await deleteDiscount(cartId, code)
  //   revalidateTag("cart")
  // } catch (error: any) {
  //   throw error
  // }
}

export async function removeGiftCard(
  codeToRemove: string,
  giftCards: any[]
  // giftCards: GiftCard[]
) {
  //   const cartId = getCartId()
  //   if (!cartId) return "No cartId cookie found"
  //   try {
  //     await updateCart(cartId, {
  //       gift_cards: [...giftCards]
  //         .filter((gc) => gc.code !== codeToRemove)
  //         .map((gc) => ({ code: gc.code })),
  //     }).then(() => {
  //       revalidateTag("cart")
  //     })
  //   } catch (error: any) {
  //     throw error
  //   }
}

export async function submitPromotionForm(
  currentState: unknown,
  formData: FormData
) {
  const code = formData.get("code") as string
  const result = await applyPromotions([code])
  if ("error" in result) {
    // CORE-4e (กฎข้อ 55) / CORE-4i (กฎข้อ 72): แสดงข้อความไทยจากผลที่คืน
    return actionErrorMessage(result.error, "ใช้โค้ดส่วนลดไม่สำเร็จ กรุณาตรวจสอบโค้ดแล้วลองอีกครั้ง")
  }
}

const ADDRESS_SAVE_FAILED = "บันทึกที่อยู่ไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง"

// TODO: Pass a POJO instead of a form entity here
// SFUI-26f (spec 09 กฎ 98): error ที่ระบุช่องได้ → `fieldErrors` (key = name ใน FormData), ที่ไม่ผูกช่อง → `error`
export type SetAddressesState = { error: string | null; fieldErrors?: FieldErrorMap }

export async function setAddresses(_currentState: unknown, formData: FormData): Promise<SetAddressesState> {
  if (!formData) {
    return { error: "ไม่พบข้อมูลที่อยู่ กรุณากรอกใหม่อีกครั้ง" }
  }
  const cartId = await getCartId()
  if (!cartId) {
    return { error: "ไม่พบตะกร้าสินค้า กรุณาเพิ่มสินค้าลงตะกร้าก่อน" }
  }
  // SFUI-26f (กฎ 96b, 102a): schema เดียวกับฝั่ง client ก่อนเรียก Medusa — ช่องว่างล้วน/อีเมลผิดรูปแบบ → error ใต้ช่อง
  const parsed = checkoutAddressSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) {
    return { error: null, fieldErrors: toFieldErrors(parsed.error) }
  }
  let digitalOnly: boolean
  try {
    // EV-7d (spec 02 กฎข้อ 28b): ตัดสิน digital-only จาก cart ฝั่ง server ไม่รับ flag จากฟอร์ม
    const { cart } = await sdk.store.cart.retrieve(
      cartId,
      { fields: "id,items.requires_shipping" },
      await getAuthHeaders()
    )
    digitalOnly = isDigitalOnlyCart(cart)

    // ฟอร์มที่แสดงอยู่เป็นคนละแบบกับ cart ล่าสุด (เช่นแก้ตะกร้าจากอีกแท็บ — ไม่มีช่องที่อยู่ของแบบนั้นเลย) → ไม่บันทึกที่อยู่ว่างทับ
    if (!formData.has(digitalOnly ? "billing_address.address_1" : "shipping_address.address_1")) {
      return { error: "ตะกร้าสินค้ามีการเปลี่ยนแปลง กรุณาโหลดหน้าใหม่แล้วกรอกที่อยู่อีกครั้ง" }
    }

    // EV-7c (spec 02 กฎข้อ 24b): cart digital-only กรอกเฉพาะที่อยู่สำหรับใบเสร็จ/ใบกำกับภาษี แล้วใช้เป็น
    // shipping_address ด้วย เพื่อให้ Tax module ของ Medusa คำนวณ VAT จากที่อยู่ — ข้ามขั้น delivery
    const shippingAddress = digitalOnly ? null : addressFrom(formData, "shipping_address")
    const billingAddress =
      shippingAddress && formData.get("same_as_billing") === "on"
        ? shippingAddress
        : addressFrom(formData, "billing_address")

    // PAY-30 (spec 06 กฎข้อ 32a, ADR-028): medusaFetch แทน updateCart (SDK) เพื่อได้ code ของ 409 PAYMENT_ALREADY_COMPLETED
    // EV-30 (spec 02 กฎข้อ 46a): marker ตั้งที่นี่เท่านั้น (ไม่อ่านจาก FormData) — copy ก่อนใส่ metadata เพราะ digital-only/same_as_billing
    // ใช้ object เดียวกับ billing; ส่ง false เสมอสำหรับฟอร์มจัดส่ง กัน metadata เดิมคง true
    await medusaFetch(
      `/store/carts/${cartId}`,
      {
        email: formData.get("email"),
        shipping_address: {
          ...(shippingAddress ?? billingAddress),
          metadata: { [SHIPPING_BILLING_COPY_KEY]: digitalOnly },
        },
        billing_address: billingAddress,
      },
      await getAuthHeaders()
    )
  } catch (e: unknown) {
    // PAY-30 (กฎข้อ 32a): ชำระแล้วรอ webhook → ข้อความของกฎข้อ 30d (ผ่าน actionErrorMessage) เฉพาะ code นี้
    if (checkoutConflictCode(e) === PAYMENT_ALREADY_COMPLETED) {
      return { error: actionErrorMessage(PAYMENT_ALREADY_COMPLETED, ADDRESS_SAVE_FAILED) }
    }
    // CORE-4e (กฎข้อ 55): message ของ Medusa เป็นอังกฤษ — แสดงข้อความไทย
    return { error: friendlyErrorMessage(e, ADDRESS_SAVE_FAILED) }
  }

  // updateCart เดิม: revalidate cart + fulfillment หลังบันทึกที่อยู่
  revalidateTag(await getCacheTag("carts"), { expire: 0 })
  revalidateTag(await getCacheTag("fulfillment"), { expire: 0 })

  // EV-7d (กฎข้อ 28c): country จาก URL ผ่าน safeCountryCode; ใช้ไม่ได้ → path ภายในร้าน ให้ middleware เลือกประเทศ (กัน open redirect)
  const countryCode = safeCountryCode(formData.get("checkout_country_code"))
  redirect(
    `${countryCode ? `/${countryCode}` : ""}/checkout?step=${digitalOnly ? "payment" : "delivery"}`
  )
}

function addressFrom(formData: FormData, prefix: "shipping_address" | "billing_address") {
  const field = (name: string) => formData.get(`${prefix}.${name}`)
  // CORE-52/CORE-58/CORE-63 (กฎข้อ 110b, 116a, 121a): ตัด white space + zero-width ทุกช่องข้อความ — ช่องบังคับว่างหลังตัด = ยังไม่ได้กรอก,
  // ช่องไม่บังคับว่างหลังตัดส่ง ""; country_code มาจาก select ไม่แตะ
  const text = (name: string) => trimInvisible(String(field(name) ?? ""))
  return {
    first_name: text("first_name"),
    last_name: text("last_name"),
    address_1: text("address_1"),
    address_2: text("address_2"),
    company: text("company"),
    postal_code: text("postal_code"),
    city: text("city"),
    country_code: field("country_code"),
    province: text("province"),
    phone: text("phone"),
  } as HttpTypes.StoreAddAddress
}

/**
 * AF-3b (spec 05 กฎ 23): sync cookie `aff` ลง cart ก่อนยืนยันการชำระที่ webhook อาจ complete cart เอง (Stripe/PromptPay)
 * ใช้ `metadata` ของ cart ที่หน้า checkout อ่านไว้แล้ว — POST เฉพาะเมื่อค่าต่าง ไม่อ่าน cart เพิ่ม
 */
export async function syncCartAffiliate(
  cartId: string,
  cartMetadata: HttpTypes.StoreCart["metadata"]
) {
  await syncCartAffiliateToken(cartId, cartMetadata, {
    ...(await getAuthHeaders()),
  })
}

// สำเร็จ = redirect ของ Next (throw) จึงไม่มีผล ok; CORE-76 (กฎข้อ 134 a2): ล้ม → kind จาก placeOrderOutcome (allow-list)
export type PlaceOrderResult = PlaceOrderOutcome

/**
 * Places an order for a cart. If no cart ID is provided, it will use the cart ID from the cookies.
 * @param cartId - optional - The ID of the cart to place an order for.
 * @param cartMetadata - optional - `metadata` ของ cart ที่ผู้เรียกอ่านอยู่แล้ว (AF-3b กฎ 23): ส่งมา → sync cookie `aff`
 * ลง cart ก่อน complete เมื่อค่าต่าง; ไม่ส่ง (cart ถูก complete โดย webhook แล้ว เช่น PromptPay) → ไม่ sync
 * @param countryCode - optional - country ใน URL ของหน้า checkout (EV-7c กฎข้อ 24c, EV-7d กฎข้อ 28c) — ไม่ส่ง/ไม่ผ่าน
 * `safeCountryCode` → path ภายในร้าน ให้ middleware เลือกประเทศ (ไม่อ่านจาก shipping address)
 * @returns The cart object if the order was successful, or null if not.
 */
export async function placeOrder(
  cartId?: string,
  cartMetadata?: HttpTypes.StoreCart["metadata"],
  countryCode?: string
): Promise<PlaceOrderResult> {
  const id = cartId || (await getCartId())

  if (!id) {
    return { kind: "failed" }
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  if (cartMetadata !== undefined) {
    await syncCartAffiliateToken(id, cartMetadata, headers)
  }

  let cartRes: HttpTypes.StoreCompleteCartResponse
  try {
    // CORE-82 (กฎข้อ 140, ADR-028): medusaFetch ให้ code ของ error ที่ SDK ทิ้ง
    cartRes = await medusaFetch<HttpTypes.StoreCompleteCartResponse>(`/store/carts/${id}/complete`)
  } catch (error) {
    // CORE-52 (กฎข้อ 110a): ตะกร้าถูกล้างจากอีกแท็บ — Medusa ไม่สร้าง order; พาไปหน้าตะกร้าแทนข้อความ error
    if (isUncodedMedusaError(error, "EMPTY_CART_COMPLETION")) {
      revalidateTag(await getCacheTag("carts"), { expire: 0 })
      const cartCountry = safeCountryCode(countryCode)
      redirect(`${cartCountry ? `/${cartCountry}` : ""}/cart`)
    }
    // FS-15/FS-22 (spec 03 กฎข้อ 20c, 27) / CORE-4i-b (กฎข้อ 72) / CORE-76 (กฎข้อ 134 a2): kind ตาม allow-list — UI แสดงจาก kind
    const outcome = placeOrderOutcome(error)
    if (outcome.kind === "failed") console.error(error)
    // PAY-29 (กฎข้อ 31a): 401 = session หมด → ล้าง JWT (spec 01 กฎข้อ 164a; 403 ไม่ล้าง — กฎข้อ 25d) ไม่ redirect ใน action:
    // ผู้เรียกฝั่ง client ตัดสินปลายทางจาก `paid`
    if (outcome.kind === "unauthorized" && isSessionExpiredError(error)) {
      await expireSession()
      return { kind: "unauthorized", expired: true }
    }
    return outcome
  }
  revalidateTag(await getCacheTag("carts"), { expire: 0 })

  if (cartRes.type === "order") {
    const orderCountry = safeCountryCode(countryCode)

    const orderCacheTag = await getCacheTag("orders")
    revalidateTag(orderCacheTag, { expire: 0 })

    removeCartId()
    redirect(`${orderCountry ? `/${orderCountry}` : ""}/order/${cartRes.order.id}/confirmed`)
  }

  // Medusa คืน cart (ยังไม่ได้ order — เช่น authorize payment ไม่ผ่าน)
  console.error("placeOrder: cart not completed", cartRes.error)
  return { kind: "failed" }
}

/**
 * PAY-33 (spec 06 กฎข้อ 34g, ADR-045 ภาคผนวก ก): ปุ่ม "ดูคำสั่งซื้อ" ใน notice ของ /cart (`<form action>` — ส่งได้แบบไม่มี JS)
 * ลบ cookie cart เฉพาะเมื่อครบ: (1) มี JWT (2) cookie = `cart_id` ที่ส่งมา (3) อ่าน cart สดเห็น `completed_at` (4) พบ order ของ cart นั้น
 * — `completed_at` ถูกตั้งก่อน authorize และถอนกลับได้ จึงต้องพบ order ด้วย; ไม่ครบ → ไม่ลบ แต่พาไปปลายทางเสมอ
 * idempotent: ส่งซ้ำหลังลบแล้ว cookie ไม่ตรง (ข้อ 2) → ไม่ลบซ้ำ ไปปลายทางเดิม
 */
export async function viewCompletedCartOrders(formData: FormData): Promise<void> {
  const rawCartId = formData.get("cart_id")
  const cartId = typeof rawCartId === "string" && CART_ID_RE.test(rawCartId) ? rawCartId : undefined
  // EV-7d (กฎข้อ 28c): country จากฟอร์มผ่าน safeCountryCode; ใช้ไม่ได้ → path ภายในร้าน ให้ middleware เลือกประเทศ (กัน open redirect)
  const countryCode = safeCountryCode(formData.get("country_code"))
  const prefix = countryCode ? `/${countryCode}` : ""

  // กฎ 5 ของ CLAUDE.md: ไม่มี JWT = ไม่เรียก backend ไม่ลบ (หน้า /account/orders บังคับ login อยู่แล้ว)
  const authenticated = "authorization" in (await getAuthHeaders())
  const orderId = cartId && authenticated ? await findOrderIdByCart(cartId) : null

  if (orderId && (await getCartId()) === cartId) {
    const cart = await retrieveCart(cartId, "id", { fresh: true, includeCompleted: true })
    if (cart && cart.id === cartId && cart.completed_at) {
      await removeCartId()
      revalidateTag(await getCacheTag("carts"), { expire: 0 })
    }
  }

  redirect(orderId ? `${prefix}/order/${orderId}/confirmed` : `${prefix}/account/orders`)
}

/**
 * Updates the countrycode param and revalidates the regions cache
 * @param regionId
 * @param countryCode
 */
export async function updateRegion(countryCode: string, currentPath: string) {
  const cartId = await getCartId()
  const region = await getRegion(countryCode)

  if (!region) {
    throw new Error(`ไม่พบภูมิภาคสำหรับประเทศ ${countryCode}`)
  }

  if (cartId) {
    await updateCart({ region_id: region.id })
    const cartCacheTag = await getCacheTag("carts")
    revalidateTag(cartCacheTag, { expire: 0 })
  }

  const regionCacheTag = await getCacheTag("regions")
  revalidateTag(regionCacheTag, { expire: 0 })

  const productsCacheTag = await getCacheTag("products")
  revalidateTag(productsCacheTag, { expire: 0 })

  redirect(`/${countryCode}${currentPath}`)
}

export async function listCartOptions() {
  const cartId = await getCartId()
  const headers = {
    ...(await getAuthHeaders()),
  }
  const next = {
    ...(await getCacheOptions("shippingOptions")),
  }

  return await sdk.client.fetch<{
    shipping_options: HttpTypes.StoreCartShippingOption[]
  }>("/store/shipping-options", {
    query: { cart_id: cartId },
    next,
    headers,
    cache: "force-cache",
  })
}
