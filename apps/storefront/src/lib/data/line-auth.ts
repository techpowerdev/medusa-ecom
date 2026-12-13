"use server"

import { sdk } from "@lib/config"
import { FetchError } from "@medusajs/js-sdk"
import { HttpTypes } from "@medusajs/types"
import { redirect } from "next/navigation"

import { type FieldErrorMap, formDataToObject, toFieldErrors } from "@lib/forms/form-data"
import { lineCodeSchema, lineEmailSchema } from "@lib/forms/line"
import { lineLoginDestination } from "@lib/util/line-login"
import { lineFormErrorOf } from "@lib/util/line-form-error"
import { LINE_SIGNUP_RETRY_MESSAGE, lineLoginErrorHref } from "@lib/util/line-login-messages"
import { RETURN_TO_PARAM } from "@lib/util/login-return"
import { isUncodedMedusaError, lineErrorCode, MedusaApiError } from "@lib/util/medusa-api-error"
import { normalizeEmail } from "@lib/util/normalize-email"

import { getLinePendingToken, removeLinePendingToken, setLinePendingToken } from "./cookies"
import { clearCustomerSession, currentSessionCustomerId, establishCustomerSession } from "./customer-session"
import { lineIdentityFromToken, signUpWithLine } from "./line-signup"
import { medusaFetch } from "./medusa-fetch"

// LINE-6a (spec 11 กฎ 12c–12e, 13b; ADR-048 D7): แลก id_token ของ LIFF เป็น token ของ Medusa (`POST /auth/customer/line`) แล้วตั้ง session
// ไฟล์ร่วม LINE-6a → 6c (เครื่องใช้ร่วม, friend_flag) → 6b (สมัคร) → 8a (portal)
// LINE-6c: กฎ 13a เครื่องใช้ร่วม — session เดิมเป็น customer อื่น/ใช้ไม่ได้ หรือ LINE ยังไม่มี customer → ล้าง token + cookie cart ก่อน
// (ตรงกัน → คง session); กฎ 15 `friend_flag` ส่งเฉพาะเมื่อเป็น boolean (ค่าจาก client — ข้อมูลประกอบเท่านั้น ไม่ log)
// LINE-6b: กฎ 13c LINE ยังไม่มี customer → identity มีอีเมล = สร้างทันที; ไม่มี = token เก็บใน `_line_pending` แล้วไป `account/line/complete`
// (ฟอร์มขอ/ยืนยัน OTP — `requestLineEmailCode`/`confirmLineEmailCode` ด้านล่าง); กฎ 14 อีเมลซ้ำ/ล้ม → หน้า login `line_error`
// log มีเฉพาะประเภทเหตุ — ห้ามมี id_token/อีเมล/ชื่อ/OTP (กฎ 6)

export type LineLoginInput = {
  idToken: string
  countryCode: string
  /** segment หลัง `/line` ของหน้า LINE (กฎ 12e) */
  path?: string[]
  returnTo?: string | null
  /** กฎ 15: ผลของ `liff.getFriendship()` — ไม่ใช่ boolean (ล้ม/timeout) = ไม่ส่ง */
  friendFlag?: boolean
}

/**
 * `reason` เป็น discriminator ที่ไม่แสดงผล — หน้า LINE เลือกข้อความไทยเอง
 * success = มี session แล้ว; redirect = ไปทางสมัคร (`line/complete`) หรือหน้า login พร้อม `line_error` (ไม่มี session)
 */
export type LineLoginResult =
  | { state: "success" | "redirect"; redirectTo: string }
  | { state: "error"; reason: "failed" | "busy" }

const ID_TOKEN_MAX_LENGTH = 4096

