import { RETURN_TO_PARAM, safeReturnTo } from "@lib/util/login-return"

// LINE-6a (spec 11 กฎ 12, 17; ADR-048 D4/D7): ค่าล้วนของหน้า LINE ร้าน `/<cc>/line/[[...path]]` — ใช้ทั้งฝั่ง client (ปุ่ม, redirectUri)
// และ server action (ปลายทางหลังล็อกอิน — ตรวจซ้ำฝั่ง server ไม่เชื่อค่าจาก client)

/** แสดงปุ่ม/เปิดหน้า LINE เมื่อ build ตั้ง `NEXT_PUBLIC_LINE_LOGIN_ENABLED=true` (กฎ 17) */
export const isLineLoginEnabled = () => process.env.NEXT_PUBLIC_LINE_LOGIN_ENABLED === "true"

const COUNTRY_RE = /^[a-z]{2}$/

/** query ที่ LINE/LIFF เติมตอนกลับจาก `liff.login` — ตัดออกก่อนใช้ URL เป็น `redirectUri` ใหม่ (ลองใหม่) */
const LIFF_RETURN_PARAMS = ["code", "state", "liffClientId", "liffRedirectUri", "error", "error_description"]

/** กฎ 17: href ของ `line-login-button` — หน้า LINE `intent=login` + `return_to` เฉพาะเมื่อผ่าน `safeReturnTo` */
export const lineLoginHref = (countryCode: string, returnTo: string | null | undefined) => {
  const query = new URLSearchParams({ intent: "login" })
  const safe = safeReturnTo(returnTo)
  if (safe) query.set(RETURN_TO_PARAM, safe)
  return `/${countryCode}/line?${query}`
}

/** กฎ 12b: `redirectUri` ของ `liff.login` = URL ปัจจุบันของหน้า LINE (ไม่มีค่าที่ LINE เติมตอนกลับ) */
export const lineRedirectUri = (href: string) => {
  const url = new URL(href)
  for (const key of LIFF_RETURN_PARAMS) url.searchParams.delete(key)
  url.hash = ""
  return url.toString()
}

/** หน้า LINE เองไม่เป็นปลายทาง (กันวนกลับมาล็อกอินซ้ำ) */
const isLinePage = (countryCode: string, target: string) => {
  const pathname = target.split("?")[0]
  return pathname === `/${countryCode}/line` || pathname.startsWith(`/${countryCode}/line/`)
}

/**
 * กฎ 12e: ปลายทางหลังล็อกอิน — `path` ไม่ว่าง → `/<cc>/<path>`; ไม่งั้น `return_to`; ทั้งสองผ่าน `safeReturnTo`
 * (ไม่ผ่าน → `/<cc>/account`); รหัสประเทศผิดรูป → `/account`
 */
export const lineLoginDestination = (
  countryCode: string,
  path: readonly string[] | undefined,
  returnTo: string | null | undefined
) => {
  if (!COUNTRY_RE.test(countryCode)) return "/account"
  const candidate = path?.length ? `/${countryCode}/${path.join("/")}` : returnTo
  const safe = safeReturnTo(candidate)
  return safe && !isLinePage(countryCode, safe) ? safe : `/${countryCode}/account`
}
