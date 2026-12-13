import { MedusaError } from "@medusajs/framework/utils"
import type { AuthenticationInput, AuthIdentityProviderService } from "@medusajs/framework/types"
import LineAuthProviderService from "../service"
import { LINE_AUTH_BUSY, LOCK_TIMED_OUT } from "../errors"

// LINE-1 (spec 11 กฎ 2–4, 4a, 6, 15 — AC-321, 322, 323, 348, 354)
const ID_TOKEN = "eyJ.fixture-id-token.sig"
const SUB = "U1234567890abcdef"
const LINE_EMAIL = "Line.User@Example.COM"
const LINE_NAME = "สมชาย ไลน์"
const PICTURE = "https://profile.line-scdn.net/fixture"
const VERIFIED_EMAIL = "verified@example.com"
const IDENTITY_ID = "authid_01LINE"

const makeLogger = () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  log: jest.fn(),
})

const makeLocking = () => ({
  execute: jest.fn(async (_keys: unknown, job: () => Promise<unknown>) => job()),
})

const identityWith = (user_metadata: Record<string, unknown>) => ({
  id: IDENTITY_ID,
  app_metadata: {},
  provider_identities: [
    { id: "provid_1", provider: "line", entity_id: SUB, user_metadata, auth_identity_id: IDENTITY_ID },
  ],
})

const makeIdentityService = (existing?: Record<string, unknown>[]) => {
  const reads = [...(existing ?? [])]
  const svc = {
    retrieve: jest.fn(async () => {
      if (!reads.length) {
        throw new MedusaError(MedusaError.Types.NOT_FOUND, `AuthIdentity with entity_id "${SUB}" not found`)
      }
      return identityWith(reads.length > 1 ? reads.shift()! : reads[0])
    }),
    create: jest.fn(async (data: { entity_id: string; user_metadata?: Record<string, unknown> }) => ({
      id: IDENTITY_ID,
      provider_identities: [{ provider: "line", ...data }],
    })),
    update: jest.fn(async (_entityId: string, data: { user_metadata?: Record<string, unknown> }) =>
      identityWith(data.user_metadata ?? {})
    ),
    setState: jest.fn(),
    getState: jest.fn(),
  }
  // mock ของ jest มี type แคบกว่า interface ของ Medusa — คง type ของ mock ไว้ใช้ assert
  return svc as typeof svc & AuthIdentityProviderService
}

const verifyOk = (payload: Record<string, unknown> = {}) =>
  ({
    ok: true,
    status: 200,
    json: async () => ({ iss: "https://access.line.me", sub: SUB, aud: "1650000000", name: LINE_NAME, picture: PICTURE, email: LINE_EMAIL, ...payload }),
  }) as unknown as Response

const verifyRejected = () =>
  ({ ok: false, status: 400, json: async () => ({ error: "invalid_request", error_description: "IdToken expired." }) }) as unknown as Response

// body จริงจาก route เป็น JSON ใดก็ได้ (type ของ Medusa ระบุแคบเป็น Record<string, string>)
const input = (body: Record<string, unknown> | undefined) =>
  ({ url: "", headers: {}, query: {}, body, protocol: "https" }) as unknown as AuthenticationInput

