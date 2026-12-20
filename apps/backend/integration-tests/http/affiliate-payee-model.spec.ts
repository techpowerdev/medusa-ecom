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
      const created = await service.createAffiliatePayeeProfiles({
        affiliate_id: "aff_model_1",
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
        filters: { affiliate_id: "aff_model_1" },
      })
      expect(data).toEqual([
        {
          id: created.id,
          affiliate_id: "aff_model_1",
          account_type: "individual",
          verification_status: "pending_review",
          address_manual: false,
        },
      ])
    })
  },
})
