import "server-only"

import { lineLoginErrorHref } from "@lib/util/line-login-messages"
import { isUncodedMedusaError, MedusaApiError } from "@lib/util/medusa-api-error"
import { normalizeEmail } from "@lib/util/normalize-email"

import { establishCustomerSession } from "./customer-session"
import { medusaFetch } from "./medusa-fetch"

// LINE-6b (spec 11 กฎ 7f, 13c, 14): สมัคร customer จาก identity LINE — ใช้ร่วมระหว่างสร้างทันที (LINE ส่งอีเมล) และหลังยืนยัน OTP
// ไม่ใช่ "use server" — รับ token จากผู้เรียกฝั่ง server เท่านั้น (ไม่เปิดเป็น server action); log มีเฉพาะประเภทเหตุ (กฎ 6)

/**
 * `user_metadata` ของ provider identity ใน JWT ของ Medusa (ค่า ณ ตอนออก token — `generateJwtTokenForAuthIdentity`) ใช้เลือกทาง
 * (สร้างทันที/กรอกอีเมล) และชื่อ LINE เท่านั้น; backend ตรวจอีเมลกับ DB เองเสมอ (`validateCustomerAccountCreation` + guard กฎ 7d)
 */
export function lineIdentityFromToken(token: string): { email: string | null; name: string | null } {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"))
    const meta = payload?.user_metadata ?? {}
    return {
      email: typeof meta.email === "string" && meta.email.trim() ? normalizeEmail(meta.email) : null,
      name: typeof meta.name === "string" ? meta.name : null,
    }
  } catch {
    return { email: null, name: null }
  }
}

/** กฎ 7f: `first_name` = ชื่อ LINE ตัด 100 ตัว (นับตาม code point) — ว่าง → ไม่ส่ง */
export const lineFirstName = (name: string | null | undefined) => {
  const trimmed = name?.trim()
  return trimmed ? Array.from(trimmed).slice(0, 100).join("") : undefined
}

export type LineSignupInput = {
  /** token ของ identity LINE (`actor_id = ""`) */
  token: string
  email: string
  name: string | null
  countryCode: string
  /** ปลายทางหลังสมัคร (ผ่าน `lineLoginDestination` แล้ว) */
  destination: string
}

/** success = มี session แล้ว; redirect = ไปหน้า login พร้อม `line_error`; error = ล้มแบบลองใหม่ได้ */
export type LineSignupResult = { state: "success" | "redirect"; redirectTo: string } | { state: "error" }

export async function signUpWithLine({ token, email, name, countryCode, destination }: LineSignupInput): Promise<LineSignupResult> {
  const authorization = { authorization: `Bearer ${token}` }
  const firstName = lineFirstName(name)
  try {
    await medusaFetch("/store/customers", { email, ...(firstName ? { first_name: firstName } : {}) }, authorization)
  } catch (error) {
    // กฎ 8, 14: อีเมลมีบัญชีแล้ว → ไม่สร้าง ไม่ auto-link; unauthorized (อีเมลไม่ตรง identity) → failed ไม่เข้า flow session หมดอายุ
    if (isUncodedMedusaError(error, "CUSTOMER_EMAIL_HAS_ACCOUNT")) {
      console.warn("LINE signup failed", { reason: "email_exists" })
      return { state: "redirect", redirectTo: lineLoginErrorHref(countryCode, "email_exists") }
    }
    if (error instanceof MedusaApiError && error.status === 401) {
      console.warn("LINE signup failed", { reason: "unauthorized" })
      return { state: "redirect", redirectTo: lineLoginErrorHref(countryCode, "failed") }
    }
    console.warn("LINE signup failed", {
      reason: "create_failed",
      status: error instanceof MedusaApiError ? error.status : undefined,
      code: error instanceof MedusaApiError ? error.code : undefined,
    })
    return { state: "error" }
  }

  try {
    // token เดิมออกก่อนมี customer (`actor_id = ""`) → refresh ได้ token ที่ผูก customer แล้วจึงตั้งเป็น session (กฎ 13c → 13b)
    const { token: fresh } = await medusaFetch<{ token: string }>("/auth/token/refresh", undefined, authorization)
    await establishCustomerSession(fresh, null)
  } catch {
    // บัญชีสร้างแล้ว — ล็อกอินด้วย LINE อีกครั้งได้บัญชีนี้
    console.warn("LINE signup failed", { reason: "session_failed" })
    return { state: "redirect", redirectTo: lineLoginErrorHref(countryCode, "failed") }
  }
  return { state: "success", redirectTo: destination }
}