describe("LineAuthProviderService (LINE-1)", () => {
  let logger: ReturnType<typeof makeLogger>
  let locking: ReturnType<typeof makeLocking>
  let fetchMock: jest.SpyInstance
  let provider: LineAuthProviderService

  beforeEach(() => {
    logger = makeLogger()
    locking = makeLocking()
    fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(verifyOk())
    provider = new LineAuthProviderService({ logger, locking } as any, { channel_id: "1650000000" })
  })

  afterEach(() => {
    // AC-323: ข้อความทุกเคสเข้า logger ต้องไม่มี id_token, อีเมล, ชื่อ ของ fixture และค่า friend_flag (AC-354)
    const logged = JSON.stringify(
      [logger.info, logger.warn, logger.error, logger.debug, logger.log].flatMap((fn) => fn.mock.calls)
    )
    for (const secret of [ID_TOKEN, LINE_EMAIL, LINE_EMAIL.toLowerCase(), LINE_NAME, VERIFIED_EMAIL, "friend_flag", "line_friend"]) {
      expect(logged).not.toContain(secret)
    }
    jest.useRealTimers()
    fetchMock.mockRestore()
  })

  it("identifier = line และ validateOptions บังคับ channel_id", () => {
    expect(LineAuthProviderService.identifier).toBe("line")
    expect(() => LineAuthProviderService.validateOptions({})).toThrow()
    expect(() => LineAuthProviderService.validateOptions({ channel_id: "1" })).not.toThrow()
  })

  describe("AC-321 ไม่มี redirect/callback/register/update", () => {
    it("ไม่มี id_token → success false ไม่เรียก fetch ไม่มี location", async () => {
      const svc = makeIdentityService()
      for (const body of [undefined, {}, { friend_flag: true }]) {
        const res = await provider.authenticate(input(body), svc)
        expect(res.success).toBe(false)
        expect(res.location).toBeUndefined()
      }
      expect(fetchMock).not.toHaveBeenCalled()
      expect(svc.create).not.toHaveBeenCalled()
      expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining("id_token_missing"))
    })

    it("validateCallback → success false", async () => {
      const res = await provider.validateCallback(input({ id_token: ID_TOKEN }), makeIdentityService())
      expect(res.success).toBe(false)
      expect(fetchMock).not.toHaveBeenCalled()
    })

    it("register และ update → throw", async () => {
      await expect(provider.register(input({ id_token: ID_TOKEN }), makeIdentityService())).rejects.toThrow()
      await expect(provider.update({ id_token: ID_TOKEN }, makeIdentityService())).rejects.toThrow()
    })
  })

  describe("AC-323 id_token ผิดรูป", () => {
    it.each([
      ["ว่าง", ""],
      ["4097 ตัว", "a".repeat(4097)],
      ["ไม่ใช่ string", 12345],
      ["object", { token: ID_TOKEN }],
    ])("%s → success false ไม่เรียก LINE", async (_label, id_token) => {
      const svc = makeIdentityService()
      const res = await provider.authenticate(input({ id_token }), svc)
      expect(res.success).toBe(false)
      expect(fetchMock).not.toHaveBeenCalled()
    })

    it("4096 ตัวพอดี → เรียก LINE", async () => {
      await provider.authenticate(input({ id_token: "a".repeat(4096) }), makeIdentityService())
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })
  })

  describe("AC-322 verify + identity", () => {
    it("verify ด้วย id_token + client_id แล้วสร้าง identity ใหม่ entity_id = sub อีเมลตัวเล็ก", async () => {
      const svc = makeIdentityService()
      const res = await provider.authenticate(input({ id_token: ID_TOKEN }), svc)

      expect(fetchMock).toHaveBeenCalledTimes(1)
      const [url, init] = fetchMock.mock.calls[0]
      expect(url).toBe("https://api.line.me/oauth2/v2.1/verify")
      expect(init.method).toBe("POST")
      const params = new URLSearchParams(String(init.body))
      expect(params.get("id_token")).toBe(ID_TOKEN)
      expect(params.get("client_id")).toBe("1650000000")
      expect(init.signal).toBeDefined()

      expect(res.success).toBe(true)
      expect(res.authIdentity?.id).toBe(IDENTITY_ID)
      expect(svc.create).toHaveBeenCalledWith({
        entity_id: SUB,
        user_metadata: { name: LINE_NAME, picture: PICTURE, email: "line.user@example.com", email_source: "line" },
      })
      expect(svc.update).not.toHaveBeenCalled()
    })

    it("api_base_url override ได้ (ทดสอบ)", async () => {
      const p = new LineAuthProviderService({ logger, locking } as any, {
        channel_id: "1650000000",
        api_base_url: "http://localhost:4010/",
      })
      await p.authenticate(input({ id_token: ID_TOKEN }), makeIdentityService())
      expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:4010/oauth2/v2.1/verify")
    })

    it("ซ้ำ → update identity เดิม ไม่ create", async () => {
      const svc = makeIdentityService([{ name: "เก่า", email: "line.user@example.com", email_source: "line" }])
      const res = await provider.authenticate(input({ id_token: ID_TOKEN }), svc)
      expect(res.success).toBe(true)
      expect(svc.create).not.toHaveBeenCalled()
      expect(svc.update).toHaveBeenCalledWith(SUB, {
        user_metadata: { name: LINE_NAME, picture: PICTURE, email: "line.user@example.com", email_source: "line" },
      })
    })

    it("verify 400 → success false error = Authentication failed", async () => {
      fetchMock.mockResolvedValue(verifyRejected())
      const svc = makeIdentityService()
      const res = await provider.authenticate(input({ id_token: ID_TOKEN }), svc)
      expect(res).toEqual({ success: false, error: "Authentication failed" })
      expect(svc.create).not.toHaveBeenCalled()
      expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining("verify_rejected"))
    })

    it("verify timeout → success false error = Authentication failed", async () => {
      const timeoutSpy = jest.spyOn(AbortSignal, "timeout")
      fetchMock.mockRejectedValue(new DOMException("The operation was aborted due to timeout", "TimeoutError"))
      const res = await provider.authenticate(input({ id_token: ID_TOKEN }), makeIdentityService())
      expect(res).toEqual({ success: false, error: "Authentication failed" })
      expect(timeoutSpy).toHaveBeenCalledWith(10_000)
      expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining("verify_timeout"))
      timeoutSpy.mockRestore()
    })

    it("response ไม่มี sub → success false", async () => {
      fetchMock.mockResolvedValue(verifyOk({ sub: undefined }))
      const svc = makeIdentityService()
      const res = await provider.authenticate(input({ id_token: ID_TOKEN }), svc)
      expect(res).toEqual({ success: false, error: "Authentication failed" })
      expect(svc.create).not.toHaveBeenCalled()
    })

    it("อีเมลจาก LINE ไม่ผ่าน isEmail → ไม่ตั้ง email/email_source", async () => {
      fetchMock.mockResolvedValue(verifyOk({ email: "not-an-email" }))
      const svc = makeIdentityService()
      await provider.authenticate(input({ id_token: ID_TOKEN }), svc)
      expect(svc.create).toHaveBeenCalledWith({ entity_id: SUB, user_metadata: { name: LINE_NAME, picture: PICTURE } })
    })
  })

  describe("AC-348 อีเมลที่ยืนยันแล้ว + lock กฎ 4a", () => {
    it("LINE ไม่ส่งอีเมล → email/email_source เดิมคงอยู่", async () => {
      fetchMock.mockResolvedValue(verifyOk({ email: undefined }))
      const svc = makeIdentityService([{ name: "เก่า", email: VERIFIED_EMAIL, email_source: "verified" }])
      await provider.authenticate(input({ id_token: ID_TOKEN }), svc)
      expect(svc.update).toHaveBeenCalledWith(SUB, {
        user_metadata: { name: LINE_NAME, picture: PICTURE, email: VERIFIED_EMAIL, email_source: "verified" },
      })
    })

    it("LINE ส่งอีเมล → แทนค่า + email_source line", async () => {
      const svc = makeIdentityService([{ email: VERIFIED_EMAIL, email_source: "verified" }])
      await provider.authenticate(input({ id_token: ID_TOKEN }), svc)
      expect(svc.update.mock.calls[0][1].user_metadata).toMatchObject({
        email: "line.user@example.com",
        email_source: "line",
      })
    })

    it("identity เดิม → lock auth-link:<id> พร้อม timeout/expire แล้วอ่าน user_metadata ใหม่ใน lock", async () => {
      fetchMock.mockResolvedValue(verifyOk({ email: undefined }))
      // อ่านครั้งแรก (นอก lock) ยังไม่มีอีเมล; ระหว่างรอ lock workflow confirm-line-email ตั้งอีเมลที่ยืนยันแล้ว
      const svc = makeIdentityService([{ name: "เก่า" }, { name: "เก่า", email: VERIFIED_EMAIL, email_source: "verified" }])
      const order: string[] = []
      svc.retrieve.mockImplementation(async () => {
        order.push(locking.execute.mock.calls.length ? "retrieve-in-lock" : "retrieve")
        return identityWith(order.length > 1 ? { name: "เก่า", email: VERIFIED_EMAIL, email_source: "verified" } : { name: "เก่า" })
      })

      const res = await provider.authenticate(input({ id_token: ID_TOKEN }), svc)

      expect(res.success).toBe(true)
      expect(locking.execute).toHaveBeenCalledTimes(1)
      const [keys, , args] = locking.execute.mock.calls[0] as unknown as [unknown, unknown, { timeout: number; expire: number }]
      expect(keys).toBe(`auth-link:${IDENTITY_ID}`)
      expect(args.timeout).toBe(5)
      expect(args.expire).toBeGreaterThan(0)
      expect(order).toEqual(["retrieve", "retrieve-in-lock"])
      expect(svc.update).toHaveBeenCalledWith(SUB, {
        user_metadata: { name: LINE_NAME, picture: PICTURE, email: VERIFIED_EMAIL, email_source: "verified" },
      })
    })

    it("update เกิดภายใน lock", async () => {
      const svc = makeIdentityService([{}])
      let inLock = false
      locking.execute.mockImplementation(async (_k: unknown, job: () => Promise<unknown>) => {
        inLock = true
        try {
          return await job()
        } finally {
          inLock = false
        }
      })
      svc.update.mockImplementation(async (_e: string, data: { user_metadata?: Record<string, unknown> }) => {
        expect(inLock).toBe(true)
        return identityWith(data.user_metadata ?? {})
      })
      await provider.authenticate(input({ id_token: ID_TOKEN }), svc)
      expect(svc.update).toHaveBeenCalledTimes(1)
    })

    it("identity ใหม่ → ไม่เรียก lock", async () => {
      await provider.authenticate(input({ id_token: ID_TOKEN }), makeIdentityService())
      expect(locking.execute).not.toHaveBeenCalled()
    })

    // LINE-N1: แยกจาก verify ล้มได้ (route link → LINE_LINK_BUSY ลองใหม่) — ถึงจุดนี้ได้เฉพาะ token ที่ LINE verify ผ่านแล้ว
    it("รอ lock หมดเวลา → success false error LINE_AUTH_BUSY (ไม่ใช่ข้อความ verify ล้ม) log lock_timeout", async () => {
      locking.execute.mockRejectedValue(new Error(LOCK_TIMED_OUT))
      const svc = makeIdentityService([{}])
      const res = await provider.authenticate(input({ id_token: ID_TOKEN }), svc)
      expect(res).toEqual({ success: false, error: LINE_AUTH_BUSY })
      expect(LINE_AUTH_BUSY).not.toBe("Authentication failed")
      expect(svc.update).not.toHaveBeenCalled()
      expect(logger.warn).toHaveBeenCalledWith("line-auth: lock_timeout")
    })

    it("ถือ lock ไม่ได้ด้วยเหตุอื่น (เช่น redis ล่ม) → LINE_AUTH_BUSY log lock_unavailable ไม่มีข้อความ error ใน log", async () => {
      locking.execute.mockRejectedValue(new Error("connect ECONNREFUSED 10.0.0.5:6379"))
      const res = await provider.authenticate(input({ id_token: ID_TOKEN }), makeIdentityService([{}]))
      expect(res).toEqual({ success: false, error: LINE_AUTH_BUSY })
      expect(logger.warn).toHaveBeenCalledWith("line-auth: lock_unavailable")
      expect(logger.warn).not.toHaveBeenCalledWith(expect.stringContaining("lock_timeout"))
    })

    it("verify ล้ม → ข้อความ Authentication failed เดิม (ไม่บอกว่าระบบยุ่ง)", async () => {
      fetchMock.mockResolvedValue(verifyRejected())
      const res = await provider.authenticate(input({ id_token: ID_TOKEN }), makeIdentityService([{}]))
      expect(res).toEqual({ success: false, error: "Authentication failed" })
      expect(locking.execute).not.toHaveBeenCalled()
    })
  })

  // LINE-N2 (qa #818): token เดียวกันพร้อมกัน — ทุกคำขอไม่เจอ identity แล้ว create; ตัวที่แพ้ชน unique ของ provider_identity
  describe("LINE-N2 สร้าง identity ใหม่ชนกัน", () => {
    const duplicate = () =>
      new MedusaError(MedusaError.Types.INVALID_DATA, `Provider identity with entity_id: ${SUB}, provider: line, already exists.`)

    it("create ชน (อีกคำขอสร้างไปแล้ว) → อัปเดต identity นั้นใน lock แบบ identity เดิม → success", async () => {
      const svc = makeIdentityService()
      svc.create.mockImplementationOnce(async () => {
        svc.retrieve.mockResolvedValue(identityWith({ name: "จากคำขอแรก" }) as any)
        throw duplicate()
      })
      const res = await provider.authenticate(input({ id_token: ID_TOKEN }), svc)
      expect(res.success).toBe(true)
      expect(locking.execute).toHaveBeenCalledWith(`auth-link:${IDENTITY_ID}`, expect.any(Function), { timeout: 5, expire: 30 })
      expect(svc.update).toHaveBeenCalledWith(SUB, {
        user_metadata: { name: LINE_NAME, picture: PICTURE, email: "line.user@example.com", email_source: "line" },
      })
    })

    it("create ชนแล้วรอ lock ของ identity นั้นหมดเวลา → LINE_AUTH_BUSY (หลัง verify ผ่านเท่านั้น)", async () => {
      const svc = makeIdentityService()
      svc.create.mockImplementationOnce(async () => {
        svc.retrieve.mockResolvedValue(identityWith({}) as any)
        throw duplicate()
      })
      locking.execute.mockRejectedValue(new Error(LOCK_TIMED_OUT))
      expect(await provider.authenticate(input({ id_token: ID_TOKEN }), svc)).toEqual({ success: false, error: LINE_AUTH_BUSY })
    })

    it("create ล้มแต่ยังไม่มี identity (ไม่ใช่การชน) → throw error เดิม", async () => {
      const svc = makeIdentityService()
      svc.create.mockRejectedValue(new Error("db down"))
      await expect(provider.authenticate(input({ id_token: ID_TOKEN }), svc)).rejects.toThrow("db down")
      expect(locking.execute).not.toHaveBeenCalled()
    })
  })

  it("error ระหว่างทำงานใน lock ไม่ถูกกลืนเป็น lock_timeout", async () => {
    const svc = makeIdentityService([{}])
    svc.update.mockRejectedValue(new Error("db down"))
    await expect(provider.authenticate(input({ id_token: ID_TOKEN }), svc)).rejects.toThrow("db down")
    expect(logger.warn).not.toHaveBeenCalledWith(expect.stringContaining("lock_"))
  })

  describe("AC-354 สถานะเพื่อน OA", () => {
    const T1 = new Date("2026-12-12T03:00:00.000Z")
    const T2 = new Date("2026-12-13T04:30:00.000Z")

    const useClock = (now: Date) => {
      jest.useFakeTimers({ now, doNotFake: ["nextTick", "setImmediate", "setTimeout", "clearTimeout", "setInterval", "clearInterval", "queueMicrotask"] })
    }

    it("friend_flag true → line_friend true + เวลา clock; ครั้งต่อมา false → false + เวลาใหม่", async () => {
      useClock(T1)
      const svc = makeIdentityService()
      await provider.authenticate(input({ id_token: ID_TOKEN, friend_flag: true }), svc)
      expect(svc.create.mock.calls[0][0].user_metadata).toMatchObject({
        line_friend: true,
        line_friend_checked_at: T1.toISOString(),
      })

      useClock(T2)
      const svc2 = makeIdentityService([{ ...svc.create.mock.calls[0][0].user_metadata }])
      await provider.authenticate(input({ id_token: ID_TOKEN, friend_flag: false }), svc2)
      expect(svc2.update.mock.calls[0][1].user_metadata).toMatchObject({
        line_friend: false,
        line_friend_checked_at: T2.toISOString(),
      })
    })

    it.each([
      ["ไม่ส่ง", undefined],
      ["string yes", "yes"],
      ["null", null],
    ])("friend_flag %s → สอง key คงเดิม login สำเร็จ key อื่นไม่ถูกแตะ", async (_label, friend_flag) => {
      useClock(T2)
      fetchMock.mockResolvedValue(verifyOk({ email: undefined }))
      const before = {
        email: VERIFIED_EMAIL,
        email_source: "verified",
        line_friend: true,
        line_friend_checked_at: T1.toISOString(),
      }
      const svc = makeIdentityService([before])
      const body: Record<string, unknown> = { id_token: ID_TOKEN }
      if (friend_flag !== undefined) body.friend_flag = friend_flag
      const res = await provider.authenticate(input(body), svc)
      expect(res.success).toBe(true)
      expect(svc.update).toHaveBeenCalledWith(SUB, {
        user_metadata: { ...before, name: LINE_NAME, picture: PICTURE },
      })
    })
  })
})
