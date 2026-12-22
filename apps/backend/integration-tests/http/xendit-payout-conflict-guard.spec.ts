import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, MathBN, Modules } from "@medusajs/framework/utils"
import { createAdminUser } from "../helpers/admin"
import { affiliateHeaders } from "../helpers/affiliate"
import { createVerifiedPayeeProfile } from "../helpers/affiliate-payee"
import { useXenditMock } from "../helpers/xendit"
import { setAffiliateSettings } from "../helpers/affiliate-settings"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import AffiliateModuleService from "../../src/modules/affiliate/service"
import { reconcileXenditPayouts } from "../../src/jobs/xendit-payout-reconcile"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

process.env.XENDIT_HTTP_TIMEOUT_MS = "1500"
const getMock = useXenditMock()

type HttpResult = { status: number; data: any }

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const OPS_EMAIL = "ops-xpn5@example.com"
// ข้อมูลรับเงินปลอม — ใช้ตรวจว่าไม่หลุดออก response/alert (กฎ 17)
const ACCOUNT_NUMBER = "1234567890"
const ACCOUNT_NAME = "Somchai Xpnfiveholder"

const expectNoPii = (value: unknown) => {
  const json = typeof value === "string" ? value : JSON.stringify(value)
  expect(json).not.toContain(ACCOUNT_NUMBER)
  expect(json).not.toContain(ACCOUNT_NAME)
}

