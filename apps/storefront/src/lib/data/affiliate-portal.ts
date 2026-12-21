"use server"

import { sdk } from "@lib/config"
import { affiliateLineRegisterSchema, affiliateLoginSchema, affiliateRegisterSchema } from "@lib/forms/affiliate"
import { type FieldErrorMap, formDataToObject, toFieldErrors } from "@lib/forms/form-data"
import { lineCodeSchema, lineEmailSchema } from "@lib/forms/line"
import { type PayeeDocumentKind, payeeDocumentUploadSchema, payeeProfileBody, payeeProfileSchema } from "@lib/forms/payee-profile"
import {
  PAYEE_NO_CHANGES_MESSAGE,
  PAYEE_SAVE_FAILED_MESSAGE,
  PAYEE_SESSION_MESSAGE,
  payeeDocumentError,
  payeeProfileCurrentOf,
  type PortalPayeeResponse,
  payeeWriteError,
} from "@lib/util/affiliate-payee"
import type { PortalTab } from "@lib/util/affiliate-portal"
import {
  AFFILIATE_EMAIL_EXISTS_MESSAGE,
  affiliatePayeeError,
  affiliateRegisterError,
  isAffiliateEmailExistsError,
  isAffiliateReservedCodeError,
} from "@lib/util/affiliate-register-error"
import { lineFormErrorOf } from "@lib/util/line-form-error"
import { affiliateLineLinkReturnTo } from "@lib/util/line-link"
import { lineLoginDestination } from "@lib/util/line-login"
import { refresh } from "next/cache"
import { affiliateLineLoginErrorHref, LINE_EMAIL_ERROR_MESSAGES, type LineLoginPageError } from "@lib/util/line-login-messages"
import { RETURN_TO_PARAM } from "@lib/util/login-return"
import { isUncodedMedusaError, lineErrorCode, MedusaApiError } from "@lib/util/medusa-api-error"
import { normalizeEmail } from "@lib/util/normalize-email"
import { cookies as nextCookies, headers as nextHeaders } from "next/headers"
import { isIP } from "node:net"
import { redirect } from "next/navigation"
import { cache } from "react"
import { getAffiliateAuthHeaders, getLinePendingToken, removeLinePendingToken, setLinePendingToken } from "./cookies"
import type { LineCodeFormState, LineEmailFormState, LineLoginInput, LineLoginResult } from "./line-auth"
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
  /** AF-13 กฎ 34: มีข้อมูลรับเงินหรือไม่ (portal ไม่เห็นข้อมูลบัญชีดิบ — backend คำนวณจาก profile: spec 13 กฎ 22) */
  has_payout_info: boolean
  /** spec 13 กฎ 19: profile ครบทุกช่องรวมเอกสารสองใบ + ข้อตกลง (ไม่นับการตรวจของแอดมิน) */
  payee_complete: boolean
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
  /** spec 12 (XP-3): manual = draft|paid; xendit = requested → processing → paid|failed, rejected, paid → reversed */
  status: "draft" | "requested" | "processing" | "paid" | "failed" | "rejected" | "reversed"
  paid_at: string | null
  /** spec 12 (XP-4 allow-list): fee/net_amount มีเฉพาะแถว xendit */
  method: "manual" | "xendit"
  fee: number | null
  net_amount: number | null
  /** XP-N20 (spec 12 กฎ 43f): ภาษีหัก ณ ที่จ่ายของแถว — payout ก่อน XP-N19 = null */
  wht_amount: number | null
  failure_code: string | null
  requested_at: string | null
}

/** spec 12 กฎ 6: `GET /affiliate/me/withdrawable` — ยอดเป็น string ทศนิยมตรงตัวจาก API (ไม่แปลงผ่าน float ก่อนส่งกลับ) */
export type PortalWithdrawable = {
  enabled: boolean
  amount: string
  fee: string | null
  /** XP-N20 (spec 12 กฎ 43b, f): อัตรา (เปอร์เซ็นต์) และภาษีหัก ณ ที่จ่ายของยอดนี้ — null = ยังไม่ตั้งอัตรา */
  wht_rate: string | null
  wht_amount: string | null
  /** กฎ 43b: amount − wht_amount − fee (จาก API) */
  net_amount: string | null
  currency_code: string
  minimum: string
  /** XP-N3 (กฎ 25b): เพดานยอดสุทธิต่อครั้ง — portal ใช้ตัดสินปุ่ม (กฎ 26) */
  maximum_net: string
  payout_ready: boolean
  destination_hint: { label: string; account_last4: string } | null
  open_payout_id: string | null
}

/** spec 12 กฎ 5 (ADR-028): เหตุที่ขอถอนไม่สำเร็จ — ตัดสินจาก `code` ของ error (ข้อความไทยอยู่ที่การ์ดถอน) */
export type WithdrawFailure =
  | "amount_changed"
  | "in_progress"
  | "below_minimum"
  | "above_maximum"
  | "payout_info_required"
  | "unavailable"
  | "not_active"
  | "failed"

export type WithdrawResult = { state: "success" } | { state: "error"; reason: WithdrawFailure }

