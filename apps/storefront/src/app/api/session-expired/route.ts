import { sdk } from "@lib/config"
import { getAuthHeaders } from "@lib/data/cookies"
import { expireSession } from "@lib/data/session"
import {
  ACCOUNT_CUSTOMER_FIELDS,
  SESSION_CHECK_COOKIE,
  isSessionExpiredError,
  safeLoginQuery,
  sessionExpiredLoginPath,
} from "@lib/util/login-notice"
import { getRequestOrigin } from "@lib/util/site"
import { NextRequest, NextResponse } from "next/server"

const COUNTRY_CODE_RE = /^[a-z]{2}$/

// response ทุกแบบไม่ถูก cache และแยกตาม header `rsc` (proxy/CDN ต้องไม่เอา 200 ว่างของ rsc ไปตอบ document request)
const NO_STORE = { "cache-control": "no-store", vary: "rsc" }

/**
 * CORE-102 (spec 01 กฎข้อ 164b): gate ของ `/account` (server component) ได้ 401 แต่ตั้ง cookie ระหว่าง render ไม่ได้ → redirect มาที่นี่
 * - request ของ client router (header `rsc: 1` — เปิด `/account` จากลิงก์): ตอบ 200 `text/html` ว่าง (ไม่ใช่ flight) ไม่ยิง backend ไม่ล้าง
 *   → router ของ Next ทำ document navigation มาที่ URL นี้ใหม่ อาศัยพฤติกรรมภายในของ Next 16.3.8
 *   `next/dist/client/components/router-reducer/fetch-server-response.js` (content-type ไม่ใช่ `text/x-component` → `doMpaNavigation`)
 *   — **ตรวจไฟล์นี้ทุกครั้งที่ bump Next** (e2e `core-102-stale-jwt-401.spec.ts` กด `nav-account-link` จับได้); ห้ามใช้ `text/plain`
 *   (ไฟล์เดียวกันนับ `text/plain` เป็น flight เมื่อ `output: "export"`); redirect ต่อจาก RSC request หลัง layout `redirect()` ทำให้หน้าว่าง (ลองแล้ว)
 * - document request: ยืนยันกับ backend อีกครั้ง (ลิงก์ที่ถูกส่งมาเองไม่ทำให้ลูกค้าที่ token ยังใช้ได้หลุด) → 401: ล้าง JWT แล้ว 303
 *   `/<cc>/account?<query ที่ปลอดภัย>&notice=session_expired` (มี `notice=payment_received` อยู่แล้ว → คงตัวนั้น — กฎข้อ 151c); ไม่มี JWT → 303 `/<cc>/account`; token ใช้ได้/5xx → 303 `/<cc>/account` + marker
 *   `SESSION_CHECK_COOKIE` อายุสั้นให้ gate ไม่ redirect มาซ้ำ (backend ตอบไม่สม่ำเสมอ — review #691); ประเทศผิดรูป → `/account` (middleware เลือก)
 */
export async function GET(request: NextRequest) {
  if (request.headers.get("rsc") === "1") {
    return new NextResponse("", { status: 200, headers: { ...NO_STORE, "content-type": "text/html" } })
  }

  const countryCode = request.nextUrl.searchParams.get("country_code") ?? ""
  const account = `${COUNTRY_CODE_RE.test(countryCode) ? `/${countryCode}` : ""}/account`
  // qa #691 O2 (กฎข้อ 164g): คง query ของหน้า login ตาม allow-list เดิม (URL นี้ถูกแก้ได้ จึงกรองซ้ำที่นี่)
  const query = safeLoginQuery(request.nextUrl.searchParams)
  const accountWithQuery = query.size ? `${account}?${query}` : account
  const to = (path: string) =>
    NextResponse.redirect(`${getRequestOrigin(request)}${path}`, { status: 303, headers: NO_STORE })

  const headers = await getAuthHeaders()
  if (!("authorization" in headers)) {
    return to(accountWithQuery)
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
  if (!expired) {
    const response = to(accountWithQuery)
    response.cookies.set(SESSION_CHECK_COOKIE, "1", { maxAge: 30, path: "/", httpOnly: true, sameSite: "lax" })
    return response
  }

  await expireSession()
  return to(sessionExpiredLoginPath(account, query))
}
