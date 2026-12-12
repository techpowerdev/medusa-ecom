// LINE-3a (docs/spec/11-line-login.md AC-353, กฎ 7c; ADR-048 D9) — verification provider `line_otp`
import crypto from "crypto"
import { deriveLineSubKey, LINE_OTP_HMAC_LABEL } from "../../../lib/auth-providers"
import LineEmailOtpProviderService from "../service"

type Row = {
  id: string
  auth_identity_id: string
  entity_id: string
  entity_type: string
  code_provider: string
  provider_metadata: Record<string, any> | null
  metadata: Record<string, unknown> | null
  requested_at: Date
  verified_at: Date | null
}

const JWT_SECRET = "jwt-secret-for-unit"
const IDENTITY = "authid_A"
const OTHER = "authid_B"
const EMAIL_X = "x@example.com"
const EMAIL_Y = "y@example.com"
const T0 = new Date("2026-12-13T00:00:00.000Z").getTime()

// แบบเดียวกับ authVerificationService ของ Auth module (list/create/update) — เก็บในหน่วยความจำ
function makeVerificationService() {
  const rows: Row[] = []
  let seq = 0
  const copy = (r: Row): Row => ({ ...r, provider_metadata: r.provider_metadata ? { ...r.provider_metadata } : null })
  const service = {
    rows,
    list: jest.fn(async (filter: Partial<Row>) =>
      rows
        .filter((r) => Object.entries(filter).every(([k, v]) => (r as any)[k] === v))
        .map(copy)
    ),
    create: jest.fn(async (data: Partial<Row>) => {
      const row = { id: `authver_${++seq}`, verified_at: null, metadata: null, provider_metadata: null, ...data } as Row
      rows.push(row)
      return copy(row)
    }),
    update: jest.fn(async (data: Partial<Row> | Partial<Row>[]) => {
      const list = Array.isArray(data) ? data : [data]
      const updated = list.map((d) => {
        const row = rows.find((r) => r.id === d.id)!
        Object.assign(row, d)
        return copy(row)
      })
      return Array.isArray(data) ? updated : updated[0]
    }),
  }
  return service
}

const makeProvider = (service = makeVerificationService(), options: Record<string, unknown> = {}) =>
  new LineEmailOtpProviderService({ authVerificationService: service } as any, {
    hmac_key: deriveLineSubKey({ JWT_SECRET }, LINE_OTP_HMAC_LABEL),
    ...options,
  } as any)

const input = (entity_id: string, auth_identity_id: string = IDENTITY) => ({
  auth_identity_id,
  entity_id,
  entity_type: "line_email",
  code_provider: "line_otp",
})

const subKey = crypto.createHmac("sha256", JWT_SECRET).update("line-otp-v1").digest()
const expectedHmac = (identity: string, email: string, otp: string) =>
  crypto.createHmac("sha256", subKey).update(`${identity}:${email}:${otp}`).digest("hex")