export type PortalEarningsTotal = { currency: string; status: string; amount: number; count: number }

type PortalList = { count: number; limit: number; offset: number }

/**
 * SFUI-26i (spec 09 กฎ 98): `error` = ระดับฟอร์ม (testid เดิม), `fieldErrors` = ใต้ช่อง (key = `name` ใน FormData)
 * SFUI-26o (กฎ 110b): `values` = ค่าที่กรอก**ยกเว้นรหัสผ่าน** ให้ฟอร์มที่ส่งแบบไม่มี JS แสดงค่าเดิม — state ถูก serialize ลง HTML/RSC จึงห้ามมีรหัสผ่าน
 */
export type AffiliateAuthState = {
  error?: string
  fieldErrors?: FieldErrorMap
  values?: Partial<Record<"email", string>>
  /** KYC-6c1 (spec 13 กฎ 6): สมัครสำเร็จ + มี session แล้ว — ฟอร์มอัปเอกสารต่อแล้วปิดขั้นด้วย `finishAffiliateRegistration` */
  registered?: true
} | null

const text = (formData: FormData, name: string) => {
  const value = formData.get(name)
  return typeof value === "string" ? value : ""
}

const statusOf = (error: unknown) => (error as { status?: unknown } | null)?.status

/** LINE-N7 (spec 11 กฎ 23): header ของ session portal อ่านผ่าน `getAffiliateAuthHeaders` ตัวเดียว — ไม่มี session → null */
const portalHeaders = async (): Promise<{ authorization: string } | null> => {
  const headers = await getAffiliateAuthHeaders()
  return "authorization" in headers ? { authorization: headers.authorization } : null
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
  const headers = await portalHeaders()
  return headers ? fetchMe(headers.authorization) : null
}

/**
 * KYC-6c2 (spec 13 กฎ 19): affiliate ของหน้า portal ที่ต้องมีข้อมูลผู้รับเงินครบ — ไม่มี session → login; `payee_complete = false` →
 * หน้าโปรไฟล์ + notice `affiliate-payee-required` · เรียกในแต่ละหน้าที่ถูกกัน (ไม่ใช่ layout: layout ไม่ render ใหม่ตอนเปลี่ยนหน้าแบบ client)
 * countryCode ตรวจรูปแบบ (export ของไฟล์ "use server" เรียกจาก client ได้ — กัน open redirect แบบ review #755)
 */
export async function requirePortalAffiliate(countryCode: string): Promise<PortalAffiliate> {
  const cc = typeof countryCode === "string" && COUNTRY_CODE_RE.test(countryCode) ? `/${countryCode}` : ""
  const affiliate = await getAffiliate()
  if (!affiliate) {
    redirect(`${cc}/affiliate/login`)
  }
  if (!affiliate.payee_complete) {
    redirect(`${cc}/affiliate/profile?payee=required`)
  }
  return affiliate
}

export type AffiliateBankOption = { code: string; name_th: string }

/**
 * KYC-6b (spec 13 หัวข้อ API "store สาธารณะ" — KYC-6b0): ตัวเลือกธนาคารและ version ข้อตกลงปัจจุบันของหน้าสมัคร/ข้อตกลง
 * route `/store/*` ต้องมี publishable key (JS SDK ใส่ให้) ไม่มี auth — ไม่ cache (version เปลี่ยน = ต้องยอมรับใหม่ทันที: กฎ 16)
 */
export async function listAffiliateBanks(): Promise<AffiliateBankOption[]> {
  return (await sdk.client.fetch<{ banks: AffiliateBankOption[] }>("/store/affiliate/banks", { cache: "no-store" })).banks
}

export async function getAffiliateTermsVersion(): Promise<string> {
  return (await sdk.client.fetch<{ terms_version: string }>("/store/affiliate/terms-version", { cache: "no-store" }))
    .terms_version
}

/**
 * KYC-6c1 (spec 13 หัวข้อ API portal): ข้อมูลผู้รับเงินของตัวเอง `GET /affiliate/me/payee` — ไม่มี session → null
 * (อ่านได้ทุกสถานะ — กฎ 12; ไม่มีเลขเต็ม/ไฟล์ — กฎ 13)
 */
export async function getAffiliatePayee(): Promise<PortalPayeeResponse | null> {
  return portalGet<PortalPayeeResponse>("/affiliate/me/payee")
}

export type PayeeFormState = { error?: string; fieldErrors?: FieldErrorMap; saved?: true } | null

/**
 * หน้าโปรไฟล์ — บันทึกข้อมูลผู้รับเงิน (กฎ 2, 5, 11, 16, 20): schema เดียวกับ client โดย `current` อ่านจาก GET ล่าสุด → body เฉพาะที่เปลี่ยน
 * (ยังไม่มีแถว = body เต็ม) · ไม่มีอะไรเปลี่ยน → **ไม่ส่ง** (POST `{}` รีเซ็ตเป็น pending_review — nit #912 ข้อ 5) · ยอมรับข้อตกลงใหม่ → ip/UA (กฎ 16)
 */
