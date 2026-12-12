import crypto from "crypto"
import { MedusaError } from "@medusajs/framework/utils"
import type { AuthTypes, Context, IAuthVerificationProvider } from "@medusajs/framework/types"
import { LINE_OTP_TTL_SECONDS } from "./constants"

// Verification provider `line_otp` (spec 11 กฎ 7c, ADR-048 D9) — ต้นแบบ: providers/verification/token.js ของ @medusajs/auth 2.23.1
// OTP 6 หลักผูก auth_identity_id, เก็บแค่ HMAC-SHA256 ด้วยกุญแจย่อย (hmac_key — derive ใน src/lib/auth-providers.ts), ผิดครบ max_attempts = locked
// เพดานคำขอ (กฎ 7b) ตรวจใน workflow ของ LINE-3b — provider นับแค่ request_count ต่อแถวในกรอบ request_window_seconds

type InjectedDependencies = {
  authVerificationService: {
    list(filter: Record<string, unknown>, config?: Record<string, unknown>, ctx?: Context): Promise<AuthTypes.AuthVerificationDTO[]>
    create(data: Record<string, unknown>, ctx?: Context): Promise<AuthTypes.AuthVerificationDTO>
    update(data: Record<string, unknown> | Record<string, unknown>[], ctx?: Context): Promise<any>
  }
}

export type LineOtpOptions = {
  /** hex ของ HMAC-SHA256(JWT_SECRET, "line-otp-v1") */
  hmac_key: string
  ttl_seconds?: number
  max_attempts?: number
  request_window_seconds?: number
}

type OtpMetadata = {
  otp_hmac: string
  attempts: number
  request_count: number
  window_started_at: string
  superseded: boolean
}

/**
 * เหตุที่ไม่ verified — LINE-3c map ตรงตัวเป็น LINE_EMAIL_VERIFICATION_{INVALID,LOCKED,EXPIRED} (อยู่ในผลลัพธ์เท่านั้น ไม่บันทึกลง DB)
 * ผิดครั้งที่ 1..max_attempts-1 = "invalid"; ผิดครั้งที่ max_attempts = "locked" (AC-346(5)); หลังจากนั้นแม้ถูก = "locked"
 */
export type LineOtpFailure = "invalid" | "locked" | "expired"

const PROVIDER = "line_otp"
const OTP_RANGE = 1_000_000
// hex ของ HMAC-SHA256 (32 ไบต์) จาก deriveLineOtpHmacKey
const HMAC_KEY_PATTERN = /^[0-9a-f]{64}$/

class LineEmailOtpProviderService implements IAuthVerificationProvider {
  static identifier = PROVIDER
  readonly identifier = PROVIDER

  protected authVerificationService_: InjectedDependencies["authVerificationService"]
  protected hmacKey_: Buffer
  protected ttlMs_: number
  protected maxAttempts_: number
  protected windowMs_: number

