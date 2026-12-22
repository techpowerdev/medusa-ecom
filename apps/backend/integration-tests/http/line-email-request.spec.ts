import { medusaIntegrationTestRunner, TestEventUtils } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { registerCustomer } from "../helpers/customer"
import { lineIdToken, useLineMock } from "../helpers/line"
import { createHmac } from "crypto"
import winston from "winston"
import { renderEmailTemplate } from "../../src/modules/resend/templates"
import { decryptSecret, parseEncryptionKey } from "../../src/modules/evoucher/utils/crypto"
import { lineEmailLockKey } from "../../src/workflows/request-line-email-verification"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

// LINE-3b (docs/spec/11-line-login.md AC-347, AC-350; กฎ 6, 7a, 7b, 7e; ADR-048 D9) — ขอ OTP ยืนยันอีเมลของ identity LINE
useLineMock()

const PATH = "/store/customers/line-email/request"
const TEMPLATE = "line-email-otp"
const HOUR = 60 * 60 * 1000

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

// กุญแจย่อยแบบเดียวกับ src/lib/auth-providers.ts (test ไม่ตั้ง JWT_SECRET → ค่าเริ่มต้นนอก production ของ Medusa)
const otpKey = parseEncryptionKey(
  createHmac("sha256", process.env.JWT_SECRET || "supersecret").update("line-otp-enc-v1").digest("hex")
)
const decryptLineOtp = (ciphertext: string) => decryptSecret(ciphertext, otpKey)

