"use server"

import { sdk } from "@lib/config"
import { affiliateLoginSchema, affiliateRegisterSchema } from "@lib/forms/affiliate"
import { type FieldErrorMap, formDataToObject, toFieldErrors } from "@lib/forms/form-data"
import type { PortalTab } from "@lib/util/affiliate-portal"
import { affiliateRegisterError, isAffiliateReservedCodeError } from "@lib/util/affiliate-register-error"
import { isUncodedMedusaError } from "@lib/util/medusa-api-error"
import { normalizeEmail } from "@lib/util/normalize-email"
import { cookies as nextCookies } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"
import { medusaFetch } from "./medusa-fetch"

// AF-8a (spec 05 กฎ 17): portal เรียก `/affiliate/*` จาก server side ของ Next เท่านั้น
// token ของ actor `affiliate` อยู่ใน httpOnly cookie แยกจาก `_medusa_jwt` ของ customer (session แยกกัน)
const AFFILIATE_JWT = "_affiliate_jwt"

export type PortalAffiliate = {
  id: string
  email: string
  name: string
  code: string
  status: "pending" | "active" | "suspended"
  /** AF-13 กฎ 34: มีข้อมูลรับเงินหรือไม่ (portal ไม่เห็น payout_info ดิบ) */
  has_payout_info: boolean
}

export type PortalProduct = {
  product: {
    id: string
    title: string
    handle: string
    thumbnail: string | null
    variants: {
      id: string
      calculated_price?: { calculated_amount?: number | null; currency_code?: string | null } | null
    }[]
  }
  program: { id: string; name: string; starts_at: string; ends_at: string; commission_value: number }
  rate_varies: boolean
  /** AF-24 กฎ 48a: ยอดประมาณการต่อชิ้นที่ API คำนวณ (excludes_tax = คิดจากราคาก่อน VAT); null = ไม่แสดง (rate_varies/ไม่มีราคา) */
  estimate: { amount: number; currency_code: string; excludes_tax: boolean } | null
  share_url: string
}

export type PortalProgram = {
  id: string
  name: string
  starts_at: string
  ends_at: string
  announce_text: string | null
  commission_value: number
  state: "active" | "upcoming"
}

export type PortalPayout = {
  id: string
  amount: number
  currency: string
  period_from: string
  period_to: string
  status: "draft" | "paid"
  paid_at: string | null
}

export type PortalEarningsTotal = { currency: string; status: string; amount: number; count: number }

type PortalList = { count: number; limit: number; offset: number }

/**
 * SFUI-26i (spec 09 กฎ 98): `error` = ระดับฟอร์ม (testid เดิม), `fieldErrors` = ใต้ช่อง (key = `name` ใน FormData)
 * SFUI-26o (กฎ 110b): `values` = ค่าที่กรอก**ยกเว้นรหัสผ่าน** ให้ฟอร์มที่ส่งแบบไม่มี JS แสดงค่าเดิม — state ถูก serialize ลง HTML/RSC จึงห้ามมีรหัสผ่าน
 */
export type AffiliateAuthState = {
  error?: string
  fieldErrors?: FieldErrorMap
  values?: Partial<Record<"name" | "code" | "email", string>>
} | null

const text = (formData: FormData, name: string) => {
  const value = formData.get(name)
  return typeof value === "string" ? value : ""
}

const statusOf = (error: unknown) => (error as { status?: unknown } | null)?.status

const authHeaders = async (): Promise<{ authorization: string } | null> => {
  const token = (await nextCookies()).get(AFFILIATE_JWT)?.value
  return token ? { authorization: `Bearer ${token}` } : null
}

const portalFetch = <T>(path: string, headers: { authorization: string }, query?: Record<string, unknown>) =>
  sdk.client.fetch<T>(path, { headers, query, cache: "no-store" })