export async function loginWithLine(input: LineLoginInput): Promise<LineLoginResult> {
  const { idToken, countryCode, path, returnTo, friendFlag } = input
  if (typeof idToken !== "string" || !idToken || idToken.length > ID_TOKEN_MAX_LENGTH) {
    console.warn("LINE login failed", { reason: "id_token_missing" })
    return { state: "error", reason: "failed" }
  }

  let token: string
  try {
    // ไม่ส่ง session เดิม (`{}`) — token ได้จาก id_token อย่างเดียว
    const body = typeof friendFlag === "boolean" ? { id_token: idToken, friend_flag: friendFlag } : { id_token: idToken }
    token = (await medusaFetch<{ token: string }>("/auth/customer/line", body, {})).token
  } catch (error) {
    // LINE-N1: provider ถือ lock ของ identity ไม่ได้ → ลองใหม่ได้ (ไม่ใช่ verify ปฏิเสธ)
    const busy = isUncodedMedusaError(error, "LINE_AUTH_BUSY")
    console.warn("LINE login failed", {
      reason: busy ? "auth_busy" : error instanceof MedusaApiError ? "verify_rejected" : "auth_unreachable",
      status: error instanceof MedusaApiError ? error.status : undefined,
    })
    return { state: "error", reason: busy ? "busy" : "failed" }
  }

  // ค่าจาก client — ตรวจรูปแบบก่อน แล้ว lineLoginDestination ตรวจด้วย safeReturnTo อีกชั้น
  const segments = Array.isArray(path) && path.every((s) => typeof s === "string") ? path : []
  const destination = lineLoginDestination(String(countryCode), segments, typeof returnTo === "string" ? returnTo : null)

  // `/store/customers/me` ตอบ 401 เมื่อ token ยังไม่ผูก customer (actor_id = "") → สมัคร (กฎ 13c); error อื่น (5xx/network) → failed
  let customer: HttpTypes.StoreCustomer
  try {
    customer = (await sdk.store.customer.retrieve({}, { authorization: `Bearer ${token}` })).customer
  } catch (error) {
    const status = error instanceof FetchError ? error.status : undefined
    if (status === 401) {
      // กฎ 13a: LINE ยังไม่มี customer → session เดิมในเครื่องไม่ใช่ของคนนี้ — ล้างเสมอ รวมกรณีเหลือแค่ cookie cart ค้าง
      // (cookie token หมดอายุไปแล้ว — review #812 nit)
      await clearCustomerSession()
      return startLineSignup(token, String(countryCode), destination)
    }
    console.warn("LINE login failed", { reason: "customer_lookup_failed", status })
    return { state: "error", reason: "failed" }
  }

  try {
    // กฎ 13a: session เดิมเป็นคนอื่น (หรือ token เดิมใช้ไม่ได้) → ล้างก่อน ไม่ให้ cart ของคนก่อนถูกโอนมาเป็นของ customer นี้
    const current = await currentSessionCustomerId()
    if (current !== undefined && current !== customer.id) await clearCustomerSession()
    await establishCustomerSession(token, customer.metadata)
  } catch {
    console.warn("LINE login failed", { reason: "session_failed" })
    return { state: "error", reason: "failed" }
  }

  return { state: "success", redirectTo: destination }
}

const COUNTRY_RE = /^[a-z]{2}$/

/** กฎ 13c: identity มีอีเมล → สร้าง customer ทันที; ไม่มี → เก็บ token ใน `_line_pending` แล้วไปฟอร์มกรอกอีเมล */
async function startLineSignup(token: string, countryCode: string, destination: string): Promise<LineLoginResult> {
  if (!COUNTRY_RE.test(countryCode)) return { state: "error", reason: "failed" }
  const { email, name } = lineIdentityFromToken(token)
  if (email) {
    const result = await signUpWithLine({ token, email, name, countryCode, destination })
    return result.state === "error" ? { state: "error", reason: "failed" } : result
  }
  await setLinePendingToken(token)
  console.warn("LINE login", { reason: "signup_email_required" })
  const query = destination === `/${countryCode}/account` ? "" : `?${new URLSearchParams({ [RETURN_TO_PARAM]: destination })}`
  return { state: "redirect", redirectTo: `/${countryCode}/account/line/complete${query}` }
}

// ---------- LINE-6b: ฟอร์ม `account/line/complete` (กฎ 7, 16) ----------