  static validateOptions(options: Record<string, unknown>) {
    if (typeof options?.hmac_key !== "string" || !HMAC_KEY_PATTERN.test(options.hmac_key)) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Option `hmac_key` of the line_otp verification provider must be 64 lowercase hex characters.")
    }
  }

  constructor({ authVerificationService }: InjectedDependencies, options: LineOtpOptions) {
    this.authVerificationService_ = authVerificationService
    this.hmacKey_ = Buffer.from(options.hmac_key, "hex")
    this.ttlMs_ = (options.ttl_seconds ?? LINE_OTP_TTL_SECONDS) * 1000
    this.maxAttempts_ = options.max_attempts ?? 5
    this.windowMs_ = (options.request_window_seconds ?? 86_400) * 1000
  }

  async request(
    data: AuthTypes.RequestAuthVerificationDTO,
    sharedContext: Context = {}
  ): Promise<AuthTypes.RequestAuthVerificationResponse> {
    if (!data.auth_identity_id) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Verification requires an auth identity")
    }
    const now = Date.now()
    const otp = String(crypto.randomInt(0, OTP_RANGE)).padStart(6, "0")
    const rows = await this.authVerificationService_.list({ auth_identity_id: data.auth_identity_id }, {}, sharedContext)
    const existing = rows.find((r) => r.entity_id === data.entity_id && r.entity_type === data.entity_type)
    const previous = existing?.provider_metadata as Partial<OtpMetadata> | null | undefined

    const windowStart = previous?.window_started_at ? new Date(previous.window_started_at).getTime() : NaN
    const inWindow = now - windowStart < this.windowMs_
    const provider_metadata: OtpMetadata = {
      otp_hmac: this.hmac_(data.auth_identity_id, data.entity_id, otp),
      attempts: 0,
      request_count: inWindow ? (previous?.request_count ?? 0) + 1 : 1,
      window_started_at: inWindow ? previous!.window_started_at! : new Date(now).toISOString(),
      superseded: false,
    }
    const fields = { code_provider: data.code_provider, provider_metadata, requested_at: new Date(now), verified_at: null }

    const verification = existing
      ? await this.authVerificationService_.update({ id: existing.id, ...fields }, sharedContext)
      : await this.authVerificationService_.create(
          {
            auth_identity_id: data.auth_identity_id,
            entity_id: data.entity_id,
            entity_type: data.entity_type,
            metadata: data.metadata ?? null,
            ...fields,
          },
          sharedContext
        )

    const others = rows.filter((r) => r.id !== existing?.id && r.code_provider === PROVIDER && !r.verified_at)
    if (others.length) {
      await this.authVerificationService_.update(
        others.map((r) => ({ id: r.id, provider_metadata: { ...(r.provider_metadata ?? {}), superseded: true } })),
        sharedContext
      )
    }

    return { ...this.result_(verification), code: otp, expires_at: new Date(now + this.ttlMs_) }
  }

  async confirm(
    data: AuthTypes.ConfirmAuthVerificationDTO,
    sharedContext: Context = {}
  ): Promise<AuthTypes.ConfirmAuthVerificationResponse> {
    if (!data.auth_identity_id) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Verification requires an auth identity")
    }
    if (typeof data.code !== "string" || !data.code) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Verification code is required")
    }
    const rows = await this.authVerificationService_.list(
      { auth_identity_id: data.auth_identity_id, code_provider: PROVIDER },
      {},
      sharedContext
    )
    const active = rows
      .filter((r) => !r.verified_at && !(r.provider_metadata as Partial<OtpMetadata> | null)?.superseded)
      .sort((a, b) => new Date(b.requested_at).getTime() - new Date(a.requested_at).getTime())[0]
    if (!active) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Verification code is invalid or already used")
    }
    const meta = active.provider_metadata as OtpMetadata

    if (meta.attempts >= this.maxAttempts_) {
      return this.result_(active, "locked")
    }
    if (new Date(active.requested_at).getTime() + this.ttlMs_ <= Date.now()) {
      return this.result_(active, "expired")
    }
    const expected = Buffer.from(meta.otp_hmac, "hex")
    const actual = Buffer.from(this.hmac_(data.auth_identity_id, active.entity_id, data.code), "hex")
    if (!crypto.timingSafeEqual(expected, actual)) {
      const attempts = meta.attempts + 1
      const updated = await this.authVerificationService_.update(
        { id: active.id, provider_metadata: { ...meta, attempts } },
        sharedContext
      )
      return this.result_(updated, attempts >= this.maxAttempts_ ? "locked" : "invalid")
    }
    const verified = await this.authVerificationService_.update({ id: active.id, verified_at: new Date(Date.now()) }, sharedContext)
    return this.result_(verified)
  }

  protected hmac_(authIdentityId: string, entityId: string, otp: string) {
    return crypto.createHmac("sha256", this.hmacKey_).update(`${authIdentityId}:${entityId}:${otp}`).digest("hex")
  }

  /** ไม่คืน otp_hmac ออกไปนอก provider; failure บอกเหตุที่ไม่ verified */
  protected result_(row: AuthTypes.AuthVerificationDTO, failure?: LineOtpFailure): AuthTypes.AuthVerificationDTO {
    const { otp_hmac: _omit, ...rest } = (row.provider_metadata ?? {}) as Partial<OtpMetadata>
    return { ...row, provider_metadata: failure ? { ...rest, failure } : rest }
  }
}

export default LineEmailOtpProviderService
