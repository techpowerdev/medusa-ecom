"use server"

import { sdk } from "@lib/config"
import { lineLoginDestination } from "@lib/util/line-login"
import { MedusaApiError } from "@lib/util/medusa-api-error"

import { establishCustomerSession } from "./customer-session"
import { medusaFetch } from "./medusa-fetch"

// LINE-6a (spec 11 กฎ 12c–12e, 13b; ADR-048 D7): แลก id_token ของ LIFF เป็น token ของ Medusa (`POST /auth/customer/line`) แล้วตั้ง session
// ไฟล์ร่วม LINE-6a → 6c (เครื่องใช้ร่วม, friend_flag) → 6b (สมัคร) → 8a (portal)
// log มีเฉพาะประเภทเหตุ — ห้ามมี id_token/อีเมล/ชื่อ (กฎ 6)

export type LineLoginInput = {
  idToken: string
  countryCode: string
  /** segment หลัง `/line` ของหน้า LINE (กฎ 12e) */
  path?: string[]
  returnTo?: string | null
}

/** `reason` เป็น discriminator ที่ไม่แสดงผล — หน้า LINE เลือกข้อความไทยเอง */
export type LineLoginResult =
  | { state: "success"; redirectTo: string }
  | { state: "error"; reason: "failed" | "no_account" }

const ID_TOKEN_MAX_LENGTH = 4096

export async function loginWithLine(input: LineLoginInput): Promise<LineLoginResult> {
  const { idToken, countryCode, path, returnTo } = input
  if (typeof idToken !== "string" || !idToken || idToken.length > ID_TOKEN_MAX_LENGTH) {
    console.warn("LINE login failed", { reason: "id_token_missing" })
    return { state: "error", reason: "failed" }
  }

  let token: string
  try {
    // ไม่ส่ง session เดิม (`{}`) — token ได้จาก id_token อย่างเดียว
    token = (await medusaFetch<{ token: string }>("/auth/customer/line", { id_token: idToken }, {})).token
  } catch (error) {
    console.warn("LINE login failed", {
      reason: error instanceof MedusaApiError ? "verify_rejected" : "auth_unreachable",
      status: error instanceof MedusaApiError ? error.status : undefined,
    })
    return { state: "error", reason: "failed" }
  }

  // `/store/customers/me` ปฏิเสธ token ที่ยังไม่ผูก customer (actor_id = "")
  const customer = await sdk.store.customer
    .retrieve({}, { authorization: `Bearer ${token}` })
    .then(({ customer }) => customer)
    .catch(() => null)

  // กฎ 13c (LINE ใหม่ → สมัคร) เป็นของ LINE-6b — ระหว่างนี้แจ้งว่ายังไม่มีบัญชีที่ผูก LINE นี้ (token ทิ้งไป ไม่ตั้ง cookie)
  if (!customer) {
    console.warn("LINE login failed", { reason: "no_customer" })
    return { state: "error", reason: "no_account" }
  }

  try {
    await establishCustomerSession(token, customer.metadata)
  } catch {
    console.warn("LINE login failed", { reason: "session_failed" })
    return { state: "error", reason: "failed" }
  }

  // ค่าจาก client — ตรวจรูปแบบก่อน แล้ว lineLoginDestination ตรวจด้วย safeReturnTo อีกชั้น
  const segments = Array.isArray(path) && path.every((s) => typeof s === "string") ? path : []
  return {
    state: "success",
    redirectTo: lineLoginDestination(
      String(countryCode),
      segments,
      typeof returnTo === "string" ? returnTo : null
    ),
  }
}