// `fieldErrors?: undefined` ในทุกกิ่ง — ให้เข้ากับ `ActionFormState` ของ useActionForm (TS weak type)
export type LineEmailFormState =
  | { state: "code_sent"; email: string; fieldErrors?: undefined }
  | { state: "invalid"; fieldErrors: FieldErrorMap; email: string }
  | { state: "error"; error: string; email: string; fieldErrors?: undefined }
  | null

export type LineCodeFormState =
  | { state: "invalid"; fieldErrors: FieldErrorMap }
  | { state: "error"; error: string; fieldErrors?: undefined }
  | null

/** รหัสประเทศจาก hidden input — ผิดรูป → `th` (ค่าเริ่มต้นของร้าน) */
const countryOf = (formData: FormData) => {
  const value = String(formData.get("country_code") ?? "")
  return COUNTRY_RE.test(value) ? value : "th"
}

/** token ของ `_line_pending` — ไม่มี (หมดอายุ 600 วิ/ไม่เคยมี) → หน้า login `line_error=expired` (กฎ 14) */
async function pendingTokenOrExpire(countryCode: string) {
  const token = await getLinePendingToken()
  if (!token) redirect(lineLoginErrorHref(countryCode, "expired"))
  return token
}

/** error ของ route LINE → error ราย field/ระดับฟอร์ม; 401 (token ใน pending หมดอายุ) → `expired` */
async function lineFormError(
  error: unknown,
  countryCode: string,
  context: string
): Promise<{ fieldErrors: FieldErrorMap } | { error: string }> {
  const result = lineFormErrorOf(error, context)
  if ("expired" in result) {
    await removeLinePendingToken()
    redirect(lineLoginErrorHref(countryCode, "expired"))
  }
  return result
}

/** ขั้นอีเมล + ปุ่มขอรหัสใหม่: `POST /store/customers/line-email/request` ด้วย token ของ `_line_pending` */
export async function requestLineEmailCode(_state: unknown, formData: FormData): Promise<LineEmailFormState> {
  const countryCode = countryOf(formData)
  const raw = String(formData.get("email") ?? "")
  const parsed = lineEmailSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return { state: "invalid", fieldErrors: toFieldErrors(parsed.error), email: raw }

  const token = await pendingTokenOrExpire(countryCode)
  const email = normalizeEmail(parsed.data.email)
  try {
    await medusaFetch("/store/customers/line-email/request", { email }, { authorization: `Bearer ${token}` })
  } catch (error) {
    const result = await lineFormError(error, countryCode, "otp_request_failed")
    return "fieldErrors" in result
      ? { state: "invalid", fieldErrors: result.fieldErrors, email: raw }
      : { state: "error", error: result.error, email: raw }
  }
  return { state: "code_sent", email }
}

/** ขั้นรหัส: ยืนยัน OTP → สร้าง customer ด้วยอีเมลที่ยืนยัน → session → ปลายทาง (กฎ 13c) */
export async function confirmLineEmailCode(_state: unknown, formData: FormData): Promise<LineCodeFormState> {
  const countryCode = countryOf(formData)
  const parsed = lineCodeSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return { state: "invalid", fieldErrors: toFieldErrors(parsed.error) }

  const token = await pendingTokenOrExpire(countryCode)
  const returnTo = formData.get(RETURN_TO_PARAM)
  const destination = lineLoginDestination(countryCode, [], typeof returnTo === "string" ? returnTo : null)
  let email: string
  try {
    email = (
      await medusaFetch<{ email: string }>(
        "/store/customers/line-email/confirm",
        { code: parsed.data.code },
        { authorization: `Bearer ${token}` }
      )
    ).email
  } catch (error) {
    // LINE-N8 (กฎ 24, Q-R61-5 = ก): ยืนยันไปแล้วรอบก่อนแต่สร้าง customer ล้ม/response หาย — กดซ้ำได้ INVALID (OTP ใช้แล้ว — กฎ 7c)
    // หรือ NOT_ALLOWED (identity มีอีเมลแล้ว — กฎ 7a) → กู้ต่อจาก identity ล่าสุด; กู้ไม่ได้ (เช่นรหัสผิดจริง) → ข้อความเดิมของ code นั้น
    if (RECOVERABLE_CONFIRM_CODES.has(lineErrorCode(error))) {
      const recovered = await recoverConfirmedLineSignup(token, countryCode, destination)
      if (recovered) return recovered
    }
    const result = await lineFormError(error, countryCode, "otp_confirm_failed")
    return "fieldErrors" in result ? { state: "invalid", fieldErrors: result.fieldErrors } : { state: "error", error: result.error }
  }

  const result = await signUpWithLine({ token, email, name: lineIdentityFromToken(token).name, countryCode, destination })
  if (result.state === "error") return { state: "error", error: LINE_SIGNUP_RETRY_MESSAGE }
  await removeLinePendingToken()
  redirect(result.redirectTo)
}

