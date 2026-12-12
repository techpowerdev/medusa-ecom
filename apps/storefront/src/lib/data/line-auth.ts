"use server"

import { sdk } from "@lib/config"
import { FetchError } from "@medusajs/js-sdk"
import { HttpTypes } from "@medusajs/types"
import { lineLoginDestination } from "@lib/util/line-login"
import type { LineLoginFailure } from "@lib/util/line-login-messages"
import { MedusaApiError } from "@lib/util/medusa-api-error"

import { clearCustomerSession, currentSessionCustomerId, establishCustomerSession } from "./customer-session"
import { medusaFetch } from "./medusa-fetch"

// LINE-6a (spec 11 กฎ 12c–12e, 13b; ADR-048 D7): แลก id_token ของ LIFF เป็น token ของ Medusa (`POST /auth/customer/line`) แล้วตั้ง session
// ไฟล์ร่วม LINE-6a → 6c (เครื่องใช้ร่วม, friend_flag) → 6b (สมัคร) → 8a (portal)
// LINE-6c: กฎ 13a เครื่องใช้ร่วม — session เดิมเป็น customer อื่น/ใช้ไม่ได้ หรือ LINE ยังไม่มี customer → ล้าง token + cookie cart ก่อน
// (ตรงกัน → คง session); กฎ 15 `friend_flag` ส่งเฉพาะเมื่อเป็น boolean (ค่าจาก client — ข้อมูลประกอบเท่านั้น ไม่ log)
// log มีเฉพาะประเภทเหตุ — ห้ามมี id_token/อีเมล/ชื่อ (กฎ 6)

export type LineLoginInput = {
  idToken: string
  countryCode: string
  /** segment หลัง `/line` ของหน้า LINE (กฎ 12e) */
  path?: string[]
  returnTo?: string | null
  /** กฎ 15: ผลของ `liff.getFriendship()` — ไม่ใช่ boolean (ล้ม/timeout) = ไม่ส่ง */
  friendFlag?: boolean
}

/** `reason` เป็น discriminator ที่ไม่แสดงผล — หน้า LINE เลือกข้อความไทยเอง */
export type LineLoginResult =
  | { state: "success"; redirectTo: string }
  | { state: "error"; reason: Exclude<LineLoginFailure, "cancelled"> }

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
    console.warn("LINE login failed", {
      reason: error instanceof MedusaApiError ? "verify_rejected" : "auth_unreachable",
      status: error instanceof MedusaApiError ? error.status : undefined,
    })
    return { state: "error", reason: "failed" }
  }

  // `/store/customers/me` ตอบ 401 เมื่อ token ยังไม่ผูก customer (actor_id = "") → no_account; error อื่น (5xx/network) → failed
  // กฎ 13c (LINE ใหม่ → สมัคร) เป็นของ LINE-6b — ระหว่างนี้แจ้งว่ายังไม่มีบัญชีที่ผูก LINE นี้ (token ทิ้งไป ไม่ตั้ง cookie)
  let customer: HttpTypes.StoreCustomer
  try {
    customer = (await sdk.store.customer.retrieve({}, { authorization: `Bearer ${token}` })).customer
  } catch (error) {
    const status = error instanceof FetchError ? error.status : undefined
    if (status === 401) {
      // กฎ 13a: LINE ยังไม่มี customer → session เดิมในเครื่อง (ถ้ามี) ไม่ใช่ของคนนี้
      if ((await currentSessionCustomerId()) !== undefined) await clearCustomerSession()
      console.warn("LINE login failed", { reason: "no_customer" })
      return { state: "error", reason: "no_account" }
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
