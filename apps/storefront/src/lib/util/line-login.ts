import { RETURN_TO_MAX_LENGTH, RETURN_TO_PARAM, safeReturnTo } from "@lib/util/login-return"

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

/** LINE-8a (กฎ 17): href ของ `affiliate-line-login-button` — หน้า LINE ของ portal */
export const affiliateLineLoginHref = (countryCode: string) => `/${countryCode}/affiliate/line?intent=login`

/** กฎ 12b: `redirectUri` ของ `liff.login` = URL ปัจจุบันของหน้า LINE (ไม่มีค่าที่ LINE เติมตอนกลับ) */
export const lineRedirectUri = (href: string) => {
  const url = new URL(href)
  for (const key of LIFF_RETURN_PARAMS) url.searchParams.delete(key)
  url.hash = ""
  return url.toString()
}

/** actor ของหน้า LINE: ร้าน (`/<cc>/line`) หรือ portal (`/<cc>/affiliate/line` — LINE-8a) */
export type LineActor = "customer" | "affiliate"

/** หน้า LINE เองไม่เป็นปลายทาง (กันวนกลับมาล็อกอินซ้ำ) */
const isLinePage = (prefix: string, target: string) => {
  const pathname = target.split("?")[0]
  return pathname === `${prefix}/line` || pathname.startsWith(`${prefix}/line/`)
}

/**
 * กฎ 12e: ปลายทางหลังล็อกอิน — `path` ไม่ว่าง → `/<cc>/<path>` (portal `/<cc>/affiliate/<path>`); ไม่งั้น `return_to`; ทั้งสองผ่าน
 * `safeReturnTo` (ไม่ผ่าน → `/<cc>/account` / `/<cc>/affiliate`); รหัสประเทศผิดรูป → `/account` / `/affiliate`
 */
export const lineLoginDestination = (
  countryCode: string,
  path: readonly string[] | undefined,
  returnTo: string | null | undefined,
  actor: LineActor = "customer"
) => {
  const home = actor === "affiliate" ? "/affiliate" : "/account"
  if (!COUNTRY_RE.test(countryCode)) return home
  const prefix = actor === "affiliate" ? `/${countryCode}/affiliate` : `/${countryCode}`
  const candidate = path?.length ? `${prefix}/${path.join("/")}` : returnTo
  const safe = actor === "affiliate" ? safePortalPath(candidate) : safeReturnTo(candidate)
  return safe && !isLinePage(prefix, safe) ? safe : `/${countryCode}${home}`
}

/**
 * LINE-8a: `safeReturnTo` ตัดทุก `/<cc>/affiliate/*` (เป็นหน้า auth ของฝั่งลูกค้า) — ปลายทางของ portal ใช้รูปแบบแคบของตัวเอง:
 * `/<cc>/affiliate[/<segment a-z0-9->…][?query ไม่มีอักขระพิเศษ]` ยาวไม่เกิน `RETURN_TO_MAX_LENGTH`; ไม่ใช่หน้า login ของ portal
 */
const PORTAL_PATH_RE = /^\/[a-z]{2}\/affiliate(?:\/[a-z0-9-]+)*(?:\?[A-Za-z0-9=&_.-]*)?$/
const safePortalPath = (value: string | null | undefined) =>
  value && value.length <= RETURN_TO_MAX_LENGTH && PORTAL_PATH_RE.test(value) && !/^\/[a-z]{2}\/affiliate\/login(?:[/?]|$)/.test(value)
    ? value
    : null