const limited = expect.objectContaining({ type: "invalid_data", code: "LINE_EMAIL_VERIFICATION_LIMIT" })

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    const auth = () => getContainer().resolve(Modules.AUTH)
    const notifications = (to: string) =>
      getContainer().resolve(Modules.NOTIFICATION).listNotifications({ to, template: TEMPLATE })
    let publishableKey: string

    beforeEach(async () => {
      const [key] = await getContainer()
        .resolve(Modules.API_KEY)
        .createApiKeys([{ title: "line-3b", type: "publishable", created_by: "line-3b" }])
      publishableKey = key.token
    })

    const headers = (token?: string) => ({
      headers: { "x-publishable-api-key": publishableKey, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    })
    /** token ของ identity LINE ที่ยังไม่มี customer (actor_id ว่าง) */
    const lineToken = (sub: string, email?: string): Promise<string> =>
      plain(async () => (await api.post("/auth/customer/line", { id_token: lineIdToken({ sub, email }) })).data.token)
    const requestOtp = (token: string | undefined, email: unknown) => settle(api.post(PATH, { email }, headers(token)))
    const rowsOf = async (sub: string) => {
      const [p] = await auth().listProviderIdentities({ provider: "line", entity_id: sub })
      return auth().listAuthVerifications({ auth_identity_id: p.auth_identity_id })
    }
    /** subscriber ทำงานหลัง workflow จบ (event group) — รอจนจำนวน notification ถึง n */
    const waitNotifications = async (to: string, n: number) => {
      const until = Date.now() + 15_000
      let list = await notifications(to)
      while (list.length < n && Date.now() < until) {
        await new Promise((r) => setTimeout(r, 100))
        list = await notifications(to)
      }
      return list
    }
    const shiftRow = async (sub: string, email: string, change: { requestedAgoMs?: number; meta?: Record<string, unknown> }) => {
      const row = (await rowsOf(sub)).find((r) => r.entity_id === email)!
      // updateAuthVerifications มีจริง (MedusaService ของ Auth module) แต่ IAuthModuleService ของ 2.23.1 ไม่ประกาศ
      await (auth() as unknown as { updateAuthVerifications: (data: Record<string, unknown>) => Promise<unknown> }).updateAuthVerifications({
        id: row.id,
        ...(change.requestedAgoMs !== undefined ? { requested_at: new Date(Date.now() - change.requestedAgoMs) } : {}),
        ...(change.meta ? { provider_metadata: { ...row.provider_metadata, ...change.meta } } : {}),
      })
    }

    describe("AC-350 POST /store/customers/line-email/request (กฎ 7a, 7b)", () => {
      it("ไม่มี token → 401 (ไม่มี guest)", async () => {
        expect((await requestOtp(undefined, "typed@example.com")).status).toBe(401)
      })

      it("อีเมลถูก normalize → 200 แถว line_otp + notification เลข 6 หลักถึงอีเมลนั้น (ไม่มีลิงก์ ไม่มีรหัสในหัวเรื่อง)", async () => {
        const token = await lineToken("U-3b-ok")
        const res = await requestOtp(token, " Typed@Example.COM ")
        expect(res).toEqual({ status: 200, data: { requested: true } })

        const rows = await rowsOf("U-3b-ok")
        expect(rows).toHaveLength(1)
        expect(rows[0]).toEqual(
          expect.objectContaining({ entity_id: "typed@example.com", entity_type: "line_email", code_provider: "line_otp" })
        )

        const sent = await waitNotifications("typed@example.com", 1)
        expect(sent).toHaveLength(1)
        expect(sent[0]).toEqual(expect.objectContaining({ channel: "email", template: TEMPLATE }))
        // กฎ 7c (review #811): แถว notification เก็บ OTP เป็น ciphertext แบบ EV-4 — ไม่มีเลข 6 หลักดิบใน DB
        const ciphertext = sent[0].data!.code as string
        expect(ciphertext).toMatch(/^v1:[A-Za-z0-9_-]+$/)
        const code = decryptLineOtp(ciphertext)
        expect(code).toMatch(/^\d{6}$/)
        expect(JSON.stringify(sent[0].data)).not.toContain(code)
        expect(JSON.stringify(sent[0].data)).not.toMatch(/(^|[^0-9A-Za-z])\d{6}([^0-9A-Za-z]|$)/)
        // รหัสที่ถอดได้คือ OTP ของแถวนี้จริง (provider ยืนยันได้)
        const confirmed = await auth().confirmAuthVerification({
          auth_identity_id: rows[0].auth_identity_id!,
          code,
          code_provider: "line_otp",
        })
        expect(confirmed.verified_at).not.toBeNull()
        const email = renderEmailTemplate(TEMPLATE, sent[0].data!, { decryptLineOtp })!
        expect(email.html).toContain(code)
        expect(email.subject).not.toContain(code)
        expect(email.html).not.toMatch(/<a\s|href=/i)
        expect(email.html).toMatch(/[฀-๿]/)
      })

      it("อีเมลผิดรูปแบบ → 400 LINE_EMAIL_INVALID ไม่มีแถว", async () => {
        const token = await lineToken("U-3b-invalid")
        for (const bad of ["not-an-email", "   ", 42, `${"a".repeat(64)}@${"b".repeat(186)}.com`]) {
          const res = await requestOtp(token, bad)
          expect(res.status).toBe(400)
          if (typeof bad === "string") expect(res.data).toEqual(expect.objectContaining({ code: "LINE_EMAIL_INVALID" }))
        }
        expect(await rowsOf("U-3b-invalid")).toHaveLength(0)
      })

      it("ขอซ้ำภายใน 120 วิ → LIMIT; ครั้งที่ 6 ในกรอบ 24 ชม. → LIMIT; พ้นกรอบ → 200 request_count = 1", async () => {
        const token = await lineToken("U-3b-repeat")
        const email = "repeat@example.com"
        expect((await requestOtp(token, email)).status).toBe(200)
        await waitNotifications(email, 1)

        const again = await requestOtp(token, email)
        expect(again.status).toBe(400)
        expect(again.data).toEqual(limited)
        expect(await notifications(email)).toHaveLength(1)

        // fixture: ขอไปแล้ว 5 ครั้ง ครั้งล่าสุดเก่ากว่า 120 วิ แต่กรอบเริ่มภายใน 24 ชม.
        await shiftRow("U-3b-repeat", email, {
          requestedAgoMs: 200_000,
          meta: { request_count: 5, window_started_at: new Date(Date.now() - HOUR).toISOString() },
        })
        const sixth = await requestOtp(token, email)
        expect(sixth.status).toBe(400)
        expect(sixth.data).toEqual(limited)
        expect(await notifications(email)).toHaveLength(1)

        await shiftRow("U-3b-repeat", email, {
          meta: { window_started_at: new Date(Date.now() - 25 * HOUR).toISOString() },
        })
        expect((await requestOtp(token, email)).status).toBe(200)
        const [row] = await rowsOf("U-3b-repeat")
        expect(row.provider_metadata).toEqual(expect.objectContaining({ request_count: 1 }))
        expect(await waitNotifications(email, 2)).toHaveLength(2)
      })

      it("อีเมลที่ 4 ต่างกันของ identity เดียว → LIMIT ไม่ส่ง", async () => {
        const token = await lineToken("U-3b-four")
        for (const n of [1, 2, 3]) expect((await requestOtp(token, `four-${n}@example.com`)).status).toBe(200)
        const fourth = await requestOtp(token, "four-4@example.com")
        expect(fourth.status).toBe(400)
        expect(fourth.data).toEqual(limited)
        expect(await rowsOf("U-3b-four")).toHaveLength(3)
        expect(await notifications("four-4@example.com")).toHaveLength(0)
      })

      it("3 identity ขออีเมลเดียวกัน → 200, ตัวที่ 4 → LIMIT; แถวของ identity อื่นที่เก่ากว่า 24 ชม. ไม่นับ", async () => {
        const email = "shared@example.com"
        for (const n of [1, 2, 3]) expect((await requestOtp(await lineToken(`U-3b-sh${n}`), email)).status).toBe(200)
        await waitNotifications(email, 3)

        const fourth = await requestOtp(await lineToken("U-3b-sh4"), email)
        expect(fourth.status).toBe(400)
        expect(fourth.data).toEqual(limited)
        expect(await notifications(email)).toHaveLength(3)

        // แถวของ sh1 เก่ากว่า 24 ชม. → เหลือ identity อื่น 2 ตัว → sh4 ขอได้
        await shiftRow("U-3b-sh1", email, { requestedAgoMs: 25 * HOUR })
        expect((await requestOtp(await lineToken("U-3b-sh4"), email)).status).toBe(200)
        expect(await waitNotifications(email, 4)).toHaveLength(4)

        // แถวของผู้เรียกเองไม่นับ (filter `auth_identity_id: { $ne }`): sh2 ขอซ้ำหลัง 120 วิ — identity อื่นใน 24 ชม. = sh3, sh4
        await shiftRow("U-3b-sh2", email, { requestedAgoMs: 200_000 })
        expect((await requestOtp(await lineToken("U-3b-sh2"), email)).status).toBe(200)
        expect(await waitNotifications(email, 5)).toHaveLength(5)
      })

      it("5 identity ที่ไม่เคยขอ ยิงอีเมลเดียวกันพร้อมกัน → สำเร็จ 3 ที่เหลือ LIMIT, notification = 3", async () => {
        const email = "race@example.com"
        const tokens = await Promise.all([1, 2, 3, 4, 5].map((n) => lineToken(`U-3b-race${n}`)))
        const results = await Promise.all(tokens.map((t) => requestOtp(t, email)))

        const ok = results.filter((r) => r.status === 200)
        const rejected = results.filter((r) => r.status !== 200)
        expect(ok).toHaveLength(3)
        rejected.forEach((r) => expect(r).toEqual({ status: 400, data: limited }))

        await waitNotifications(email, 3)
        await new Promise((r) => setTimeout(r, 500))
        expect(await notifications(email)).toHaveLength(3)
      })

      it("รอ lock line-email:* หมดเวลา → 400 LINE_LINK_BUSY ไม่มีอีเมล/notification และ auth-link:<identity> ถูกปล่อย", async () => {
        const email = "busy@example.com"
        const token = await lineToken("U-3b-busy")
        const [p] = await auth().listProviderIdentities({ provider: "line", entity_id: "U-3b-busy" })
        const locking = getContainer().resolve(Modules.LOCKING)
        const emailKey = lineEmailLockKey(email)
        expect(emailKey).not.toContain(email)
        await locking.acquire(emailKey, { ownerId: "test-holder", expire: 60 })
        try {
          const res = await requestOtp(token, email)
          expect(res).toEqual({ status: 400, data: expect.objectContaining({ type: "invalid_data", code: "LINE_LINK_BUSY" }) })
          expect(JSON.stringify(res.data)).not.toContain(email)
          expect(await rowsOf("U-3b-busy")).toHaveLength(0)
          // compensation ของ step แรกปล่อย auth-link:<identity> แล้ว — owner อื่น acquire ได้ทันที (ไม่ค้างจน ttl)
          await locking.acquire(`auth-link:${p.auth_identity_id}`, { ownerId: "probe" })
          await locking.release(`auth-link:${p.auth_identity_id}`, { ownerId: "probe" })
        } finally {
          await locking.release(emailKey, { ownerId: "test-holder" })
        }
        expect(await notifications(email)).toHaveLength(0)
        // ปล่อย lock แล้วขอได้ตามปกติ
        expect((await requestOtp(token, email)).status).toBe(200)
      })

      it("identity emailpass, identity LINE ที่ผูก customer แล้ว หรือมีอีเมลแล้ว → 400 LINE_EMAIL_NOT_ALLOWED", async () => {
        const { token: emailpass } = await plain(() =>
          registerCustomer(api, publishableKey, "ep-3b@example.com", "Secret-PW1")
        )
        const linkedToken = await lineToken("U-3b-linked")
        // fixture: identity ผูก customer แล้ว (อ่านจาก DB — token เดิมยัง actor_id ว่าง)
        const [linked] = await auth().listProviderIdentities({ provider: "line", entity_id: "U-3b-linked" })
        await auth().updateAuthIdentities({ id: linked.auth_identity_id!, app_metadata: { customer_id: "cus_fixture" } })
        const withEmail = await lineToken("U-3b-has-email", "Has.Email@example.com")

        for (const token of [emailpass, linkedToken, withEmail]) {
          const res = await requestOtp(token, "someone@example.com")
          expect(res.status).toBe(400)
          expect(res.data).toEqual(expect.objectContaining({ type: "invalid_data", code: "LINE_EMAIL_NOT_ALLOWED" }))
        }
        expect(await notifications("someone@example.com")).toHaveLength(0)
      })
    })

    describe("AC-347 route ของ Medusa + subscriber (กฎ 6, 7e)", () => {
      it("POST /auth/verification/request ที่ entity_type line_email หรือ code_provider line_otp → 400 ไม่มีแถว/notification", async () => {
        const token = await lineToken("U-3b-medusa")
        for (const body of [
          { entity_id: "victim@example.com", entity_type: "line_email" },
          { entity_id: "victim@example.com", entity_type: "line_email", code_provider: "line_otp" },
          { entity_id: "victim@example.com", entity_type: "email", code_provider: "line_otp" },
        ]) {
          for (const t of [token, undefined]) {
            const res = await settle(api.post("/auth/verification/request", body, t ? { headers: { authorization: `Bearer ${t}` } } : {}))
            expect(res.status).toBeGreaterThanOrEqual(400)
            if (t) expect(res.data).toEqual(expect.objectContaining({ code: "LINE_EMAIL_NOT_ALLOWED" }))
            else expect(res.status).toBe(401)
          }
        }
        expect(await rowsOf("U-3b-medusa")).toHaveLength(0)
        expect(await notifications("victim@example.com")).toHaveLength(0)
      })

      it("verification ของ provider อื่น (token) → subscriber ไม่ส่ง; log ของ flow ไม่มีอีเมลหรือ OTP", async () => {
        const logger = getContainer().resolve(ContainerRegistrationKeys.LOGGER)
        const logged: string[] = []
        const spies = (["info", "warn", "error", "debug", "log", "http"] as const)
          .filter((level) => typeof (logger as any)[level] === "function")
          .map((level) => jest.spyOn(logger as any, level).mockImplementation((...args: unknown[]) => {
            logged.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "))
          }))
        // provider ของ Notification module ได้ logger ผ่าน container ของ module (ไม่ใช่ตัวที่ spy ได้) และ transport Console ของ winston
        // จับ console.log ไว้ตอนสร้าง (CI: worker ของ jest) หรือเขียน stdout ตรง (in-band) — จึงดักที่ transport ของ winston ซึ่งทุก log ผ่านในทุก env
        for (const Transport of [winston.transports.Console, winston.transports.Stream]) {
          const original = Transport.prototype.log!
          spies.push(
            jest.spyOn(Transport.prototype, "log").mockImplementation(function (this: unknown, info: any, next: () => void) {
              logged.push(String(info?.[Symbol.for("message")] ?? JSON.stringify(info)))
              return original.call(this, info, next)
            })
          )
        }
        try {
          const token = await lineToken("U-3b-other")
          const eventBus = getContainer().resolve(Modules.EVENT_BUS)
          const handled = TestEventUtils.waitSubscribersExecution("auth.verification_requested", eventBus)
          const other = await settle(
            api.post(
              "/auth/verification/request",
              { entity_id: "other@example.com", entity_type: "email" },
              { headers: { authorization: `Bearer ${token}` } }
            )
          )
          expect(other.status).toBe(201)
          await handled
          expect(
            await getContainer().resolve(Modules.NOTIFICATION).listNotifications({ to: "other@example.com" })
          ).toHaveLength(0)

          expect((await requestOtp(token, "Logged@Example.com")).status).toBe(200)
          const [sent] = await waitNotifications("logged@example.com", 1)
          const code = decryptLineOtp(sent.data!.code as string)
          // notification-local ของ Medusa (dev/test/staging) พิมพ์ data ทั้งก้อน — ต้องเห็นแค่ ciphertext (review #811)
          const local = logged.filter((line) => line.includes("Attempting to send a notification to:"))
          expect(local.length).toBeGreaterThan(0)
          for (const line of logged) {
            expect(line).not.toMatch(new RegExp(`(^|[^0-9A-Za-z])${code}([^0-9A-Za-z]|$)`))
          }
          // อีเมลใน log ของ notification-local เป็นของ Medusa (`to`) — log ของ flow นี้ต้องไม่มี
          for (const line of logged.filter((l) => !local.includes(l))) {
            expect(line.toLowerCase()).not.toContain("logged@example.com")
          }
        } finally {
          spies.forEach((spy) => spy.mockRestore())
        }
      })
    })
  },
})