export async function saveAffiliatePayee(_state: PayeeFormState, formData: FormData): Promise<PayeeFormState> {
  const headers = await portalHeaders()
  if (!headers) return { error: PAYEE_SESSION_MESSAGE }
  let current: ReturnType<typeof payeeProfileCurrentOf>
  try {
    current = payeeProfileCurrentOf(await portalFetch<PortalPayeeResponse>("/affiliate/me/payee", headers))
  } catch (error) {
    return { error: payeeWriteError(error) ?? PAYEE_SAVE_FAILED_MESSAGE }
  }
  const parsed = payeeProfileSchema(current).safeParse(formDataToObject(formData))
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) }
  const body = payeeProfileBody(parsed.data, current)
  if (Object.keys(body).length === 0) return { error: PAYEE_NO_CHANGES_MESSAGE }
  if ("accept_terms_version" in body) Object.assign(body, await termsAcceptanceMeta())
  try {
    await medusaFetch("/affiliate/me/payee", body, headers)
  } catch (error) {
    const written = payeeWriteError(error)
    if (written) return { error: written }
    const payeeError = affiliatePayeeError(error)
    if (payeeError) return payeeError
    console.warn("[affiliate-portal] บันทึกข้อมูลผู้รับเงินไม่สำเร็จ", { status: statusOf(error) })
    return { error: PAYEE_SAVE_FAILED_MESSAGE }
  }
  refresh()
  return { saved: true }
}

export type PayeeDocumentState = {
  error?: string
  fieldErrors?: FieldErrorMap
  uploaded?: { kind: PayeeDocumentKind; uploaded_at: string }
} | null

/**
 * อัปเอกสารหนึ่งไฟล์ (กฎ 6; ADR-052 D2): FormData `kind` + `file` (ฟอร์มของหน้าโปรไฟล์ทำงานได้แม้ไม่มี JS / ขั้นอัปหลังสมัคร) →
 * `POST /affiliate/me/payee/documents/:kind` body `{ content_base64 }` = base64 ล้วน (ไม่ใช่ data URL — nit #914) ด้วย session ของ portal
 * ชนิด/ขนาดตัดสินที่ backend อีกครั้ง; ไม่ log เนื้อไฟล์/ชื่อไฟล์ (กฎ 13)
 */
export async function uploadAffiliatePayeeDocument(
  _state: PayeeDocumentState,
  formData: FormData
): Promise<PayeeDocumentState> {
  const parsed = payeeDocumentUploadSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) }
  const headers = await portalHeaders()
  if (!headers) return { error: PAYEE_SESSION_MESSAGE }
  const { kind, file } = parsed.data
  const content_base64 = Buffer.from(await (file as File).arrayBuffer()).toString("base64")
  try {
    const { document } = await medusaFetch<{ document: { kind: PayeeDocumentKind; uploaded_at: string } }>(
      `/affiliate/me/payee/documents/${kind}`,
      { content_base64 },
      headers
    )
    refresh()
    return { uploaded: { kind: document.kind, uploaded_at: document.uploaded_at } }
  } catch (error) {
    const result = payeeDocumentError(error)
    console.warn("[affiliate-portal] อัปเอกสารไม่สำเร็จ", { kind, status: statusOf(error) })
    return result
  }
}

