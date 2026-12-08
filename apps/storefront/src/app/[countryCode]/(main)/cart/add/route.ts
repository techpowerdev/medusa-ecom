import { sdk } from "@lib/config"
import { getOrSetCart } from "@lib/data/cart"
import { getAuthHeaders } from "@lib/data/cookies"
import {
  clampLineItemQuantity,
  loginPathForAddToCart,
} from "@lib/util/pending-add-to-cart"
import { getRegion } from "@lib/data/regions"
import { HttpTypes } from "@medusajs/types"
import { activateCart } from "@lib/util/server-cart"
import { getRequestOrigin } from "@lib/util/site"
import { friendlyErrorMessage } from "@lib/util/error-message"
// PAY-34 (spec 06 กฎข้อ 35b): อ่าน/เพิ่มล้มชั่วคราว (5xx/network) — ไม่สร้าง cart ใหม่ทับ cart เดิม ให้ลูกค้าลองใหม่
// (ข้อความร่วมกับ PDP — PAY-36 กฎข้อ 36b)
import { ADD_TO_CART_RETRY } from "@lib/util/add-to-cart-error"
import { expireSession } from "@lib/data/session"
import { isSessionExpiredError, withSessionExpiredNotice } from "@lib/util/login-notice"
import { isEqual } from "lodash"
import { NextRequest, NextResponse } from "next/server"

// qa CORE-4c2 D-1: ไม่ส่งข้อความดิบของ Medusa (เช่น "Variants … do not exist") — log ไว้ฝั่ง server แทน
const ADD_FAILED =
  "เพิ่มสินค้าลงตะกร้าไม่สำเร็จ สินค้าหรือตัวเลือกที่เลือกอาจไม่มีอยู่หรือหมดแล้ว"

const resolveVariantId = async (form: FormData, regionId: string) => {
  const productId = form.get("product_id")?.toString()
  const selectedOptions: Record<string, string> = {}
  form.forEach((value, key) => {
    const match = key.match(/^options\[(.+)\]$/)
    if (match) {
      selectedOptions[match[1]] = value.toString()
    }
  })

  if (!productId || Object.keys(selectedOptions).length === 0) {
    return form.get("variant_id")?.toString() || undefined
  }

  const { product } = await sdk.store.product.retrieve(productId, {
    region_id: regionId,
    fields: "id,*variants,*variants.options",
  })

  return product.variants?.find((variant: HttpTypes.StoreProductVariant) =>
    isEqual(
      Object.fromEntries(
        (variant.options ?? []).map((o) => [o.option_id, o.value])
      ),
      selectedOptions
    )
  )?.id
}

const isClientError = (error: unknown) => {
  const status = (error as { status?: unknown } | null)?.status
  return typeof status === "number" && status >= 400 && status < 500
}

/** No-JavaScript add-to-cart: the product page form posts here. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ countryCode: string }> }
) {
  const { countryCode } = await params
  const region = await getRegion(countryCode)
  if (!region) {
    return new NextResponse("ไม่รู้จักรหัสประเทศนี้", { status: 404 })
  }

  const form = await request.formData()
  const quantity = clampLineItemQuantity(form.get("quantity")?.toString())

  let variantId: string | undefined
  try {
    variantId = await resolveVariantId(form, region.id)
  } catch (error) {
    // PAY-36 (spec 06 กฎข้อ 36e): 404 = ไม่มีสินค้านี้; อื่นๆ (5xx/network) = ระบบล้ม → 503 ให้ลองใหม่
    if ((error as { status?: unknown } | null)?.status === 404) {
      return new NextResponse("ไม่พบสินค้า", { status: 404 })
    }
    console.error(error)
    return new NextResponse(ADD_TO_CART_RETRY, { status: 503 })
  }
  if (!variantId) {
    return new NextResponse("กรุณาเลือกตัวเลือกสินค้าที่ถูกต้อง", { status: 400 })
  }

  // CORE-6: ไม่มี guest — ยังไม่ล็อกอินให้ไปหน้า login พร้อม variant ที่ค้างไว้
  const loginPath = loginPathForAddToCart(countryCode, variantId, quantity)
  const headers = await getAuthHeaders()
  if (!("authorization" in headers)) {
    return NextResponse.redirect(`${getRequestOrigin(request)}${loginPath}`, 303)
  }
  // CORE-102 (spec 01 กฎข้อ 164a): JWT ใช้ไม่ได้ (401) → ล้าง JWT แล้วไปหน้า login เดิมพร้อม notice — ไม่ลอง cart ใหม่
  const sessionExpired = async () => {
    await expireSession()
    return NextResponse.redirect(`${getRequestOrigin(request)}${withSessionExpiredNotice(loginPath)}`, 303)
  }

  // PAY-34 (spec 06 กฎข้อ 35a/d): getOrSetCart สร้าง cart ใหม่ + ตั้ง cookie เฉพาะเมื่อยืนยันแล้วว่า cart เดิมใช้ไม่ได้
  // (ไม่มี cookie/404/complete แล้ว) และ sync cookie `aff` เอง; อ่านล้ม → throw โดยไม่แตะ cookie
  let cart: HttpTypes.StoreCart
  try {
    cart = await getOrSetCart(countryCode)
  } catch (error) {
    if (isSessionExpiredError(error)) {
      return sessionExpired()
    }
    console.error(error)
    return new NextResponse(ADD_TO_CART_RETRY, { status: 503 })
  }

  // ไม่ retry ด้วย cart ใหม่ไม่ว่าล้มด้วยเหตุใด (กฎข้อ 35b)
  try {
    await sdk.store.cart.createLineItem(cart.id, { variant_id: variantId, quantity }, {}, headers)
  } catch (error) {
    if (isSessionExpiredError(error)) {
      return sessionExpired()
    }
    console.error(error)
    return isClientError(error)
      ? new NextResponse(friendlyErrorMessage(error, ADD_FAILED), { status: 400 })
      : new NextResponse(ADD_TO_CART_RETRY, { status: 503 })
  }

  // cookie = cart ที่เพิ่งเพิ่มสินค้า (id เดิมหรือ id ที่ getOrSetCart ตั้งแล้ว — ไม่ทับใบอื่น) + ล้าง cache ของ carts
  await activateCart(cart.id)

  return NextResponse.redirect(
    `${getRequestOrigin(request)}/${countryCode}/cart`,
    303
  )
}
