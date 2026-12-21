import path from "node:path"
import { moduleIntegrationTestRunner } from "@medusajs/test-utils"
import { AFFILIATE_MODULE } from ".."
import Affiliate from "../models/affiliate"
import AffiliateAttribution from "../models/affiliate-attribution"
import AffiliateProgram from "../models/affiliate-program"
import AffiliateSetting from "../models/affiliate-setting"
import CommissionEntry from "../models/commission-entry"
import AffiliatePayeeProfile from "../models/payee-profile"
import Payout from "../models/payout"
import AffiliateModuleService from "../service"

jest.setTimeout(60 * 1000)

// spec 13 AC-418 (KYC-2, ADR-051 D1): model AffiliatePayeeProfile — รัน migration จริงของ module (pathToMigrations)
// key ใน MedusaService ตรงชื่อ model → alias ของ Query `affiliate_payee_profile` (บทเรียน CLAUDE.md) — ข้อมูลปลอมทั้งหมด
moduleIntegrationTestRunner<AffiliateModuleService>({
  moduleName: AFFILIATE_MODULE,
  moduleModels: [
    Affiliate,
    AffiliateAttribution,
    AffiliateProgram,
    AffiliateSetting,
    CommissionEntry,
    Payout,
    AffiliatePayeeProfile,
  ],
  resolve: "./src/modules/affiliate",
  pathToMigrations: path.join(__dirname, "../migrations"),
  testSuite: ({ service }) => {
    const profile = (affiliateId: string) => ({
      affiliate_id: affiliateId,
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

    // KYC-10b (AC-448): affiliate_id เป็น foreign key ของ relation belongsTo → ต้องมีแถว affiliate จริง
    const createAffiliate = (code: string) =>
      service.createAffiliates({ email: `${code}@example.com`, name: code, code })

    it("สร้างแถวได้พร้อมค่าเริ่มต้น และ alias ของ Query = affiliate_payee_profile", async () => {
      const ann = await createAffiliate("ann")
      const created = await service.createAffiliatePayeeProfiles(profile(ann.id))
      expect(created).toEqual(
        expect.objectContaining({
          affiliate_id: ann.id,
          account_type: "individual",
          verification_status: "pending_review",
          address_manual: false,
          id_card_file_id: null,
          bank_book_file_id: null,
          terms_ip: null,
          terms_user_agent: null,
          verified_at: null,
          verified_by: null,
          rejection_reason: null,
        })
      )
      expect(created.id).toMatch(/^affpayee_/)
      // runner ของ module ไม่ลงทะเบียน module custom กับ Query (ไม่มี ModulesDefinition) — query.graph จริงอยู่ที่
      // integration-tests/http/affiliate-payee-model.spec.ts; ตรงนี้ยืนยันชื่อ alias ที่ Query ใช้
      const joiner = (service as unknown as { __joinerConfig(): { alias: { name: string[] }[] } }).__joinerConfig()
      const aliases = joiner.alias.map((a) => a.name[0])
      expect(aliases).toContain("affiliate_payee_profile")
    })

    it("แถวที่สองของ affiliate_id เดิม → error unique", async () => {
      const ann = await createAffiliate("ann")
      await service.createAffiliatePayeeProfiles(profile(ann.id))
      await expect(service.createAffiliatePayeeProfiles(profile(ann.id))).rejects.toThrow(/already exists|unique/i)
      expect(await service.listAffiliatePayeeProfiles({ affiliate_id: ann.id })).toHaveLength(1)
    })

    it("AC-448 affiliate_id ที่ไม่มีแถว affiliate → ถูกปฏิเสธ (foreign key ของ relation)", async () => {
      await expect(service.createAffiliatePayeeProfiles(profile("aff_missing"))).rejects.toThrow()
      expect(await service.listAffiliatePayeeProfiles({ affiliate_id: "aff_missing" })).toHaveLength(0)
    })
  },
})