/** `GET /affiliate/products` — หนึ่งรายการต่อสินค้าตามกฎ 29 (dedupe/paging ทำที่ API) */
export async function listAffiliateProducts(status: PortalTab, page: number) {
  const headers = await portalHeaders()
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
  const headers = await portalHeaders()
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

/** spec 12 กฎ 6: ยอดถอนได้ + ค่าธรรมเนียม + ปลายทางแบบ mask (403 ตามสถานะ → null) */
export async function getAffiliateWithdrawable() {
  return portalGet<PortalWithdrawable>("/affiliate/me/withdrawable")
}

const WITHDRAW_FAILURES: Record<string, WithdrawFailure> = {
  AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED: "amount_changed",
  AFFILIATE_WITHDRAWAL_IN_PROGRESS: "in_progress",
  AFFILIATE_WITHDRAWAL_BELOW_MINIMUM: "below_minimum",
  AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM: "above_maximum",
  AFFILIATE_PAYOUT_INFO_REQUIRED: "payout_info_required",
  AFFILIATE_WITHDRAWAL_UNAVAILABLE: "unavailable",
}

const DECIMAL = /^\d+(\.\d+)?$/

/**
 * spec 12 กฎ 5: ขอถอนทั้งยอด — `expected_amount`/`expected_fee` = string ที่ portal แสดง ส่งกลับตรงตัว (ไม่ผ่าน float)
 * XP-N20 (กฎ 43d): `expected_wht_amount` = ภาษีหัก ณ ที่จ่ายที่แสดง (backend บังคับ — ไม่ตรง 409 AMOUNT_CHANGED)
 * medusaFetch เพื่อได้ `code` (ADR-028); 403 = affiliate ไม่ active (Q6)
 */
export async function requestAffiliateWithdrawal(input: {
  expected_amount: string
  expected_fee: string
  expected_wht_amount: string
}): Promise<WithdrawResult> {
  const failed = { state: "error", reason: "failed" } as const
  const { expected_amount, expected_fee, expected_wht_amount } = input ?? {}
  // server action รับค่าจาก client — ตรวจทุกช่องเป็น string ทศนิยม
  if (![expected_amount, expected_fee, expected_wht_amount].every((value) => typeof value === "string" && DECIMAL.test(value))) {
    return failed
  }
  const headers = await portalHeaders()
  if (!headers) {
    return failed
  }
  try {
    await medusaFetch("/affiliate/me/withdrawals", { expected_amount, expected_fee, expected_wht_amount }, headers)
    return { state: "success" }
  } catch (error) {
    const reason =
      error instanceof MedusaApiError
        ? error.status === 403
          ? "not_active"
          : (error.code && WITHDRAW_FAILURES[error.code]) || "failed"
        : "failed"
    console.warn("[affiliate-portal] ขอถอนไม่สำเร็จ", { reason })
    return { state: "error", reason }
  }
}

const login = async (email: string, password: string) =>
  (
    await sdk.client.fetch<{ token: string }>("/auth/affiliate/emailpass", {
      method: "POST",
      body: { email, password },
    })
  ).token

/**
 * KYC-6c1 (spec 13 กฎ 6 หน้าสมัคร): ขั้นอัปเอกสารหลังสมัคร — ตั้ง cookie session ใน server action ทำให้ Next render หน้าใหม่ และหน้าสมัคร/LINE complete
 * redirect ผู้ที่ login แล้วไป portal → cookie นี้บอกหน้าว่ายังอยู่ในขั้นอัปเอกสาร (ไม่ redirect จนกว่า `finishAffiliateRegistration`)
 * cookie สถานะชั่วคราว: อายุสั้น และล้างทุกครั้งที่ตั้ง/ล้าง session (บทเรียน LINE-N3 — เครื่องใช้ร่วม)
 */
const DOCUMENTS_PENDING = "_affiliate_documents_pending"

// LINE-8a (qa #819 D1, spec 11 กฎ 13a): ตั้ง/ล้าง session ของ portal ทุกทางลบ `_line_affiliate_pending` ด้วย — กันคนถัดไปบนเครื่องใช้ร่วม
// เปิด `affiliate/line/complete` แล้วสมัครบน identity LINE ของคนก่อน (ทางสมัครด้วย LINE ตั้ง pending หลัง `clearSession`)
const setSession = async (token: string) => {
  const jar = await nextCookies()
  jar.set(AFFILIATE_JWT, token, {
    maxAge: 60 * 60 * 24 * 7,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
  jar.delete(DOCUMENTS_PENDING)
  await removeLinePendingToken("affiliate")
}

const clearSession = async () => {
  const jar = await nextCookies()
  jar.delete(AFFILIATE_JWT)
  jar.delete(DOCUMENTS_PENDING)
  await removeLinePendingToken("affiliate")
}

/** เริ่มขั้นอัปเอกสารหลังสมัคร (หลัง setSession) */
const markDocumentsPending = async () => {
  ;(await nextCookies()).set(DOCUMENTS_PENDING, "1", {
    maxAge: 60 * 10,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
}

/** หน้าสมัคร/LINE complete: อยู่ในขั้นอัปเอกสารหลังสมัคร → ยังไม่ redirect ไป portal (ฟอร์มต้องอยู่ต่อจนอัปเสร็จ) */
export async function isAffiliateDocumentsPending(): Promise<boolean> {
  return (await nextCookies()).get(DOCUMENTS_PENDING)?.value === "1"
}

/**
 * ปิดขั้นอัปเอกสารหลังสมัคร (กฎ 6): ลบ cookie ขั้นอัปเอกสาร → อัปครบสองใบ = ปลายทางเดิม (portal / return_to ที่ผ่าน allow-list ของ LINE);
 * ใบใดล้ม = หน้าโปรไฟล์ + notice `affiliate-payee-document-retry` (บัญชีสร้างแล้ว — guard กฎ 19 บังคับให้อัปต่อ)
 */
export async function finishAffiliateRegistration(input: {
  countryCode: string
  returnTo: string | null
  uploaded: boolean
}): Promise<never> {
  ;(await nextCookies()).delete(DOCUMENTS_PENDING)
  const cc = typeof input?.countryCode === "string" && COUNTRY_CODE_RE.test(input.countryCode) ? input.countryCode : ""
  const returnTo = typeof input?.returnTo === "string" ? input.returnTo : null
  redirect(
    input?.uploaded === true
      ? lineLoginDestination(cc, [], returnTo, "affiliate")
      : `${cc ? `/${cc}` : ""}/affiliate/profile?documents=retry`
  )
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
  // LINE-8b: มาจากหน้า LINE ของ portal `intent=link` (ไม่มี session) → กลับไปเชื่อมต่อ; ค่าอื่นไม่รับ (allow-list)
  redirect(affiliateLineLinkReturnTo(text(formData, RETURN_TO_PARAM)) ?? portalPath(formData))
}

/**
 * KYC-6b (spec 13 กฎ 16; Q-KYC-16): ip/user agent ของการยอมรับข้อตกลง — helper เดียวที่อ่าน header ของ request ผู้ใช้
 * ip = `CF-Connecting-IP` เท่านั้น (Cloudflare ตั้งเอง ทับค่าที่ client ส่ง; **ไม่ใช้ `x-forwarded-for`** — ปลอมได้); ไม่มี header → ไม่ส่ง (`null` ที่ backend)
 * ค่าที่ไม่ผ่าน `net.isIP` (แบบที่ backend ตรวจ) → ไม่ส่ง (review #922 nit 6 — ไม่งั้นทั้งการสมัครได้ 400 จาก header ที่ผู้ใช้แก้ไม่ได้)
 * user agent ตัดที่ 512 code point (backend ตรวจ ≤ 512); ว่าง → ไม่ส่ง · ใช้เป็นหลักฐานประกอบ ไม่ใช่ตัดสินสิทธิ์
 */
const TERMS_USER_AGENT_MAX = 512
const termsAcceptanceMeta = async (): Promise<{ terms_ip?: string; terms_user_agent?: string }> => {
  const h = await nextHeaders()
  const header = h.get("cf-connecting-ip")?.trim()
  const ip = header && isIP(header) !== 0 ? header : undefined
  const userAgent = Array.from(h.get("user-agent") ?? "").slice(0, TERMS_USER_AGENT_MAX).join("")
  return { ...(ip ? { terms_ip: ip } : {}), ...(userAgent ? { terms_user_agent: userAgent } : {}) }
}

/**
 * สมัคร (KYC-6b — spec 13 กฎ 18 body ใหม่): identity emailpass (`/auth/affiliate/emailpass/register`) → `POST /affiliate/register`
 * `{ code, account_type, first_name, last_name, tax_id, phone, contact_email, address, bank, accept_terms_version, terms_ip?, terms_user_agent? }`
 * (ค่าที่ schema normalize แล้ว — body ครบทุกช่องเสมอ ไม่ส่ง body ว่าง: review #912 nit 5) → login ใหม่เพื่อได้ token ที่มี actor_id;
 * อีเมลที่มี identity อยู่แล้ว (เช่น เป็น customer) ใช้รหัสผ่านเดิม login แทน · ฟอร์มต้องมี JS (spec 09 กฎ 110f) จึงไม่คืน `values`
 * เอกสารสองใบตรวจฝั่ง client แล้ว (ไม่อยู่ใน FormData) — สำเร็จคืน `{ registered: true }` ให้ฟอร์มอัปเอกสารทีละไฟล์ต่อ (KYC-6c1)
 */
export async function affiliateRegister(_state: AffiliateAuthState, formData: FormData): Promise<AffiliateAuthState> {
  const parsed = affiliateRegisterSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error) }
  }
  const { email: rawEmail, password, terms: _terms, ...payee } = parsed.data
  const email = normalizeEmail(rawEmail)
  const failed = { error: "สมัครไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" }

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
      return { error: "อีเมลนี้มีบัญชีอยู่แล้ว กรุณาใช้รหัสผ่านเดิม" }
    }
  }

  try {
    await medusaFetch("/affiliate/register", { ...payee, ...(await termsAcceptanceMeta()) }, { authorization: `Bearer ${token}` })
  } catch (error) {
    // SFUI-26i (spec 09 กฎ 94): รหัสสงวน → ใต้ช่อง `code`; อื่น (รหัสอาจถูกใช้/อีเมลสมัครแล้ว — ไม่รู้ว่าช่องไหน) → ระดับฟอร์ม
    if (isAffiliateReservedCodeError(error)) {
      return { fieldErrors: { code: affiliateRegisterError(error, "") } }
    }
    const payeeError = affiliatePayeeError(error)
    if (payeeError) {
      return payeeError
    }
    // LINE-8a (review #816): อีเมลชน affiliate ที่สมัครด้วย LINE (unique ของ model — ไม่มี code)
    if (isAffiliateEmailExistsError(error)) {
      return { error: AFFILIATE_EMAIL_EXISTS_MESSAGE }
    }
    return { error: affiliateRegisterError(error, "สมัครไม่สำเร็จ รหัสแนะนำนี้อาจถูกใช้แล้ว หรืออีเมลนี้สมัครแอฟฟิลิเอตไว้แล้ว") }
  }

  try {
    await setSession(await login(email, password))
  } catch {
    return failed
  }
  // KYC-6c1 (กฎ 6): ไม่ redirect เอง — ฟอร์มอัปเอกสารทีละไฟล์ต่อด้วย session นี้แล้วเรียก finishAffiliateRegistration
  await markDocumentsPending()
  return { registered: true }
}

