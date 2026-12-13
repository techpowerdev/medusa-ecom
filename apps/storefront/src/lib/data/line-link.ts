"use server"

import { sdk } from "@lib/config"
import { type LineLinkFailure, lineLinkCode, lineLinkResultHref } from "@lib/util/line-link"
import { MedusaApiError } from "@lib/util/medusa-api-error"

import { getAuthHeaders } from "./cookies"
import { medusaFetch } from "./medusa-fetch"

// LINE-7 (spec 11 กฎ 10, 11, 12c, 15, 18): ส่วน LINE ในโปรไฟล์ customer — สถานะ/เชื่อม/ยกเลิก ด้วย session เดิม (`_medusa_jwt`)
// แยกจาก line-auth.ts (ทางล็อกอิน/สมัคร) — เชื่อมไม่ออก token ใหม่และไม่แตะ session
// log มีเฉพาะประเภทเหตุ — ห้ามมี id_token (กฎ 6)

const PATH = "/store/customers/me/line"
const ID_TOKEN_MAX_LENGTH = 4096

export type LineLinkStatus = { linked: boolean; passwordLogin: boolean }

/** `GET /store/customers/me/line` — อ่านสด (เปลี่ยนจากหน้า LINE/ปุ่มยกเลิก); ไม่มี session/ล้ม → null */
export async function getLineLinkStatus(): Promise<LineLinkStatus | null> {
  const headers = await getAuthHeaders()
  if (!("authorization" in headers)) return null
  try {
    const status = await sdk.client.fetch<{ linked: boolean; password_login: boolean }>(PATH, {
      method: "GET",
      headers,
      cache: "no-store",
    })
    return { linked: status.linked === true, passwordLogin: status.password_login === true }
  } catch {
    console.warn("LINE link status failed", { reason: "status_failed" })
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
}

/** กฎ 12c `intent=link`: เชื่อม LINE กับ customer ที่ล็อกอินอยู่ แล้วคืนปลายทาง = โปรไฟล์ (`line=linked` / `line_error=<code>`) */
export async function linkLineAccount({ idToken, countryCode, friendFlag }: LineLinkInput): Promise<{ redirectTo: string }> {
  const cc = String(countryCode)
  if (typeof idToken !== "string" || !idToken || idToken.length > ID_TOKEN_MAX_LENGTH) {
    console.warn("LINE link failed", { reason: "id_token_missing" })
    return { redirectTo: lineLinkResultHref(cc, "failed") }
  }
  try {
    const body = typeof friendFlag === "boolean" ? { id_token: idToken, friend_flag: friendFlag } : { id_token: idToken }
    await medusaFetch(PATH, body)
  } catch (error) {
    const failure = failureOf(error)
    console.warn("LINE link failed", {
      reason: failure,
      status: error instanceof MedusaApiError ? error.status : undefined,
    })
    return { redirectTo: lineLinkResultHref(cc, failure) }
  }
  return { redirectTo: lineLinkResultHref(cc, null) }
}

export type LineUnlinkResult = { state: "success" } | { state: "error"; reason: LineLinkFailure }

/** กฎ 11: ยกเลิกเชื่อม — ไม่มี emailpass → LINE_UNLINK_LAST_METHOD */
export async function unlinkLineAccount(): Promise<LineUnlinkResult> {
  try {
    await medusaFetch(PATH, undefined, undefined, { method: "DELETE" })
  } catch (error) {
    const reason = failureOf(error)
    console.warn("LINE unlink failed", { reason })
    return { state: "error", reason }
  }
  return { state: "success" }
}
