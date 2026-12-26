import { affiliateLandingPath, safeRedirectPath } from "@lib/util/affiliate"
import { PENDING_PROMO_COOKIE, PENDING_PROMO_MAX_AGE, isPromoLinkCode } from "@lib/util/public-promotion"
import { getRequestOrigin } from "@lib/util/site"
import { NextRequest, NextResponse } from "next/server"

/**
 * CORE-N34 (spec 01 กฎข้อ 216a): ลิงก์ใส่โค้ดอัตโนมัติ `/<cc>/promo/<code>?to=/<path ไม่มี cc>` — รูปเดียวกับ `/r/[code]`
 * code ผ่าน `PROMO_LINK_CODE` → cookie `_pending_promo` (ทับค่าเดิม); ไม่ผ่าน → ไม่ตั้ง; ทั้งสองทาง 302 ไปหน้าในร้าน (`safeRedirectPath` กัน open redirect)
 * `Location` ไม่มี code; ไม่เรียก backend และไม่อ่าน/เขียนข้อมูลลูกค้า
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ countryCode: string; code: string }> }
) {
  const { countryCode, code } = await params
  const to = safeRedirectPath(request.nextUrl.searchParams.get("to"))

  const response = NextResponse.redirect(
    `${getRequestOrigin(request)}${affiliateLandingPath(countryCode, to)}`,
    302
  )
  response.headers.set("Cache-Control", "no-store")
  response.headers.set("Referrer-Policy", "no-referrer")
  if (isPromoLinkCode(code)) {
    response.cookies.set(PENDING_PROMO_COOKIE, code, {
      maxAge: PENDING_PROMO_MAX_AGE,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    })
  }
  return response
}