export async function affiliateLogout(formData: FormData) {
  await clearSession()
  redirect(`${portalPath(formData)}/login`)
}

// ---------- LINE-8a (spec 11 กฎ 12–16, 20; ADR-048 D3/D4): portal ด้วย LINE ----------
// LIFF app ตัวเดียวกับร้าน — หน้า `/<cc>/affiliate/line/[[...path]]` แลก id_token ที่ `POST /auth/affiliate/line` (actor `affiliate` แยกจาก customer)
// LINE ยังไม่มี affiliate → token ใน `_line_affiliate_pending` แล้วไป `affiliate/line/complete` เสมอ (กฎ 13c): identity มีอีเมล → ฟอร์มสมัคร
// (รหัสแนะนำ + ข้อมูลผู้รับเงิน — KYC-6b1);
// ไม่มี → ขอ/ยืนยัน OTP ที่ `/affiliate/line-email/*` (LINE-4) ก่อน; อีเมลซ้ำ → หน้า login ของ portal `line_error=email_exists` (ไม่ auto-link — กฎ 20b)
// ไม่แตะ `_medusa_jwt`/cart ของร้าน; log มีเฉพาะประเภทเหตุ (กฎ 6)

const ID_TOKEN_MAX_LENGTH = 4096

const completePath = (countryCode: string, destination: string) =>
  `/${countryCode}/affiliate/line/complete${
    destination === `/${countryCode}/affiliate` ? "" : `?${new URLSearchParams({ [RETURN_TO_PARAM]: destination })}`
  }`

