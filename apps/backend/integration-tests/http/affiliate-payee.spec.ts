import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { AFFILIATE_TERMS_VERSION, PAYEE_MISSING_CODES } from "../../src/modules/affiliate/utils/payee-profile"
import { affiliateHeaders } from "../helpers/affiliate"
import { payeeBody, PAYEE_ADDRESS, PAYEE_TAX_ID } from "../helpers/affiliate-payee"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(120 * 1000)

type Result = { status: number; data: any }
type Status = "pending" | "active" | "suspended"

// spec 13 AC-419 (KYC-3, กฎ 2, 11–13, 16, 19, 20): GET/POST /affiliate/me/payee — ข้อมูลปลอมทั้งหมด
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    const service = () => getContainer().resolve<AffiliateModuleService>(AFFILIATE_MODULE)

    const createAffiliate = async (code: string, status: Status = "active") =>
      service().createAffiliates({ email: `${code}@example.com`, name: code, code, status })

    const headersOf = (id: string) => ({ headers: affiliateHeaders(getContainer(), id) })

    // error ของ axios ห่อเป็น object ธรรมดา (มี circular reference — CLAUDE.md)
    const call = (p: Promise<{ status: number; data: any }>): Promise<Result> =>
      p.then(
        (res) => ({ status: res.status, data: res.data }),
        (e) => ({ status: e.response?.status, data: e.response?.data })
      )
    const postPayee = (id: string, body: unknown) => call(api.post("/affiliate/me/payee", body, headersOf(id)))
    const getPayee = (id: string) => call(api.get("/affiliate/me/payee", headersOf(id)))
    const rowsOf = (id: string) => service().listAffiliatePayeeProfiles({ affiliate_id: id })

    it("ไม่มีแถว → GET คืน payee null, missing เต็ม, terms_current_version", async () => {
      const ann = await createAffiliate("ann")

      const res = await getPayee(ann.id)

      expect(res.status).toBe(200)
      expect(res.data).toEqual({
        payee: null,
        terms_current_version: AFFILIATE_TERMS_VERSION,
        missing: [...PAYEE_MISSING_CODES],
        ready_for_withdrawal: false,
      })
    })

    it("ไม่มีแถว: ขาดช่องใด/ไม่ยอมรับข้อตกลง → 400 ไม่มีแถว; ครบ → 200 มีแถว (กฎ 2)", async () => {
      const ann = await createAffiliate("ann")
      const { phone: _p, ...noPhone } = payeeBody()
      const { accept_terms_version: _a, terms_ip: _i, terms_user_agent: _u, ...noTerms } = payeeBody()

      const missingPhone = await postPayee(ann.id, noPhone)
      expect(missingPhone.status).toBe(400)
      expect(missingPhone.data.code).toBe("AFFILIATE_PAYEE_INVALID")
      const missingTerms = await postPayee(ann.id, noTerms)
      expect(missingTerms.status).toBe(400)
      expect(missingTerms.data.code).toBe("AFFILIATE_PAYEE_TERMS_REQUIRED")
      expect(await rowsOf(ann.id)).toHaveLength(0)

      const ok = await postPayee(ann.id, payeeBody())
      expect(ok.status).toBe(200)
      expect(ok.data.payee).toEqual(
        expect.objectContaining({ first_name: "ทดสอบ", tax_id_last4: PAYEE_TAX_ID.slice(-4), terms_version: AFFILIATE_TERMS_VERSION })
      )
      expect(ok.data.missing).toEqual(["id_card_document", "bank_book_document", "verification"])
      expect(await rowsOf(ann.id)).toHaveLength(1)

      // รูปเดียวกับ GET
      expect((await getPayee(ann.id)).data).toEqual(ok.data)
    })

    it("profile verified แก้ address_line → 200 และกลับเป็น pending_review (กฎ 20)", async () => {
      const ann = await createAffiliate("ann")
      await postPayee(ann.id, payeeBody())
      const [row] = await rowsOf(ann.id)
      await service().updateAffiliatePayeeProfiles({
        id: row.id,
        verification_status: "verified",
        verified_at: new Date(),
        verified_by: "user_admin",
      })

      const res = await postPayee(ann.id, { address: { ...PAYEE_ADDRESS, address_line: "100 อาคารใหม่" } })

      expect(res.status).toBe(200)
      expect(res.data.payee.address.address_line).toBe("100 อาคารใหม่")
      expect(res.data.payee.verification).toEqual({ status: "pending_review", rejection_reason: null })
      const [after] = await rowsOf(ann.id)
      expect(after).toEqual(expect.objectContaining({ verified_at: null, verified_by: null }))
      expect(new Date(after.submitted_at).getTime()).toBeGreaterThan(new Date(row.submitted_at).getTime())
    })

    // spec 13 AC-445 (KYC-N1, กฎ 27a): ที่อยู่กรอกเองตัดคำนำหน้าตอนบันทึก — อ่านกลับผ่าน route ของ portal
    it("ที่อยู่ manual เขตบางรัก/แขวงบางรัก/กทม. → GET คืน district บางรัก, province กรุงเทพมหานคร", async () => {
      const ann = await createAffiliate("ann")
      const address = { ...PAYEE_ADDRESS, subdistrict: "แขวงบางรัก", district: "เขตบางรัก", province: "กทม.", postal_code: "10500", manual: true }

      const saved = await postPayee(ann.id, payeeBody({ address }))
      expect(saved.status).toBe(200)

      const res = await getPayee(ann.id)
      expect(res.status).toBe(200)
      expect(res.data.payee.address).toEqual(
        expect.objectContaining({ subdistrict: "บางรัก", district: "บางรัก", province: "กรุงเทพมหานคร", manual: true })
      )
    })

    it("ที่อยู่ manual district เขต (เหลือว่างหลังตัด) → 400 AFFILIATE_PAYEE_ADDRESS_INVALID ไม่มีแถว", async () => {
      const ann = await createAffiliate("ann")
      const res = await postPayee(ann.id, payeeBody({ address: { ...PAYEE_ADDRESS, district: "เขต", manual: true } }))

      expect(res.status).toBe(400)
      expect(res.data.code).toBe("AFFILIATE_PAYEE_ADDRESS_INVALID")
      expect(await rowsOf(ann.id)).toHaveLength(0)
    })

    it("ส่ง phone: null → 400 ค่าเดิมไม่เปลี่ยน", async () => {
      const ann = await createAffiliate("ann")
      await postPayee(ann.id, payeeBody())

      const res = await postPayee(ann.id, { phone: null })

      expect(res.status).toBe(400)
      const [row] = await rowsOf(ann.id)
      expect(row.phone).toBe("+66812345678")
    })

    it("GET ไม่มี tax_id เต็ม/เลขบัญชีเต็ม/ip/UA/file id (กฎ 13)", async () => {
      const ann = await createAffiliate("ann")
      await postPayee(ann.id, payeeBody())

      const res = await getPayee(ann.id)
      expect(res.status).toBe(200)
      expect(res.data.payee).toEqual(expect.objectContaining({ tax_id_last4: PAYEE_TAX_ID.slice(-4) }))
      const text = JSON.stringify(res.data)

      expect(text).not.toContain(PAYEE_TAX_ID)
      expect(text).not.toContain("1234567890")
      expect(text).not.toContain("203.0.113.7")
      expect(text).not.toContain("TestAgent")
      expect(text).not.toMatch(/terms_ip|terms_user_agent|file_id/)
    })

    it("suspended: POST → 403, GET → 200; pending: POST → 200 (กฎ 12)", async () => {
      const sus = await createAffiliate("sus", "suspended")
      const pen = await createAffiliate("pen", "pending")

      expect((await postPayee(sus.id, payeeBody())).status).toBe(403)
      expect(await rowsOf(sus.id)).toHaveLength(0)
      expect((await getPayee(sus.id)).status).toBe(200)
      expect((await postPayee(pen.id, payeeBody())).status).toBe(200)
    })

    it.each(["requested", "processing"] as const)("มี payout xendit %s → POST 409 AFFILIATE_PAYEE_LOCKED ค่าไม่เปลี่ยน (กฎ 11)", async (status) => {
      const ann = await createAffiliate("ann")
      await postPayee(ann.id, payeeBody())
      await service().createAffiliatePayouts({
        affiliate_id: ann.id,
        currency: "thb",
        period_from: new Date(Date.now() - 86_400_000),
        period_to: new Date(),
        amount: 600,
        fee: 15,
        net_amount: 585,
        method: "xendit",
        status,
        entry_ids: [],
      })

      const res = await postPayee(ann.id, { first_name: "เปลี่ยน" })

      expect(res.status).toBe(409)
      expect(res.data).toEqual(expect.objectContaining({ type: "conflict", code: "AFFILIATE_PAYEE_LOCKED" }))
      const [row] = await rowsOf(ann.id)
      expect(row.first_name).toBe("ทดสอบ")
    })

    it("affiliate สองคนไม่เห็นข้อมูลกัน", async () => {
      const ann = await createAffiliate("ann")
      const bob = await createAffiliate("bob")
      await postPayee(ann.id, payeeBody())
      await postPayee(bob.id, payeeBody({ first_name: "บ็อบ" }))

      expect((await getPayee(ann.id)).data.payee.first_name).toBe("ทดสอบ")
      expect((await getPayee(bob.id)).data.payee.first_name).toBe("บ็อบ")
    })

    it("POST สองครั้งพร้อมกัน → แถวเดียว ค่าเท่ากับ request หนึ่งในสอง (lock — กฎ 11)", async () => {
      const ann = await createAffiliate("ann")

      const results = await Promise.all([
        postPayee(ann.id, payeeBody({ first_name: "หนึ่ง" })),
        postPayee(ann.id, payeeBody({ first_name: "สอง" })),
      ])

      expect(results.map((r) => r.status)).toEqual([200, 200])
      const rows = await rowsOf(ann.id)
      expect(rows).toHaveLength(1)
      expect(["หนึ่ง", "สอง"]).toContain(rows[0].first_name)
    })

    it("GET /affiliate/me: payee_complete = false เมื่อไม่มีแถว", async () => {
      const ann = await createAffiliate("ann")

      const res = await call(api.get("/affiliate/me", headersOf(ann.id)))

      expect(res.status).toBe(200)
      expect(res.data.affiliate.payee_complete).toBe(false)
    })

    it("GET /affiliate/me: payee_complete = true เมื่อ missing เหลือแค่ verification (กฎ 19)", async () => {
      const ann = await createAffiliate("ann")
      await postPayee(ann.id, payeeBody())
      const [row] = await rowsOf(ann.id)
      // เอกสารเป็นแถว DB ปลอม (route อัปโหลดอยู่ KYC-4b)
      await service().updateAffiliatePayeeProfiles({
        id: row.id,
        id_card_file_id: "private-fake-id-card",
        bank_book_file_id: "private-fake-bank-book",
      })

      const res = await call(api.get("/affiliate/me", headersOf(ann.id)))

      expect(res.data.affiliate.payee_complete).toBe(true)
    })
  },
})
