"use server"

import { sdk } from "@lib/config"
import {
  isLineLinkActor,
  type LineLinkActor,
  type LineLinkFailure,
  lineLinkCode,
  lineLinkResultHref,
} from "@lib/util/line-link"
import { MedusaApiError } from "@lib/util/medusa-api-error"

import { getAffiliateAuthHeaders, getAuthHeaders } from "./cookies"
import { medusaFetch } from "./medusa-fetch"

// LINE-7 (spec 11 กฎ 10, 11, 12c, 15, 18): ส่วน LINE ในโปรไฟล์ customer — สถานะ/เชื่อม/ยกเลิก ด้วย session เดิม (`_medusa_jwt`)
// แยกจาก line-auth.ts (ทางล็อกอิน/สมัคร) — เชื่อมไม่ออก token ใหม่และไม่แตะ session
// LINE-8b: actor `affiliate` = Profile ของ portal — `/affiliate/me/line` ด้วย `_affiliate_jwt` เท่านั้น (ไม่มี → ไม่เรียก backend;
// ไม่ตกไปใช้ `_medusa_jwt` และไม่แตะ session ของร้าน); actor มาจาก client → ค่าที่ไม่รู้จักไม่เรียก backend
// log มีเฉพาะประเภทเหตุ — ห้ามมี id_token (กฎ 6)

const PATHS: Record<LineLinkActor, string> = { customer: "/store/customers/me/line", affiliate: "/affiliate/me/line" }
const ID_TOKEN_MAX_LENGTH = 4096

export type LineLinkStatus = { linked: boolean; passwordLogin: boolean }

/** header ของ session ของ actor — customer: ไม่ส่ง (medusaFetch ใช้ `_medusa_jwt` เอง), affiliate: `_affiliate_jwt`; ไม่มี session portal → null */
const affiliateHeaders = async () => {
  const headers = await getAffiliateAuthHeaders()
  return "authorization" in headers ? headers : null
}

/** `GET …/me/line` — อ่านสด (เปลี่ยนจากหน้า LINE/ปุ่มยกเลิก); ไม่มี session/ล้ม → null */
export async function getLineLinkStatus(actor: LineLinkActor = "customer"): Promise<LineLinkStatus | null> {
  if (!isLineLinkActor(actor)) return null
  const headers = actor === "affiliate" ? await affiliateHeaders() : await getAuthHeaders()
  if (!headers || !("authorization" in headers)) return null
  try {
    const status = await sdk.client.fetch<{ linked: boolean; password_login: boolean }>(PATHS[actor], {
      method: "GET",
      headers,
      cache: "no-store",
    })
    return { linked: status.linked === true, passwordLogin: status.password_login === true }
  } catch {
    console.warn("LINE link status failed", { reason: "status_failed", actor })
    return null
  }
}

/** error → code ที่รู้จัก (400 invalid_data + code — ADR-028) หรือ failed */
const failureOf = (error: unknown): LineLinkFailure =>
  (error instanceof MedusaApiError && error.status === 400 && error.type === "invalid_data" && lineLinkCode(error.code)) ||
  "failed"

export type LineLinkInput = {
  idToken: string
  countryCode: string
  /** กฎ 15: ผลของ `liff.getFriendship()` — ไม่ใช่ boolean = ไม่ส่ง */
  friendFlag?: boolean
  /** LINE-8b: actor ของหน้า LINE (ไม่ระบุ = ร้าน) */
  actor?: LineLinkActor
}

/** กฎ 12c `intent=link`: เชื่อม LINE กับ actor ที่ล็อกอินอยู่ แล้วคืนปลายทาง = โปรไฟล์ของ actor นั้น (`line=linked` / `line_error=<code>`) */
export async function linkLineAccount({
  idToken,
  countryCode,
  friendFlag,
  actor = "customer",
}: LineLinkInput): Promise<{ redirectTo: string }> {
  const cc = String(countryCode)
  if (!isLineLinkActor(actor)) {
    console.warn("LINE link failed", { reason: "actor_invalid" })
    return { redirectTo: lineLinkResultHref(cc, "failed") }
  }
  if (typeof idToken !== "string" || !idToken || idToken.length > ID_TOKEN_MAX_LENGTH) {
    console.warn("LINE link failed", { reason: "id_token_missing", actor })
    return { redirectTo: lineLinkResultHref(cc, "failed", actor) }
  }
  try {
    const body = typeof friendFlag === "boolean" ? { id_token: idToken, friend_flag: friendFlag } : { id_token: idToken }
    if (actor === "affiliate") {
      const headers = await affiliateHeaders()
      if (!headers) {
        console.warn("LINE link failed", { reason: "session_missing", actor })
        return { redirectTo: lineLinkResultHref(cc, "failed", actor) }
      }
      await medusaFetch(PATHS.affiliate, body, headers)
    } else {
      await medusaFetch(PATHS.customer, body)
    }
  } catch (error) {
    const failure = failureOf(error)
    console.warn("LINE link failed", {
      reason: failure,
      actor,
      status: error instanceof MedusaApiError ? error.status : undefined,
    })
    return { redirectTo: lineLinkResultHref(cc, failure, actor) }
  }
  return { redirectTo: lineLinkResultHref(cc, null, actor) }
}

export type LineUnlinkResult = { state: "success" } | { state: "error"; reason: LineLinkFailure }

/** กฎ 11: ยกเลิกเชื่อม — ไม่มี emailpass → LINE_UNLINK_LAST_METHOD */
export async function unlinkLineAccount(actor: LineLinkActor = "customer"): Promise<LineUnlinkResult> {
  if (!isLineLinkActor(actor)) return { state: "error", reason: "failed" }
  try {
    if (actor === "affiliate") {
      const headers = await affiliateHeaders()
      if (!headers) {
        console.warn("LINE unlink failed", { reason: "session_missing", actor })
        return { state: "error", reason: "failed" }
      }
      await medusaFetch(PATHS.affiliate, undefined, headers, { method: "DELETE" })
    } else {
      await medusaFetch(PATHS.customer, undefined, undefined, { method: "DELETE" })
    }
  } catch (error) {
    const reason = failureOf(error)
    console.warn("LINE unlink failed", { reason, actor })
    return { state: "error", reason }
  }
  return { state: "success" }
}
