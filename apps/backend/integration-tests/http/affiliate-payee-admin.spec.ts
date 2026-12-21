import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import winston from "winston"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { AFFILIATE_TERMS_VERSION, PAYEE_MISSING_CODES } from "../../src/modules/affiliate/utils/payee-profile"
import { createAdminUser } from "../helpers/admin"
import { affiliateHeaders } from "../helpers/affiliate"
import { PAYEE_ACCOUNT_NUMBER, PAYEE_TAX_ID, payeeBody } from "../helpers/affiliate-payee"

jest.setTimeout(120 * 1000)

type Result = { status: number; data: any }

// spec 13 AC-424 (KYC-7a, กฎ 13, 24): GET /admin/affiliate/affiliates/:id/payee — drawer "Payee profile" ของแอดมิน (อ่านอย่างเดียว)
// เลขบัญชีเต็มเฉพาะ route นี้ (ทาง manual), เลขผู้เสียภาษี 4 ตัวท้าย, มี terms ip/user agent + เวลาตรวจ; ข้อมูลปลอมทั้งหมด
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    const service = () => getContainer().resolve<AffiliateModuleService>(AFFILIATE_MODULE)
    const createAffiliate = (code: string) =>
      service().createAffiliates({ email: `${code}@example.com`, name: code, code, status: "active" })

    // error ของ axios ห่อเป็น object ธรรมดา (circular reference — CLAUDE.md)
    const call = (p: Promise<{ status: number; data: any }>): Promise<Result> =>
      p.then(
        (res) => ({ status: res.status, data: res.data }),
        (e) => ({ status: e.response?.status, data: e.response?.data })
      )
    const adminGet = async (id: string, headers?: Record<string, string>) =>
      call(api.get(`/admin/affiliate/affiliates/${id}/payee`, { headers }))
    const adminHeaders = async () => (await createAdminUser(getContainer())).headers

    // กฎ 13: route คืนเลขบัญชีเต็มได้ แต่ห้ามลง log — ดักทั้ง logger ของ container และ transport ของ winston (worker ของ CI — #811)
    const logged: string[] = []
    let spies: jest.SpyInstance[] = []
    beforeEach(() => {
      const logger = getContainer().resolve(ContainerRegistrationKeys.LOGGER)
      spies = (["info", "warn", "error", "debug", "log", "http"] as const)
        .filter((level) => typeof (logger as any)[level] === "function")
        .map((level) => {
          const original = (logger as any)[level].bind(logger)
          return jest.spyOn(logger as any, level).mockImplementation((...args: unknown[]) => {
            logged.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "))
            return original(...args)
          })
        })
      for (const Transport of [winston.transports.Console, winston.transports.Stream]) {
        const original = Transport.prototype.log!
        spies.push(
          jest.spyOn(Transport.prototype, "log").mockImplementation(function (this: unknown, info: any, next: () => void) {
            logged.push(String(info?.[Symbol.for("message")] ?? JSON.stringify(info)))
            return original.call(this, info, next)
          })
        )
      }
    })
    afterEach(() => {
      spies.splice(0).forEach((s) => s.mockRestore())
    })

    it("ไม่มีแถว profile → 200 { payee: null, missing เต็ม, updated_at: null }", async () => {
      const bob = await createAffiliate("bob")

      const res = await adminGet(bob.id, await adminHeaders())

      expect(res.status).toBe(200)
      expect(res.data).toEqual({ payee: null, missing: [...PAYEE_MISSING_CODES], updated_at: null })
    })

    // review #923 (session หลัก): affiliate id ที่ไม่มีจริง → 404 แบบ convention ของ repo (query.graph throwIfKeyNotFound); มีจริงแต่ไม่มี profile → 200 payee null (ข้างบน)
    it("affiliate id ที่ไม่มีจริง → 404 not_found", async () => {
      const res = await adminGet("aff_does_not_exist", await adminHeaders())

      expect(res.status).toBe(404)
      expect(res.data.type).toBe("not_found")
    })

    it("profile ครบ (ที่อยู่กรอกเอง) → เลขบัญชีเต็ม, tax_id เฉพาะ 4 ตัวท้าย, terms ip/UA, verification + เวลา, เอกสาร", async () => {
      const ann = await createAffiliate("ann")
      const saved = await call(
        api.post(
          "/affiliate/me/payee",
          payeeBody({ address: { ...payeeBody().address, manual: true } }),
          { headers: affiliateHeaders(getContainer(), ann.id) }
        )
      )
      expect(saved.status).toBe(200)
      const [row] = await service().listAffiliatePayeeProfiles({ affiliate_id: ann.id })
      await service().updateAffiliatePayeeProfiles({
        id: row.id,
        id_card_file_id: "private-0-kyc7a-fake.png",
        id_card_mime: "image/png",
        id_card_uploaded_at: new Date("2026-12-20T03:00:00.000Z"),
      })
      const [current] = await service().listAffiliatePayeeProfiles({ affiliate_id: ann.id })

      const res = await adminGet(ann.id, await adminHeaders())

      expect(res.status).toBe(200)
      expect(res.data.updated_at).toBe(new Date(current.updated_at).toISOString())
      expect(res.data.missing).toEqual(["bank_book_document", "verification"])
      expect(res.data.payee).toEqual({
        account_type: "individual",
        first_name: "ทดสอบ",
        last_name: "ระบบ",
        tax_id_last4: PAYEE_TAX_ID.slice(-4),
        phone: "+66812345678",
        contact_email: "payee@example.com",
        address: {
          address_line: "99/1 หมู่บ้านทดสอบ",
          subdistrict: "พระบรมมหาราชวัง",
          district: "พระนคร",
          province: "กรุงเทพมหานคร",
          postal_code: "10200",
          manual: true,
        },
        documents: {
          id_card: { mime: "image/png", uploaded_at: "2026-12-20T03:00:00.000Z" },
          bank_book: null,
        },
        bank: {
          bank_code: "TH_KKB",
          bank_label: expect.any(String),
          account_name: "ทดสอบ ระบบ",
          account_number: PAYEE_ACCOUNT_NUMBER,
        },
        terms_accepted_at: expect.any(String),
        terms_version: AFFILIATE_TERMS_VERSION,
        terms_ip: "203.0.113.7",
        terms_user_agent: "TestAgent/1.0",
        verification: {
          status: "pending_review",
          rejection_reason: null,
          verified_at: null,
          verified_by: null,
          submitted_at: expect.any(String),
        },
      })
      // กฎ 13: ไม่มี tax_id เต็ม / file id ใน response
      const text = JSON.stringify(res.data)
      expect(text).not.toContain(PAYEE_TAX_ID)
      expect(text).not.toContain("kyc7a-fake")
      expect(res.data.payee.bank).not.toHaveProperty("account_last4")
    })

    it("verified → verification มี verified_at/verified_by; ไม่มี token admin → 401; token affiliate → 401", async () => {
      const ann = await createAffiliate("ann")
      expect(
        (await call(api.post("/affiliate/me/payee", payeeBody(), { headers: affiliateHeaders(getContainer(), ann.id) }))).status
      ).toBe(200)
      const [row] = await service().listAffiliatePayeeProfiles({ affiliate_id: ann.id })
      const verifiedAt = new Date("2026-12-20T05:00:00.000Z")
      await service().updateAffiliatePayeeProfiles({
        id: row.id,
        verification_status: "verified",
        verified_at: verifiedAt,
        verified_by: "user_kyc7a",
      })

      const res = await adminGet(ann.id, await adminHeaders())

      expect(res.data.payee.verification).toEqual(
        expect.objectContaining({ status: "verified", verified_at: verifiedAt.toISOString(), verified_by: "user_kyc7a" })
      )
      expect((await adminGet(ann.id)).status).toBe(401)
      expect((await adminGet(ann.id, affiliateHeaders(getContainer(), ann.id))).status).toBe(401)
    })

    // spec 13 KYC-7b2 (AC-429) → KYC-10b (AC-448, review #930): ป้าย "Pending review" ในตาราง Affiliates — ตารางขอ relation
    // `payee_profile.verification_status` ผ่าน `fields` แบบ Medusa (ไม่มี profile = null) ไม่มี PII ของ profile; ไม่ขอ = ไม่มี relation
    it("AC-448 GET /admin/affiliate/affiliates?fields=+payee_profile.verification_status คืนสถานะต่อแถว (ไม่มี profile → null)", async () => {
      const ann = await createAffiliate("ann")
      const bob = await createAffiliate("bob")
      const cat = await createAffiliate("cat")
      for (const who of [ann, bob]) {
        expect(
          (await call(api.post("/affiliate/me/payee", payeeBody(), { headers: affiliateHeaders(getContainer(), who.id) }))).status
        ).toBe(200)
      }
      const [bobRow] = await service().listAffiliatePayeeProfiles({ affiliate_id: bob.id })
      await service().updateAffiliatePayeeProfiles({ id: bobRow.id, verification_status: "rejected", rejection_reason: "x" })

      const headers = await adminHeaders()
      const res = await call(
        api.get("/admin/affiliate/affiliates?limit=10&fields=%2Bpayee_profile.verification_status", { headers })
      )

      expect(res.status).toBe(200)
      const statusOf = Object.fromEntries(
        res.data.affiliates.map((a: any) => [a.id, a.payee_profile ? a.payee_profile.verification_status : a.payee_profile])
      )
      expect(statusOf).toEqual({ [ann.id]: "pending_review", [bob.id]: "rejected", [cat.id]: null })
      // ชุด field เริ่มต้นยังครบ (`+` = เพิ่มจากค่าเริ่มต้น) และไม่มี key ที่แนบแบบพิเศษเดิม
      expect(res.data.affiliates.find((a: any) => a.id === ann.id)).toEqual(
        expect.objectContaining({ id: ann.id, email: "ann@example.com", name: "ann", code: "ann", status: "active" })
      )
      expect(res.data.affiliates[0]).not.toHaveProperty("payee_verification_status")
      const text = JSON.stringify(res.data)
      expect(text).not.toContain(PAYEE_ACCOUNT_NUMBER)
      expect(text).not.toContain(PAYEE_TAX_ID)

      // ไม่ขอ relation = ไม่มี relation (ชุดเริ่มต้นเดิม)
      const plain = await call(api.get("/admin/affiliate/affiliates?limit=10", { headers }))
      expect(plain.data.affiliates.every((a: any) => !("payee_profile" in a) && !("payee_verification_status" in a))).toBe(true)

      // ผู้เรียกที่เลือก field เอง (AF-14 ชื่อ affiliate, ADM-17) ได้เฉพาะที่ขอ — shape เดิม
      const picked = await call(api.get(`/admin/affiliate/affiliates?id[]=${ann.id}&fields=id,name`, { headers }))
      expect(picked.data.affiliates).toEqual([{ id: ann.id, name: "ann" }])
    })

    it("log ทั้งชุดไม่มีเลขบัญชีเต็ม/เลขผู้เสียภาษี (กฎ 13)", () => {
      const text = logged.join("\n")
      expect(text).not.toContain(PAYEE_ACCOUNT_NUMBER)
      expect(text).not.toContain(PAYEE_TAX_ID)
    })
  },
})