// AF-8b: layout และหน้าของ portal เรียกใน render เดียวกัน — cache ต่อ request ยิง `/affiliate/me` ครั้งเดียว
const fetchMe = cache(async (authorization: string): Promise<PortalAffiliate | null> => {
  try {
    return (await portalFetch<{ affiliate: PortalAffiliate }>("/affiliate/me", { authorization })).affiliate
  } catch (error) {
    if (statusOf(error) === 401) {
      return null
    }
    throw error
  }
})

/** affiliate ของ session ปัจจุบัน — ไม่มี/หมดอายุ (401) → null */
export async function getAffiliate(): Promise<PortalAffiliate | null> {
  const headers = await authHeaders()
  return headers ? fetchMe(headers.authorization) : null
}

/** `GET /affiliate/products` — หนึ่งรายการต่อสินค้าตามกฎ 29 (dedupe/paging ทำที่ API) */
export async function listAffiliateProducts(status: PortalTab, page: number) {
  const headers = await authHeaders()
  if (!headers) {
    return null
  }
  return portalFetch<{ products: PortalProduct[]; count: number; page: number; limit: number }>(
    "/affiliate/products",
    headers,
    { status, page }
  )
}

/** AF-8b: route ของ portal ที่ API ตอบ 403 ตามสถานะ (Q6) → null ให้หน้าแสดง `affiliate-status-notice` */
const portalGet = async <T>(path: string, query?: Record<string, unknown>): Promise<T | null> => {
  const headers = await authHeaders()
  if (!headers) {
    return null
  }
  try {
    return await portalFetch<T>(path, headers, query)
  } catch (error) {
    if (statusOf(error) === 403) {
      return null
    }
    throw error
  }
}

const PAGE_SIZE = 50

/** `GET /affiliate/me/programs` — โปรแกรม published ที่ active/upcoming (เฉพาะ affiliate `active`) */
export async function listAffiliatePrograms(page: number) {
  return portalGet<PortalList & { programs: PortalProgram[] }>("/affiliate/me/programs", {
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  })
}

/** `GET /affiliate/me/earnings` — ยอดรวมต่อ currency/status (คำนวณที่ API) */
export async function getAffiliateEarnings() {
  return portalGet<{ totals: PortalEarningsTotal[] }>("/affiliate/me/earnings")
}

/** `GET /affiliate/me/payouts` — payout ของตัวเอง ใหม่สุดก่อน (ไม่มี reference) */
export async function listAffiliatePayouts(page: number) {
  return portalGet<PortalList & { payouts: PortalPayout[] }>("/affiliate/me/payouts", {
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  })
}

const login = async (email: string, password: string) =>
  (
    await sdk.client.fetch<{ token: string }>("/auth/affiliate/emailpass", {
      method: "POST",
      body: { email, password },
    })
  ).token

const setSession = async (token: string) => {
  ;(await nextCookies()).set(AFFILIATE_JWT, token, {
    maxAge: 60 * 60 * 24 * 7,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
}

// review #755: countryCode มาจาก FormData (ส่งได้แบบไม่มี JS) — ต้องเป็นรหัสประเทศ 2 ตัว (กัน open redirect เช่น `/evil.com` → `//evil.com/affiliate`)
// ไม่ผ่าน → path ไม่มีประเทศ ให้ middleware เลือกประเทศหลักของร้าน (แบบ COUNTRY_CODE_RE ของ login-notice/pending-add-to-cart — CORE-14f)
const COUNTRY_CODE_RE = /^[a-z]{2}$/
const portalPath = (formData: FormData) => {
  const countryCode = formData.get("countryCode")
  return `${typeof countryCode === "string" && COUNTRY_CODE_RE.test(countryCode) ? `/${countryCode}` : ""}/affiliate`
}

export async function affiliateLogin(_state: AffiliateAuthState, formData: FormData): Promise<AffiliateAuthState> {
  // SFUI-26i (spec 09 กฎ 96b): schema เดียวกับ client ก่อนเรียก Medusa — ไม่ผ่าน → error ใต้ช่อง ไม่เรียก Medusa
  const parsed = affiliateLoginSchema.safeParse(formDataToObject(formData))
  const values = { email: text(formData, "email") }
  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error), values }
  }
  let token: string
  try {
    token = await login(normalizeEmail(formData.get("email")), String(formData.get("password")))
  } catch (error) {
    return {
      error: statusOf(error) === 401 ? "อีเมลหรือรหัสผ่านไม่ถูกต้อง" : "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
      values,
    }
  }
  // Medusa คืน token ให้ identity ที่ยังไม่มี affiliate (เช่น customer อย่างเดียว; actor_id ว่าง) — ตรวจก่อนตั้ง session (review #135)
  try {
    await portalFetch("/affiliate/me", { authorization: `Bearer ${token}` })
  } catch (error) {
    return {
      error:
        statusOf(error) === 401
          ? "อีเมลนี้ยังไม่ได้สมัครแอฟฟิลิเอต กรุณาสมัครด้วยรหัสผ่านเดิม"
          : "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
      values,
    }
  }
  await setSession(token)
  redirect(portalPath(formData))
}

