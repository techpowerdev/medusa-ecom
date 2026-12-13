import { AbstractAuthModuleProvider, isEmail, MedusaError } from "@medusajs/framework/utils"
import type {
  AuthenticationInput,
  AuthenticationResponse,
  AuthIdentityDTO,
  AuthIdentityProviderService,
  ILockingModule,
  Logger,
} from "@medusajs/framework/types"
import { normalizeEmail } from "../../lib/normalize-email"
import { LINE_AUTH_BUSY, LOCK_TIMED_OUT } from "./errors"

// Auth Module Provider `line` (spec 11 กฎ 2–6, 4a, 15; ADR-048 D1/D2/D3/D8)
// รับ id_token จาก LIFF อย่างเดียว — ไม่มี redirect/state/callback; ตรวจกับ endpoint verify ของ LINE (ไม่ decode เอง)

type InjectedDependencies = {
  logger: Logger
  // Auth module ประกาศ dependency `locking` (modules-sdk definitions) จึงอยู่ใน container ของ provider
  locking: ILockingModule
}

export type LineAuthOptions = {
  channel_id: string
  /** ค่าเริ่มต้น https://api.line.me — override ได้เฉพาะสภาพแวดล้อมทดสอบ (guard ใน LINE-2, กฎ 5) */
  api_base_url?: string
}

type LineVerifyPayload = { sub?: unknown; name?: unknown; picture?: unknown; email?: unknown }

const PROVIDER = "line"
const DEFAULT_API_BASE_URL = "https://api.line.me"
const ID_TOKEN_MAX_LENGTH = 4096
const VERIFY_TIMEOUT_MS = 10_000
// lock ของกฎ 4a: รอได้ 5 วิ (ค่าเริ่มต้นของ acquireLockStep = 0 → throw ทันที) และหมดอายุเองถ้า process ตายระหว่างถือ
const LOCK_TIMEOUT_SECONDS = 5
const LOCK_EXPIRE_SECONDS = 30
const FAILED = "Authentication failed"
const LOG_PREFIX = "line-auth:"

class LineAuthProviderService extends AbstractAuthModuleProvider {
  static identifier = PROVIDER
  static DISPLAY_NAME = "LINE"

  protected options_: LineAuthOptions
  protected logger_: Logger
  protected locking_: ILockingModule

