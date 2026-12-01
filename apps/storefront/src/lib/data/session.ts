import "server-only"

import { isSessionExpiredError, withSessionExpiredNotice } from "@lib/util/login-notice"
import { revalidateTag } from "next/cache"
import { redirect } from "next/navigation"
import { getCacheTag, removeAuthToken } from "./cookies"

/**
 * CORE-102 (spec 01 กฎข้อ 164): จุดร่วมเมื่อ backend ตอบ 401 ทั้งที่มี `_medusa_jwt` — ล้าง JWT และ cache ของ customer
 * (cookie cart ให้ middleware ล้างตาม CORE-14 ใน GET ถัดไป และ CORE-29 กู้ตะกร้าหลัง login) ใช้ได้ใน server action/route handler
 * เท่านั้น (ตั้ง cookie ระหว่าง render ไม่ได้ — server component redirect ไป `SESSION_EXPIRED_ROUTE` แทน)
 */
export async function expireSession() {
  await removeAuthToken()
  const customerCacheTag = await getCacheTag("customers")
  if (customerCacheTag) {
    revalidateTag(customerCacheTag, { expire: 0 })
  }
}

/** server action: error เป็น 401 → `expireSession` แล้ว redirect ไป `loginPath` พร้อม notice; อื่นๆ คืนกลับให้ผู้เรียกจัดการต่อ */
export async function redirectIfSessionExpired(error: unknown, loginPath: string) {
  if (!isSessionExpiredError(error)) {
    return
  }
  await expireSession()
  redirect(withSessionExpiredNotice(loginPath))
}