export async function loginAffiliateWithLine(input: LineLoginInput): Promise<LineLoginResult> {
  const { idToken, countryCode, path, returnTo, friendFlag } = input
  if (typeof idToken !== "string" || !idToken || idToken.length > ID_TOKEN_MAX_LENGTH) {
    console.warn("LINE affiliate login failed", { reason: "id_token_missing" })
    return { state: "error", reason: "failed" }
  }

  let token: string
  try {
    // กฎ 15: friend_flag เฉพาะ boolean (ค่าจาก client — ข้อมูลประกอบเท่านั้น ไม่ log)
    const body = typeof friendFlag === "boolean" ? { id_token: idToken, friend_flag: friendFlag } : { id_token: idToken }
    token = (await medusaFetch<{ token: string }>("/auth/affiliate/line", body, {})).token
  } catch (error) {
    const busy = isUncodedMedusaError(error, "LINE_AUTH_BUSY")
    console.warn("LINE affiliate login failed", {
      reason: busy ? "auth_busy" : error instanceof MedusaApiError ? "verify_rejected" : "auth_unreachable",
    })
    return { state: "error", reason: busy ? "busy" : "failed" }
  }

  const cc = String(countryCode)
  const segments = Array.isArray(path) && path.every((s) => typeof s === "string") ? path : []
  const destination = lineLoginDestination(cc, segments, typeof returnTo === "string" ? returnTo : null, "affiliate")

  try {
    await portalFetch("/affiliate/me", { authorization: `Bearer ${token}` })
  } catch (error) {
    if (statusOf(error) === 401 && COUNTRY_CODE_RE.test(cc)) {
      // กฎ 13a: LINE ยังไม่มี affiliate → session portal เดิมในเครื่องไม่ใช่ของคนนี้; 13c: ไปสมัคร
      await clearSession()
      await setLinePendingToken(token, "affiliate")
      console.warn("LINE affiliate login", { reason: "signup_required" })
      return { state: "redirect", redirectTo: completePath(cc, destination) }
    }
    console.warn("LINE affiliate login failed", { reason: "affiliate_lookup_failed", status: statusOf(error) })
    return { state: "error", reason: "failed" }
  }

  // กฎ 13a/13b: token ใหม่ทับ session portal เดิมเสมอ (affiliate ไม่มี cart ให้โอน)
  await setSession(token)
  return { state: "success", redirectTo: destination }
}

const lineCountry = (formData: FormData) => {
  const value = text(formData, "country_code")
  return COUNTRY_CODE_RE.test(value) ? value : "th"
}

const expireLineSignup = async (countryCode: string, reason: LineLoginPageError = "expired"): Promise<never> => {
  await removeLinePendingToken("affiliate")
  redirect(affiliateLineLoginErrorHref(countryCode, reason))
}

const pendingAffiliateToken = async (countryCode: string) =>
  (await getLinePendingToken("affiliate")) ?? (await expireLineSignup(countryCode))

const lineFormError = async (error: unknown, countryCode: string, context: string) => {
  const result = lineFormErrorOf(error, context)
  return "expired" in result ? expireLineSignup(countryCode) : result
}

/** ขั้นอีเมล + ขอรหัสใหม่ (portal): `POST /affiliate/line-email/request` */
export async function requestAffiliateLineEmailCode(_state: unknown, formData: FormData): Promise<LineEmailFormState> {
  const countryCode = lineCountry(formData)
  const raw = text(formData, "email")
  const parsed = lineEmailSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return { state: "invalid", fieldErrors: toFieldErrors(parsed.error), email: raw }

  const token = await pendingAffiliateToken(countryCode)
  const email = normalizeEmail(parsed.data.email)
  try {
    await medusaFetch("/affiliate/line-email/request", { email }, { authorization: `Bearer ${token}` })
  } catch (error) {
    const result = await lineFormError(error, countryCode, "otp_request_failed")
    return "fieldErrors" in result
      ? { state: "invalid", fieldErrors: result.fieldErrors, email: raw }
      : { state: "error", error: result.error, email: raw }
  }
  return { state: "code_sent", email }
}