  static validateOptions(options: Record<string, unknown>) {
    if (!options.channel_id) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Option `channel_id` is required in the LINE auth provider's options.")
    }
  }

  constructor({ logger, locking }: InjectedDependencies, options: LineAuthOptions) {
    // @ts-ignore — แบบเดียวกับ provider ทางการ (auth-google) ที่ส่ง arguments ต่อให้ AbstractAuthModuleProvider
    super(...arguments)
    this.options_ = options
    this.logger_ = logger
    this.locking_ = locking
  }

  async register(_data: AuthenticationInput, _svc: AuthIdentityProviderService): Promise<AuthenticationResponse> {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "LINE does not support registration. Use method `authenticate` instead.")
  }

  async update(_data: Record<string, unknown>, _svc: AuthIdentityProviderService): Promise<AuthenticationResponse> {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "LINE does not support updating credentials.")
  }

  async validateCallback(_data: AuthenticationInput, _svc: AuthIdentityProviderService): Promise<AuthenticationResponse> {
    return { success: false, error: FAILED }
  }

  async authenticate(
    data: AuthenticationInput,
    authIdentityService: AuthIdentityProviderService
  ): Promise<AuthenticationResponse> {
    const body = (data.body ?? {}) as Record<string, unknown>
    const idToken = body.id_token
    if (typeof idToken !== "string" || idToken.length === 0 || idToken.length > ID_TOKEN_MAX_LENGTH) {
      this.logger_.warn(`${LOG_PREFIX} ${idToken === undefined ? "id_token_missing" : "id_token_invalid"}`)
      return { success: false, error: FAILED }
    }

    const payload = await this.verify_(idToken)
    if (!payload) {
      return { success: false, error: FAILED }
    }

    const owned = this.ownedMetadata_(payload, body.friend_flag)
    const entity_id = payload.sub as string

    let existing = await this.findIdentity_(entity_id, authIdentityService)
    if (!existing) {
      // identity ใหม่ — ยังไม่มีใครเขียน user_metadata จึงไม่ต้อง lock (กฎ 4a)
      try {
        const authIdentity = await authIdentityService.create({ entity_id, user_metadata: owned })
        return { success: true, authIdentity }
      } catch (error) {
        // LINE-N2: token เดียวกันพร้อมกัน → อีกคำขอสร้าง identity ไปก่อน (unique ของ provider_identity) → ทำแบบ identity เดิม
        // ยังไม่มี identity = ล้มด้วยเหตุอื่น ส่งต่อ (Auth module ตอบ success: false เอง)
        existing = await this.findIdentity_(entity_id, authIdentityService)
        if (!existing) throw error
      }
    }

    // กฎ 4a: key เดียวกับ workflow (link / confirm-line-email) — อ่าน user_metadata ใหม่ใน lock แล้ว merge เฉพาะ key ของ provider
    // ผู้เรียกต้องไม่ถือ lock นี้อยู่ (ไม่ reentrant)
    let authIdentity: AuthIdentityDTO
    let acquired = false
    try {
      authIdentity = await this.locking_.execute(
        `auth-link:${existing.id}`,
        async () => {
          acquired = true
          const fresh = await authIdentityService.retrieve({ entity_id })
          const current =
            fresh.provider_identities?.find((p) => p.provider === PROVIDER && p.entity_id === entity_id)?.user_metadata ?? {}
          return authIdentityService.update(entity_id, { user_metadata: { ...current, ...owned } })
        },
        { timeout: LOCK_TIMEOUT_SECONDS, expire: LOCK_EXPIRE_SECONDS }
      )
    } catch (error) {
      // error ระหว่างทำงานใน lock ส่งต่อให้ Auth module (ตอบ success: false เอง); ถือ lock ไม่ได้ → ล้มแบบลองใหม่ได้ ไม่ใช่ 500
      // log เฉพาะประเภทเหตุ (กฎ 6) — ข้อความ error ของ locking อาจมีที่อยู่ของ redis
      if (acquired) throw error
      const timedOut = (error as Error)?.message === LOCK_TIMED_OUT
      this.logger_.warn(`${LOG_PREFIX} ${timedOut ? "lock_timeout" : "lock_unavailable"}`)
      return { success: false, error: LINE_AUTH_BUSY }
    }
    return { success: true, authIdentity }
  }

  // identity ของ LINE user นี้ หรือ null ถ้ายังไม่มี
  protected async findIdentity_(entity_id: string, svc: AuthIdentityProviderService): Promise<AuthIdentityDTO | null> {
    try {
      return await svc.retrieve({ entity_id })
    } catch (error) {
      if ((error as MedusaError).type !== MedusaError.Types.NOT_FOUND) throw error
      return null
    }
  }

  // กฎ 3: POST verify ด้วย id_token + client_id, timeout 10 วิ; ล้ม → null (log เฉพาะประเภทเหตุ — กฎ 6)
  protected async verify_(idToken: string): Promise<LineVerifyPayload | null> {
    const base = (this.options_.api_base_url || DEFAULT_API_BASE_URL).replace(/\/+$/, "")
    let response: Response
    try {
      response = await fetch(`${base}/oauth2/v2.1/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ id_token: idToken, client_id: this.options_.channel_id }).toString(),
        signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
      })
    } catch (error) {
      const name = (error as Error)?.name
      this.logger_.warn(`${LOG_PREFIX} ${name === "TimeoutError" || name === "AbortError" ? "verify_timeout" : "verify_unreachable"}`)
      return null
    }
    if (!response.ok) {
      this.logger_.warn(`${LOG_PREFIX} verify_rejected status=${response.status}`)
      return null
    }
    let payload: LineVerifyPayload
    try {
      payload = (await response.json()) as LineVerifyPayload
    } catch {
      this.logger_.warn(`${LOG_PREFIX} verify_malformed`)
      return null
    }
    if (typeof payload?.sub !== "string" || !payload.sub) {
      this.logger_.warn(`${LOG_PREFIX} verify_malformed`)
      return null
    }
    return payload
  }

  // key ที่ provider เป็นเจ้าของ (กฎ 4, 15) — key ที่ไม่ได้ส่งมาจะไม่อยู่ในผล จึงคงค่าเดิมตอน merge
  protected ownedMetadata_(payload: LineVerifyPayload, friendFlag: unknown): Record<string, unknown> {
    const owned: Record<string, unknown> = {}
    if (typeof payload.name === "string") owned.name = payload.name
    if (typeof payload.picture === "string") owned.picture = payload.picture
    if (typeof payload.email === "string") {
      const email = normalizeEmail(payload.email)
      if (isEmail(email)) {
        owned.email = email
        owned.email_source = "line"
      }
    }
    if (typeof friendFlag === "boolean") {
      owned.line_friend = friendFlag
      owned.line_friend_checked_at = new Date().toISOString()
    }
    return owned
  }
}

export default LineAuthProviderService
