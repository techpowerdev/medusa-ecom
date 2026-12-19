import { createHash, timingSafeEqual } from "crypto"
import type { Logger } from "@medusajs/framework/types"
import { MedusaService } from "@medusajs/framework/utils"
import { XenditPayoutError, type XenditPayoutErrorKind } from "./errors"
import { toXenditPayoutRequest, type XenditPayoutSource } from "./request"

// spec 12 (ADR-050 D1): client ไร้สถานะของ Xendit Payouts v3 — สถานะการถอนอยู่ใน `affiliate_payout` ของ module `affiliate`
// มีแค่ create / get by id / ตรวจ callback token: v3 ไม่มี endpoint ค้นด้วย reference_id (กฎ 12c) — ห้ามเพิ่ม
// ลงทะเบียนเมื่อตั้ง XENDIT_SECRET_KEY เท่านั้น (medusa-config.ts — กฎ 19)

type InjectedDependencies = { logger: Logger }

export type XenditPayoutModuleOptions = {
  secret_key: string
  webhook_token?: string
  /** ค่าเริ่มต้น https://api.xendit.co — ทดสอบเท่านั้น (ชี้ tools/xendit-mock; boot guard ใน prod-guards.ts — กฎ 20) */
  api_base_url?: string
  /** timeout ของ HTTP (ms) ค่าเริ่มต้นและเพดาน 15,000 (กฎ 11, 28b) — env XENDIT_HTTP_TIMEOUT_MS ใช้ให้ integration จำลอง timeout เร็ว */
  http_timeout_ms?: number
}

/** ส่วนของ payout จาก Xendit ที่ระบบใช้ (ไม่ส่ง recipient/เลขบัญชีต่อ — กฎ 17) */
export type XenditPayout = {
  payout_id: string
  reference_id: string
  status: string
  destination_currency: string
  destination_amount: number
  failure_code: string | null
}

const DEFAULT_API_BASE_URL = "https://api.xendit.co"
const API_VERSION = "2025-09-01"
/**
 * กฎ 11: เกินนี้ = ผลไม่แน่ชัด (Xendit อาจรับคำสั่งแล้ว) — ค่าเริ่มต้นและเพดานของ option http_timeout_ms
 * กฎ 28b (XP-N8): ตั้งได้แค่สั้นลง — ttl ของ lock (`XENDIT_PAYOUT_LOCK_TTL_S`) คำนวณจากค่านี้
 */
export const XENDIT_HTTP_TIMEOUT_MAX_MS = 15_000
const PERMANENT_STATUSES = new Set([400, 401, 403, 404])
// รับเฉพาะรูปแบบรหัส — กันข้อความอื่น (ที่อาจมีข้อมูลบัญชี) หลุดไป log/error
const CODE_PATTERN = /^[A-Z0-9_]{1,64}$/
const asCode = (value: unknown) => (typeof value === "string" && CODE_PATTERN.test(value) ? value : undefined)

// กฎ 39 (XP-N16): errors[] ของ Xendit (array ของ string อ้างชื่อ field) ลง log ได้เมื่อกรองแล้ว (กฎ 17) — ข้อที่มีเลขยาว ≥ 6 หลัก
// (นับข้าม `-`/ช่องว่าง), `@` หรืออักขระนอก ASCII ที่พิมพ์ได้ (เช่น ชื่อไทย) → "[redacted]"; ตัดข้อละ 200 ตัว, ไม่เกิน 5 ข้อ; ไม่ใช่ array → ไม่ log
const LOG_ERRORS_MAX = 5
const LOG_ERROR_LENGTH_MAX = 200
const safeErrors = (value: unknown): string[] | undefined => {
  if (!Array.isArray(value) || !value.length) {
    return undefined
  }
  return value
    .slice(0, LOG_ERRORS_MAX)
    .map((item) =>
      typeof item !== "string" || /\d(?:[-\s]?\d){5,}/.test(item) || item.includes("@") || !/^[\x20-\x7e]*$/.test(item)
        ? "[redacted]"
        : item.slice(0, LOG_ERROR_LENGTH_MAX)
    )
}

const sha256 = (value: string) => createHash("sha256").update(value).digest()

class XenditPayoutModuleService extends MedusaService({}) {
  protected readonly logger_: Logger
  protected readonly options_: XenditPayoutModuleOptions

  constructor({ logger }: InjectedDependencies, options: XenditPayoutModuleOptions) {
    super(...arguments)
    this.logger_ = logger
    this.options_ = options
  }

  /**
   * POST /v3/payouts — idempotency-key = reference_id = payout.id (กฎ 11, 12b)
   * throw `XenditPayoutError` เสมอ:
   * - `kind: "rejected"` = ถาวร (Xendit ไม่ได้รับคำสั่ง): HTTP 400/401/403/404 หรือ `reason: "invalid_request"`
   *   (แปลง payout → request ไม่ได้ เช่น ยอดไม่ลงตัวสตางค์/ปลายทางผิด — ไม่ได้ยิง)
   * - `kind: "uncertain"` = Xendit อาจรับแล้ว: timeout/network/5xx/429/409 (`duplicate`) หรือ 2xx ที่ response ไม่ถูกต้อง
   *   (รวม `reference_id` ไม่ตรง payout.id — ไม่เชื่อ id ที่ได้)
   */
  async createPayout(payout: XenditPayoutSource): Promise<XenditPayout> {
    // แปลงก่อนเรียก: ยอดไม่ลงตัว/ปลายทางไม่ถูกต้อง → throw (rejected) โดยไม่ยิง
    const body = toXenditPayoutRequest(payout)
    const { payout: result, status } = await this.request_("create", payout.id, "/v3/payouts", {
      method: "POST",
      headers: { "content-type": "application/json", "idempotency-key": payout.id },
      body: JSON.stringify(body),
    })
    if (result.reference_id !== payout.id) {
      // status จริงของ 2xx (เช่น 201) — XP-N3 AC-395
      throw this.fail_("create", payout.id, "uncertain", "invalid_response", status, undefined, "reference_id mismatch")
    }
    this.logger_.info(`xendit_payout_created payout=${payout.id} xendit_payout_id=${result.payout_id} status=${result.status}`)
    return result
  }