/**
 * ขั้นรหัส (portal): ยืนยัน OTP → refresh token (token ใหม่มีอีเมลที่ยืนยันใน `user_metadata`) เก็บเป็น pending ใหม่
 * → กลับหน้า complete ซึ่งแสดงฟอร์มสมัคร (รหัสแนะนำ + ข้อมูลผู้รับเงิน — KYC-6b1; อีเมลที่ใช้สมัคร backend อ่านจาก DB — spec 11 กฎ 9)
 */
export async function confirmAffiliateLineEmailCode(_state: unknown, formData: FormData): Promise<LineCodeFormState> {
  const countryCode = lineCountry(formData)
  const parsed = lineCodeSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return { state: "invalid", fieldErrors: toFieldErrors(parsed.error) }

  const token = await pendingAffiliateToken(countryCode)
  const authorization = { authorization: `Bearer ${token}` }
  const destination = lineDestination(formData, countryCode)
  try {
    await medusaFetch("/affiliate/line-email/confirm", { code: parsed.data.code }, authorization)
  } catch (error) {
    // LINE-N10 (กฎ 25a): ยืนยันไปแล้วรอบก่อนแต่ response หาย — กดซ้ำได้ INVALID (OTP ใช้แล้ว — กฎ 7c) หรือ NOT_ALLOWED (identity มีอีเมลแล้ว — กฎ 7a)
    // → กู้ต่อจาก identity ล่าสุด; กู้ไม่ได้ (เช่นรหัสผิดจริง) → ข้อความเดิมของ code นั้น
    if (RECOVERABLE_CONFIRM_CODES.has(lineErrorCode(error))) {
      if (await recoverAffiliateLineSignup(authorization, countryCode, destination, "otp_confirm")) redirect(destination)
    }
    const result = await lineFormError(error, countryCode, "otp_confirm_failed")
    return "fieldErrors" in result ? { state: "invalid", fieldErrors: result.fieldErrors } : { state: "error", error: result.error }
  }

  try {
    const { token: fresh } = await medusaFetch<{ token: string }>("/auth/token/refresh", undefined, authorization)
    await setLinePendingToken(fresh, "affiliate")
  } catch {
    // อีเมลยืนยันแล้ว — ล็อกอินด้วย LINE ใหม่ได้ token ที่มีอีเมล (ไปขั้นชื่อ + รหัสแนะนำ)
    console.warn("LINE signup failed", { reason: "token_refresh_failed" })
    return expireLineSignup(countryCode, "failed")
  }
  redirect(completePath(countryCode, destination))
}

/**
 * สมัคร affiliate ด้วย LINE (KYC-6b1 — spec 13 กฎ 18b): `POST /affiliate/register` body ใหม่แบบเดียวกับหน้าสมัคร
 * `{ code, account_type, first_name, last_name, tax_id, phone, contact_email, address, bank, accept_terms_version, terms_ip?, terms_user_agent? }`
 * (อีเมลจาก identity — spec 05 กฎ 13; ไม่มี `name`) → session portal · ฟอร์มต้องมี JS (spec 11 — LINE) จึงไม่คืน `values`
 * เอกสารสองใบตรวจฝั่ง client แล้ว (ไม่อยู่ใน FormData) — สำเร็จคืน `{ registered: true }` ให้ฟอร์มอัปเอกสารต่อ แล้วปิดขั้นด้วย
 * `finishAffiliateRegistration` (ปลายทาง = return_to เดิม — KYC-6c1)
 */
