import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import AffiliateModuleService from "../../src/modules/affiliate/service"

jest.setTimeout(120 * 1000)

// spec 13 AC-418 (KYC-2): key `AffiliatePayeeProfile` ใน MedusaService → Query entity `affiliate_payee_profile` ใช้ได้ในแอปจริง
// (runner ของ module ไม่ลงทะเบียน module custom กับ Query — ส่วน default/unique อยู่ src/modules/affiliate/__tests__/payee-profile.spec.ts)
// ข้อมูลปลอมทั้งหมด
medusaIntegrationTestRunner({
  testSuite: ({ getContainer }) => {
    it("query.graph entity affiliate_payee_profile คืนแถว (ค่าเริ่มต้น pending_review, address_manual false)", async () => {
      const container = getContainer()
      const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
      const affiliate = await service.createAffiliates({ email: "model@example.com", name: "model", code: "model" })
      const created = await service.createAffiliatePayeeProfiles({
        affiliate_id: affiliate.id,
        first_name: "ทดสอบ",
        last_name: "ระบบ",
        tax_id: "1101700230708",
        phone: "+66812345678",
        contact_email: "payee@example.com",
        address_line: "99/1",
        subdistrict: "พระบรมมหาราชวัง",
        district: "พระนคร",
        province: "กรุงเทพมหานคร",
        postal_code: "10200",
        bank_code: "TH_KKB",
        bank_account_number: "1234567890",
        bank_account_name: "ทดสอบ ระบบ",
        terms_version: "2026-12-20",
        terms_accepted_at: new Date(),
        submitted_at: new Date(),
      })

      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "affiliate_payee_profile",
        fields: ["id", "affiliate_id", "account_type", "verification_status", "address_manual"],
        filters: { affiliate_id: affiliate.id },
      })
      expect(data).toEqual([
        {
          id: created.id,
          affiliate_id: affiliate.id,
          account_type: "individual",
          verification_status: "pending_review",
          address_manual: false,
        },
      ])
    })

    // spec 13 KYC-10b (AC-448, review #930): relation ภายใน module `affiliate.payee_profile` (hasOne) ↔ `affiliate_payee_profile.affiliate` (belongsTo)
    // — Query ดึงข้ามกันได้ทั้งสองทาง, affiliate ที่ไม่มี profile = null, และ field เดิมของทั้งสอง entity (affiliate_id) ใช้ได้เหมือนเดิม
    it("AC-448 query.graph ข้าม relation affiliate ↔ payee_profile ทั้งสองทาง (ไม่มี profile → null)", async () => {
      const container = getContainer()
      const service: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
      const ann = await service.createAffiliates({ email: "ann@example.com", name: "ann", code: "ann" })
      const bob = await service.createAffiliates({ email: "bob@example.com", name: "bob", code: "bob" })
      const profile = await service.createAffiliatePayeeProfiles({
        affiliate_id: ann.id,
        first_name: "ทดสอบ",
        last_name: "ระบบ",
        tax_id: "1101700230708",
        phone: "+66812345678",
        contact_email: "payee@example.com",
        address_line: "99/1",
        subdistrict: "พระบรมมหาราชวัง",
        district: "พระนคร",
        province: "กรุงเทพมหานคร",
        postal_code: "10200",
        bank_code: "TH_KKB",
        bank_account_number: "1234567890",
        bank_account_name: "ทดสอบ ระบบ",
        terms_version: "2026-12-20",
        terms_accepted_at: new Date(),
        verification_status: "verified",
        submitted_at: new Date(),
      })

      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data: affiliates } = await query.graph({
        entity: "affiliate",
        fields: ["id", "code", "payee_profile.verification_status"],
        filters: { id: [ann.id, bob.id] },
      })
      const byCode = Object.fromEntries(affiliates.map((a: any) => [a.code, a]))
      expect(byCode.ann).toEqual({ id: ann.id, code: "ann", payee_profile: { verification_status: "verified" } })
      expect(byCode.bob).toEqual({ id: bob.id, code: "bob", payee_profile: null })

      const { data: profiles } = await query.graph({
        entity: "affiliate_payee_profile",
        fields: ["id", "affiliate_id", "affiliate.code"],
        filters: { affiliate_id: ann.id },
      })
      expect(profiles).toEqual([{ id: profile.id, affiliate_id: ann.id, affiliate: { id: ann.id, code: "ann" } }])
    })
  },
})