/**
 * สมัคร: identity emailpass (`/auth/affiliate/emailpass/register`) → `POST /affiliate/register` { name, code }
 * → login ใหม่เพื่อได้ token ที่มี actor_id; อีเมลที่มี identity อยู่แล้ว (เช่น เป็น customer) ใช้รหัสผ่านเดิม login แทน
 */
export async function affiliateRegister(_state: AffiliateAuthState, formData: FormData): Promise<AffiliateAuthState> {
  const parsed = affiliateRegisterSchema.safeParse(formDataToObject(formData))
  const values = { name: text(formData, "name"), code: text(formData, "code"), email: text(formData, "email") }
  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error), values }
  }
  const email = normalizeEmail(formData.get("email"))
  const password = String(formData.get("password"))
  const failed = { error: "สมัครไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", values }

  // CORE-84 (กฎข้อ 140, ADR-028): medusaFetch เพื่อได้ `type`/`code` ของ error; `{}` = ไม่ส่ง JWT ของลูกค้า (แบบ sdk.client.fetch เดิม)
  let token: string
  try {
    token = (await medusaFetch<{ token: string }>("/auth/affiliate/emailpass/register", { email, password }, {})).token
  } catch (error) {
    if (!isUncodedMedusaError(error, "IDENTITY_EXISTS")) {
      return failed
    }
    try {
      token = await login(email, password)
    } catch {
      return { error: "อีเมลนี้มีบัญชีอยู่แล้ว กรุณาใช้รหัสผ่านเดิม", values }
    }
  }

  try {
    await medusaFetch(
      "/affiliate/register",
      { name: formData.get("name"), code: formData.get("code") },
      { authorization: `Bearer ${token}` }
    )
  } catch (error) {
    // SFUI-26i (spec 09 กฎ 94): รหัสสงวน → ใต้ช่อง `code`; อื่น (รหัสอาจถูกใช้/อีเมลสมัครแล้ว — ไม่รู้ว่าช่องไหน) → ระดับฟอร์ม
    if (isAffiliateReservedCodeError(error)) {
      return { fieldErrors: { code: affiliateRegisterError(error, "") }, values }
    }
    return {
      error: affiliateRegisterError(error, "สมัครไม่สำเร็จ รหัสแนะนำนี้อาจถูกใช้แล้ว หรืออีเมลนี้สมัครแอฟฟิลิเอตไว้แล้ว"),
      values,
    }
  }

  try {
    await setSession(await login(email, password))
  } catch {
    return failed
  }
  redirect(portalPath(formData))
}

export async function affiliateLogout(formData: FormData) {
  ;(await nextCookies()).delete(AFFILIATE_JWT)
  redirect(`${portalPath(formData)}/login`)
}
