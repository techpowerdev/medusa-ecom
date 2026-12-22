import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import { registerCustomer } from "../helpers/customer"
import { lineIdToken, useLineMock } from "../helpers/line"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

// LINE-3c (docs/spec/11-line-login.md AC-327, AC-329, AC-346; กฎ 7c, 7e, 7f, 8; ADR-048 D9) — ยืนยัน OTP ของ identity LINE
useLineMock()

const CONFIRM = "/store/customers/line-email/confirm"
const TYPED = "typed@example.com"

type Res = { status: number; data: any }
// ห่อ error ของ axios (circular) เป็นค่าธรรมดา — CLAUDE.md บทเรียน
const settle = (request: Promise<{ status: number; data: unknown }>): Promise<Res> =>
  request.then(
    (r) => ({ status: r.status, data: r.data }),
    (e: { response?: { status: number; data: unknown } }) => ({ status: e.response?.status ?? 0, data: e.response?.data })
  )

const plain = <T>(work: () => Promise<T>): Promise<T> =>
  work().catch((e: { response?: { status: number; data: unknown } }) => {
    throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)
  })

const failed = (code: string) => expect.objectContaining({ type: "invalid_data", code })
const INVALID = failed("LINE_EMAIL_VERIFICATION_INVALID")
const LOCKED = failed("LINE_EMAIL_VERIFICATION_LOCKED")
const EXPIRED = failed("LINE_EMAIL_VERIFICATION_EXPIRED")

/** updated_at ของ provider identity (มีใน DB แต่ ProviderIdentityDTO ของ 2.23.1 ไม่ประกาศ) — ใช้ยืนยันว่าไม่มีการเขียน */
const updatedAt = (p: object) => new Date((p as { updated_at: string | Date }).updated_at).getTime()

