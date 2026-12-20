import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { payeeBody, PAYEE_ADDRESS } from "../helpers/affiliate-payee"

jest.setTimeout(120 * 1000)

const AFFILIATE = { email: "payee-reg@example.com", password: "payee-password" }
const bearer = (token: string) => ({ headers: { authorization: `Bearer ${token}` } })

type Result = { status: number; data: any }

// spec 13 AC-419 (KYC-3, กฎ 1–5, 16, 18): สมัครด้วย body ใหม่ + ช่วงเปลี่ยนผ่าน body เดิม — ข้อมูลปลอมทั้งหมด (ip ช่วงเอกสาร RFC 5737)
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    // error ของ axios ห่อเป็น object ธรรมดา (มี circular reference — CLAUDE.md)
    const post = (url: string, body: unknown, token?: string): Promise<Result> =>
      api.post(url, body, token ? bearer(token) : undefined).then(
        (res) => ({ status: res.status, data: res.data }),
        (e) => ({ status: e.response?.status, data: e.response?.data })
      )

    // request ที่คาดว่าสำเร็จ: ล้ม → Error ธรรมดา (status + body)
    const ok = (p: Promise<any>): Promise<any> =>
      p.catch((e) => {
        throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)
      })
    const getAs = (url: string, token: string) => ok(api.get(url, bearer(token)))

    const signUp = async () => {
      const { data } = await ok(api.post("/auth/affiliate/emailpass/register", AFFILIATE))
      return data.token as string
    }

    const login = async () => {
      const { data } = await ok(api.post("/auth/affiliate/emailpass", AFFILIATE))
      return data.token as string
    }

    const expectNothingWritten = async () => {
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const { data: affiliates } = await query.graph({ entity: "affiliate", fields: ["id"] })
      expect(affiliates).toHaveLength(0)
      const { data: profiles } = await query.graph({ entity: "affiliate_payee_profile", fields: ["id"] })
      expect(profiles).toHaveLength(0)
      const { data: identities } = await query.graph({
        entity: "auth_identity",
        fields: ["id", "app_metadata"],
        filters: { provider_identities: { entity_id: AFFILIATE.email } },
      })
      expect(identities).toHaveLength(1)
      expect([undefined, null]).toContain(identities[0].app_metadata?.affiliate_id)
    }

    it("body ใหม่ครบ → 200, name = ชื่อ นามสกุล, profile pending_review และ payee_complete = false", async () => {
      const token = await signUp()

      const res = await post("/affiliate/register", { code: "payee-ann", ...payeeBody() }, token)

      expect(res.status).toBe(200)
      expect(res.data.affiliate).toEqual(
        expect.objectContaining({ email: AFFILIATE.email, name: "ทดสอบ ระบบ", code: "payee-ann", status: "pending" })
      )

      const portal = await login()
      const { data: payee } = await getAs("/affiliate/me/payee", portal)
      expect(payee.payee).toEqual(
        expect.objectContaining({
          account_type: "individual",
          first_name: "ทดสอบ",
          last_name: "ระบบ",
          phone: "+66812345678",
          contact_email: "payee@example.com",
          address: { ...PAYEE_ADDRESS, manual: false },
          bank: expect.objectContaining({ bank_code: "TH_KKB", account_last4: "7890" }),
          verification: { status: "pending_review", rejection_reason: null },
        })
      )
      expect(payee.missing).toEqual(["id_card_document", "bank_book_document", "verification"])
      expect(payee.ready_for_withdrawal).toBe(false)

      const { data: me } = await getAs("/affiliate/me", portal)
      expect(me.affiliate.payee_complete).toBe(false)

      // ip/UA ถูกเก็บในแถว (portal ไม่คืน — กฎ 13)
      const { data: rows } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "affiliate_payee_profile", fields: ["affiliate_id", "terms_ip", "terms_user_agent", "terms_version"] })
      expect(rows).toEqual([
        expect.objectContaining({
          affiliate_id: res.data.affiliate.id,
          terms_ip: "203.0.113.7",
          terms_user_agent: "TestAgent/1.0",
        }),
      ])
    })

    const { phone: _p, ...noPhone } = payeeBody()
    const { tax_id: _t, ...noTaxId } = payeeBody()
    const { bank: _b, ...noBank } = payeeBody()
    const { accept_terms_version: _a, terms_ip: _i, terms_user_agent: _u, ...noTerms } = payeeBody()

    it.each([
      ["ขาด phone", { code: "payee-ann", ...noPhone }, "AFFILIATE_PAYEE_INVALID"],
      ["ขาด tax_id", { code: "payee-ann", ...noTaxId }, "AFFILIATE_PAYEE_INVALID"],
      ["ขาด bank", { code: "payee-ann", ...noBank }, "AFFILIATE_PAYEE_INVALID"],
      ["ไม่ยอมรับข้อตกลง", { code: "payee-ann", ...noTerms }, "AFFILIATE_PAYEE_TERMS_REQUIRED"],
      ["version ข้อตกลงเก่า", { code: "payee-ann", ...payeeBody({ accept_terms_version: "2000-01-01" }) }, "AFFILIATE_PAYEE_TERMS_REQUIRED"],
      ["รหัสสงวน", { code: "admin", ...payeeBody() }, "AFFILIATE_CODE_RESERVED"],
      ["contact_email ว่าง", { code: "payee-ann", ...payeeBody({ contact_email: "" }) }, "AFFILIATE_PAYEE_INVALID"],
      [
        "ที่อยู่ไม่ตรง dataset",
        { code: "payee-ann", ...payeeBody({ address: { ...PAYEE_ADDRESS, district: "บางรัก" } }) },
        "AFFILIATE_PAYEE_ADDRESS_INVALID",
      ],
      ["terms_ip = x", { code: "payee-ann", ...payeeBody({ terms_ip: "x" }) }, "AFFILIATE_PAYEE_INVALID"],
      ["account_type business", { code: "payee-ann", ...payeeBody({ account_type: "business" }) }, "AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED"],
    ])("%s → 400 ตาม code ของกฎ และไม่เขียนใดๆ", async (_label, body, code) => {
      const token = await signUp()

      const res = await post("/affiliate/register", body, token)

      expect(res.status).toBe(400)
      expect(res.data.code).toBe(code)
      // message ไม่มีค่าของผู้ใช้ (กฎ 13)
      expect(res.data.message).not.toContain("203.0.113.7")
      expect(res.data.message).not.toContain("บางรัก")
      await expectNothingWritten()
    })

    it("ที่อยู่ไม่ตรง dataset แต่ manual: true → 200 + address_manual = true (กฎ 24)", async () => {
      const token = await signUp()

      const res = await post(
        "/affiliate/register",
        { code: "payee-ann", ...payeeBody({ address: { ...PAYEE_ADDRESS, district: "บางรัก", manual: true } }) },
        token
      )

      expect(res.status).toBe(200)
      const [row] = await getContainer()
        .resolve<AffiliateModuleService>(AFFILIATE_MODULE)
        .listAffiliatePayeeProfiles({ affiliate_id: res.data.affiliate.id })
      expect(row).toEqual(expect.objectContaining({ district: "บางรัก", address_manual: true }))
    })

    it("body ผสม name + first_name → 400 และไม่เขียนใดๆ (กฎ 18a)", async () => {
      const token = await signUp()

      const res = await post("/affiliate/register", { name: "Ann", code: "payee-ann", first_name: "ทดสอบ" }, token)

      expect(res.status).toBe(400)
      expect(res.data.type).toBe("invalid_data")
      await expectNothingWritten()
    })

    it("body ใหม่ + name ครบทุกช่อง → 400 (ผสมสองรูปไม่ได้)", async () => {
      const token = await signUp()

      const res = await post("/affiliate/register", { name: "Ann", code: "payee-ann", ...payeeBody() }, token)

      expect(res.status).toBe(400)
      await expectNothingWritten()
    })

    it("body เดิม { name, code } → 200 ไม่มีแถว profile (กฎ 18a ช่วงเปลี่ยนผ่าน)", async () => {
      const token = await signUp()

      const res = await post("/affiliate/register", { name: "Ann", code: "payee-ann" }, token)

      expect(res.status).toBe(200)
      expect(res.data.affiliate.name).toBe("Ann")
      const { data: profiles } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "affiliate_payee_profile", fields: ["id"] })
      expect(profiles).toHaveLength(0)

      const { data: payee } = await getAs("/affiliate/me/payee", await login())
      expect(payee.payee).toBeNull()
    })
  },
})
