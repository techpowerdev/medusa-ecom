import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { MathBN } from "@medusajs/framework/utils"
import { createAdminUser } from "../helpers/admin"
import { affiliateHeaders } from "../helpers/affiliate"
import { createVerifiedPayeeProfile } from "../helpers/affiliate-payee"
import { useXenditMock } from "../helpers/xendit"
import { setAffiliateSettings } from "../helpers/affiliate-settings"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import AffiliateModuleService from "../../src/modules/affiliate/service"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

// module xendit_payout ลงทะเบียนตาม XENDIT_SECRET_KEY (กฎ 19) — ทางขอถอนต้องเปิดเพื่อสร้างคำขอจริงผ่าน portal
useXenditMock()

type HttpResult = { status: number; data: any }

const DAY = 24 * 60 * 60 * 1000
const NOT_MANUAL_MESSAGE = "Only manual draft payouts can be marked paid or cancelled"
const XENDIT_STATUSES = ["requested", "processing", "paid", "failed", "rejected", "reversed"] as const

// spec 12 XP-5b (AC-381; กฎ 1, 2, 9): reject คำขอถอน + กัน mark paid/cancel ของ payout xendit
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let service: AffiliateModuleService
    let admin: Record<string, string>

    beforeEach(async () => {
      service = getContainer().resolve(AFFILIATE_MODULE)
      admin = (await createAdminUser(getContainer())).headers
      // XP-N22 (spec 12 กฎ 43a, AC-439): ไม่ตั้งอัตราหักภาษี = ปิดการถอน/สร้าง payout manual — ตั้ง "0" (ค่าที่คาดเดิมไม่เปลี่ยน)
      await setAffiliateSettings(api, admin, { withdrawal_wht_rate: "0" })
    })

    // ห้ามปล่อย error ของ axios หลุด (circular) — ห่อเหลือ status/body
    const call = (promise: Promise<any>): Promise<HttpResult> =>
      promise
        .catch((e) => {
          if (!e.response) {
            throw new Error(String(e?.message))
          }
          return e.response
        })
        .then((r) => ({ status: r.status as number, data: r.data }))

    /** Ann active: approved ฿300 + ฿250 = ฿550, ค่าธรรมเนียม 15 → ขอถอนผ่าน portal จริง → payout requested */
    const seedRequested = async () => {
      expect((await call(api.post("/admin/affiliate/settings", { withdrawal_fee: "15" }, { headers: admin }))).status).toBe(200)
      const ann = await service.createAffiliates({
        email: "ann@example.com",
        name: "ann",
        code: "ann",
        status: "active",
      })
      // spec 13 KYC-5b (AC-421; spec 12 กฎ 42): บัญชีรับเงินมาจาก profile ครบ + verified แทนข้อมูลรับเงินเดิมของ affiliate (ลบแล้ว — spec 13 กฎ 22)
      await createVerifiedPayeeProfile(getContainer(), api, ann.id)
      const entries = await service.createAffiliateCommissionEntries(
        [
          ["o1", 300],
          ["o2", 250],
        ].map(([order, amount]) => ({
          affiliate_id: ann.id,
          program_id: "affprog_xp5b",
          order_id: order as string,
          line_item_id: `${order}_line`,
          amount: amount as number,
          currency: "thb",
          status: "approved" as const,
        }))
      )
      const headers = affiliateHeaders(getContainer(), ann.id)
      const res = await call(
        api.post("/affiliate/me/withdrawals", { expected_amount: "550", expected_fee: "15", expected_wht_amount: "0" }, { headers })
      )
      expect(res.status).toBe(200)
      return { ann, entries, headers, payout: res.data.payout }
    }

    const seedPayout = async (method: "manual" | "xendit", status: string) => {
      const affiliate = await service.createAffiliates({
        email: `${method}-${status}@example.com`,
        name: method,
        code: `${method}${status}`,
        status: "active",
      })
      return service.createAffiliatePayouts({
        affiliate_id: affiliate.id,
        amount: 600,
        currency: "thb",
        period_from: new Date(Date.now() - 30 * DAY),
        period_to: new Date(Date.now() + DAY),
        method,
        status: status as "draft",
        ...(method === "xendit" ? { fee: 15, net_amount: 585 } : {}),
        // XP-N19 กฎ 43d: payout ที่ seed ตรงต้องมี snapshot ภาษี (draft manual ไม่มี snapshot → mark-paid 400) — อัตรา "0"
        wht_rate: 0,
        wht_amount: 0,
        entry_ids: [],
      })
    }

    const reject = (id: string, body: unknown = { reason: "บัญชีปิด" }, headers: Record<string, string> = admin) =>
      call(api.post(`/admin/affiliate/payouts/${id}/reject`, body, { headers }))

    describe("กฎ 1: payout xendit ทุกสถานะ mark paid/cancel ไม่ได้", () => {
      it.each(XENDIT_STATUSES)("mark-paid ของ xendit %s → 400 AFFILIATE_PAYOUT_NOT_MANUAL", async (status) => {
        const payout = await seedPayout("xendit", status)
        const res = await call(
          api.post(`/admin/affiliate/payouts/${payout.id}/mark-paid`, {}, { headers: admin })
        )
        expect(res.status).toBe(400)
        expect(res.data).toEqual(
          expect.objectContaining({ type: "not_allowed", code: "AFFILIATE_PAYOUT_NOT_MANUAL", message: NOT_MANUAL_MESSAGE })
        )
        expect((await service.retrieveAffiliatePayout(payout.id)).status).toBe(status)
      })

      it.each(XENDIT_STATUSES)("DELETE (cancel) ของ xendit %s → 400 AFFILIATE_PAYOUT_NOT_MANUAL", async (status) => {
        const payout = await seedPayout("xendit", status)
        const res = await call(api.delete(`/admin/affiliate/payouts/${payout.id}`, { headers: admin }))
        expect(res.status).toBe(400)
        expect(res.data).toEqual(
          expect.objectContaining({ type: "not_allowed", code: "AFFILIATE_PAYOUT_NOT_MANUAL", message: NOT_MANUAL_MESSAGE })
        )
        const [still] = await service.listAffiliatePayouts({ id: payout.id })
        expect(still?.status).toBe(status)
      })

      it("manual draft ยัง mark paid และ cancel ได้ (AC-7, AC-19)", async () => {
        const toPay = await seedPayout("manual", "draft")
        // spec 13 กฎ 25 (KYC-12a): ทาง manual ต้อง profile ครบ + verified
        await createVerifiedPayeeProfile(getContainer(), api, toPay.affiliate_id)
        const paid = await call(
          api.post(`/admin/affiliate/payouts/${toPay.id}/mark-paid`, { reference: "TRX-1" }, { headers: admin })
        )
        expect(paid.status).toBe(200)
        expect(paid.data.payout.status).toBe("paid")

        const toCancel = await service.createAffiliatePayouts({
          affiliate_id: toPay.affiliate_id,
          amount: 100,
          currency: "thb",
          period_from: new Date(Date.now() - DAY),
          period_to: new Date(),
          status: "draft",
          entry_ids: [],
        })
        const cancelled = await call(api.delete(`/admin/affiliate/payouts/${toCancel.id}`, { headers: admin }))
        expect(cancelled.status).toBe(200)
        expect(cancelled.data.deleted).toBe(true)
      })
    })

    describe("POST /admin/affiliate/payouts/:id/reject (กฎ 2, 9)", () => {
      it("AC-381: reject { reason: 'บัญชีปิด' } → rejected และ entry ถอนใหม่ได้ (withdrawable = ยอดเดิม)", async () => {
        const { headers, payout, entries } = await seedRequested()
        const before = await call(api.get("/affiliate/me/withdrawable", { headers }))
        expect(before.data.open_payout_id).toBe(payout.id)
        expect(MathBN.eq(before.data.amount, 0)).toBe(true)

        const res = await reject(payout.id)
        expect(res.status).toBe(200)
        expect(res.data.payout).toEqual(
          expect.objectContaining({ id: payout.id, status: "rejected", rejection_reason: "บัญชีปิด", method: "xendit" })
        )

        const after = await call(api.get("/affiliate/me/withdrawable", { headers }))
        expect(after.data.open_payout_id).toBeNull()
        expect(MathBN.eq(after.data.amount, 550)).toBe(true)
        // reject ไม่แตะ entry (คงสถานะ approved) — แค่ปลดการจองตามกฎ 2
        const stored = await service.listAffiliateCommissionEntries({ id: entries.map((e) => e.id) })
        expect(stored.map((e) => e.status)).toEqual(["approved", "approved"])

        // portal allow-list ไม่มี rejection_reason (spec 12 API routes)
        const mine = await call(api.get("/affiliate/me/payouts", { headers }))
        expect(mine.status).toBe(200)
        expect(mine.data.payouts[0].status).toBe("rejected")
        expect(mine.data.payouts[0]).not.toHaveProperty("rejection_reason")
        expect(JSON.stringify(mine.data)).not.toContain("บัญชีปิด")

        // ถอนใหม่ได้ทันทีด้วยยอดเดิม
        const again = await call(
          api.post("/affiliate/me/withdrawals", { expected_amount: "550", expected_fee: "15", expected_wht_amount: "0" }, { headers })
        )
        expect(again.status).toBe(200)
        expect(again.data.payout.status).toBe("requested")
      })

      it("ไม่ส่ง reason ได้ → rejection_reason = null; reason ถูก trim", async () => {
        const { payout } = await seedRequested()
        const res = await reject(payout.id, {})
        expect(res.status).toBe(200)
        expect(res.data.payout.status).toBe("rejected")
        expect(res.data.payout.rejection_reason).toBeNull()

        const other = await seedPayout("xendit", "requested")
        const trimmed = await reject(other.id, { reason: "  ปิดบัญชี  " })
        expect(trimmed.status).toBe(200)
        expect(trimmed.data.payout.rejection_reason).toBe("ปิดบัญชี")
      })

      it.each([
        ["xendit", "processing"],
        ["xendit", "paid"],
        ["xendit", "failed"],
        ["xendit", "rejected"],
        ["xendit", "reversed"],
        ["manual", "draft"],
        ["manual", "paid"],
      ] as const)("reject %s %s → 400 AFFILIATE_PAYOUT_NOT_REQUESTED โดยสถานะไม่เปลี่ยน", async (method, status) => {
        const payout = await seedPayout(method, status)
        const res = await reject(payout.id)
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_PAYOUT_NOT_REQUESTED")
        const stored = await service.retrieveAffiliatePayout(payout.id)
        expect(stored.status).toBe(status)
        expect(stored.rejection_reason).toBeNull()
      })

      it.each([
        ["reason 501 ตัว", { reason: "ก".repeat(501) }],
        ["reason ว่างหลัง trim", { reason: "   " }],
        ["field อื่น (.strict)", { reason: "x", status: "paid" }],
      ])("%s → 400 invalid_data", async (_label, body) => {
        const payout = await seedPayout("xendit", "requested")
        const res = await reject(payout.id, body)
        expect(res.status).toBe(400)
        expect(res.data.type).toBe("invalid_data")
        expect((await service.retrieveAffiliatePayout(payout.id)).status).toBe("requested")
      })

      it("reason 500 ตัวพอดี → ผ่าน", async () => {
        const payout = await seedPayout("xendit", "requested")
        const res = await reject(payout.id, { reason: "ก".repeat(500) })
        expect(res.status).toBe(200)
        expect(res.data.payout.rejection_reason).toHaveLength(500)
      })

      it("payout ไม่มีอยู่ → 404", async () => {
        expect((await reject("affpay_missing")).status).toBe(404)
      })

      it("ไม่มี token admin → 401 ทั้ง approve/reject; token affiliate ก็ไม่ได้", async () => {
        const payout = await seedPayout("xendit", "requested")
        expect((await reject(payout.id, { reason: "x" }, {})).status).toBe(401)
        expect((await call(api.post(`/admin/affiliate/payouts/${payout.id}/approve`, {}))).status).toBe(401)
        const asAffiliate = affiliateHeaders(getContainer(), payout.affiliate_id)
        expect((await reject(payout.id, { reason: "x" }, asAffiliate)).status).toBe(401)
        expect((await service.retrieveAffiliatePayout(payout.id)).status).toBe("requested")
      })
    })
  },
})
