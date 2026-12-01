import { sdk } from "@lib/config"
import { getAuthHeaders } from "@lib/data/cookies"
import { expireSession } from "@lib/data/session"
import { isSessionExpiredError, withSessionExpiredNotice } from "@lib/util/login-notice"
import { getRequestOrigin } from "@lib/util/site"
import { NextRequest, NextResponse } from "next/server"

const COUNTRY_CODE_RE = /^[a-z]{2}$/

/**
 * CORE-102 (spec 01 กฎข้อ 164b): gate ของ `/account` (server component) ได้ 401 แต่ตั้ง cookie ระหว่าง render ไม่ได้ → redirect มาที่นี่
 * - request ของ client router (header `rsc`): ตอบ 200 ที่ไม่ใช่ RSC → router ของ Next ทำ document navigation มาที่ URL นี้ใหม่
 *   (redirect ต่อจาก RSC request ทำให้หน้าว่าง — ลองแล้วทั้ง 303 จากที่นี่และ 307 จาก middleware)
 * - document request: ยืนยันกับ backend อีกครั้ง (ลิงก์ที่ถูกส่งมาเองไม่ทำให้ลูกค้าที่ token ยังใช้ได้หลุด) → 401: ล้าง JWT แล้ว 303
 *   `/<cc>/account?notice=session_expired`; อื่นๆ (ใช้ได้/ไม่มี JWT/5xx) → 303 `/<cc>/account`; รหัสประเทศผิดรูป → `/account` (middleware เลือก)
 */
export async function GET(request: NextRequest) {
  if (request.headers.get("rsc") === "1") {
    return new NextResponse(null, { status: 200, headers: { "content-type": "text/plain" } })
  }

  const countryCode = request.nextUrl.searchParams.get("country_code") ?? ""
  const account = `${COUNTRY_CODE_RE.test(countryCode) ? `/${countryCode}` : ""}/account`
  const to = (path: string) => NextResponse.redirect(`${getRequestOrigin(request)}${path}`, 303)

  const headers = await getAuthHeaders()
  if (!("authorization" in headers)) {
    return to(account)
  }

  const expired = await sdk.client
    .fetch(`/store/customers/me`, { method: "GET", query: { fields: "id" }, headers, cache: "no-store" })
    .then(() => false)
    .catch(isSessionExpiredError)
  if (!expired) {
    return to(account)
  }

  await expireSession()
  return to(withSessionExpiredNotice(account))
}