  /** GET /v3/payouts/{id} — แหล่งความจริงของสถานะ (กฎ 13) */
  async getPayout(xenditPayoutId: string): Promise<XenditPayout> {
    const { payout } = await this.request_("get", xenditPayoutId, `/v3/payouts/${encodeURIComponent(xenditPayoutId)}`, {
      method: "GET",
    })
    return payout
  }

  /** header x-callback-token ของ webhook เทียบ webhook_token แบบ constant time; ไม่ตั้ง token/ค่าไม่ใช่ string → false (กฎ 13a) */
  // async ตามกฎ lint ของ Medusa (public method ของ service ต้องคืน Promise)
  async verifyCallbackToken(token: unknown): Promise<boolean> {
    const expected = this.options_.webhook_token
    if (!expected || typeof token !== "string" || !token) {
      return false
    }
    // hash ทั้งสองฝั่งให้ยาวเท่ากัน — timingSafeEqual throw เมื่อความยาวต่าง
    return timingSafeEqual(sha256(token), sha256(expected))
  }

  protected async request_(
    operation: "create" | "get",
    subject: string,
    path: string,
    init: { method: string; headers?: Record<string, string>; body?: string }
  ): Promise<{ payout: XenditPayout; status: number }> {
    const base = (this.options_.api_base_url || DEFAULT_API_BASE_URL).replace(/\/+$/, "")
    const fail = (
      kind: XenditPayoutErrorKind,
      reason: XenditPayoutError["reason"],
      status?: number,
      error_code?: string,
      errors?: string[]
    ) => this.fail_(operation, subject, kind, reason, status, error_code, undefined, errors)

    // AbortController + setTimeout (ไม่ใช้ AbortSignal.timeout) เพื่อให้ fake timer ของ test ควบคุมได้
    const controller = new AbortController()
    const timeoutMs = Math.min(this.options_.http_timeout_ms || XENDIT_HTTP_TIMEOUT_MAX_MS, XENDIT_HTTP_TIMEOUT_MAX_MS)
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    let response: Response
    let data: Record<string, unknown> | undefined
    try {
      response = await fetch(`${base}${path}`, {
        method: init.method,
        headers: {
          authorization: `Basic ${Buffer.from(`${this.options_.secret_key}:`).toString("base64")}`,
          "api-version": API_VERSION,
          ...init.headers,
        },
        body: init.body,
        signal: controller.signal,
      })
    } catch {
      clearTimeout(timer)
      throw fail("uncertain", controller.signal.aborted ? "timeout" : "network")
    }
    // timeout ครอบถึงอ่าน body เสร็จ (header มาแล้วแต่ body ค้าง = ผลไม่แน่ชัดเมื่อครบเวลา — กฎ 11)
    try {
      data = (await response.json()) as Record<string, unknown>
    } catch {
      if (controller.signal.aborted) {
        throw fail("uncertain", "timeout")
      }
      data = undefined
    } finally {
      clearTimeout(timer)
    }

    if (!response.ok) {
      const kind = PERMANENT_STATUSES.has(response.status) ? "rejected" : "uncertain"
      throw fail(kind, "http", response.status, asCode(data?.error_code), safeErrors(data?.errors))
    }
    if (
      !data ||
      typeof data.payout_id !== "string" ||
      typeof data.status !== "string" ||
      typeof data.reference_id !== "string" ||
      typeof data.destination_amount !== "number"
    ) {
      throw fail("uncertain", "invalid_response", response.status)
    }
    return {
      status: response.status,
      payout: {
        payout_id: data.payout_id,
        reference_id: data.reference_id,
        status: data.status,
        destination_currency: String(data.destination_currency ?? ""),
        destination_amount: data.destination_amount,
        failure_code: asCode(data.failure_code) ?? null,
      },
    }
  }

  protected fail_(
    operation: "create" | "get",
    subject: string,
    kind: XenditPayoutErrorKind,
    reason: XenditPayoutError["reason"],
    status?: number,
    error_code?: string,
    note?: string,
    errors?: string[]
  ): XenditPayoutError {
    // log เฉพาะ id/สถานะ/รหัส + errors[] ที่กรองแล้ว ไม่มี body (กฎ 17, 39) — errors ไม่เข้า error message (ไปถึง admin)
    this.logger_.warn(
      `xendit_payout_${operation}_failed ref=${subject} kind=${kind} reason=${reason}` +
        (status !== undefined ? ` status=${status}` : "") +
        (error_code ? ` error_code=${error_code}` : "") +
        (note ? ` note=${note.replace(/\s+/g, "_")}` : "") +
        (errors ? ` errors=${JSON.stringify(errors)}` : "")
    )
    return new XenditPayoutError(operation, { kind, reason, status, error_code, note })
  }
}

export default XenditPayoutModuleService
