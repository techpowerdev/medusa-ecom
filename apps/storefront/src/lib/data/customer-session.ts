import { sdk } from "@lib/config"
import { FetchError } from "@medusajs/js-sdk"
import { revalidateTag } from "next/cache"

import { restoreActiveCart } from "./active-cart"
import { getAuthHeaders, getCacheTag, getCartId, removeCartId, setAuthToken } from "./cookies"

// LINE-6a (spec 11 กฎ 13b): ขั้นหลังได้ token ของ customer ใช้ร่วมระหว่าง `completeLogin` (emailpass) และล็อกอินด้วย LINE (`line-auth.ts`)
// ไม่ใช่ "use server" — ไม่เปิดเป็น server action ให้ client เรียกด้วย token ใดๆ; ใช้ฝั่ง server เท่านั้นผ่าน `./cookies` (server-only) แบบ active-cart.ts

/** คืน `true` เมื่อ cookie cart ยังอยู่หลังโอน (CORE-29 ใช้ตัดสินว่าต้องกู้ตะกร้าหรือไม่) */
export async function transferCartCookie(): Promise<boolean> {
  const cartId = await getCartId()

  if (!cartId) {
    return false
  }

  const headers = await getAuthHeaders()

  // CORE-14c (spec 01 กฎข้อ 40): cookie ชี้ cart ของ customer อื่น → ownership ของ CORE-12 (ADR-013) ตอบ 404
  // → ทิ้ง cookie นั้นแทนการให้ login ล้ม; error อื่น (5xx/network) ส่งต่อตามเดิม
  let kept = true
  try {
    await sdk.store.cart.transferCart(cartId, {}, headers)
  } catch (error) {
    if (!(error instanceof FetchError) || error.status !== 404) {
      throw error
    }
    await removeCartId()
    kept = false
  }

  const cartCacheTag = await getCacheTag("carts")
  revalidateTag(cartCacheTag, { expire: 0 })
  return kept
}

/**
 * ตั้ง session ของ customer: cookie `_medusa_jwt` → revalidate → โอน cart ใน cookie (CORE-14c) → ไม่มี cookie cart จึงกู้จาก
 * `metadata.active_cart_id` (CORE-29 กฎข้อ 86b/c — กู้ไม่ได้ไม่ทำให้ล้ม); โอน cart ล้ม (ไม่ใช่ 404) → throw ให้ผู้เรียกแปลงเป็นข้อความ
 * `metadata` = จากการอ่าน customer ครั้งเดิมของผู้เรียก (ไม่ retrieve ซ้ำ; customer ที่เพิ่งสร้าง = ไม่มี)
 */
export async function establishCustomerSession(token: string, metadata: Record<string, unknown> | null | undefined) {
  await setAuthToken(token)

  const customerCacheTag = await getCacheTag("customers")
  revalidateTag(customerCacheTag, { expire: 0 })

  if (!(await transferCartCookie())) {
    await restoreActiveCart(metadata)
  }
}
