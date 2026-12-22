import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import { createHmac } from "crypto"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { decryptSecret, parseEncryptionKey } from "../../src/modules/evoucher/utils/crypto"
import { lineIdToken, useLineMock } from "../helpers/line"
import { registerBody } from "../helpers/affiliate-payee"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

// LINE-4 (docs/spec/11-line-login.md AC-330, AC-331; กฎ 8, 9, 20a, 20d; spec 05 กฎ 13, 18; ADR-048 D3, D9) — affiliate กับ LINE
useLineMock()

const TEMPLATE = "line-email-otp"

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

const failed = (code: string) => expect.objectContaining({ type: "invalid_data", code })
const bearer = (token: string, extra: Record<string, string> = {}) => ({
  headers: { authorization: `Bearer ${token}`, ...extra },
})

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    const auth = () => getContainer().resolve(Modules.AUTH)
    const affiliates = () => getContainer().resolve<AffiliateModuleService>(AFFILIATE_MODULE)
    const notifications = (to: string) =>
      getContainer().resolve(Modules.NOTIFICATION).listNotifications({ to, template: TEMPLATE })
    let publishableKey: string

    beforeEach(async () => {
      const [key] = await getContainer()
        .resolve(Modules.API_KEY)
        .createApiKeys([{ title: "line-4", type: "publishable", created_by: "line-4" }])
      publishableKey = key.token
    })

    const store = (token: string) => bearer(token, { "x-publishable-api-key": publishableKey })
    /** token ของ identity LINE (actor_id ว่างจนกว่าจะผูก actor ชนิดนั้น) */
    const lineToken = (actor: "customer" | "affiliate", sub: string, email?: string): Promise<string> =>
      plain(async () => (await api.post(`/auth/${actor}/line`, { id_token: lineIdToken({ sub, email }) })).data.token)
    const refresh = (token: string): Promise<string> =>
      plain(async () => (await api.post("/auth/token/refresh", {}, bearer(token))).data.token)
    const register = (token: string, body: Record<string, unknown>) => settle(api.post("/affiliate/register", body, bearer(token)))
    const identityOf = async (sub: string) => {
      const [p] = await auth().listProviderIdentities({ provider: "line", entity_id: sub })
      return auth().retrieveAuthIdentity(p.auth_identity_id!, { relations: ["provider_identities"] })
    }
    /** subscriber ทำงานหลัง workflow จบ (event group) — รอจนจำนวน notification ถึง n แล้วถอด OTP ของฉบับล่าสุด */
    const waitOtp = async (to: string, n: number) => {
      const until = Date.now() + 15_000
      let list = await notifications(to)
      while (list.length < n && Date.now() < until) {
        await new Promise((r) => setTimeout(r, 100))
        list = await notifications(to)
      }
      expect(list).toHaveLength(n)
      const latest = [...list].sort((a, b) => new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime())[0]
      return decryptSecret(latest.data!.code as string, otpKey)
    }

    describe("AC-330 POST /affiliate/register ด้วย identity LINE (กฎ 8, 9)", () => {
      it("LINE ส่งอีเมล → 200 อีเมลของ LINE (ตัวเล็ก) และผูก affiliate_id", async () => {
        const token = await lineToken("affiliate", "U-4-mail", "Line.Aff@Example.com")

        const res = await register(token, registerBody("line-aff"))

        expect(res.status).toBe(200)
        expect(res.data.affiliate).toEqual(
          expect.objectContaining({ email: "line.aff@example.com", code: "line-aff", status: "pending" })
        )
        expect((await identityOf("U-4-mail")).app_metadata?.affiliate_id).toBe(res.data.affiliate.id)
      })

      it("`email` ใน body → 400 ไม่สร้าง affiliate (spec 05 กฎ 13)", async () => {
        const token = await lineToken("affiliate", "U-4-body", "body@example.com")

        const res = await register(token, registerBody("body", { email: "other@example.com" }))

        expect(res.status).toBe(400)
        expect(res.data.message).toContain("Unrecognized fields: 'email'")
        expect(await affiliates().listAffiliates({ email: ["body@example.com", "other@example.com"] })).toHaveLength(0)
      })

      it("ไม่มีอีเมล → LINE_EMAIL_NOT_VERIFIED; ยืนยันผ่าน /affiliate/line-email/{request,confirm} แล้ว → 200 อีเมลที่ยืนยัน", async () => {
        const email = "typed-aff@example.com"
        const token = await lineToken("affiliate", "U-4-typed")

        const before = await register(token, registerBody("typed"))
        expect(before).toEqual({ status: 400, data: failed("LINE_EMAIL_NOT_VERIFIED") })
        expect(await affiliates().listAffiliates({ code: "typed" })).toHaveLength(0)

        const requested = await settle(api.post("/affiliate/line-email/request", { email: ` ${email.toUpperCase()} ` }, bearer(token)))
        expect(requested).toEqual({ status: 200, data: { requested: true } })
        const code = await waitOtp(email, 1)

        const confirmed = await settle(api.post("/affiliate/line-email/confirm", { code: ` ${code} ` }, bearer(token)))
        expect(confirmed).toEqual({ status: 200, data: { email } })
        expect((await identityOf("U-4-typed")).provider_identities?.[0].user_metadata).toEqual(
          expect.objectContaining({ email, email_source: "verified" })
        )

        // token เดิม (ออกก่อนยืนยัน) — workflow อ่านอีเมลจาก DB
        const created = await register(token, registerBody("typed"))
        expect(created.status).toBe(200)
        expect(created.data.affiliate.email).toBe(email)

        // กฎ 7a: identity ผูก affiliate แล้ว → ขอ OTP ทาง portal ไม่ได้อีก
        const again = await settle(api.post("/affiliate/line-email/request", { email: "next@example.com" }, bearer(token)))
        expect(again).toEqual({ status: 400, data: failed("LINE_EMAIL_NOT_ALLOWED") })
      })

      it("อีเมลซ้ำ affiliate emailpass เดิม → LINE_EMAIL_ACCOUNT_EXISTS ไม่สร้าง ไม่ auto-link (Q-R60-2)", async () => {
        const email = "dup-aff@example.com"
        const { token: emailpassToken } = await plain(async () =>
          (await api.post("/auth/affiliate/emailpass/register", { email, password: "dup-password" })).data as { token: string }
        )
        expect((await register(emailpassToken, registerBody("dup-pass"))).status).toBe(200)
        const token = await lineToken("affiliate", "U-4-dup", "Dup-Aff@Example.com")

        const res = await register(token, registerBody("dup-line"))

        expect(res).toEqual({ status: 400, data: failed("LINE_EMAIL_ACCOUNT_EXISTS") })
        expect(await affiliates().listAffiliates({ email })).toHaveLength(1)
        expect(await affiliates().listAffiliates({ code: "dup-line" })).toHaveLength(0)
        expect((await identityOf("U-4-dup")).app_metadata?.affiliate_id).toBeUndefined()
      })

      it("/affiliate/line-email/* ไม่มี token หรือ token customer → 401 (spec 05 กฎ 18, กฎ 20d)", async () => {
        const customerToken = await lineToken("customer", "U-4-cust")
        for (const path of ["/affiliate/line-email/request", "/affiliate/line-email/confirm"]) {
          const body = path.endsWith("request") ? { email: "x@example.com" } : { code: "123456" }
          expect((await settle(api.post(path, body))).status).toBe(401)
          expect((await settle(api.post(path, body, bearer(customerToken)))).status).toBe(401)
        }
      })
    })

    describe("AC-331 identity LINE เดียวผูก customer และ affiliate (กฎ 20a, 20d)", () => {
      it("อีเมลที่ยืนยันตอนสมัคร customer ใช้สมัคร affiliate ได้โดยไม่ขอรหัสใหม่; token แยก actor", async () => {
        const email = "mixed@example.com"
        const sub = "U-4-mixed"

        // สมัคร customer ด้วย LINE ไม่มีอีเมล — ยืนยัน OTP ทาง route ของร้าน (LINE-3b/3c)
        const pendingCustomer = await lineToken("customer", sub)
        expect((await settle(api.post("/store/customers/line-email/request", { email }, store(pendingCustomer)))).status).toBe(200)
        const code = await waitOtp(email, 1)
        expect(await settle(api.post("/store/customers/line-email/confirm", { code }, store(pendingCustomer)))).toEqual({
          status: 200,
          data: { email },
        })
        expect((await settle(api.post("/store/customers", { email }, store(pendingCustomer)))).status).toBe(200)
        const customerToken = await refresh(pendingCustomer)

        // เข้า portal ด้วย LINE เดียวกัน → identity เดิม สมัครได้ทันที
        const pendingAffiliate = await lineToken("affiliate", sub)
        const created = await register(pendingAffiliate, registerBody("mixed"))
        expect(created.status).toBe(200)
        expect(created.data.affiliate.email).toBe(email)
        const affiliateToken = await refresh(pendingAffiliate)

        await new Promise((r) => setTimeout(r, 500))
        expect(await notifications(email)).toHaveLength(1)

        const identity = await identityOf(sub)
        expect(identity.app_metadata).toEqual(
          expect.objectContaining({ customer_id: expect.any(String), affiliate_id: created.data.affiliate.id })
        )
        expect(await auth().listProviderIdentities({ provider: "line", entity_id: sub })).toHaveLength(1)

        // กฎ 20d: actor_type ใน token แยกกัน
        expect((await settle(api.get("/affiliate/me", bearer(customerToken)))).status).toBe(401)
        expect((await settle(api.get("/store/customers/me", store(affiliateToken)))).status).toBe(401)
        expect((await settle(api.get("/affiliate/me", bearer(affiliateToken)))).status).toBe(200)
        expect((await settle(api.get("/store/customers/me", store(customerToken)))).status).toBe(200)

        // identity มีอีเมลแล้ว → ขอ OTP ไม่ได้ทั้งสองฝั่ง
        expect(await settle(api.post("/store/customers/line-email/request", { email: "new@example.com" }, store(pendingCustomer)))).toEqual({
          status: 400,
          data: failed("LINE_EMAIL_NOT_ALLOWED"),
        })
        expect(await settle(api.post("/affiliate/line-email/request", { email: "new@example.com" }, bearer(pendingAffiliate)))).toEqual({
          status: 400,
          data: failed("LINE_EMAIL_NOT_ALLOWED"),
        })
        expect(await notifications("new@example.com")).toHaveLength(0)
      })
    })

    describe("AC-358 create-affiliate-account ถือ `auth-link:<identity>` (LINE-N4, กฎ 21)", () => {
      it("(1) ยิงพร้อมกัน 2 สายด้วย token เดียวกัน → 200 หนึ่งสาย อีกสาย 400 invalid_data; affiliate 1 แถวและ key ตรงกับแถวนั้น", async () => {
        const email = "race-aff@example.com"
        const token = await lineToken("affiliate", "U-n4-race", email)

        const results = await Promise.all([
          register(token, registerBody("race-a")),
          register(token, registerBody("race-b")),
        ])

        expect(results.map((r) => r.status).sort()).toEqual([200, 400])
        const ok = results.find((r) => r.status === 200)!
        const rejected = results.find((r) => r.status === 400)!
        expect(rejected.data).toEqual(
          expect.objectContaining({ type: "invalid_data", message: "Request already authenticated as an affiliate." })
        )
        const rows = await affiliates().listAffiliates({ email })
        expect(rows).toHaveLength(1)
        expect(rows[0].id).toBe(ok.data.affiliate.id)
        expect((await identityOf("U-n4-race")).app_metadata?.affiliate_id).toBe(rows[0].id)
      })

      it("(2) identity ที่มี customer_id แล้ว → 200 และ customer_id ค่าเดิมยังอยู่", async () => {
        const sub = "U-n4-cust"
        const email = "n4-cust@example.com"
        const customerToken = await lineToken("customer", sub, email)
        expect((await settle(api.post("/store/customers", { email }, store(customerToken)))).status).toBe(200)
        const customerId = (await identityOf(sub)).app_metadata?.customer_id
        expect(customerId).toEqual(expect.any(String))

        const res = await register(await lineToken("affiliate", sub), registerBody("n4-cust"))

        expect(res.status).toBe(200)
        expect((await identityOf(sub)).app_metadata).toEqual({ customer_id: customerId, affiliate_id: res.data.affiliate.id })
      })

      it("(3) test ถือ lock `auth-link:<identity>` → 400 LINE_LINK_BUSY (≥ 4.5 วิ) ไม่สร้าง affiliate; ปล่อยแล้ว token เดิม → 200", async () => {
        const sub = "U-n4-busy"
        const token = await lineToken("affiliate", sub, "n4-busy@example.com")
        const key = `auth-link:${(await identityOf(sub)).id}`
        const locking = getContainer().resolve(Modules.LOCKING)
        await locking.acquire(key, { ownerId: "line-n4-test", expire: 30 })

        let busy: Res
        let elapsed: number
        try {
          const started = Date.now()
          busy = await register(token, registerBody("n4-busy"))
          elapsed = Date.now() - started
        } finally {
          await locking.release(key, { ownerId: "line-n4-test" })
        }

        expect(busy).toEqual({ status: 400, data: failed("LINE_LINK_BUSY") })
        expect(elapsed).toBeGreaterThanOrEqual(4500)
        expect(await affiliates().listAffiliates({ email: "n4-busy@example.com" })).toHaveLength(0)
        expect((await identityOf(sub)).app_metadata ?? {}).not.toHaveProperty("affiliate_id")

        const created = await register(token, registerBody("n4-busy"))
        expect(created.status).toBe(200)
      })
    })
  },
})
