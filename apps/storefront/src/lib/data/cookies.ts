import "server-only"
import { PENDING_PROMO_COOKIE } from "@lib/util/public-promotion"
import { cookies as nextCookies } from "next/headers"

export const getAuthHeaders = async (): Promise<
  { authorization: string } | Record<string, never>
> => {
  try {
    const cookies = await nextCookies()
    const token = cookies.get("_medusa_jwt")?.value

    if (!token) {
      return {}
    }

    return { authorization: `Bearer ${token}` }
  } catch {
    return {}
  }
}

// LINE-8b: header ของ session portal (`_affiliate_jwt` — AF-8a) สำหรับ action ที่ใช้ร่วมกับร้าน (`line-link.ts`)
// ไม่มี token → `{}` (ผู้เรียกไม่ตกไปใช้ `_medusa_jwt`)
export const getAffiliateAuthHeaders = async (): Promise<{ authorization: string } | Record<string, never>> => {
  try {
    const token = (await nextCookies()).get("_affiliate_jwt")?.value
    return token ? { authorization: `Bearer ${token}` } : {}
  } catch {
    return {}
  }
}

// CORE-102 (review #691 nit 2): marker ที่ `app/api/session-expired/route.ts` ตั้งเมื่อตรวจซ้ำแล้ว token ไม่ใช่ 401
export const hasSessionCheckMarker = async (): Promise<boolean> => {
  try {
    const cookies = await nextCookies()
    return cookies.has("_medusa_session_check")
  } catch {
    return false
  }
}

export const getCacheTag = async (tag: string): Promise<string> => {
  try {
    const cookies = await nextCookies()
    const cacheId = cookies.get("_medusa_cache_id")?.value

    if (!cacheId) {
      return ""
    }

    return `${tag}-${cacheId}`
  } catch {
    return ""
  }
}

export const getCacheOptions = async (
  tag: string
): Promise<{ tags: string[] } | Record<string, never>> => {
  if (typeof window !== "undefined") {
    return {}
  }

  const cacheTag = await getCacheTag(tag)

  if (!cacheTag) {
    return {}
  }

  return { tags: [`${cacheTag}`] }
}