// spec 12 XP-N5 (AC-394; กฎ 11, 16b, 16c, 24; ADR-050): payout ที่ create เคยได้ HTTP 409 (ทุก error_code) โค้ดไม่ปิดเป็น failed เอง
// และหยุดส่ง create ซ้ำทันที — ควบคุมเวลาด้วย `now` ที่ส่งให้ job แบบ AC-384
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let service: AffiliateModuleService
    let admin: Record<string, string>
    const savedOpsEmail = process.env.OPS_ALERT_EMAIL

    beforeAll(() => {
      process.env.OPS_ALERT_EMAIL = OPS_EMAIL
    })
    afterAll(() => {
      if (savedOpsEmail === undefined) delete process.env.OPS_ALERT_EMAIL
      else process.env.OPS_ALERT_EMAIL = savedOpsEmail
    })

    beforeEach(async () => {
      service = getContainer().resolve(AFFILIATE_MODULE)
      admin = (await createAdminUser(getContainer())).headers
      await getMock().configure({ webhook_url: null, balance: null })
      // XP-N22 (spec 12 กฎ 43a, AC-439): ไม่ตั้งอัตราหักภาษี = ปิดการถอน/สร้าง payout manual — ตั้ง "0" (ค่าที่คาดเดิมไม่เปลี่ยน)
      await setAffiliateSettings(api, admin, { withdrawal_wht_rate: "0" })
    })

    const call = (promise: Promise<any>): Promise<HttpResult> =>
      promise
        .catch((e) => {
          if (!e.response) {
            throw new Error(String(e?.message))
          }
          return e.response
        })
        .then((r) => ({ status: r.status as number, data: r.data }))

    const job = (deltaMs: number) => reconcileXenditPayouts(getContainer(), new Date(Date.now() + deltaMs))

    /** affiliate active + entry ฿300 + ฿250 + reversed −฿20 + ค่าธรรมเนียม 15 → ขอถอน ฿530 สุทธิ ฿515 */
    const seedRequested = async (code: string) => {
      expect((await call(api.post("/admin/affiliate/settings", { withdrawal_fee: "15" }, { headers: admin }))).status).toBe(200)
      const affiliate = await service.createAffiliates({
        email: `${code}@example.com`,
        name: code,
        code,
        status: "active",
      })
      // spec 13 KYC-5b (AC-421; spec 12 กฎ 42): บัญชีรับเงินมาจาก profile ครบ + verified แทนข้อมูลรับเงินเดิมของ affiliate (ลบแล้ว — spec 13 กฎ 22) — เลข/ชื่อบัญชีเดิมเพื่อให้ expectNoPii ยังตรวจค่าจริง
      await createVerifiedPayeeProfile(getContainer(), api, affiliate.id, {
        bank_account_number: ACCOUNT_NUMBER,
        bank_account_name: ACCOUNT_NAME,
      })
      const rows: [string, number, "approved" | "reversed"][] = [
        ["o1", 300, "approved"],
        ["o2", 250, "approved"],
        ["o1", -20, "reversed"],
      ]
      await service.createAffiliateCommissionEntries(
        rows.map(([order, amount, status]) => ({
          affiliate_id: affiliate.id,
          program_id: "affprog_xpn5",
          order_id: `${code}_${order}`,
          line_item_id: `${code}_${order}_line`,
          amount,
          currency: "thb",
          status,
        }))
      )
      const headers = affiliateHeaders(getContainer(), affiliate.id)
      const res = await call(api.post("/affiliate/me/withdrawals", { expected_amount: "530", expected_fee: "15", expected_wht_amount: "0" }, { headers }))
      expect(res.status).toBe(200)
      return { affiliate, headers, payoutId: res.data.payout.id as string }
    }

    const approve = async (payoutId: string) => {
      const res = await call(api.post(`/admin/affiliate/payouts/${payoutId}/approve`, {}, { headers: admin }))
      expect(res.status).toBe(200)
      return res
    }

    /** approve แล้ว mock บันทึก payout ของ key นี้แล้วตอบ 409 (กฎ 24a) */
    const seedConflict = async (code: string, error_code = "DUPLICATE_ERROR") => {
      const seeded = await seedRequested(code)
      await getMock().failNext({ when: "after", status: 409, error_code })
      const res = await approve(seeded.payoutId)
      return { ...seeded, approved: res }
    }

    /** approve ได้ 503 (ไม่มี 409) — Xendit บันทึกแล้วแต่เราไม่รู้ผล */
    const seedUnconfirmed = async (code: string) => {
      const seeded = await seedRequested(code)
      await getMock().failNext({ when: "after", status: 503 })
      await approve(seeded.payoutId)
      expect(await payoutRow(seeded.payoutId)).toEqual(
        expect.objectContaining({ status: "processing", xendit_payout_id: null, xendit_conflict_at: null, resend_stopped_at: null })
      )
      return seeded
    }

    const payoutRow = async (id: string) => {
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const {
        data: [row],
      } = await query.graph({
        entity: "affiliate_payout",
        fields: ["id", "status", "xendit_payout_id", "xendit_status", "failure_code", "resend_stopped_at", "xendit_conflict_at", "approved_at"],
        filters: { id },
      })
      return row as Record<string, any>
    }

    const adminPayout = async (id: string) => {
      const res = await call(api.get(`/admin/affiliate/payouts/${id}`, { headers: admin }))
      expect(res.status).toBe(200)
      return res.data.payout as Record<string, any>
    }

    const createsOf = async (payoutId: string) => (await getMock().stats()).creates[payoutId] ?? 0

    const conflictAlerts = async (payoutId: string) =>
      (
        (await getContainer()
          .resolve(Modules.NOTIFICATION)
          .listNotifications({ to: OPS_EMAIL }, { select: ["id", "data", "idempotency_key"] as any })) as unknown as {
          data: Record<string, unknown>
          idempotency_key: string
        }[]
      ).filter((a) => a.idempotency_key === `xendit-payout:${payoutId}:duplicate_risk:conflict_409`)

    /** XP-N9 AC-403 (3): ทุก notification (ไม่กรองผู้รับ) ที่ key ขึ้นต้น `xendit-payout:<id>:unconfirmed` (รวม `:window`/`:stopped` ฯลฯ) */
    const unconfirmedAlerts = async (payoutId: string) =>
      (
        (await getContainer()
          .resolve(Modules.NOTIFICATION)
          .listNotifications({}, { select: ["id", "idempotency_key"] as any })) as unknown as { idempotency_key: string | null }[]
      ).filter((a) => a.idempotency_key?.startsWith(`xendit-payout:${payoutId}:unconfirmed`))

    const withdrawable = async (headers: Record<string, string>) => (await call(api.get("/affiliate/me/withdrawable", { headers }))).data

    const resolve = (payoutId: string, body: unknown) =>
      call(api.post(`/admin/affiliate/payouts/${payoutId}/resolve`, body, { headers: admin }))

    /** runbook Q-XP-8 (production.md): ล้าง xendit_conflict_at ทีละแถวด้วย WHERE รัด — คืนจำนวนแถวที่แก้ */
    const clearConflictByRunbook = async (payoutId: string) => {
      const pg = getContainer().resolve(ContainerRegistrationKeys.PG_CONNECTION)
      const result = await pg.raw(
        `UPDATE affiliate_payout SET xendit_conflict_at = NULL
         WHERE id = ? AND method = 'xendit' AND status = 'processing' AND xendit_payout_id IS NULL
           AND xendit_conflict_at IS NOT NULL AND resend_stopped_at IS NOT NULL`,
        [payoutId]
      )
      return result.rowCount as number
    }

    afterEach(async () => {
      const all = await getContainer()
        .resolve(Modules.NOTIFICATION)
        .listNotifications({}, { select: ["id", "to", "data", "idempotency_key"] as any })
      expectNoPii(all)
    })

    describe("409 ตอน approve (กฎ 24a)", () => {
      it.each([["DUPLICATE_ERROR"], ["IDEMPOTENCY_KEY_CONFLICT"]])(
        "AC-394 (1)/(1b): approve ได้ 409 %s → 200 processing ไม่มี id, admin เห็น xendit_conflict_at + resend_stopped_at, alert conflict_409 1 รายการ",
        async (error_code) => {
          const { affiliate, payoutId, approved } = await seedConflict("ann", error_code)

          expect(approved.data.payout).toEqual(expect.objectContaining({ id: payoutId, status: "processing", xendit_payout_id: null }))
          const payout = await adminPayout(payoutId)
          expect(payout).toEqual(expect.objectContaining({ status: "processing", xendit_payout_id: null, failure_code: null }))
          expect(payout.xendit_conflict_at).toBeTruthy()
          expect(payout.resend_stopped_at).toBeTruthy()
          expect(JSON.stringify(payout)).not.toContain(ACCOUNT_NUMBER)

          const alerts = await conflictAlerts(payoutId)
          expect(alerts).toHaveLength(1)
          expect(alerts[0].data).toEqual(
            expect.objectContaining({ payout_id: payoutId, affiliate_id: affiliate.id, reason: "duplicate_risk", error_code })
          )
          expect(await getMock().findByReference(payoutId)).toHaveLength(1)
        }
      )
    })

    describe("หยุดส่ง create ซ้ำทันทีหลัง 409 (กฎ 24b)", () => {
      it("AC-394 (2): job รอบถัดไปภายในเพดานหลัง approve ได้ 409 → create เพิ่ม 0 และไม่มี alert unconfirmed", async () => {
        const { payoutId } = await seedConflict("ann")
        const creates = await createsOf(payoutId)

        await job(30 * MINUTE)
        await job(45 * MINUTE)

        expect(await createsOf(payoutId)).toBe(creates)
        expect(await payoutRow(payoutId)).toEqual(expect.objectContaining({ status: "processing", xendit_payout_id: null }))
        expect(await unconfirmedAlerts(payoutId)).toHaveLength(0)
      })

      it("AC-394 (2)/(2b): approve ได้ 503 → resend ได้ 409 → ตั้งสอง field, รอบถัดไป create เพิ่ม 0; ตั้ง fail-next 400 แล้วรัน job → ยัง processing ไม่ failed", async () => {
        const { headers, payoutId } = await seedUnconfirmed("ann")
        await getMock().failNext({ when: "before", status: 409, error_code: "IDEMPOTENCY_KEY_CONFLICT" })

        await job(20 * MINUTE)
        const row = await payoutRow(payoutId)
        expect(row).toEqual(expect.objectContaining({ status: "processing", xendit_payout_id: null }))
        expect(row.xendit_conflict_at).toBeTruthy()
        expect(row.resend_stopped_at).toBeTruthy()
        expect(await conflictAlerts(payoutId)).toHaveLength(1)
        const creates = await createsOf(payoutId)
        expect(creates).toBe(2)

        await job(35 * MINUTE)
        expect(await createsOf(payoutId)).toBe(creates)

        // (2b) ทาง 400 → failed ของกฎ 16b ปิดแล้ว (ไม่ส่ง create เลย)
        const before = await withdrawable(headers)
        await getMock().failNext({ status: 400 })
        try {
          await job(50 * MINUTE)
          expect(await payoutRow(payoutId)).toEqual(expect.objectContaining({ status: "processing", failure_code: null }))
          expect((await withdrawable(headers)).amount).toBe(before.amount)
          expect(MathBN.eq((await withdrawable(headers)).amount, 0)).toBe(true)
          expect(await createsOf(payoutId)).toBe(creates)
        } finally {
          // fail-next 400 ยังค้างเพราะไม่มี create — ล้างสถานะ mock หลังเคส
          await getMock().reset({ keep_webhook: true })
        }
      })

      it("AC-394 (6): ตั้ง xendit_conflict_at ตรงใน DB ให้ payout ที่ยังในเพดาน + resend_stopped_at ว่าง → job ไม่ส่ง create และ not_found ได้ NOT_RESOLVABLE (เงื่อนไขเดิมก่อน)", async () => {
        const { payoutId } = await seedUnconfirmed("ann")
        await service.updateAffiliatePayouts({ id: payoutId, xendit_conflict_at: new Date() } as any)
        const creates = await createsOf(payoutId)

        await job(30 * MINUTE)
        expect(await createsOf(payoutId)).toBe(creates)
        expect((await payoutRow(payoutId)).resend_stopped_at).toBeNull()

        const res = await resolve(payoutId, { not_found_at_xendit: true })
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_PAYOUT_NOT_RESOLVABLE")
        expect((await payoutRow(payoutId)).status).toBe("processing")
      })
    })

    describe("resolve ของ payout ที่เคย 409 (กฎ 24c–f)", () => {
      it("AC-394 (3)/(4): not_found → 400 AFFILIATE_PAYOUT_XENDIT_CONFLICT (entry ยังจอง, create เพิ่ม 0); แล้ว { xendit_payout_id } ของ key นี้ → 200 ผูก id + สถานะตาม GET", async () => {
        const { headers, payoutId } = await seedConflict("ann")
        const before = await withdrawable(headers)
        const creates = await createsOf(payoutId)

        const res = await resolve(payoutId, { not_found_at_xendit: true })
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_PAYOUT_XENDIT_CONFLICT")
        expect(res.data.message).toBe(
          "This payout got HTTP 409 from Xendit: link it with xendit_payout_id or contact Xendit support"
        )
        expect(await payoutRow(payoutId)).toEqual(expect.objectContaining({ status: "processing", failure_code: null, xendit_payout_id: null }))
        expect((await withdrawable(headers)).amount).toBe(before.amount)
        expect(MathBN.eq(before.amount, 0)).toBe(true)
        expect(await createsOf(payoutId)).toBe(creates)

        const [atXendit, ...others] = await getMock().findByReference(payoutId)
        expect(others).toHaveLength(0)
        const linked = await resolve(payoutId, { xendit_payout_id: atXendit.payout_id })
        expect(linked.status).toBe(200)
        expect(linked.data.payout).toEqual(
          expect.objectContaining({ status: "paid", xendit_payout_id: atXendit.payout_id, xendit_status: "SUCCEEDED" })
        )
        expect(await createsOf(payoutId)).toBe(creates)
      })

      it("AC-394 (4b): payout ที่เคย 409 ผูก id แล้ว + Xendit แจ้ง FAILED (webhook) → failed + failure_code ตาม GET และ entry คืน", async () => {
        await getMock().configure({ webhook_url: `${api.defaults.baseURL}/hooks/xendit/payout` })
        const { headers, payoutId } = await seedConflict("ann")
        const [atXendit] = await getMock().findByReference(payoutId)
        await getMock().setStatus(atXendit.payout_id, "ROUTING", { webhook: false })
        const linked = await resolve(payoutId, { xendit_payout_id: atXendit.payout_id })
        expect(linked.status).toBe(200)
        expect(linked.data.payout).toEqual(expect.objectContaining({ status: "processing", xendit_payout_id: atXendit.payout_id }))

        const sent = await getMock().setStatus(atXendit.payout_id, "FAILED", { failure_code: "TRANSFER_ERROR" })
        expect(sent.webhook).toEqual({ status: 200 })

        const row = await payoutRow(payoutId)
        expect(row).toEqual(expect.objectContaining({ status: "failed", failure_code: "TRANSFER_ERROR", xendit_status: "FAILED" }))
        expect(row.xendit_conflict_at).toBeTruthy()
        expect(MathBN.eq((await withdrawable(headers)).amount, 530)).toBe(true)
      })

      it("AC-394 (5): payout ที่ไม่เคย 409 + resend_stopped_at ตั้ง → not_found ยัง 200 failed + NOT_FOUND_AT_XENDIT", async () => {
        const { headers, payoutId } = await seedUnconfirmed("ann")
        await job(2 * HOUR)
        const row = await payoutRow(payoutId)
        expect(row.resend_stopped_at).toBeTruthy()
        expect(row.xendit_conflict_at).toBeNull()

        const res = await resolve(payoutId, { not_found_at_xendit: true })
        expect(res.status).toBe(200)
        expect(res.data.payout).toEqual(expect.objectContaining({ status: "failed", failure_code: "NOT_FOUND_AT_XENDIT" }))
        expect(MathBN.eq((await withdrawable(headers)).amount, 530)).toBe(true)
      })

      it("AC-394 (7): ล้าง xendit_conflict_at ตาม runbook Q-XP-8 (UPDATE 1 แถว, resend_stopped_at คงเดิม) → not_found 200 failed + NOT_FOUND_AT_XENDIT", async () => {
        const { headers, payoutId } = await seedConflict("ann")
        const stoppedAt = (await payoutRow(payoutId)).resend_stopped_at

        // WHERE รัด: payout ที่ไม่เคย 409 ไม่ถูกแตะ (0 แถว)
        const other = await seedUnconfirmed("bob")
        expect(await clearConflictByRunbook(other.payoutId)).toBe(0)

        expect(await clearConflictByRunbook(payoutId)).toBe(1)
        const cleared = await payoutRow(payoutId)
        expect(cleared.xendit_conflict_at).toBeNull()
        expect(new Date(cleared.resend_stopped_at).getTime()).toBe(new Date(stoppedAt).getTime())

        const res = await resolve(payoutId, { not_found_at_xendit: true })
        expect(res.status).toBe(200)
        expect(res.data.payout).toEqual(expect.objectContaining({ status: "failed", failure_code: "NOT_FOUND_AT_XENDIT" }))
        expect(MathBN.eq((await withdrawable(headers)).amount, 530)).toBe(true)
      })
    })

    it("AC-394 (8): GET /affiliate/me/payouts ไม่มี key xendit_conflict_at (กฎ 24g)", async () => {
      const { headers, payoutId } = await seedConflict("ann")
      expect((await payoutRow(payoutId)).xendit_conflict_at).toBeTruthy()

      const res = await call(api.get("/affiliate/me/payouts", { headers }))
      expect(res.status).toBe(200)
      const mine = res.data.payouts.find((p: { id: string }) => p.id === payoutId)
      expect(mine).toBeTruthy()
      expect(Object.keys(mine)).not.toContain("xendit_conflict_at")
      expect(JSON.stringify(res.data)).not.toContain("xendit_conflict_at")
    })
  },
})
