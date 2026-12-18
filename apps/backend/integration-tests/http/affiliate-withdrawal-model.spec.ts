import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, MathBN } from "@medusajs/framework/utils"
import { createAdminUser } from "../helpers/admin"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import AffiliateModuleService from "../../src/modules/affiliate/service"

jest.setTimeout(120 * 1000)

const DAY = 24 * 60 * 60 * 1000

type HttpResult = { status: number; data: any }

// spec 12 XP-3 (AC-376, กฎ 2, 3, 7): data model ของ payout แบบ xendit + payout ที่คืน entry + validator payout_info + admin mask
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let headers: Record<string, string>
    let service: AffiliateModuleService

    beforeEach(async () => {
      const container = getContainer()
      service = container.resolve(AFFILIATE_MODULE)
      headers = (await createAdminUser(container)).headers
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

    const createAffiliate = (code: string) =>
      service.createAffiliates({ email: `${code}@example.com`, name: code, code, status: "active" })

    const seedEntry = async (affiliateId: string, orderId: string, amount: number) => {
      const [entry] = await service.createAffiliateCommissionEntries([
        {
          affiliate_id: affiliateId,
          program_id: "affprog_1",
          order_id: orderId,
          line_item_id: `${orderId}_line`,
          amount,
          currency: "thb",
          status: "approved",
        },
      ])
      return entry
    }

    const payoutBase = (affiliateId: string) => ({
      affiliate_id: affiliateId,
      currency: "thb",
      period_from: new Date(Date.now() - 30 * DAY),
      period_to: new Date(Date.now() + DAY),
    })

    describe("listPayableCommissionEntries (กฎ 2)", () => {
      it.each(["failed", "rejected"] as const)("returns entries of a %s xendit payout", async (status) => {
        const ann = await createAffiliate("ann")
        const entry = await seedEntry(ann.id, "o1", 600)
        await service.createAffiliatePayouts({
          ...payoutBase(ann.id),
          amount: 600,
          fee: 15,
          net_amount: 585,
          method: "xendit",
          status,
          entry_ids: [entry.id],
        })

        const payable = await service.listPayableCommissionEntries({
          affiliate_id: ann.id,
          period_to: new Date(Date.now() + DAY),
        })
        expect(payable.map((e) => e.id)).toEqual([entry.id])
      })

      it.each([
        ["requested", "xendit"],
        ["processing", "xendit"],
        ["paid", "xendit"],
        ["reversed", "xendit"],
        ["draft", "manual"],
        ["paid", "manual"],
      ] as const)("keeps entries of a %s (%s) payout reserved", async (status, method) => {
        const ann = await createAffiliate("ann")
        const entry = await seedEntry(ann.id, "o1", 600)
        await service.createAffiliatePayouts({
          ...payoutBase(ann.id),
          amount: 600,
          method,
          status,
          entry_ids: [entry.id],
        })

        const payable = await service.listPayableCommissionEntries({
          affiliate_id: ann.id,
          period_to: new Date(Date.now() + DAY),
        })
        expect(payable).toEqual([])
      })

      it("lets a manual payout pick up entries released by a failed xendit payout", async () => {
        const ann = await createAffiliate("ann")
        const entry = await seedEntry(ann.id, "o1", 600)
        await service.createAffiliatePayouts({
          ...payoutBase(ann.id),
          amount: 600,
          method: "xendit",
          status: "failed",
          failure_code: "INVALID_DESTINATION",
          entry_ids: [entry.id],
        })

        const res = await call(
          api.post(
            "/admin/affiliate/payouts",
            {
              affiliate_id: ann.id,
              period_from: new Date(Date.now() - 30 * DAY).toISOString(),
              period_to: new Date(Date.now() + DAY).toISOString(),
            },
            { headers }
          )
        )
        expect(res.status).toEqual(200)
        expect(res.data.payout).toEqual(
          expect.objectContaining({ status: "draft", method: "manual", amount: 600, entry_ids: [entry.id] })
        )
      })
    })

    describe("affiliate_payout model (Data model)", () => {
      it("defaults new rows to method manual with no xendit fields", async () => {
        const ann = await createAffiliate("ann")
        const entry = await seedEntry(ann.id, "o1", 100)
        const payout = await service.createAffiliatePayouts({
          ...payoutBase(ann.id),
          amount: 100,
          entry_ids: [entry.id],
        })
        const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
        const {
          data: [row],
        } = await query.graph({
          entity: "affiliate_payout",
          fields: [
            "id",
            "status",
            "method",
            "fee",
            "net_amount",
            "destination",
            "xendit_payout_id",
            "xendit_status",
            "failure_code",
            "rejection_reason",
            "requested_at",
            "approved_at",
            "approved_by",
            "resend_stopped_at",
          ],
          filters: { id: payout.id },
        })
        expect(row).toEqual({
          id: payout.id,
          status: "draft",
          method: "manual",
          fee: null,
          net_amount: null,
          destination: null,
          xendit_payout_id: null,
          xendit_status: null,
          failure_code: null,
          rejection_reason: null,
          requested_at: null,
          approved_at: null,
          approved_by: null,
          resend_stopped_at: null,
        })
      })

      it("stores fee and net_amount exactly as big numbers", async () => {
        const ann = await createAffiliate("ann")
        const entry = await seedEntry(ann.id, "o1", 500.3)
        const payout = await service.createAffiliatePayouts({
          ...payoutBase(ann.id),
          amount: 500.3,
          fee: 15.1,
          net_amount: 485.2,
          method: "xendit",
          status: "requested",
          requested_at: new Date(),
          entry_ids: [entry.id],
        })
        const stored = await service.retrieveAffiliatePayout(payout.id)
        expect(MathBN.eq(stored.net_amount as any, "485.2")).toBe(true)
        expect(MathBN.eq(stored.fee as any, "15.1")).toBe(true)
      })

      it("rejects a second payout with the same xendit_payout_id", async () => {
        const ann = await createAffiliate("ann")
        const base = { ...payoutBase(ann.id), amount: 600, method: "xendit" as const, status: "processing" as const }
        await service.createAffiliatePayouts({ ...base, xendit_payout_id: "po-1", entry_ids: ["affcom_a"] })
        await expect(
          service.createAffiliatePayouts({ ...base, xendit_payout_id: "po-1", entry_ids: ["affcom_b"] })
        ).rejects.toThrow()
        // null ซ้ำได้ (ยังไม่ได้ id จาก Xendit — กฎ 11)
        await service.createAffiliatePayouts({ ...base, entry_ids: ["affcom_c"] })
        await service.createAffiliatePayouts({ ...base, entry_ids: ["affcom_d"] })
      })
    })

    describe("admin payouts API", () => {
      const destination = {
        account_type: "BANK_ACCOUNT",
        bank_code: "TH_KBANK",
        account_number: "1234567890",
        account_name: "Ann A.",
      }

      const seedXenditPayout = async () => {
        const ann = await createAffiliate("ann")
        const payout = await service.createAffiliatePayouts({
          ...payoutBase(ann.id),
          amount: 600,
          fee: 15,
          net_amount: 585,
          method: "xendit",
          status: "processing",
          destination,
          requested_at: new Date(),
          approved_at: new Date(),
          approved_by: "user_1",
          entry_ids: ["affcom_a"],
        })
        return payout
      }

      it("masks destination in list and detail responses (กฎ 17)", async () => {
        const payout = await seedXenditPayout()
        const masked = {
          account_type: "BANK_ACCOUNT",
          bank_code: "TH_KBANK",
          account_last4: "7890",
          account_name: "Ann A.",
        }

        const list = await call(api.get("/admin/affiliate/payouts", { headers }))
        expect(list.status).toEqual(200)
        expect(list.data.payouts[0]).toEqual(
          expect.objectContaining({
            id: payout.id,
            method: "xendit",
            status: "processing",
            fee: 15,
            net_amount: 585,
            destination: masked,
            approved_by: "user_1",
          })
        )
        expect(JSON.stringify(list.data)).not.toContain("1234567890")

        const detail = await call(api.get(`/admin/affiliate/payouts/${payout.id}`, { headers }))
        expect(detail.status).toEqual(200)
        expect(detail.data.payout.destination).toEqual(masked)
        expect(JSON.stringify(detail.data)).not.toContain("1234567890")

        // ขอ field เองก็ยังได้แบบ mask
        const explicit = await call(
          api.get(`/admin/affiliate/payouts/${payout.id}?fields=id,destination`, { headers })
        )
        expect(explicit.status).toEqual(200)
        expect(explicit.data.payout.destination).toEqual(masked)
      })

      it("filters by the new status and method values", async () => {
        const payout = await seedXenditPayout()
        const byStatus = await call(api.get("/admin/affiliate/payouts?status=processing", { headers }))
        expect(byStatus.status).toEqual(200)
        expect(byStatus.data.payouts.map((p: { id: string }) => p.id)).toEqual([payout.id])

        const manual = await call(api.get("/admin/affiliate/payouts?method=manual", { headers }))
        expect(manual.status).toEqual(200)
        expect(manual.data.payouts).toEqual([])

        const bad = await call(api.get("/admin/affiliate/payouts?method=wire", { headers }))
        expect(bad.status).toEqual(400)
      })
    })

    // กฎ 7 (Q-XP-5 = ก): validator payout_info รับ account_type + bank_code
    describe("POST /admin/affiliate/affiliates/:id payout_info (กฎ 7)", () => {
      const post = (id: string, body: unknown) =>
        call(api.post(`/admin/affiliate/affiliates/${id}`, body, { headers }))

      const bank = {
        bank_name: "กสิกรไทย",
        account_name: "Ann A.",
        account_number: "123-4-56789-0",
        bank_code: "TH_KBANK",
      }
      const promptpay = { bank_name: "PromptPay", account_name: "Ann A." }

      it.each([
        ["bank + bank_code ในรายการ", bank, { ...bank, account_number: "1234567890" }],
        [
          "BANK_ACCOUNT ระบุชัด",
          { ...bank, account_type: "BANK_ACCOUNT" },
          { ...bank, account_type: "BANK_ACCOUNT", account_number: "1234567890" },
        ],
        [
          "MOBILE_NO 0 + 9 หลัก (มีขีด)",
          { ...promptpay, account_type: "MOBILE_NO", account_number: "081-234-5678" },
          { ...promptpay, account_type: "MOBILE_NO", account_number: "0812345678" },
        ],
        [
          "NATIONAL_ID check digit ถูก",
          { ...promptpay, account_type: "NATIONAL_ID", account_number: "1-1017-00230-70-8" },
          { ...promptpay, account_type: "NATIONAL_ID", account_number: "1101700230708" },
        ],
        [
          "account_name 255 ตัว",
          { ...bank, account_name: "ก".repeat(255) },
          { ...bank, account_name: "ก".repeat(255), account_number: "1234567890" },
        ],
      ])("accepts %s (200)", async (_, payout_info, stored) => {
        const ann = await createAffiliate("ann")
        const res = await post(ann.id, { payout_info })
        expect(res.status).toEqual(200)
        expect(res.data.affiliate.payout_info).toEqual(stored)
      })

      it.each([
        ["bank_code นอกรายการ", { ...bank, bank_code: "TH_NOPE" }],
        ["MOBILE_NO 9 หลัก", { ...promptpay, account_type: "MOBILE_NO", account_number: "812345678" }],
        ["MOBILE_NO 10 หลักไม่ขึ้นต้น 0", { ...promptpay, account_type: "MOBILE_NO", account_number: "8123456789" }],
        ["NATIONAL_ID check digit ผิด", { ...promptpay, account_type: "NATIONAL_ID", account_number: "1234567890122" }],
        ["MOBILE_NO + bank_code", { ...promptpay, account_type: "MOBILE_NO", account_number: "0812345678", bank_code: "TH_KBANK" }],
        ["NATIONAL_ID + bank_code", { ...promptpay, account_type: "NATIONAL_ID", account_number: "1101700230708", bank_code: "TH_KBANK" }],
        ["account_type ไม่รู้จัก", { ...bank, account_type: "EWALLET" }],
        ["account_name 256 ตัว", { ...bank, account_name: "ก".repeat(256) }],
        ["bank_name หาย (AC-46 เดิม)", { account_name: "Ann", account_type: "MOBILE_NO", account_number: "0812345678" }],
      ])("rejects %s (400) and keeps the stored value", async (_, payout_info) => {
        const ann = await createAffiliate("ann")
        const before = { bank_name: "K", account_name: "A", account_number: "1234567890" }
        await service.updateAffiliates({ id: ann.id, payout_info: before })
        const res = await post(ann.id, { payout_info })
        expect(res.status).toEqual(400)
        expect(res.data.type).toEqual("invalid_data")
        // error ไม่สะท้อนเลขที่ส่งมา (กฎ 17)
        expect(JSON.stringify(res.data)).not.toContain((payout_info as { account_number?: string }).account_number ?? "1234567890")
        expect((await service.retrieveAffiliate(ann.id)).payout_info).toEqual(before)
      })
    })
  },
})
