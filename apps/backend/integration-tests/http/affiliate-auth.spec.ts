import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createCustomerAccountWorkflow } from "@medusajs/medusa/core-flows"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { payeeBody } from "../helpers/affiliate-payee"

jest.setTimeout(60 * 1000)

const AFFILIATE = { email: "ann@example.com", password: "ann-password" }
const bearer = (token: string) => ({ headers: { authorization: `Bearer ${token}` } })

// AF-1 / AC-12: affiliate เป็น actor type แยกของ Auth module ไม่ใช่ customer
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    const registerAffiliate = async () => {
      const { data } = await api.post("/auth/affiliate/emailpass/register", AFFILIATE)
      return api.post("/affiliate/register", { name: "Ann", code: "ann" }, bearer(data.token))
    }

    const login = async (actor: string, body: Record<string, string>) => {
      const { data } = await api.post(`/auth/${actor}/emailpass`, body)
      return data.token as string
    }

    describe("affiliate register + login (AC-12)", () => {
      it("registers an affiliate as pending without creating a customer", async () => {
        const response = await registerAffiliate()

        expect(response.status).toEqual(200)
        expect(response.data.affiliate).toEqual(
          expect.objectContaining({
            id: expect.any(String),
            email: AFFILIATE.email,
            name: "Ann",
            code: "ann",
            status: "pending",
          })
        )
        expect(response.data.affiliate.payout_info).toBeUndefined()

        const authModule = getContainer().resolve(Modules.AUTH)
        const [identity] = await authModule.listAuthIdentities({
          app_metadata: { affiliate_id: response.data.affiliate.id },
        })
        expect(identity.app_metadata).not.toHaveProperty("customer_id")

        const customerModule = getContainer().resolve(Modules.CUSTOMER)
        expect(await customerModule.listCustomers({ email: AFFILIATE.email })).toHaveLength(0)
      })

      it("logs in at /auth/affiliate/emailpass and reads /affiliate/me", async () => {
        await registerAffiliate()
        const token = await login("affiliate", AFFILIATE)

        const response = await api.get("/affiliate/me", bearer(token))

        expect(response.status).toEqual(200)
        expect(response.data.affiliate).toEqual(
          expect.objectContaining({ email: AFFILIATE.email, code: "ann", status: "pending" })
        )
        expect(response.data.affiliate.payout_info).toBeUndefined()
      })

      // AF-13 / AC-39 (กฎ 34): has_payout_info เป็น boolean และยังไม่ส่ง payout_info (AC-16)
      it.each([
        [{ bank_name: "x" }, true],
        [null, false],
        [{}, false],
      ])("returns has_payout_info for payout_info %p as %p without payout_info (AC-39)", async (payoutInfo, expected) => {
        const { data } = await registerAffiliate()
        await getContainer()
          .resolve<AffiliateModuleService>(AFFILIATE_MODULE)
          .updateAffiliates({ id: data.affiliate.id, payout_info: payoutInfo })
        const token = await login("affiliate", AFFILIATE)

        const response = await api.get("/affiliate/me", bearer(token))

        expect(response.status).toEqual(200)
        expect(response.data.affiliate.has_payout_info).toBe(expected)
        expect(response.data.affiliate).not.toHaveProperty("payout_info")
      })

      it("rejects registering twice with the same auth identity", async () => {
        await registerAffiliate()
        const token = await login("affiliate", AFFILIATE)

        const error = await api
          .post("/affiliate/register", { name: "Ann again", code: "ann2" }, bearer(token))
          .catch((e) => e)

        expect(error.response.status).toEqual(400)
      })

      it("rejects a duplicate affiliate code", async () => {
        await registerAffiliate()
        const { data } = await api.post("/auth/affiliate/emailpass/register", {
          email: "bob@example.com",
          password: "bob-password",
        })

        const error = await api
          .post("/affiliate/register", { name: "Bob", code: "ann" }, bearer(data.token))
          .catch((e) => e)

        expect(error.response.status).toEqual(400)
      })

      // AF-21 / AC-53 (กฎ 45): คำสงวนสมัครไม่ได้ ข้อความคงที่ ไม่สร้าง affiliate; รหัสอื่นที่ขึ้นต้นเหมือนกันยังสมัครได้
      it("rejects a reserved affiliate code and accepts a similar non-reserved code (AC-53)", async () => {
        const { data } = await api.post("/auth/affiliate/emailpass/register", AFFILIATE)

        const error = await api
          .post("/affiliate/register", { name: "Ann", code: "admin" }, bearer(data.token))
          .catch((e) => e)

        expect(error.response.status).toEqual(400)
        expect(error.response.data.type).toEqual("invalid_data")
        // CORE-84 (spec 01 กฎข้อ 140, ADR-028): storefront ตัดสินจาก code
        expect(error.response.data.code).toEqual("AFFILIATE_CODE_RESERVED")
        expect(error.response.data.message).toContain("This referral code is reserved")
        const affiliates = getContainer().resolve<AffiliateModuleService>(AFFILIATE_MODULE)
        expect(await affiliates.listAffiliates({ code: "admin" })).toHaveLength(0)

        const response = await api.post("/affiliate/register", { name: "Ann", code: "admin1" }, bearer(data.token))

        expect(response.status).toEqual(200)
        expect(response.data.affiliate.code).toEqual("admin1")
      })

      // AF-M-03 / AC-15 (กฎ 13, แก้รอบ 28): email มาจาก auth identity เท่านั้น — body ที่ส่ง email → 400 และไม่สร้างแถว
      it("rejects an email field in the register body and creates no affiliate (AC-15)", async () => {
        const { data } = await api.post("/auth/affiliate/emailpass/register", AFFILIATE)

        const result = await api
          .post("/affiliate/register", { name: "Ann", code: "ann", email: "other@example.com" }, bearer(data.token))
          .then(
            (res) => new Error(`expected 400 but got ${res.status} ${JSON.stringify(res.data)}`),
            (e) => ({ status: e.response?.status, body: e.response?.data })
          )
        if (result instanceof Error) {
          throw result
        }

        expect(result.status).toEqual(400)
        expect(result.body.type).toEqual("invalid_data")
        expect(result.body.message).toContain("Unrecognized fields: 'email'")
        const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
        const { data: rows } = await query.graph({
          entity: "affiliate",
          fields: ["id"],
          filters: { email: [AFFILIATE.email, "other@example.com"] },
        })
        expect(rows).toHaveLength(0)

        // AF-23 / AC-55 (กฎ 47): identity ของ token ต้องไม่ถูกผูก affiliate แม้ route จะสร้างแถวด้วย email อื่น
        const { data: identities } = await query.graph({
          entity: "auth_identity",
          fields: ["id", "app_metadata", "provider_identities.entity_id"],
          filters: { provider_identities: { entity_id: AFFILIATE.email } },
        })
        expect(identities).toHaveLength(1)
        expect([undefined, null]).toContain(identities[0].app_metadata?.affiliate_id)
      })

      it("requires authentication to register an affiliate", async () => {
        const error = await api
          .post("/affiliate/register", { name: "Ann", code: "ann" })
          .catch((e) => e)

        expect(error.response.status).toEqual(401)
      })
    })

    // spec 13 AC-419 (KYC-3, กฎ 18a): AC-12/15/16/53 ของ spec 05 กับ body ใหม่ (ช่วงเปลี่ยนผ่าน — body เดิมอยู่ด้านบน)
    describe("register ด้วย body ใหม่ (KYC-3)", () => {
      // request ที่คาดว่าสำเร็จ: ล้ม → Error ธรรมดา (axios error มี circular reference)
      const ok = (p: Promise<any>): Promise<any> =>
        p.catch((e) => {
          throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)
        })

      const registerWithPayee = async (body: Record<string, unknown>) => {
        const { data } = await ok(api.post("/auth/affiliate/emailpass/register", AFFILIATE))
        return api.post("/affiliate/register", body, bearer(data.token)).then(
          (res) => ({ status: res.status, data: res.data }),
          (e) => ({ status: e.response?.status, data: e.response?.data })
        )
      }

      it("registers as pending without a customer and without payout_info (AC-12, AC-16)", async () => {
        const response = await registerWithPayee({ code: "ann", ...payeeBody() })

        expect(response.status).toEqual(200)
        expect(response.data.affiliate).toEqual(
          expect.objectContaining({ email: AFFILIATE.email, code: "ann", status: "pending", name: "ทดสอบ ระบบ" })
        )
        expect(response.data.affiliate.payout_info).toBeUndefined()
        const [identity] = await getContainer()
          .resolve(Modules.AUTH)
          .listAuthIdentities({ app_metadata: { affiliate_id: response.data.affiliate.id } })
        expect(identity.app_metadata).not.toHaveProperty("customer_id")
        expect(await getContainer().resolve(Modules.CUSTOMER).listCustomers({ email: AFFILIATE.email })).toHaveLength(0)

        const token = await login("affiliate", AFFILIATE)
        const me = await ok(api.get("/affiliate/me", bearer(token)))
        expect(me.data.affiliate.payout_info).toBeUndefined()
      })

      it("rejects an email field and binds nothing (AC-15)", async () => {
        const result = await registerWithPayee({ code: "ann", email: "other@example.com", ...payeeBody() })

        expect(result.status).toEqual(400)
        expect(result.data.type).toEqual("invalid_data")
        expect(result.data.message).toContain("Unrecognized fields: 'email'")
        const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
        const { data: rows } = await query.graph({ entity: "affiliate", fields: ["id"] })
        expect(rows).toHaveLength(0)
        const { data: identities } = await query.graph({
          entity: "auth_identity",
          fields: ["id", "app_metadata"],
          filters: { provider_identities: { entity_id: AFFILIATE.email } },
        })
        expect([undefined, null]).toContain(identities[0].app_metadata?.affiliate_id)
      })

      it("rejects a reserved code with AFFILIATE_CODE_RESERVED and accepts a similar code (AC-53)", async () => {
        const { data } = await ok(api.post("/auth/affiliate/emailpass/register", AFFILIATE))
        const error = await api
          .post("/affiliate/register", { code: "admin", ...payeeBody() }, bearer(data.token))
          .catch((e) => ({ status: e.response?.status, body: e.response?.data }))

        expect(error.status).toEqual(400)
        expect(error.body.code).toEqual("AFFILIATE_CODE_RESERVED")
        expect(error.body.message).toContain("This referral code is reserved")

        const response = await ok(api.post("/affiliate/register", { code: "admin1", ...payeeBody() }, bearer(data.token)))
        expect(response.status).toEqual(200)
        expect(response.data.affiliate.code).toEqual("admin1")
      })
    })

    describe("actor isolation (AC-12)", () => {
      it("returns 401 on /affiliate/me without a token", async () => {
        const error = await api.get("/affiliate/me").catch((e) => e)

        expect(error.response.status).toEqual(401)
      })

      it("returns 401 on /affiliate/me for a customer token", async () => {
        const container = getContainer()
        const customer = { email: "cust@example.com", password: "cust-password" }
        const { authIdentity } = await container
          .resolve(Modules.AUTH)
          .register("emailpass", { body: customer })
        await createCustomerAccountWorkflow(container).run({
          input: { authIdentityId: authIdentity!.id, customerData: { email: customer.email } },
        })
        const token = await login("customer", customer)

        const error = await api.get("/affiliate/me", bearer(token)).catch((e) => e)

        expect(error.response.status).toEqual(401)
      })

      it("does not let a customer token register as an affiliate", async () => {
        const container = getContainer()
        const customer = { email: "cust2@example.com", password: "cust-password" }
        const { authIdentity } = await container
          .resolve(Modules.AUTH)
          .register("emailpass", { body: customer })
        await createCustomerAccountWorkflow(container).run({
          input: { authIdentityId: authIdentity!.id, customerData: { email: customer.email } },
        })
        const token = await login("customer", customer)

        const error = await api
          .post("/affiliate/register", { name: "Cust", code: "cust" }, bearer(token))
          .catch((e) => e)

        expect(error.response.status).toEqual(401)
      })
    })
  },
})