export async function registerAffiliateWithLine(_state: AffiliateAuthState, formData: FormData): Promise<AffiliateAuthState> {
  const countryCode = lineCountry(formData)
  const parsed = affiliateLineRegisterSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) }
  const { terms: _terms, ...body } = parsed.data

  const token = await pendingAffiliateToken(countryCode)
  const authorization = { authorization: `Bearer ${token}` }
  try {
    await medusaFetch("/affiliate/register", { ...body, ...(await termsAcceptanceMeta()) }, authorization)
  } catch (error) {
    if (statusOf(error) === 401) return expireLineSignup(countryCode)
    if (isAffiliateReservedCodeError(error)) return { fieldErrors: { code: affiliateRegisterError(error, "") } }
    // spec 13 กฎ 4, 16: ที่อยู่ไม่ตรง dataset / version ข้อตกลงเปลี่ยน / ข้อมูลผู้รับเงินผิด → ช่องเดียวกับหน้าสมัคร
    const payeeError = affiliatePayeeError(error)
    if (payeeError) return payeeError
    // กฎ 8, 14, 20b: อีเมลมีบัญชี affiliate แล้ว → ไม่สร้าง ไม่ auto-link → ล็อกอินด้วยรหัสผ่านแล้วเชื่อมที่ Profile
    if (isAffiliateEmailExistsError(error)) {
      console.warn("LINE signup failed", { reason: "email_exists" })
      return expireLineSignup(countryCode, "email_exists")
    }
    const code = lineErrorCode(error)
    // LINE-N10 (กฎ 25b): สมัครไปแล้วแต่ response หาย — กดซ้ำได้ 400 `invalid_data` ไม่มี code ("Request already authenticated…" — กฎ 21a)
    // → กู้ต่อด้วยข้อ (1)/(3) ของกฎ 25c; ไม่เทียบข้อความ (error ของเรา — ADR-028)
    // LINE-N12 (กฎ 27): กู้สำเร็จไม่ redirect — ทำเหมือนสมัครสำเร็จรอบแรกให้ฟอร์มอัปเอกสารที่เลือกไว้ต่อ (รอบแรกยังไม่ได้อัป)
    if (!code && error instanceof MedusaApiError && error.status === 400 && error.type === "invalid_data") {
      if (await recoverAffiliateLineSignup(authorization, countryCode, lineDestination(formData, countryCode), "affiliate_register")) {
        await markDocumentsPending()
        return { registered: true }
      }
    }
    console.warn("LINE signup failed", { reason: "affiliate_register_failed", code: code ?? undefined })
    return { error: code ? LINE_EMAIL_ERROR_MESSAGES[code] : "สมัครไม่สำเร็จ รหัสแนะนำนี้อาจถูกใช้แล้ว กรุณาเลือกรหัสอื่น" }
  }

  try {
    const { token: fresh } = await medusaFetch<{ token: string }>("/auth/token/refresh", undefined, authorization)
    await setSession(fresh)
  } catch {
    // บัญชีสร้างแล้ว — ล็อกอินด้วย LINE อีกครั้งได้บัญชีนี้
    console.warn("LINE signup failed", { reason: "session_failed" })
    return expireLineSignup(countryCode, "failed")
  }
  await removeLinePendingToken("affiliate")
  await markDocumentsPending()
  return { registered: true }
}

const lineDestination = (formData: FormData, countryCode: string) => {
  const returnTo = formData.get(RETURN_TO_PARAM)
  return lineLoginDestination(countryCode, [], typeof returnTo === "string" ? returnTo : null, "affiliate")
}

const RECOVERABLE_CONFIRM_CODES = new Set<string | null>(["LINE_EMAIL_VERIFICATION_INVALID", "LINE_EMAIL_NOT_ALLOWED"])

/**
 * LINE-N10 (spec 11 กฎ 25c): refresh pending token ครั้งเดียว (`POST /auth/token/refresh` โหลด identity ใหม่จาก DB) แล้ว
 * (1) `GET /affiliate/me` ด้วย token ใหม่ 200 → session portal (ลบ pending) → คืน `true` ให้ผู้เรียกไปต่อ
 *     (ขั้นรหัส: redirect ปลายทาง; ขั้นสมัคร: ขั้นอัปเอกสารแบบสมัครสำเร็จ — กฎ 27);
 * (2) เฉพาะขั้นรหัส: `/affiliate/me` 401 + token ใหม่มีอีเมล → pending ใหม่ → ขั้นชื่อ + รหัสแนะนำ (ไม่ตั้ง session);
 * (3) refresh 401 → `expired`; อื่นๆ → คืน `false` ให้ผู้เรียกแสดงผลเดิมของ error ต้นทาง (ไม่วน) — log มีแค่ประเภทเหตุ (กฎ 6)
 */
async function recoverAffiliateLineSignup(
  authorization: { authorization: string },
  countryCode: string,
  destination: string,
  step: "otp_confirm" | "affiliate_register"
): Promise<boolean> {
  const failed = (stage: string, status?: unknown) => {
    console.warn("LINE signup failed", {
      reason: `${step}_recover_failed`,
      step: stage,
      status: typeof status === "number" ? status : undefined,
    })
    return false
  }

  let fresh: unknown
  try {
    fresh = (await medusaFetch<{ token: string } | undefined>("/auth/token/refresh", undefined, authorization))?.token
  } catch (error) {
    failed("refresh", statusOf(error))
    if (statusOf(error) === 401) await expireLineSignup(countryCode)
    return false
  }
  if (typeof fresh !== "string" || !fresh) return failed("refresh")

  try {
    await portalFetch("/affiliate/me", { authorization: `Bearer ${fresh}` })
  } catch (error) {
    // import ตอนใช้: line-signup.ts เป็น `server-only` — import ระดับไฟล์ทำให้ test ที่ import ไฟล์นี้โดยไม่ mock `server-only` ล้ม
    const { lineIdentityFromToken } = await import("./line-signup")
    if (step === "otp_confirm" && statusOf(error) === 401 && lineIdentityFromToken(fresh).email) {
      await setLinePendingToken(fresh, "affiliate")
      console.warn("LINE login", { reason: "otp_confirm_recovered", step: "signup_required" })
      redirect(completePath(countryCode, destination))
    }
    return failed("affiliate_lookup", statusOf(error))
  }

  await setSession(fresh)
  console.warn("LINE login", { reason: `${step}_recovered` })
  return true
}
