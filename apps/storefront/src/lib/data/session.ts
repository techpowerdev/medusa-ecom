import "server-only"

import { sdk } from "@lib/config"
import {
  ACCOUNT_CUSTOMER_FIELDS,
  isSessionExpiredError,
  sessionExpiredRoutePath,
  withSessionExpiredNotice,
} from "@lib/util/login-notice"
import { CURRENT_PATH_HEADER, RETURN_TO_PARAM, safeReturnTo } from "@lib/util/login-return"
import { revalidateTag } from "next/cache"
import { headers as requestHeaders } from "next/headers"
import { redirect } from "next/navigation"
import { getAuthHeaders, getCacheTag, hasSessionCheckMarker, removeAuthToken, removeCartId, removePendingPromoCookie } from "./cookies"

/**
 * CORE-102 (spec 01 กฎข้อ 164): จุดร่วมเมื่อ backend ตอบ 401 ทั้งที่มี `_medusa_jwt` — ล้าง JWT และ cache ของ customer
 * PAY-37 (spec 06 กฎข้อ 37): ล้าง cookie cart ใน response เดียวกันด้วย (ไม่รอ middleware ใน GET ถัดไป ซึ่งอาจมาถึงหลัง action login
 * แล้วลบ cookie ที่ login เพิ่งใช้) → login ใหม่ไม่มี cookie cart เสมอ จึงกู้ตะกร้าจาก `active_cart_id` (CORE-29)
 * ใช้ได้ใน server action/route handler เท่านั้น (ตั้ง cookie ระหว่าง render ไม่ได้ — server component redirect ไป `SESSION_EXPIRED_ROUTE` แทน)
 */
export async function expireSession() {
  await removeAuthToken()
  await removeCartId()
  // CORE-N34 (spec 01 กฎข้อ 216e): JWT หมด → ล้างโค้ดที่รอใช้
  await removePendingPromoCookie()
  for (const tag of ["customers", "carts"]) {
    const cacheTag = await getCacheTag(tag)
    if (cacheTag) {
      revalidateTag(cacheTag, { expire: 0 })
    }
  }
}

/**
 * CORE-102 (spec 01 กฎข้อ 164b/f): server component ของหน้าที่ต้องเป็นลูกค้า (หน้า login ของ `/account`, `/cart`, `/checkout`) — มี JWT แต่
 * backend ตอบ 401 → redirect ไป `SESSION_EXPIRED_ROUTE` (ล้าง cookie แทน เพราะตั้ง cookie ระหว่าง render ไม่ได้) พร้อม `query` ที่ปลอดภัย;
 * ไม่มี JWT / ตอบอื่น / มี marker ว่า route เพิ่งตรวจแล้วไม่ใช่ 401 (กันวน) → ไม่ทำอะไร ผู้เรียกเลือกเรียกเฉพาะทางที่ไม่ใช่ทางปกติ (ไม่ยิง backend ทุกหน้า)
 */
export async function redirectIfStaleSession(countryCode: string, query?: URLSearchParams) {
  const headers = await getAuthHeaders()
  if (!("authorization" in headers) || (await hasSessionCheckMarker())) {
    return
  }
  const expired = await sdk.client
    .fetch(`/store/customers/me`, {
      method: "GET",
      query: { fields: ACCOUNT_CUSTOMER_FIELDS },
      headers,
      cache: "no-store",
    })
    .then(() => false)
    .catch(isSessionExpiredError)
  if (expired) {
    redirect(sessionExpiredRoutePath(countryCode, await withCurrentReturnTo(query)))
  }
}

/**
 * CORE-103 (spec 01 กฎข้อ 165a): query ยังไม่มี `return_to` → ใช้ path + query ของหน้าปัจจุบัน (header จาก middleware) เมื่อผ่าน `safeReturnTo`
 * — หน้าย่อยของบัญชี, `/cart`, `/checkout` (หน้า login `/<cc>/account` เองเป็นหน้า auth จึงไม่ถูกใส่)
 */
async function withCurrentReturnTo(query?: URLSearchParams) {
  if (query?.has(RETURN_TO_PARAM)) return query
  const returnTo = safeReturnTo((await requestHeaders()).get(CURRENT_PATH_HEADER))
  if (!returnTo) return query
  const next = new URLSearchParams(query)
  next.set(RETURN_TO_PARAM, returnTo)
  return next
}

/** server action: error เป็น 401 → `expireSession` แล้ว redirect ไป `loginPath` พร้อม notice; อื่นๆ คืนกลับให้ผู้เรียกจัดการต่อ */
export async function redirectIfSessionExpired(error: unknown, loginPath: string) {
  if (!isSessionExpiredError(error)) {
    return
  }
  await expireSession()
  redirect(withSessionExpiredNotice(loginPath))
}
