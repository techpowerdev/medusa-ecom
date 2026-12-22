import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { createAdminUser } from "../helpers/admin"
import { affiliateHeaders } from "../helpers/affiliate"
import { createVerifiedPayeeProfile } from "../helpers/affiliate-payee"
import { setAffiliateSettings } from "../helpers/affiliate-settings"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

type Result = { status: number; data: any }

const DAY = 24 * 60 * 60 * 1000
const PAYOUTS = "/admin/affiliate/payouts"

// spec 13 AC-436 (KYC-12a, กฎ 25): ทาง manual ต้อง verified — สร้าง draft และ mark paid ตรวจ getPayeeMissing (ต้องว่าง)
// ไม่งั้น 400 AFFILIATE_PAYOUT_INFO_REQUIRED โดยไม่เขียนใดๆ; ไม่มี override; cancel ไม่ตรวจ profile — ข้อมูลปลอมทั้งหมด
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    const service = () => getContainer().resolve<AffiliateModuleService>(AFFILIATE_MODULE)
    let admin: Record<string, string>

    beforeEach(async () => {
      admin = (await createAdminUser(getContainer())).headers
      // XP-N22 (spec 12 กฎ 43a, AC-439): ไม่ตั้งอัตราหักภาษี = ปิดการถอน/สร้าง payout manual — ตั้ง "0" (ค่าที่คาดเดิมไม่เปลี่ยน)
      await setAffiliateSettings(api, admin, { withdrawal_wht_rate: "0" })
    })

    // ห้ามปล่อย error ของ axios หลุด (circular) — ห่อเหลือ status/body
    const call = (promise: Promise<any>): Promise<Result> =>
      promise
        .catch((e) => {
          if (!e.response) {
            throw new Error(String(e?.message))
          }
          return e.response
        })
        .then((r) => ({ status: r.status as number, data: r.data }))

    /** affiliate active + entry approved ฿100 (ก่อน period_to) */
    const seedAffiliate = async (code: string) => {
      const affiliate = await service().createAffiliates({ email: `${code}@example.com`, name: code, code, status: "active" })
      // created_at ไม่อยู่ใน type ของ create แต่ module เก็บให้ (แบบ affiliate-admin-dates.spec.ts)
      const data = {
        affiliate_id: affiliate.id,
        program_id: "affprog_kyc12a",
        order_id: `o_${code}`,
        line_item_id: `li_${code}`,
        amount: 100,
        currency: "thb",
        status: "approved" as const,
        created_at: new Date(Date.now() - 2 * DAY),
      }
      const [entry] = await service().createAffiliateCommissionEntries([data])
      return { affiliate, entry }
    }

    const createPayout = (affiliateId: string, extra: Record<string, unknown> = {}) =>
      call(
        api.post(
          PAYOUTS,
          {
            affiliate_id: affiliateId,
            period_from: new Date(Date.now() - 30 * DAY).toISOString(),
            period_to: new Date(Date.now() + DAY).toISOString(),
            ...extra,
          },
          { headers: admin }
        )
      )
    const markPaid = (id: string, body: Record<string, unknown> = {}) =>
      call(api.post(`${PAYOUTS}/${id}/mark-paid`, body, { headers: admin }))
    const verify = async (affiliateId: string) => {
      const url = `/admin/affiliate/affiliates/${affiliateId}/payee`
      const current = await call(api.get(url, { headers: admin }))
      const res = await call(api.post(`${url}/verify`, { expected_updated_at: current.data.updated_at }, { headers: admin }))
      expect(res.status).toBe(200)
    }
    const expectInfoRequired = (res: Result, missing: string) => {
      expect(res.status).toBe(400)
      expect(res.data).toEqual(expect.objectContaining({ type: "invalid_data", code: "AFFILIATE_PAYOUT_INFO_REQUIRED" }))
      // message บอกรหัสใน missing — ไม่มีค่าของผู้ใช้
      expect(res.data.message).toContain(missing)
      expect(res.data.message).not.toMatch(/ทดสอบ|payee@example\.com|1234567890|\+668/)
    }

    describe("POST /admin/affiliate/payouts (กฎ 25a)", () => {
      it.each([
        ["ไม่มี profile", undefined, "verification"],
        ["profile ครบแต่ pending_review", { verification_status: "pending_review" }, "verification"],
        ["profile ครบแต่ rejected", { verification_status: "rejected", rejection_reason: "ภาพไม่ชัด" }, "verification"],
      ])("%s → 400 AFFILIATE_PAYOUT_INFO_REQUIRED และไม่มีแถว payout ใหม่", async (_label, overrides, missing) => {
        const { affiliate } = await seedAffiliate("ann")
        if (overrides) {
          await createVerifiedPayeeProfile(getContainer(), api, affiliate.id, overrides)
        }

        expectInfoRequired(await createPayout(affiliate.id), missing)
        expect(await service().listAffiliatePayouts({ affiliate_id: affiliate.id })).toHaveLength(0)
      })

      it("ไม่มี profile → message มีทุกรหัสของ missing (ลำดับคงที่)", async () => {
        const { affiliate } = await seedAffiliate("bob")
        const res = await createPayout(affiliate.id)
        expectInfoRequired(res, "account_type")
        expect(res.data.message).toContain("bank_book_document")
      })

      it("verified แล้ว → 200 draft", async () => {
        const { affiliate } = await seedAffiliate("cat")
        await createVerifiedPayeeProfile(getContainer(), api, affiliate.id)

        const res = await createPayout(affiliate.id)
        expect(res.status).toBe(200)
        expect(res.data.payout).toEqual(expect.objectContaining({ status: "draft", method: "manual", amount: 100 }))
      })

      it("body มี key นอก validator (force: true) → 400 invalid_data (ไม่มี override — regression guard)", async () => {
        const { affiliate } = await seedAffiliate("dan")
        const res = await createPayout(affiliate.id, { force: true })
        expect(res.status).toBe(400)
        expect(res.data.type).toBe("invalid_data")
        expect(await service().listAffiliatePayouts({ affiliate_id: affiliate.id })).toHaveLength(0)
      })
    })

    describe("POST /admin/affiliate/payouts/:id/mark-paid (กฎ 25b, 25d, 25e, 25f)", () => {
      /** verified → draft → affiliate แก้ phone (→ pending_review) */
      const seedDraftThenEdit = async (code: string) => {
        const { affiliate, entry } = await seedAffiliate(code)
        await createVerifiedPayeeProfile(getContainer(), api, affiliate.id)
        const created = await createPayout(affiliate.id)
        expect(created.status).toBe(200)
        const edited = await call(
          api.post("/affiliate/me/payee", { phone: "0899999999" }, { headers: affiliateHeaders(getContainer(), affiliate.id) })
        )
        expect(edited.status).toBe(200)
        return { affiliate, entry, payout: created.data.payout }
      }

      it("affiliate แก้ phone หลังมี draft → mark-paid 400 code เดิม, payout คง draft, entry คง approved; verify ใหม่ → 200", async () => {
        const { affiliate, entry, payout } = await seedDraftThenEdit("eve")

        expectInfoRequired(await markPaid(payout.id, { reference: "TRX-1" }), "verification")
        const still = await service().retrieveAffiliatePayout(payout.id)
        expect(still).toEqual(expect.objectContaining({ status: "draft", paid_at: null, reference: null }))
        expect((await service().retrieveAffiliateCommissionEntry(entry.id)).status).toBe("approved")

        await verify(affiliate.id)
        const paid = await markPaid(payout.id, { reference: "TRX-1" })
        expect(paid.status).toBe(200)
        expect(paid.data.payout.status).toBe("paid")
        expect((await service().retrieveAffiliateCommissionEntry(entry.id)).status).toBe("paid")
      })

      it("body มี key นอก validator (force: true) → 400 invalid_data และ payout คง draft (regression guard)", async () => {
        const { payout } = await seedDraftThenEdit("fay")
        const res = await markPaid(payout.id, { force: true })
        expect(res.status).toBe(400)
        expect(res.data.type).toBe("invalid_data")
        expect((await service().retrieveAffiliatePayout(payout.id)).status).toBe("draft")
      })

      it("cancel draft ตอน pending_review → 200 (cancel ไม่ตรวจ profile)", async () => {
        const { payout } = await seedDraftThenEdit("gus")
        const res = await call(api.delete(`${PAYOUTS}/${payout.id}`, { headers: admin }))
        expect(res.status).toBe(200)
        expect(res.data.deleted).toBe(true)
      })
    })
  },
})