// `sameSite: "lax"` rather than `"strict"`: the customer returns from a
// redirect-based payment step (e.g. Stripe 3-D Secure / `return_url`) via a
// cross-site top-level navigation. A "strict" cookie is withheld on that navigation, so
// the storefront would see a logged-out, cartless visitor and send them to the
// order page / a not-found page instead of resuming the pending checkout step.
// "lax" is sent on top-level GET navigations while still blocking cross-site
// subrequests.
// LINE-8a (qa #819 D1, spec 11 กฎ 13a): ตั้งหรือล้าง session ของ customer ทุกทาง (login อีเมล/LINE, สมัคร, signout, กฎ 13a,
// session หมดอายุ) ลบ `_line_pending` ด้วย — ไม่งั้นบนเครื่องใช้ร่วม คนถัดไปเปิด `account/line/complete` แล้วสมัครบน identity LINE ของคนก่อนได้
// (ทางสมัครด้วย LINE ตั้ง pending **หลัง** ล้าง session — `startLineSignup`)
export const setAuthToken = async (token: string) => {
  const cookies = await nextCookies()
  cookies.set("_medusa_jwt", token, {
    maxAge: 60 * 60 * 24 * 7,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
  await removeLinePendingToken()
}

export const removeAuthToken = async () => {
  const cookies = await nextCookies()
  cookies.set("_medusa_jwt", "", {
    maxAge: -1,
  })
  await removeLinePendingToken()
}

// LINE-6b (spec 11 กฎ 13c): token ของ identity LINE ที่ยังไม่มี customer ระหว่างสมัคร (`account/line/complete`) — httpOnly 600 วิ
// LINE-N3 (owner Q-R60-C1): 600 วิ (เดิม 1800) ลดช่องเสี่ยงหน้าสมัครค้างบนเครื่องใช้ร่วม; OTP (15 นาที) ที่กรอกเกิน 10 นาที → `line_error=expired` ล็อกอิน LINE ใหม่ (ตั้งใจ)
// แยกจาก `_medusa_jwt` (ไม่ใช่ session ของ customer) ลบเมื่อสร้างบัญชีแล้ว/อีเมลซ้ำ/token หมดอายุ
// LINE-8a: portal ใช้ cookie แยก `_line_affiliate_pending` (ไม่ใช่ `_affiliate_jwt`) — สมัครร้านกับ portal พร้อมกันไม่ทับกัน
const LINE_PENDING_COOKIES = { customer: "_line_pending", affiliate: "_line_affiliate_pending" } as const
type LinePendingActor = keyof typeof LINE_PENDING_COOKIES
const LINE_PENDING_MAX_AGE_SECONDS = 600

export const setLinePendingToken = async (token: string, actor: LinePendingActor = "customer") => {
  const cookies = await nextCookies()
  cookies.set(LINE_PENDING_COOKIES[actor], token, {
    maxAge: LINE_PENDING_MAX_AGE_SECONDS,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
}

export const getLinePendingToken = async (actor: LinePendingActor = "customer"): Promise<string | undefined> => {
  const cookies = await nextCookies()
  return cookies.get(LINE_PENDING_COOKIES[actor])?.value || undefined
}

export const removeLinePendingToken = async (actor: LinePendingActor = "customer") => {
  const cookies = await nextCookies()
  cookies.set(LINE_PENDING_COOKIES[actor], "", { maxAge: -1 })
}

export type PendingCustomer = {
  email: string
  first_name?: string
  last_name?: string
  phone?: string
}

// During the email verification flow the customer record isn't created until
// the customer verifies their email and logs in. We temporarily persist the
// extra signup fields in a cookie so they survive the customer leaving to open
// their inbox, and read them back when creating the customer at login.
export const setPendingCustomer = async (customer: PendingCustomer) => {
  const cookies = await nextCookies()
  cookies.set("_medusa_pending_customer", JSON.stringify(customer), {
    maxAge: 60 * 60 * 24,
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
  })
}

export const getPendingCustomer = async (): Promise<PendingCustomer | null> => {
  const cookies = await nextCookies()
  const value = cookies.get("_medusa_pending_customer")?.value

  if (!value) {
    return null
  }

  try {
    return JSON.parse(value) as PendingCustomer
  } catch {
    return null
  }
}

export const removePendingCustomer = async () => {
  const cookies = await nextCookies()
  cookies.set("_medusa_pending_customer", "", {
    maxAge: -1,
  })
}

export const getCartId = async () => {
  const cookies = await nextCookies()
  return cookies.get("_medusa_cart_id")?.value
}

// See the note on `setAuthToken`: `sameSite: "lax"` so the cart cookie survives
// the cross-site return navigation from a redirect-based payment method.
export const setCartId = async (cartId: string) => {
  const cookies = await nextCookies()
  cookies.set("_medusa_cart_id", cartId, {
    maxAge: 60 * 60 * 24 * 7,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
}

export const removeCartId = async () => {
  const cookies = await nextCookies()
  cookies.set("_medusa_cart_id", "", {
    maxAge: -1,
  })
}

// CORE-N34 (spec 01 กฎข้อ 216): ค่าดิบของ cookie โค้ดที่รอใช้ — ผู้อ่านตรวจ `isPromoLinkCode` เอง (cookie ถูกแก้ได้)
// ตั้ง cookie อยู่ใน route `app/[countryCode]/promo/[code]` (NextResponse); ลบเมื่อใช้แล้ว/ใช้ไม่ได้/กดไม่ใช้/logout/JWT หมด — คงไว้ตอน login (กฎข้อ 216e)
export const getPendingPromoCookie = async (): Promise<string | undefined> => {
  try {
    return (await nextCookies()).get(PENDING_PROMO_COOKIE)?.value || undefined
  } catch {
    return undefined
  }
}

export const removePendingPromoCookie = async () => {
  const cookies = await nextCookies()
  cookies.set(PENDING_PROMO_COOKIE, "", { maxAge: -1, path: "/" })
}
