import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import { lineIdToken, useLineMock } from "../helpers/line"
import { registerBody } from "../helpers/affiliate-payee"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(300 * 1000)

// LINE-N5 (docs/spec/11-line-login.md กฎ 22, AC-359, AC-360; ADR-049) — POST /store/customers ของ identity LINE ถือ `auth-link:<identity>`
useLineMock()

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
const bearer = (token: string, extra: Record<string, string> = {}) => ({
  headers: { authorization: `Bearer ${token}`, ...extra },
})
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const OWNER = "line-n5-test"

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    const auth = () => getContainer().resolve(Modules.AUTH)
    const customers = () => getContainer().resolve(Modules.CUSTOMER)
    const locking = () => getContainer().resolve(Modules.LOCKING)
    let publishableKey: string

    beforeEach(async () => {
      const [key] = await getContainer()
        .resolve(Modules.API_KEY)
        .createApiKeys([{ title: "line-n5", type: "publishable", created_by: "line-n5" }])
      publishableKey = key.token
    })

    const store = (token: string) => bearer(token, { "x-publishable-api-key": publishableKey })
    const lineToken = (actor: "customer" | "affiliate", sub: string, email?: string): Promise<string> =>
      plain(async () => (await api.post(`/auth/${actor}/line`, { id_token: lineIdToken({ sub, email }) })).data.token)
    const signup = (token: string, email: string) => settle(api.post("/store/customers", { email }, store(token)))
    const identityOf = async (sub: string) => {
      const [p] = await auth().listProviderIdentities({ provider: "line", entity_id: sub })
      return auth().retrieveAuthIdentity(p.auth_identity_id!, { relations: ["provider_identities"] })
    }
    const keyOf = async (sub: string) => `auth-link:${(await identityOf(sub)).id}`

    /** test ถือ key เอง (acquire ของ Locking ไม่รอ — ชนแล้ว throw) ไม่ได้ภายใน `withinMs` → ล้ม */
    const acquireWithin = async (key: string, withinMs: number) => {
      const until = Date.now() + withinMs
      for (;;) {
        try {
          await locking().acquire(key, { ownerId: OWNER, expire: 30 })
          return
        } catch {
          if (Date.now() > until) throw new Error(`lock ${key} still held ${withinMs}ms after response`)
          await sleep(25)
        }
      }
    }
    const release = (key: string) => locking().release(key, { ownerId: OWNER })

    /** ถือ key ระหว่าง `work` แล้วคืนผล + เวลาที่ใช้ */
    const whileHeld = async (key: string, work: () => Promise<Res>) => {
      await locking().acquire(key, { ownerId: OWNER, expire: 30 })
      try {
        const started = Date.now()
        const res = await work()
        return { res, elapsed: Date.now() - started }
      } finally {
        await release(key)
      }
    }

    describe("AC-359 POST /store/customers ถือ `auth-link:<identity>` เฉพาะ identity LINE (กฎ 22)", () => {
      it("(1) test ถือ lock → 400 LINE_LINK_BUSY ≥ 4.5 วิ ไม่มี customer; ปล่อยแล้ว → 200", async () => {
        const sub = "U-n5-busy"
        const email = "n5-busy@example.com"
        const token = await lineToken("customer", sub, email)
        const key = await keyOf(sub)

        const { res, elapsed } = await whileHeld(key, () => signup(token, email))

        expect(res).toEqual({ status: 400, data: failed("LINE_LINK_BUSY") })
        expect(elapsed).toBeGreaterThanOrEqual(4500)
        expect(await customers().listCustomers({ email })).toHaveLength(0)
        expect((await identityOf(sub)).app_metadata ?? {}).not.toHaveProperty("customer_id")

        const created = await signup(token, email)
        expect(created.status).toBe(200)
        expect((await identityOf(sub)).app_metadata?.customer_id).toBe(created.data.customer.id)
      })

      it("(2) ปล่อย lock ภายใน 1 วิหลัง response ทุกแบบ — 200, duplicate_error, 401 unauthorized", async () => {
        // 200
        const okSub = "U-n5-ok"
        const ok = await signup(await lineToken("customer", okSub, "n5-ok@example.com"), "n5-ok@example.com")
        expect(ok.status).toBe(200)
        const okKey = await keyOf(okSub)
        await acquireWithin(okKey, 1000)
        await release(okKey)

        // duplicate_error: customer emailpass อีเมลเดียวกันมีบัญชีแล้ว
        const dupEmail = "n5-dup@example.com"
        const { data: reg } = await plain<{ data: { token: string } }>(() =>
          api.post("/auth/customer/emailpass/register", { email: dupEmail, password: "Secret-123" })
        )
        expect((await signup(reg.token, dupEmail)).status).toBe(200)
        const dupSub = "U-n5-dup"
        const dup = await signup(await lineToken("customer", dupSub, dupEmail), dupEmail)
        expect(dup).toEqual({ status: 422, data: expect.objectContaining({ type: "duplicate_error" }) })
        const dupKey = await keyOf(dupSub)
        await acquireWithin(dupKey, 1000)
        await release(dupKey)

        // 401 unauthorized: อีเมลใน body ไม่ตรงกับ identity
        const badSub = "U-n5-mismatch"
        const bad = await signup(await lineToken("customer", badSub, "n5-mismatch@example.com"), "other@example.com")
        expect(bad).toEqual({ status: 401, data: expect.objectContaining({ type: "unauthorized" }) })
        const badKey = await keyOf(badSub)
        await acquireWithin(badKey, 1000)
        await release(badKey)
      })

      it("(3) identity LINE ไม่มีอีเมล + test ถือ lock → 400 LINE_EMAIL_NOT_VERIFIED < 2 วิ (ไม่รอ lock)", async () => {
        const sub = "U-n5-noemail"
        const token = await lineToken("customer", sub)
        const key = await keyOf(sub)

        const { res, elapsed } = await whileHeld(key, () => signup(token, "n5-noemail@example.com"))

        expect(res).toEqual({ status: 400, data: failed("LINE_EMAIL_NOT_VERIFIED") })
        expect(elapsed).toBeLessThan(2000)
      })

      it("(4) identity emailpass อย่างเดียว + test ถือ lock ของ identity นั้น → 200 < 2 วิ (ไม่ lock)", async () => {
        const email = "n5-pass@example.com"
        const { data: reg } = await plain<{ data: { token: string } }>(() =>
          api.post("/auth/customer/emailpass/register", { email, password: "Secret-123" })
        )
        const [p] = await auth().listProviderIdentities({ provider: "emailpass", entity_id: email })
        const key = `auth-link:${p.auth_identity_id}`

        const { res, elapsed } = await whileHeld(key, () => signup(reg.token, email))

        expect(res.status).toBe(200)
        expect(elapsed).toBeLessThan(2000)
      })
    })

    describe("AC-360 สมัคร customer + affiliate พร้อมกันบน identity LINE เดียว (กฎ 21–22)", () => {
      it("10 รอบ: ทั้งสองสาย 200 และ app_metadata มีทั้ง customer_id และ affiliate_id", async () => {
        for (let i = 0; i < 10; i++) {
          const sub = `U-n5-both-${i}`
          const email = `n5-both-${i}@example.com`
          const customerToken = await lineToken("customer", sub, email)
          const affiliateToken = await lineToken("affiliate", sub)

          const [customer, affiliate] = await Promise.all([
            signup(customerToken, email),
            settle(api.post("/affiliate/register", registerBody(`n5-both-${i}`), bearer(affiliateToken))),
          ])

          expect({ i, customer: customer.status, affiliate: affiliate.status }).toEqual({ i, customer: 200, affiliate: 200 })
          expect((await identityOf(sub)).app_metadata).toEqual(
            expect.objectContaining({ customer_id: customer.data.customer.id, affiliate_id: affiliate.data.affiliate.id })
          )
        }
      })
    })
  },
})
