import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import { createAdminUser } from "../helpers/admin"
import { registerCustomer } from "../helpers/customer"
import { lineIdToken, useLineMock } from "../helpers/line"

jest.setTimeout(120 * 1000)

// LINE-2 (docs/spec/11-line-login.md AC-324, AC-325, AC-328; กฎ 1–3, 7d; ADR-048) — verify จำลอง tools/line-mock/server.mjs
useLineMock()

const PASSWORD = "Secret-PW1"

type Res = { status: number; data: any }
// ห่อ error ของ axios (circular) เป็นค่าธรรมดา — CLAUDE.md บทเรียน
const settle = (request: Promise<{ status: number; data: unknown }>): Promise<Res> =>
  request.then(
    (r) => ({ status: r.status, data: r.data }),
    (e: { response?: { status: number; data: unknown } }) => ({ status: e.response?.status ?? 0, data: e.response?.data })
  )

const claims = (token: string) => JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"))

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    const auth = () => getContainer().resolve(Modules.AUTH)
    const customers = () => getContainer().resolve(Modules.CUSTOMER)
    let publishableKey: string

    beforeEach(async () => {
      const [key] = await getContainer()
        .resolve(Modules.API_KEY)
        .createApiKeys([{ title: "line-2", type: "publishable", created_by: "line-2" }])
      publishableKey = key.token
    })

    const storeHeaders = (token: string) => ({
      headers: { authorization: `Bearer ${token}`, "x-publishable-api-key": publishableKey },
    })
    const lineLogin = async (payload: Parameters<typeof lineIdToken>[0]) =>
      settle(api.post("/auth/customer/line", { id_token: lineIdToken(payload) }))

    describe("AC-324 authMethodsPerActor — แอดมินคง emailpass (กฎ 1)", () => {
      it("POST|GET /auth/user/line → 400 not_allowed", async () => {
        const token = lineIdToken({ sub: "U-admin-try" })
        for (const res of [
          await settle(api.post("/auth/user/line", { id_token: token })),
          await settle(api.get("/auth/user/line")),
        ]) {
          expect(res.status).toBe(400)
          expect(res.data.type).toBe("not_allowed")
        }
        expect(await auth().listProviderIdentities({ provider: "line" })).toHaveLength(0)
      })

      it("token customer จาก LINE เรียก POST /auth/line/user → ≥ 400 จำนวน user ไม่เปลี่ยน", async () => {
        const users = getContainer().resolve(Modules.USER)
        const before = (await users.listUsers()).length
        const { data } = await lineLogin({ sub: "U-escalate" })

        const res = await settle(
          api.post("/auth/line/user", { id_token: lineIdToken({ sub: "U-escalate" }) }, storeHeaders(data.token))
        )
        expect(res.status).toBeGreaterThanOrEqual(400)
        expect((await users.listUsers()).length).toBe(before)
      })

      it("POST /auth/user/emailpass ของแอดมิน → 200; POST /auth/customer/emailpass → 200", async () => {
        const email = "line2-admin@example.com"
        await createAdminUser(getContainer(), email)
        const identity = (await auth().listProviderIdentities({ entity_id: email }))[0]
        await auth().updateProvider("emailpass", { entity_id: email, password: PASSWORD })
        expect(identity).toBeDefined()
        expect((await settle(api.post("/auth/user/emailpass", { email, password: PASSWORD }))).status).toBe(200)

        await registerCustomer(api, publishableKey, "line2-customer@example.com", PASSWORD)
        const res = await settle(api.post("/auth/customer/emailpass", { email: "line2-customer@example.com", password: PASSWORD }))
        expect(res.status).toBe(200)
      })
    })

    describe("AC-325 POST /auth/customer/line (กฎ 2, 3)", () => {
      it("id_token ที่ mock ยอมรับ → 200 token actor_id ว่าง, auth_provider line", async () => {
        const res = await lineLogin({ sub: "U-new", name: "Somchai", email: "Somchai@Example.com" })

        expect(res.status).toBe(200)
        expect(claims(res.data.token)).toEqual(
          expect.objectContaining({ actor_id: "", actor_type: "customer", auth_provider: "line" })
        )
        const [identity] = await auth().listProviderIdentities({ provider: "line", entity_id: "U-new" })
        expect(identity.user_metadata).toEqual(
          expect.objectContaining({ email: "somchai@example.com", email_source: "line", name: "Somchai" })
        )

        // ซ้ำ = identity เดิม (ทาง lock `auth-link:<id>` ของกฎ 4a — `locking` resolve ได้ใน container ของ provider)
        const again = await lineLogin({ sub: "U-new", name: "Somchai K." })
        expect(again.status).toBe(200)
        expect(claims(again.data.token).auth_identity_id).toBe(claims(res.data.token).auth_identity_id)
        const [updated] = await auth().listProviderIdentities({ provider: "line", entity_id: "U-new" })
        expect(updated.user_metadata).toEqual(expect.objectContaining({ email: "somchai@example.com", name: "Somchai K." }))
      })

      it("mock ตอบ 400 (หมดอายุ / aud ไม่ตรง) → 401", async () => {
        const expired = await lineLogin({ sub: "U-expired", exp: Math.floor(Date.now() / 1000) - 60 })
        const wrongAud = await lineLogin({ sub: "U-aud", aud: "9999999999" })

        expect(expired.status).toBe(401)
        expect(wrongAud.status).toBe(401)
        expect(await auth().listProviderIdentities({ provider: "line" })).toHaveLength(0)
      })

      it("POST /auth/customer/line/callback → 401", async () => {
        const res = await settle(api.post("/auth/customer/line/callback", { id_token: lineIdToken({ sub: "U-cb" }) }))
        expect(res.status).toBe(401)
      })
    })

    describe("AC-328 guard 7d ที่ POST /store/customers", () => {
      it("identity LINE ไม่มีอีเมล → 400 LINE_EMAIL_NOT_VERIFIED ไม่มี customer; ตั้งอีเมลใน DB แล้ว token เดิม → 200", async () => {
        const { data } = await lineLogin({ sub: "U-noemail", name: "No Email" })
        expect(claims(data.token).user_metadata?.email).toBeUndefined()

        const blocked = await settle(api.post("/store/customers", { email: "typed@example.com" }, storeHeaders(data.token)))
        expect(blocked.status).toBe(400)
        expect(blocked.data).toEqual(expect.objectContaining({ type: "invalid_data", code: "LINE_EMAIL_NOT_VERIFIED" }))
        expect(await customers().listCustomers({ email: "typed@example.com" })).toHaveLength(0)

        // fixture: อีเมลที่ยืนยันแล้ว (LINE-3c ตั้งผ่าน confirm-line-email) — guard อ่านจาก DB ไม่ใช่จาก JWT
        const [identity] = await auth().listProviderIdentities({ provider: "line", entity_id: "U-noemail" })
        await auth().updateProviderIdentities([
          { id: identity.id, user_metadata: { ...identity.user_metadata, email: "typed@example.com", email_source: "verified" } },
        ])

        const created = await settle(api.post("/store/customers", { email: "typed@example.com" }, storeHeaders(data.token)))
        expect(created.status).toBe(200)
        expect(created.data.customer.email).toBe("typed@example.com")
      })

      it("token emailpass ที่ยังไม่มี customer → 200 (เดิม)", async () => {
        const { data } = await settle(
          api.post("/auth/customer/emailpass/register", { email: "line2-plain@example.com", password: PASSWORD })
        )
        const res = await settle(api.post("/store/customers", { email: "line2-plain@example.com" }, storeHeaders(data.token)))
        expect(res.status).toBe(200)
      })
    })
  },
})