const RECOVERABLE_CONFIRM_CODES = new Set<string | null>(["LINE_EMAIL_VERIFICATION_INVALID", "LINE_EMAIL_NOT_ALLOWED"])

/** `actor_id` ใน payload ของ JWT ของ Medusa — ไม่มี/ว่าง/token ผิดรูป → null */
const actorIdFromToken = (token: string): string | null => {
  try {
    const actorId = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"))?.actor_id
    return typeof actorId === "string" && actorId ? actorId : null
  } catch {
    return null
  }
}

/**
 * LINE-N8 (spec 11 กฎ 24): refresh pending token ครั้งเดียว (`POST /auth/token/refresh` โหลด identity ใหม่จาก DB) แล้ว
 * 24a มี `actor_id` → ตั้ง session (กฎ 13b) ลบ pending → ปลายทาง; 24b มีอีเมลที่ยืนยันแล้ว → สร้าง customer ด้วย token ใหม่;
 * 24c refresh 401 → `expired`; อื่นๆ (ไม่มีทั้ง `actor_id` และอีเมล/refresh ล้ม) → `undefined` ให้ผู้เรียกแสดงข้อความเดิมของ code นั้น
 * log มีแค่ประเภทเหตุ (กฎ 6)
 */
async function recoverConfirmedLineSignup(
  token: string,
  countryCode: string,
  destination: string
): Promise<LineCodeFormState | undefined> {
  let fresh: string
  try {
    fresh = (await medusaFetch<{ token: string }>("/auth/token/refresh", undefined, { authorization: `Bearer ${token}` })).token
  } catch (error) {
    const status = error instanceof MedusaApiError ? error.status : undefined
    console.warn("LINE signup failed", { reason: "otp_confirm_recover_failed", step: "refresh", status })
    if (status === 401) {
      await removeLinePendingToken()
      redirect(lineLoginErrorHref(countryCode, "expired"))
    }
    return undefined
  }

  let redirectTo: string
  if (actorIdFromToken(fresh)) {
    try {
      await establishCustomerSession(fresh, null)
      redirectTo = destination
    } catch {
      // customer มีแล้ว — ล็อกอินด้วย LINE อีกครั้งได้บัญชีนี้ (แบบ session_failed ของ signUpWithLine)
      console.warn("LINE signup failed", { reason: "otp_confirm_recover_failed", step: "session" })
      redirectTo = lineLoginErrorHref(countryCode, "failed")
    }
  } else {
    const { email, name } = lineIdentityFromToken(fresh)
    if (!email) {
      console.warn("LINE signup failed", { reason: "otp_confirm_recover_failed", step: "no_email" })
      return undefined
    }
    const result = await signUpWithLine({ token: fresh, email, name, countryCode, destination })
    if (result.state === "error") {
      console.warn("LINE signup failed", { reason: "otp_confirm_recover_failed", step: "signup" })
      return { state: "error", error: LINE_SIGNUP_RETRY_MESSAGE }
    }
    redirectTo = result.redirectTo
  }

  if (redirectTo === destination) console.warn("LINE login", { reason: "otp_confirm_recovered" })
  await removeLinePendingToken()
  redirect(redirectTo)
}