describe("AC-353 line_otp verification provider (กฎ 7c)", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: T0 })
  })
  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
  })

  it("identifier = line_otp; hmac_key ไม่ใช่ hex 64 ตัว (ว่าง/สั้น/ไม่ใช่ hex/ตัวใหญ่) → validateOptions throw", () => {
    expect(LineEmailOtpProviderService.identifier).toBe("line_otp")
    expect(() => LineEmailOtpProviderService.validateOptions({})).toThrow()
    expect(() => LineEmailOtpProviderService.validateOptions({ hmac_key: "ab" })).toThrow()
    expect(() => LineEmailOtpProviderService.validateOptions({ hmac_key: "g".repeat(64) })).toThrow()
    expect(() => LineEmailOtpProviderService.validateOptions({ hmac_key: "A".repeat(64) })).toThrow()
    expect(() => LineEmailOtpProviderService.validateOptions({ hmac_key: deriveLineSubKey({ JWT_SECRET }, LINE_OTP_HMAC_LABEL) })).not.toThrow()
  })

  describe("request", () => {
    it("ไม่มี auth_identity_id → throw และไม่สร้างแถว", async () => {
      const service = makeVerificationService()
      await expect(makeProvider(service).request({ ...input(EMAIL_X), auth_identity_id: "" })).rejects.toThrow()
      expect(service.rows).toHaveLength(0)
    })

    it("code = เลข 6 หลักจาก crypto.randomInt, เก็บแค่ otp_hmac ด้วยกุญแจย่อย, attempts 0, superseded false", async () => {
      const randomInt = jest.spyOn(crypto, "randomInt").mockImplementation((() => 4321) as any)
      const service = makeVerificationService()

      const result = await makeProvider(service).request(input(EMAIL_X))

      expect(randomInt).toHaveBeenCalledWith(0, 1_000_000)
      expect(result.code).toBe("004321")
      expect(result.provider_metadata).not.toHaveProperty("otp_hmac")
      expect(result.expires_at).toEqual(new Date(T0 + 900 * 1000))
      const [row] = service.rows
      expect(row).toEqual(
        expect.objectContaining({ auth_identity_id: IDENTITY, entity_id: EMAIL_X, entity_type: "line_email", code_provider: "line_otp" })
      )
      expect(row.requested_at).toEqual(new Date(T0))
      expect(row.provider_metadata).toEqual({
        otp_hmac: expectedHmac(IDENTITY, EMAIL_X, "004321"),
        attempts: 0,
        request_count: 1,
        window_started_at: new Date(T0).toISOString(),
        superseded: false,
      })
      const stored = JSON.stringify(row)
      expect(stored).not.toContain("004321")
      expect(row.provider_metadata!.otp_hmac).not.toBe(crypto.createHash("sha256").update("004321").digest("hex"))
      expect(row.provider_metadata!.otp_hmac).not.toBe(
        crypto.createHmac("sha256", JWT_SECRET).update(`${IDENTITY}:${EMAIL_X}:004321`).digest("hex")
      )
    })

    it("code สุ่มจริงเป็นตัวเลข 6 หลักเสมอ", async () => {
      const provider = makeProvider()
      for (let i = 0; i < 20; i++) {
        expect((await provider.request(input(EMAIL_X))).code).toMatch(/^\d{6}$/)
      }
    })

    it("request_count เพิ่มภายในกรอบ 24 ชม. และเริ่มใหม่เป็น 1 เมื่อพ้นกรอบ; attempts/verified_at ถูกรีเซ็ต", async () => {
      const service = makeVerificationService()
      const provider = makeProvider(service)
      await provider.request(input(EMAIL_X))
      service.rows[0].provider_metadata!.attempts = 3
      service.rows[0].verified_at = new Date(T0)

      jest.setSystemTime(T0 + 3_600_000)
      await provider.request(input(EMAIL_X))
      expect(service.rows).toHaveLength(1)
      expect(service.rows[0].provider_metadata).toEqual(
        expect.objectContaining({ request_count: 2, attempts: 0, window_started_at: new Date(T0).toISOString() })
      )
      expect(service.rows[0].verified_at).toBeNull()
      expect(service.rows[0].requested_at).toEqual(new Date(T0 + 3_600_000))

      jest.setSystemTime(T0 + 86_400_000 + 1)
      await provider.request(input(EMAIL_X))
      expect(service.rows[0].provider_metadata).toEqual(
        expect.objectContaining({ request_count: 1, window_started_at: new Date(T0 + 86_400_000 + 1).toISOString() })
      )
    })

    it("supersede แถวอื่นของ identity เดียวกัน; ลำดับ X → Y → X แถว X กลับเป็น superseded false; identity อื่นไม่ถูกแตะ", async () => {
      const service = makeVerificationService()
      const provider = makeProvider(service)
      await provider.request(input(EMAIL_X, OTHER))
      await provider.request(input(EMAIL_X))
      await provider.request(input(EMAIL_Y))
      const row = (identity: string, email: string) =>
        service.rows.find((r) => r.auth_identity_id === identity && r.entity_id === email)!

      expect(row(IDENTITY, EMAIL_X).provider_metadata!.superseded).toBe(true)
      expect(row(IDENTITY, EMAIL_Y).provider_metadata!.superseded).toBe(false)

      await provider.request(input(EMAIL_X))
      expect(row(IDENTITY, EMAIL_X).provider_metadata!.superseded).toBe(false)
      expect(row(IDENTITY, EMAIL_Y).provider_metadata!.superseded).toBe(true)
      expect(row(OTHER, EMAIL_X).provider_metadata!.superseded).toBe(false)
    })

    it("แถวที่ verified แล้วของ identity ไม่ถูก supersede", async () => {
      const service = makeVerificationService()
      const provider = makeProvider(service)
      await provider.request(input(EMAIL_X))
      service.rows[0].verified_at = new Date(T0)
      await provider.request(input(EMAIL_Y))
      expect(service.rows[0].provider_metadata!.superseded).toBe(false)
    })
  })

  describe("confirm", () => {
    const setup = async () => {
      jest.spyOn(crypto, "randomInt").mockImplementation((() => 123456) as any)
      const service = makeVerificationService()
      const provider = makeProvider(service)
      await provider.request(input(EMAIL_X))
      return { service, provider, row: () => service.rows[0] }
    }
    const confirm = (code: string, auth_identity_id: string = IDENTITY) => ({
      auth_identity_id,
      code,
      code_provider: "line_otp",
    })

    it("ไม่มี auth_identity_id → throw ไม่แตะแถว", async () => {
      const { provider, row } = await setup()
      await expect(provider.confirm({ code: "123456", code_provider: "line_otp" })).rejects.toThrow()
      expect(row().verified_at).toBeNull()
      expect(row().provider_metadata!.attempts).toBe(0)
    })

    it("identity อื่นส่ง OTP ที่ถูก → ไม่พบแถว (throw) และไม่นับผิดให้เจ้าของ", async () => {
      const { provider, row } = await setup()
      await expect(provider.confirm(confirm("123456", OTHER))).rejects.toThrow()
      expect(row().verified_at).toBeNull()
      expect(row().provider_metadata!.attempts).toBe(0)
    })

    it("ผิด → attempts + 1 คืนแถวไม่ verified (ไม่ throw) และไม่มี otp_hmac ในผลลัพธ์", async () => {
      const { provider, row } = await setup()
      const result = await provider.confirm(confirm("000000"))
      expect(result.verified_at).toBeNull()
      expect(result.provider_metadata).toEqual(expect.objectContaining({ attempts: 1, failure: "invalid" }))
      expect(result.provider_metadata).not.toHaveProperty("otp_hmac")
      expect(row().provider_metadata!.attempts).toBe(1)
      expect(row().provider_metadata).not.toHaveProperty("failure")
    })

    it("ผิด 4 ครั้งแรก → invalid ทุกครั้ง; ครั้งที่ 5 → locked และ attempts = 5 (AC-346(5))", async () => {
      const { provider, row } = await setup()
      for (let i = 1; i <= 4; i++) {
        const result = await provider.confirm(confirm("000000"))
        expect(result.provider_metadata).toEqual(expect.objectContaining({ attempts: i, failure: "invalid" }))
      }
      const fifth = await provider.confirm(confirm("000000"))
      expect(fifth.verified_at).toBeNull()
      expect(fifth.provider_metadata).toEqual(expect.objectContaining({ attempts: 5, failure: "locked" }))
      expect(row().provider_metadata!.attempts).toBe(5)
    })

    it("ผิดครบ 5 ครั้ง → locked แม้ส่งรหัสถูก; attempts ไม่เพิ่มต่อ", async () => {
      const { provider, row } = await setup()
      for (let i = 0; i < 5; i++) await provider.confirm(confirm("000000"))
      const result = await provider.confirm(confirm("123456"))
      expect(result.verified_at).toBeNull()
      expect(result.provider_metadata).toEqual(expect.objectContaining({ failure: "locked" }))
      expect(row().verified_at).toBeNull()
      expect(row().provider_metadata!.attempts).toBe(5)
    })

    it("พ้น 15 นาที → expired แม้รหัสถูก", async () => {
      const { provider, row } = await setup()
      jest.setSystemTime(T0 + 900 * 1000)
      const result = await provider.confirm(confirm("123456"))
      expect(result.verified_at).toBeNull()
      expect(result.provider_metadata).toEqual(expect.objectContaining({ failure: "expired" }))
      expect(row().verified_at).toBeNull()
    })

    it("ถูก → ตั้ง verified_at; ใช้ซ้ำ → ไม่พบแถว (throw)", async () => {
      const { provider, row } = await setup()
      jest.setSystemTime(T0 + 60_000)
      const result = await provider.confirm(confirm("123456"))
      expect(result.verified_at).toEqual(new Date(T0 + 60_000))
      expect(result.entity_id).toBe(EMAIL_X)
      expect(result.provider_metadata).not.toHaveProperty("otp_hmac")
      expect(row().verified_at).toEqual(new Date(T0 + 60_000))
      await expect(provider.confirm(confirm("123456"))).rejects.toThrow()
    })

    it("แถวที่ถูก supersede ใช้ไม่ได้ — ยืนยันได้เฉพาะแถวล่าสุด", async () => {
      const { service, provider } = await setup()
      jest.spyOn(crypto, "randomInt").mockImplementation((() => 654321) as any)
      await provider.request(input(EMAIL_Y))
      const result = await provider.confirm(confirm("123456"))
      expect(result.verified_at).toBeNull()
      expect(result.entity_id).toBe(EMAIL_Y)
      expect((await provider.confirm(confirm("654321"))).verified_at).not.toBeNull()
      expect(service.rows.find((r) => r.entity_id === EMAIL_X)!.verified_at).toBeNull()
    })

    it("เทียบด้วย crypto.timingSafeEqual", async () => {
      const { provider } = await setup()
      const spy = jest.spyOn(crypto, "timingSafeEqual")
      await provider.confirm(confirm("000000"))
      expect(spy).toHaveBeenCalledTimes(1)
    })
  })
})

describe("deriveLineSubKey(LINE_OTP_HMAC_LABEL)", () => {
  it("= HMAC-SHA256(JWT_SECRET, 'line-otp-v1') แบบ hex", () => {
    expect(deriveLineSubKey({ JWT_SECRET }, LINE_OTP_HMAC_LABEL)).toBe(subKey.toString("hex"))
  })
})