/** รหัส 6 หลักที่ต่างจาก OTP จริงแน่นอน */
const wrong = (otp: string) => String((Number(otp) + 1) % 1_000_000).padStart(6, "0")

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    const auth = () => getContainer().resolve(Modules.AUTH)
    let publishableKey: string

    beforeEach(async () => {
      const [key] = await getContainer()
        .resolve(Modules.API_KEY)
        .createApiKeys([{ title: "line-3c", type: "publishable", created_by: "line-3c" }])
      publishableKey = key.token
    })

    const headers = (token?: string) => ({
      headers: { "x-publishable-api-key": publishableKey, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    })
    /** token ของ identity LINE ที่ยังไม่มี customer (actor_id ว่าง) */
    const lineToken = (sub: string, email?: string): Promise<string> =>
      plain(async () => (await api.post("/auth/customer/line", { id_token: lineIdToken({ sub, email }) })).data.token)
    const lineOf = async (sub: string) => {
      const [p] = await auth().listProviderIdentities({ provider: "line", entity_id: sub })
      return p
    }
    const rowOf = async (sub: string, email: string) => {
      const p = await lineOf(sub)
      const rows = await auth().listAuthVerifications({ auth_identity_id: p.auth_identity_id })
      return rows.find((r) => r.entity_id === email)!
    }
    /**
     * OTP ผ่าน provider โดยตรง (requestAuthVerification ของ Auth module — step เดียวกับที่ workflow ของ LINE-3b ใช้)
     * ข้ามเพดานของ LINE-3b (ทดสอบใน line-email-request.spec.ts) เพื่อขอซ้ำ/สลับอีเมลได้ทันที
     */
    const issueOtp = async (sub: string, email: string): Promise<string> => {
      const p = await lineOf(sub)
      const result = await auth().requestAuthVerification({
        auth_identity_id: p.auth_identity_id!,
        entity_id: email,
        entity_type: "line_email",
        code_provider: "line_otp",
      })
      return result.code as string
    }
    const confirm = (token: string | undefined, code: unknown) => settle(api.post(CONFIRM, { code }, headers(token)))
    const shiftRow = async (sub: string, email: string, agoMs: number) => {
      const row = await rowOf(sub, email)
      // updateAuthVerifications มีจริง (MedusaService ของ Auth module) แต่ IAuthModuleService ของ 2.23.1 ไม่ประกาศ
      await (auth() as unknown as { updateAuthVerifications: (data: Record<string, unknown>) => Promise<unknown> }).updateAuthVerifications({
        id: row.id,
        requested_at: new Date(Date.now() - agoMs),
      })
    }
    const createCustomer = (token: string, email: string) =>
      settle(api.post("/store/customers", { email }, headers(token)))

    describe("AC-346 POST /store/customers/line-email/confirm (กฎ 7c)", () => {
      it("ไม่มี token → 401 (ไม่มี guest)", async () => {
        expect((await confirm(undefined, "123456")).status).toBe(401)
      })

      it("(1) OTP ของ A ที่ B ส่ง → INVALID ไม่แตะแถว/metadata; (2) A ถูก → 200 อีเมลยืนยันแล้ว; (3) ซ้ำ → INVALID; (7) สมัคร customer", async () => {
        const tokenA = await lineToken("U-3c-A")
        const tokenB = await lineToken("U-3c-B")
        // ขอผ่าน route ของ LINE-3b จริงหนึ่งครั้ง (อ่านรหัสจาก provider ด้วยการขอซ้ำไม่ได้ — ใช้ issueOtp แทนการถอดจาก notification)
        expect((await settle(api.post("/store/customers/line-email/request", { email: TYPED }, headers(tokenA)))).status).toBe(200)
        const otp = await issueOtp("U-3c-A", TYPED)
        const before = await rowOf("U-3c-A", TYPED)
        const metaA = (await lineOf("U-3c-A")).user_metadata
        const metaB = (await lineOf("U-3c-B")).user_metadata

        const byB = await confirm(tokenB, otp)
        expect(byB).toEqual({ status: 400, data: INVALID })
        const after = await rowOf("U-3c-A", TYPED)
        expect(after.verified_at).toBeNull()
        expect(after.provider_metadata?.attempts).toBe(before.provider_metadata?.attempts)
        expect((await lineOf("U-3c-A")).user_metadata).toEqual(metaA)
        expect((await lineOf("U-3c-B")).user_metadata).toEqual(metaB)

        const ok = await confirm(tokenA, otp)
        expect(ok).toEqual({ status: 200, data: { email: TYPED } })
        const verified = await lineOf("U-3c-A")
        expect(verified.user_metadata).toEqual(expect.objectContaining({ email: TYPED, email_source: "verified" }))
        // key อื่นของ provider ไม่หาย
        expect(verified.user_metadata?.name).toBe(metaA?.name)
        expect((await rowOf("U-3c-A", TYPED)).verified_at).not.toBeNull()

        expect(await confirm(tokenA, otp)).toEqual({ status: 400, data: INVALID })

        // (7) token เดิม (ออกก่อนยืนยัน) — Medusa เทียบกับอีเมลของ identity ใน DB
        const other = await createCustomer(tokenA, "other@example.com")
        expect(other.status).toBe(401)
        const created = await createCustomer(tokenA, TYPED)
        expect(created.status).toBe(200)
        expect(created.data.customer.email).toBe(TYPED)
      })

      it("(4) POST /auth/verification/confirm ของ Medusa ด้วย code_provider line_otp (มี/ไม่มี token) → 400 ไม่ verify; (11) ไม่มี code_provider → ไม่ verify แถว line_otp", async () => {
        const tokenA = await lineToken("U-3c-medusa")
        const otp = await issueOtp("U-3c-medusa", TYPED)
        for (const t of [tokenA, undefined]) {
          const res = await settle(
            api.post("/auth/verification/confirm", { code: otp, code_provider: "line_otp" }, t ? { headers: { authorization: `Bearer ${t}` } } : {})
          )
          expect(res.status).toBe(400)
          expect(res.data).toEqual(expect.objectContaining({ code: "LINE_EMAIL_NOT_ALLOWED" }))
          const res11 = await settle(
            api.post("/auth/verification/confirm", { code: otp }, t ? { headers: { authorization: `Bearer ${t}` } } : {})
          )
          expect(res11.status).toBeGreaterThanOrEqual(400)
        }
        const row = await rowOf("U-3c-medusa", TYPED)
        expect(row.verified_at).toBeNull()
        expect(row.provider_metadata?.attempts).toBe(0)
        // แถวยังใช้ได้กับ route ของเรา
        expect((await confirm(tokenA, otp)).status).toBe(200)
      })

      it("(5) ผิด 4 ครั้ง → INVALID, ครั้งที่ 5 → LOCKED, ถูกแล้วก็ LOCKED; ขอใหม่ → ยืนยันได้; (6) รหัสผิดไม่เขียน metadata แต่ attempts คงอยู่", async () => {
        const token = await lineToken("U-3c-lock")
        const otp = await issueOtp("U-3c-lock", TYPED)
        const identityBefore = await lineOf("U-3c-lock")
        const meta = identityBefore.user_metadata

        for (let i = 1; i <= 4; i++) {
          expect(await confirm(token, wrong(otp))).toEqual({ status: 400, data: INVALID })
          // (6) รหัสผิดไม่เขียน user_metadata เลย (updated_at ไม่ขยับ); ตัวนับของ provider ไม่ rollback
          const now = await lineOf("U-3c-lock")
          expect(now.user_metadata).toEqual(meta)
          expect(updatedAt(now)).toBe(updatedAt(identityBefore))
          expect((await rowOf("U-3c-lock", TYPED)).provider_metadata?.attempts).toBe(i)
        }
        expect(await confirm(token, wrong(otp))).toEqual({ status: 400, data: LOCKED })
        expect(await confirm(token, otp)).toEqual({ status: 400, data: LOCKED })
        expect((await lineOf("U-3c-lock")).user_metadata).toEqual(meta)
        expect((await rowOf("U-3c-lock", TYPED)).verified_at).toBeNull()

        const fresh = await issueOtp("U-3c-lock", TYPED)
        expect(await confirm(token, fresh)).toEqual({ status: 200, data: { email: TYPED } })
      })

      it("(8) เกิน 900 วิ → EXPIRED และไม่มีอีเมล", async () => {
        const token = await lineToken("U-3c-expired")
        const otp = await issueOtp("U-3c-expired", TYPED)
        await shiftRow("U-3c-expired", TYPED, 901 * 1000)
        expect(await confirm(token, otp)).toEqual({ status: 400, data: EXPIRED })
        expect((await lineOf("U-3c-expired")).user_metadata?.email).toBeUndefined()
      })

      it("(10) ขอ X → Y → X: OTP ของ Y → INVALID, OTP ล่าสุดของ X ยืนยันได้", async () => {
        const token = await lineToken("U-3c-xyx")
        await issueOtp("U-3c-xyx", "x@example.com")
        await shiftRow("U-3c-xyx", "x@example.com", 10 * 60 * 1000)
        const otpY = await issueOtp("U-3c-xyx", "y@example.com")
        await shiftRow("U-3c-xyx", "y@example.com", 5 * 60 * 1000)
        const otpX = await issueOtp("U-3c-xyx", "x@example.com")
        expect((await rowOf("U-3c-xyx", "x@example.com")).provider_metadata?.superseded).toBe(false)

        if (otpY !== otpX) {
          expect(await confirm(token, otpY)).toEqual({ status: 400, data: INVALID })
        }
        expect(await confirm(token, otpX)).toEqual({ status: 200, data: { email: "x@example.com" } })
        expect((await rowOf("U-3c-xyx", "y@example.com")).verified_at).toBeNull()
      })

      it("(9) login LINE ของ A ยิงพร้อมกับ confirm ของ A (หลายรอบ) → อีเมลที่ยืนยันไม่ถูกทับ", async () => {
        for (let round = 0; round < 5; round++) {
          const sub = `U-3c-race-${round}`
          const token = await lineToken(sub)
          const otp = await issueOtp(sub, TYPED)
          const [login, confirmed] = await Promise.all([
            settle(api.post("/auth/customer/line", { id_token: lineIdToken({ sub, name: `Race ${round}` }) })),
            confirm(token, otp),
          ])
          expect(login.status).toBe(200)
          expect(confirmed).toEqual({ status: 200, data: { email: TYPED } })
          const meta = (await lineOf(sub)).user_metadata
          expect(meta).toEqual(expect.objectContaining({ email: TYPED, email_source: "verified", name: `Race ${round}` }))
        }
      })

      it("รอ lock auth-link:<identity> หมดเวลา → 400 LINE_LINK_BUSY ไม่นับผิด ไม่ตั้งอีเมล; ปล่อยแล้วยืนยันได้", async () => {
        const token = await lineToken("U-3c-busy")
        const otp = await issueOtp("U-3c-busy", TYPED)
        const p = await lineOf("U-3c-busy")
        const locking = getContainer().resolve(Modules.LOCKING)
        const key = `auth-link:${p.auth_identity_id}`
        await locking.acquire(key, { ownerId: "test-holder", expire: 60 })
        try {
          expect(await confirm(token, otp)).toEqual({ status: 400, data: failed("LINE_LINK_BUSY") })
          const row = await rowOf("U-3c-busy", TYPED)
          expect(row.verified_at).toBeNull()
          expect(row.provider_metadata?.attempts).toBe(0)
          expect((await lineOf("U-3c-busy")).user_metadata?.email).toBeUndefined()
        } finally {
          await locking.release(key, { ownerId: "test-holder" })
        }
        expect(await confirm(token, otp)).toEqual({ status: 200, data: { email: TYPED } })
      })

      it("ตั้งอีเมลล้มหลัง verify → compensation คืน verified_at = null; ส่งรหัสเดิมซ้ำได้", async () => {
        const token = await lineToken("U-3c-comp")
        const otp = await issueOtp("U-3c-comp", TYPED)
        const spy = jest.spyOn(auth(), "updateProviderIdentities").mockRejectedValueOnce(new Error("boom"))
        try {
          const res = await confirm(token, otp)
          expect(res.status).toBeGreaterThanOrEqual(400)
        } finally {
          spy.mockRestore()
        }
        expect((await rowOf("U-3c-comp", TYPED)).verified_at).toBeNull()
        expect((await lineOf("U-3c-comp")).user_metadata?.email).toBeUndefined()
        expect(await confirm(token, otp)).toEqual({ status: 200, data: { email: TYPED } })
      })

      it("identity emailpass (ไม่มีแถว) → INVALID; LINE ที่ผูก customer แล้ว (มีแถว active) → 400 LINE_EMAIL_NOT_ALLOWED ไม่ verify", async () => {
        const { token: emailpass } = await plain(() =>
          registerCustomer(api, publishableKey, "ep-3c@example.com", "Secret-PW1")
        )
        expect(await confirm(emailpass, "123456")).toEqual({ status: 400, data: INVALID })

        const token = await lineToken("U-3c-linked")
        const otp = await issueOtp("U-3c-linked", TYPED)
        const p = await lineOf("U-3c-linked")
        await auth().updateAuthIdentities({ id: p.auth_identity_id!, app_metadata: { customer_id: "cus_fixture" } })
        expect(await confirm(token, otp)).toEqual({ status: 400, data: failed("LINE_EMAIL_NOT_ALLOWED") })
        expect((await rowOf("U-3c-linked", TYPED)).verified_at).toBeNull()
        expect((await lineOf("U-3c-linked")).user_metadata?.email).toBeUndefined()
      })
    })

    describe("AC-357 race: confirm รหัสผิด พร้อม POST /store/customers ด้วยอีเมลเหยื่อ (review #813)", () => {
      it("ยิงรหัสผิดวนซ้ำ (จนแถว locked) 2 สายพร้อมสมัคร customer 3 สาย → ไม่มี customer อีเมลเหยื่อ ไม่มีการเขียน user_metadata", async () => {
        const token = await lineToken("U-3c-attacker")
        const victim = "victim@example.com"
        const otp = await issueOtp("U-3c-attacker", victim)
        const before = await lineOf("U-3c-attacker")
        let created: Res | null = null
        let confirms = 0
        const stopAt = Date.now() + 15_000
        const confirmLoop = async () => {
          while (!created && Date.now() < stopAt) {
            await confirm(token, wrong(otp))
            confirms++
          }
        }
        const postLoop = async () => {
          while (!created && Date.now() < stopAt) {
            const res = await createCustomer(token, victim)
            if (res.status === 200) created = res
          }
        }
        await Promise.all([confirmLoop(), confirmLoop(), postLoop(), postLoop(), postLoop()])

        expect(created).toBeNull()
        expect(confirms).toBeGreaterThan(5)
        expect(await getContainer().resolve(Modules.CUSTOMER).listCustomers({ email: victim })).toHaveLength(0)
        const after = await lineOf("U-3c-attacker")
        expect(after.user_metadata).toEqual(before.user_metadata)
        expect(updatedAt(after)).toBe(updatedAt(before))
        const row = await rowOf("U-3c-attacker", victim)
        expect(row.verified_at).toBeNull()
        expect(row.provider_metadata?.attempts).toBe(5)
      })
    })

    describe("สมัคร customer จาก identity LINE ที่มีอีเมล (Medusa ตรวจ)", () => {
      it("AC-327 อีเมลตรง (ต่างตัวพิมพ์) → 200 ตัวเล็ก, refresh ได้ customer; อีเมลอื่น → 401 ไม่มี customer", async () => {
        const token = await lineToken("U-3c-327", "Line.A@Example.com")
        const other = await createCustomer(token, "other@example.com")
        expect(other.status).toBe(401)
        expect(other.data).toEqual(expect.objectContaining({ type: "unauthorized" }))
        const customers = getContainer().resolve(Modules.CUSTOMER)
        expect(await customers.listCustomers({ email: "other@example.com" })).toHaveLength(0)

        const created = await createCustomer(token, "LINE.a@example.com")
        expect(created.status).toBe(200)
        expect(created.data.customer.email).toBe("line.a@example.com")

        const refreshed: { data: { token: string } } = await plain(() =>
          api.post("/auth/token/refresh", {}, { headers: { authorization: `Bearer ${token}` } })
        )
        const payload = JSON.parse(Buffer.from(refreshed.data.token.split(".")[1], "base64url").toString("utf8"))
        expect(payload.actor_id).toBe(created.data.customer.id)
        const me = await settle(api.get("/store/customers/me", headers(refreshed.data.token)))
        expect(me.status).toBe(200)
        expect(me.data.customer.id).toBe(created.data.customer.id)
      })

      it("AC-329 อีเมลซ้ำ customer emailpass → duplicate_error, customer เดิม 1 แถว, identity ไม่มี customer_id", async () => {
        await plain(() => registerCustomer(api, publishableKey, "a@x.com", "Secret-PW1"))
        const token = await lineToken("U-3c-329", "a@x.com")
        const res = await createCustomer(token, "a@x.com")
        expect(res.status).toBeGreaterThanOrEqual(400)
        expect(res.data).toEqual(expect.objectContaining({ type: "duplicate_error" }))

        const customers = await getContainer().resolve(Modules.CUSTOMER).listCustomers({ email: "a@x.com" })
        expect(customers).toHaveLength(1)
        expect(customers[0].has_account).toBe(true)
        const p = await lineOf("U-3c-329")
        const identity = await auth().retrieveAuthIdentity(p.auth_identity_id!)
        expect(identity.app_metadata?.customer_id).toBeUndefined()
      })
    })
  },
})
