import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, MathBN, Modules } from "@medusajs/framework/utils"
import winston from "winston"
import { createAdminUser } from "../helpers/admin"
import { affiliateHeaders } from "../helpers/affiliate"
import { createVerifiedPayeeProfile } from "../helpers/affiliate-payee"
import { useXenditMock } from "../helpers/xendit"
import { setAffiliateSettings } from "../helpers/affiliate-settings"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import AffiliateModuleService from "../../src/modules/affiliate/service"
import { reconcileXenditPayouts } from "../../src/jobs/xendit-payout-reconcile"
import { payoutPaidLockKey } from "../../src/workflows/affiliate/affiliate-payout"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

// กฎ 11: timeout = ผลไม่แน่ชัด — ตั้งสั้นให้ test ไม่ต้องรอ 15 วิ (medusa-config อ่านตอนบูต)
process.env.XENDIT_HTTP_TIMEOUT_MS = "1500"
const getMock = useXenditMock()

type HttpResult = { status: number; data: any }

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const OPS_EMAIL = "ops-xp7@example.com"
// ข้อมูลรับเงินปลอม — ใช้ตรวจว่าไม่หลุดออก log/response/alert (กฎ 17)
const ACCOUNT_NUMBER = "1234567890"
const ACCOUNT_NAME = "Somchai Xpsevenholder"

const expectNoPii = (value: unknown) => {
  const json = typeof value === "string" ? value : JSON.stringify(value)
  expect(json).not.toContain(ACCOUNT_NUMBER)
  expect(json).not.toContain(ACCOUNT_NAME)
}

// กฎ 17: spy transport ของ winston ครอบทั้งไฟล์ (แบบ line-email-request.spec.ts — ผ่านทั้ง in-band และ jest worker ของ CI)
const fileLogs: string[] = []
const transportSpies: jest.SpyInstance[] = []
beforeAll(() => {
  for (const Transport of [winston.transports.Console, winston.transports.Stream]) {
    const original = Transport.prototype.log!
    transportSpies.push(
      jest.spyOn(Transport.prototype, "log").mockImplementation(function (this: unknown, info: any, next: () => void) {
        fileLogs.push(String(info?.[Symbol.for("message")] ?? JSON.stringify(info)))
        return original.call(this, info, next)
      })
    )
  }
})
afterAll(() => {
  transportSpies.forEach((s) => s.mockRestore())
  expect(fileLogs.length).toBeGreaterThan(0)
  expectNoPii(fileLogs.join("\n"))
})

// spec 12 XP-7 (AC-384; กฎ 16, 16b, 16c; ADR-050 D5): job xendit-payout-reconcile + ส่ง create ซ้ำภายในเพดาน + resolve
// ควบคุมเวลาด้วย `now` ที่ส่งให้ job (approved_at/updated_at ≈ เวลาจริงตอน approve → now = เวลาจริง + Δ)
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
      // ไม่มี webhook ในไฟล์นี้ — job เป็นทางเดียวที่ตามสถานะ
      await getMock().configure({ webhook_url: null, balance: null })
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

    const job = (deltaMs: number, options?: { batch?: number }) =>
      reconcileXenditPayouts(getContainer(), new Date(Date.now() + deltaMs), options)

    /** affiliate active + entry ฿300 + ฿250 + reversed −฿20 + ค่าธรรมเนียม 15 → ขอถอน ฿530 สุทธิ ฿515 */
    const seedRequested = async (code = "ann") => {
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
          program_id: "affprog_xp7",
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
    }

    /** processing + มี xendit_payout_id (Xendit ตอบปกติ) */
    const seedProcessing = async (code?: string) => {
      const seeded = await seedRequested(code)
      await approve(seeded.payoutId)
      return seeded
    }

    /** processing + xendit_payout_id = null: Xendit บันทึกแล้วแต่เราได้ 503 (กฎ 11 ผลไม่แน่ชัด) */
    const seedUnconfirmed = async (code?: string) => {
      const seeded = await seedRequested(code)
      await getMock().failNext({ when: "after", status: 503 })
      await approve(seeded.payoutId)
      const row = await payoutRow(seeded.payoutId)
      expect(row).toEqual(expect.objectContaining({ status: "processing", xendit_payout_id: null }))
      return seeded
    }

    const payoutRow = async (id: string) => {
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const {
        data: [row],
      } = await query.graph({
        entity: "affiliate_payout",
        fields: [
          "id",
          "status",
          "reference",
          "paid_at",
          "xendit_payout_id",
          "xendit_status",
          "failure_code",
          "resend_stopped_at",
          "approved_at",
        ],
        filters: { id },
      })
      return row as Record<string, any>
    }

    /** XP-N8: แยกจาก payoutRow — test เดิมเทียบ payoutRow ก่อน/หลัง job (job เขียน field นี้ทุกรอบ) */
    const checkedAt = async (id: string) =>
      (
        await getContainer()
          .resolve(ContainerRegistrationKeys.QUERY)
          .graph({ entity: "affiliate_payout", fields: ["reconcile_checked_at"], filters: { id } })
      ).data[0]?.reconcile_checked_at as Date | string | null

    const createsOf = async (payoutId: string) => (await getMock().stats()).creates[payoutId] ?? 0

    const opsAlerts = async () =>
      (await getContainer()
        .resolve(Modules.NOTIFICATION)
        .listNotifications({ to: OPS_EMAIL }, { select: ["id", "data", "idempotency_key"] as any })) as unknown as {
        id: string
        data: Record<string, unknown>
        idempotency_key: string
      }[]

    /** alert ของเหตุนี้ (key `xendit-payout:<id>:<reason>` หรือ `…:<reason>:<subtype>`) */
    const alertsOf = async (payoutId: string, reason: string) =>
      (await opsAlerts()).filter(
        (a) =>
          a.idempotency_key === `xendit-payout:${payoutId}:${reason}` ||
          a.idempotency_key.startsWith(`xendit-payout:${payoutId}:${reason}:`)
      )

    const withdrawable = async (headers: Record<string, string>) => (await call(api.get("/affiliate/me/withdrawable", { headers }))).data

    const resolve = (payoutId: string, body: unknown, headers: Record<string, string> = admin) =>
      call(api.post(`/admin/affiliate/payouts/${payoutId}/resolve`, body, { headers }))

    // ทุก notification ที่สร้างใน test + log สะสมของไฟล์ ไม่มีเลข/ชื่อบัญชี (กฎ 17)
    afterEach(async () => {
      const all = await getContainer()
        .resolve(Modules.NOTIFICATION)
        .listNotifications({}, { select: ["id", "to", "data", "idempotency_key"] as any })
      expectNoPii(all)
      expectNoPii(fileLogs.join("\n"))
    })

    describe("job: payout ที่มี xendit_payout_id (กฎ 16a)", () => {
      it("AC-384 (1): processing มี id + mock SUCCEEDED → paid ด้วย GET อย่างเดียว (create เพิ่ม 0)", async () => {
        const { payoutId } = await seedProcessing()
        const xenditId = (await payoutRow(payoutId)).xendit_payout_id as string
        await getMock().setStatus(xenditId, "SUCCEEDED", { webhook: false })

        await job(15 * MINUTE)

        expect(await payoutRow(payoutId)).toEqual(
          expect.objectContaining({ status: "paid", reference: xenditId, xendit_status: "SUCCEEDED" })
        )
        expect(await createsOf(payoutId)).toBe(1)
      })

      it("AC-384 (4): updated_at ไม่ถึง 10 นาที → ไม่แตะ (ไม่ GET/ไม่ create)", async () => {
        const { payoutId } = await seedProcessing()
        const before = await payoutRow(payoutId)
        const stats = await getMock().stats()

        await job(5 * MINUTE)

        expect(await payoutRow(payoutId)).toEqual(before)
        const after = await getMock().stats()
        expect(after.gets).toBe(stats.gets)
        expect(after.total_creates).toBe(stats.total_creates)
      })

      it("AC-384 (5): lock ของ payout ถูกถือ → ข้ามและจบ < 10 วิ, payout ไม่เปลี่ยน", async () => {
        const { payoutId } = await seedUnconfirmed()
        const before = await payoutRow(payoutId)
        const stats = await getMock().stats()
        const locking = getContainer().resolve(Modules.LOCKING)
        const key = payoutPaidLockKey(payoutId)
        await locking.acquire(key, { ownerId: "xp7-test", expire: 30 })
        try {
          const started = Date.now()
          await job(30 * MINUTE)
          expect(Date.now() - started).toBeLessThan(10_000)
        } finally {
          await locking.release(key, { ownerId: "xp7-test" })
        }
        expect(await payoutRow(payoutId)).toEqual(before)
        expect((await getMock().stats()).total_creates).toBe(stats.total_creates)
      })

      it("AC-384 (6): processing อายุ > 48 ชม. → alert stuck 1 ครั้งต่อ payout (รันซ้ำไม่เพิ่ม)", async () => {
        const { affiliate, payoutId } = await seedProcessing()
        const xenditId = (await payoutRow(payoutId)).xendit_payout_id as string
        // ค้างกลางทางที่ Xendit (ไม่ settle) → ยัง processing
        await getMock().setStatus(xenditId, "ROUTING", { webhook: false })

        await job(47 * HOUR)
        expect(await alertsOf(payoutId, "stuck")).toHaveLength(0)

        await job(49 * HOUR)
        await job(50 * HOUR)
        const stuck = await alertsOf(payoutId, "stuck")
        expect(stuck).toHaveLength(1)
        expect(stuck[0].data).toEqual(expect.objectContaining({ payout_id: payoutId, affiliate_id: affiliate.id, reason: "stuck" }))
        expect(await payoutRow(payoutId)).toEqual(expect.objectContaining({ status: "processing", xendit_status: "ROUTING" }))
      })
    })

    describe("job: คิวไม่ค้างที่หัว (XP-N8 กฎ 29)", () => {
      it("AC-400: A, B GET ล้มทุกรอบ + batch 2 → รอบ 2 ถึง C (reconcile_checked_at null มาก่อน) และ A, B ถูกตรวจซ้ำรอบ 3", async () => {
        // สร้าง A, B ก่อน C: updated_at และ id ของ A, B เก่ากว่า C — โค้ดเดิม (updated_at ASC) วนอยู่ที่ A, B
        const ids: string[] = []
        for (const code of ["xpa", "xpb"]) {
          const { payoutId } = await seedProcessing(code)
          // id ที่ mock ไม่มี → GET ได้ 404 ทุกครั้ง (fetchXenditPayoutStep throw ก่อนเขียน)
          await service.updateAffiliatePayouts({ id: payoutId, xendit_payout_id: `po-missing-${code}` })
          ids.push(payoutId)
        }
        const [a, b] = ids
        const c = (await seedProcessing("xpc")).payoutId
        await getMock().setStatus((await payoutRow(c)).xendit_payout_id as string, "SUCCEEDED", { webhook: false })

        await expect(job(15 * MINUTE, { batch: 2 })).resolves.toBeUndefined()
        // batch 2 ถูกใช้ไปกับ A, B → C ยังไม่ถูกตรวจ
        expect((await payoutRow(c)).status).toBe("processing")
        expect(await checkedAt(c)).toBeNull()
        const round1 = { a: await checkedAt(a), b: await checkedAt(b) }
        expect(round1.a).toBeTruthy()
        expect(round1.b).toBeTruthy()

        await expect(job(30 * MINUTE, { batch: 2 })).resolves.toBeUndefined()
        expect((await payoutRow(c)).status).toBe("paid")

        await expect(job(45 * MINUTE, { batch: 2 })).resolves.toBeUndefined()
        for (const [id, before] of [[a, round1.a], [b, round1.b]] as const) {
          expect((await payoutRow(id)).status).toBe("processing")
          expect(new Date((await checkedAt(id))!).getTime()).toBeGreaterThan(new Date(before!).getTime())
        }
      })

      it("AC-400: stuck ไล่ทุกแถว — processing > 48 ชม. 3 รายการ + batch 2 → alert 3 รายการในรอบเดียว (รอบถัดไปไม่เพิ่ม)", async () => {
        const ids: string[] = []
        for (const code of ["xpd", "xpe", "xpf"]) {
          const { payoutId } = await seedProcessing(code)
          await getMock().setStatus((await payoutRow(payoutId)).xendit_payout_id as string, "ROUTING", { webhook: false })
          ids.push(payoutId)
        }

        await job(49 * HOUR, { batch: 2 })
        for (const id of ids) {
          expect(await alertsOf(id, "stuck")).toHaveLength(1)
        }
        await job(50 * HOUR, { batch: 2 })
        for (const id of ids) {
          expect(await alertsOf(id, "stuck")).toHaveLength(1)
        }
      })

      it("AC-409 (3): stuck approved_at เท่ากัน 3 รายการ + batch 2 → alert ครบ 3 ในรอบเดียว (หน้าที่สองจาก tie-break id) รอบถัดไปไม่เพิ่ม", async () => {
        const ids: string[] = []
        for (const code of ["xpg", "xph", "xpi"]) {
          const { payoutId } = await seedProcessing(code)
          await getMock().setStatus((await payoutRow(payoutId)).xendit_payout_id as string, "ROUTING", { webhook: false })
          ids.push(payoutId)
        }
        // approved_at ค่าเดียวกันทุกแถว → keyset หน้าที่สองต้องมาจาก (approved_at = last, id > last.id) เท่านั้น
        const approvedAt = new Date(Date.now() - HOUR)
        for (const id of ids) {
          await service.updateAffiliatePayouts({ id, approved_at: approvedAt })
        }
        for (const id of ids) {
          expect(new Date((await payoutRow(id)).approved_at).getTime()).toBe(approvedAt.getTime())
        }

        await job(48 * HOUR, { batch: 2 })
        for (const id of ids) {
          expect(await alertsOf(id, "stuck")).toHaveLength(1)
        }
        await job(49 * HOUR, { batch: 2 })
        for (const id of ids) {
          expect(await alertsOf(id, "stuck")).toHaveLength(1)
        }
      })

      it("AC-400: GET /affiliate/me/payouts ไม่มี key reconcile_checked_at", async () => {
        const { headers, payoutId } = await seedProcessing()
        await job(15 * MINUTE)
        expect(await checkedAt(payoutId)).toBeTruthy()

        const res = await call(api.get("/affiliate/me/payouts", { headers }))
        expect(res.status).toBe(200)
        expect(res.data.payouts.length).toBeGreaterThan(0)
        for (const p of res.data.payouts) {
          expect(p).not.toHaveProperty("reconcile_checked_at")
        }
      })
    })

    describe("job: ส่ง create ซ้ำภายในเพดาน 1 ชม. (กฎ 16b)", () => {
      it("AC-384 (2): ไม่มี id, approved_at 30 นาทีก่อน → ส่งซ้ำด้วย key/body เดิม (mock มี 1 รายการ) แล้วได้ id + สถานะตาม mock", async () => {
        const { payoutId } = await seedUnconfirmed()

        await job(30 * MINUTE)

        const [atXendit, ...others] = await getMock().findByReference(payoutId)
        expect(others).toHaveLength(0)
        expect(await createsOf(payoutId)).toBe(2)
        expect(await payoutRow(payoutId)).toEqual(
          expect.objectContaining({
            status: "paid",
            xendit_payout_id: atXendit.payout_id,
            reference: atXendit.payout_id,
            xendit_status: "SUCCEEDED",
            resend_stopped_at: null,
          })
        )
      })

      it("AC-384 (3): ไม่มี id, approved_at 2 ชม.ก่อน → create เพิ่ม 0, processing + resend_stopped_at + alert unconfirmed 1 ครั้ง (รันซ้ำไม่เพิ่ม)", async () => {
        const { affiliate, headers, payoutId } = await seedUnconfirmed()

        await job(2 * HOUR)
        await job(2 * HOUR + 20 * MINUTE)

        expect(await createsOf(payoutId)).toBe(1)
        const row = await payoutRow(payoutId)
        expect(row).toEqual(expect.objectContaining({ status: "processing", xendit_payout_id: null }))
        expect(row.resend_stopped_at).toBeTruthy()
        const alerts = await alertsOf(payoutId, "unconfirmed")
        expect(alerts).toHaveLength(1)
        expect(alerts[0].data).toEqual(expect.objectContaining({ payout_id: payoutId, affiliate_id: affiliate.id, reason: "unconfirmed" }))
        // entry ยังถูกจอง
        expect(MathBN.eq((await withdrawable(headers)).amount, 0)).toBe(true)
      })

      it("job สองรอบซ้อนกัน (สอง instance) → ส่งซ้ำครั้งเดียว (lock ต่อ payout + ตรวจใต้ lock)", async () => {
        const { payoutId } = await seedUnconfirmed()

        await Promise.all([job(30 * MINUTE), job(30 * MINUTE)])

        expect(await createsOf(payoutId)).toBe(2)
        expect((await payoutRow(payoutId)).status).toBe("paid")
        expect(await getMock().findByReference(payoutId)).toHaveLength(1)
      })

      it("review #861: เพดานตัดสินด้วยเวลาตอนตรวจใต้ lock ไม่ใช่เวลาต้นรอบ — รายการแรกช้าจนรายการที่สองเลยเพดานกลางรอบ → หยุดด้วย window, create เพิ่ม 0", async () => {
        const slow = await seedUnconfirmed("ann")
        const late = await seedUnconfirmed("bob")
        const DELTA = 15 * MINUTE
        // ต้นรอบ (now = เวลาจริง + DELTA) late ยังเหลือเวลาในเพดาน 1 วิ; slow ใช้เวลา ≥ 1.5 วิ (create หน่วงเกิน timeout ของ client)
        await service.updateAffiliatePayouts({ id: late.payoutId, approved_at: new Date(Date.now() + DELTA - HOUR + 1_000) })
        await getMock().failNext({ when: "after", delay_ms: 3_000 })

        await job(DELTA)

        expect(await createsOf(slow.payoutId)).toBe(2)
        expect(await createsOf(late.payoutId)).toBe(1)
        const row = await payoutRow(late.payoutId)
        expect(row).toEqual(expect.objectContaining({ status: "processing", xendit_payout_id: null }))
        expect(row.resend_stopped_at).toBeTruthy()
        expect((await opsAlerts()).map((a) => a.idempotency_key)).toContain(`xendit-payout:${late.payoutId}:unconfirmed:window`)
      })

      it("ผลไม่แน่ชัดอีก (503 ก่อนบันทึก) → คง processing ไม่หยุด แล้วรอบถัดไปส่งซ้ำได้ id", async () => {
        const { payoutId } = await seedUnconfirmed()
        await getMock().failNext({ when: "before", status: 503 })

        await job(20 * MINUTE)
        let row = await payoutRow(payoutId)
        expect(row).toEqual(expect.objectContaining({ status: "processing", xendit_payout_id: null, resend_stopped_at: null }))
        expect(await alertsOf(payoutId, "unconfirmed")).toHaveLength(0)

        await job(40 * MINUTE)
        row = await payoutRow(payoutId)
        expect(row.status).toBe("paid")
        expect(row.xendit_payout_id).toBeTruthy()
        expect(await getMock().findByReference(payoutId)).toHaveLength(1)
      })

      it("ส่งซ้ำได้ 409 DUPLICATE_ERROR → คง processing + alert duplicate_risk และหยุดส่งซ้ำทันที (XP-N5 กฎ 24b)", async () => {
        const { payoutId } = await seedUnconfirmed()
        await getMock().failNext({ when: "before", status: 409, error_code: "DUPLICATE_ERROR" })

        await job(20 * MINUTE)

        const row = await payoutRow(payoutId)
        expect(row).toEqual(expect.objectContaining({ status: "processing", xendit_payout_id: null, failure_code: null }))
        expect(row.resend_stopped_at).toBeTruthy()
        expect(await alertsOf(payoutId, "duplicate_risk")).toHaveLength(1)
      })

      it("AC-384: ส่งซ้ำได้ 400 → failed + failure_code = XENDIT_<error_code> และ entry คืน", async () => {
        const { headers, payoutId } = await seedUnconfirmed()
        await getMock().failNext({ when: "before", status: 400, error_code: "API_VALIDATION_ERROR" })

        await job(20 * MINUTE)

        expect(await payoutRow(payoutId)).toEqual(
          expect.objectContaining({ status: "failed", failure_code: "XENDIT_API_VALIDATION_ERROR", xendit_payout_id: null })
        )
        expect(MathBN.eq((await withdrawable(headers)).amount, 530)).toBe(true)
      })

      it.each([401, 403, 404])(
        "AC-384 (8): ส่งซ้ำได้ %i (บันทึกแล้วล้ม) → ห้าม failed: processing + resend_stopped_at + alert unconfirmed 1 ครั้ง, entry ยังจอง, รอบถัดไป create เพิ่ม 0; resolve not_found ทันที → failed",
        async (status) => {
          const { affiliate, headers, payoutId } = await seedUnconfirmed()
          await getMock().failNext({ when: "after", status })

          await job(20 * MINUTE)
          const creates = await createsOf(payoutId)
          expect(creates).toBe(2)
          const row = await payoutRow(payoutId)
          expect(row).toEqual(expect.objectContaining({ status: "processing", xendit_payout_id: null, failure_code: null }))
          expect(row.resend_stopped_at).toBeTruthy()
          expect(MathBN.eq((await withdrawable(headers)).amount, 0)).toBe(true)

          // รอบถัดไป ยังไม่ครบ 1 ชม. — ไม่ส่งอีก ไม่ alert เพิ่ม
          await job(40 * MINUTE)
          expect(await createsOf(payoutId)).toBe(creates)
          expect(await alertsOf(payoutId, "unconfirmed")).toHaveLength(1)
          expect((await alertsOf(payoutId, "unconfirmed"))[0].data).toEqual(
            expect.objectContaining({ payout_id: payoutId, affiliate_id: affiliate.id })
          )

          // resolve ได้ทันทีเพราะ resend_stopped_at ตั้งแล้ว (กฎ 16c)
          const res = await resolve(payoutId, { not_found_at_xendit: true })
          expect(res.status).toBe(200)
          expect(res.data.payout).toEqual(expect.objectContaining({ id: payoutId, status: "failed", failure_code: "NOT_FOUND_AT_XENDIT" }))
          // admin: destination แบบ mask เท่านั้น (ชื่อบัญชีแสดงได้ตามหัวข้อ API — กฎ 17 ห้ามเลขเต็ม)
          expect(JSON.stringify(res.data)).not.toContain(ACCOUNT_NUMBER)
          expect(res.data.payout.destination.account_last4).toBe(ACCOUNT_NUMBER.slice(-4))
          expect(await createsOf(payoutId)).toBe(creates)
          expect(MathBN.eq((await withdrawable(headers)).amount, 530)).toBe(true)
        }
      )

      it("AC-384 (8): payout ที่ถูกหยุดด้วย 403 → resolve { xendit_payout_id } ที่ reference ตรง → ผูก id + สถานะตาม GET (create เพิ่ม 0)", async () => {
        const { payoutId } = await seedUnconfirmed()
        await getMock().failNext({ when: "after", status: 403 })
        await job(20 * MINUTE)
        expect((await payoutRow(payoutId)).resend_stopped_at).toBeTruthy()
        const creates = await createsOf(payoutId)

        const [atXendit] = await getMock().findByReference(payoutId)
        const res = await resolve(payoutId, { xendit_payout_id: atXendit.payout_id })
        expect(res.status).toBe(200)
        expect(res.data.payout).toEqual(
          expect.objectContaining({ status: "paid", xendit_payout_id: atXendit.payout_id, xendit_status: "SUCCEEDED" })
        )
        expect(await createsOf(payoutId)).toBe(creates)
      })
    })

    describe("POST /admin/affiliate/payouts/:id/resolve (กฎ 16c)", () => {
      it("AC-384 (7): รายการที่เลยเพดาน → { xendit_payout_id } ที่ reference ตรง → ผูก id + สถานะตาม GET, create เพิ่ม 0", async () => {
        const { payoutId } = await seedUnconfirmed()
        await job(2 * HOUR)
        const [atXendit] = await getMock().findByReference(payoutId)
        await getMock().setStatus(atXendit.payout_id, "ROUTING", { webhook: false })

        const res = await resolve(payoutId, { xendit_payout_id: atXendit.payout_id })
        expect(res.status).toBe(200)
        expect(res.data.payout).toEqual(
          expect.objectContaining({ status: "processing", xendit_payout_id: atXendit.payout_id, xendit_status: "ROUTING" })
        )
        expect(await createsOf(payoutId)).toBe(1)

        // มี id แล้ว → resolve ไม่ได้อีก
        const again = await resolve(payoutId, { not_found_at_xendit: true })
        expect(again.status).toBe(400)
        expect(again.data.code).toBe("AFFILIATE_PAYOUT_NOT_RESOLVABLE")
        expect((await payoutRow(payoutId)).status).toBe("processing")
      })

      it("AC-384 (7): id ของรายการที่ reference ไม่ตรง → 400 XENDIT_PAYOUT_MISMATCH และ payout ไม่เปลี่ยน; id ที่ Xendit ไม่มี → 400 XENDIT_PAYOUT_MISMATCH", async () => {
        const { payoutId } = await seedUnconfirmed("ann")
        const other = await seedProcessing("bob")
        const otherXenditId = (await payoutRow(other.payoutId)).xendit_payout_id as string
        await job(2 * HOUR)
        const before = await payoutRow(payoutId)

        const res = await resolve(payoutId, { xendit_payout_id: otherXenditId })
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("XENDIT_PAYOUT_MISMATCH")
        expect(await payoutRow(payoutId)).toEqual(before)

        const missing = await resolve(payoutId, { xendit_payout_id: "po-does-not-exist" })
        expect(missing.status).toBe(400)
        expect(missing.data.code).toBe("XENDIT_PAYOUT_MISMATCH")
        expect(await payoutRow(payoutId)).toEqual(before)
        expect(await createsOf(payoutId)).toBe(1)
      })

      it("AC-384 (7): { not_found_at_xendit: true } → failed + NOT_FOUND_AT_XENDIT และ entry ถอนใหม่ได้", async () => {
        const { headers, payoutId } = await seedUnconfirmed()
        await job(2 * HOUR)

        const res = await resolve(payoutId, { not_found_at_xendit: true })
        expect(res.status).toBe(200)
        expect(res.data.payout).toEqual(expect.objectContaining({ status: "failed", failure_code: "NOT_FOUND_AT_XENDIT" }))
        expect(MathBN.eq((await withdrawable(headers)).amount, 530)).toBe(true)
        const again = await call(api.post("/affiliate/me/withdrawals", { expected_amount: "530", expected_fee: "15", expected_wht_amount: "0" }, { headers }))
        expect(again.status).toBe(200)
        expect(await createsOf(payoutId)).toBe(1)
      })

      it("review #861: เลยเพดานแต่ resend_stopped_at ยังว่าง (job ยังไม่หยุด) → not_found 400 NOT_RESOLVABLE; { xendit_payout_id } ยังผูกได้", async () => {
        const { payoutId } = await seedUnconfirmed()
        await service.updateAffiliatePayouts({ id: payoutId, approved_at: new Date(Date.now() - 2 * HOUR) })
        expect((await payoutRow(payoutId)).resend_stopped_at).toBeNull()

        const notFound = await resolve(payoutId, { not_found_at_xendit: true })
        expect(notFound.status).toBe(400)
        expect(notFound.data.code).toBe("AFFILIATE_PAYOUT_NOT_RESOLVABLE")
        expect((await payoutRow(payoutId)).status).toBe("processing")

        const [atXendit] = await getMock().findByReference(payoutId)
        const linked = await resolve(payoutId, { xendit_payout_id: atXendit.payout_id })
        expect(linked.status).toBe(200)
        expect(linked.data.payout).toEqual(expect.objectContaining({ status: "paid", xendit_payout_id: atXendit.payout_id }))
        expect(await createsOf(payoutId)).toBe(1)
      })

      it("review #861: GET ของ id ที่แอดมินระบุได้ 401/403/5xx → ไม่ตอบ XENDIT_PAYOUT_MISMATCH (key/ระบบเสีย ไม่ใช่ id ผิด) และ payout ไม่เปลี่ยน", async () => {
        const { payoutId } = await seedUnconfirmed()
        await job(2 * HOUR)
        const before = await payoutRow(payoutId)
        const [atXendit] = await getMock().findByReference(payoutId)

        for (const status of [401, 403, 503]) {
          await getMock().failNext({ on: "get", status })
          const res = await resolve(payoutId, { xendit_payout_id: atXendit.payout_id })
          expect(res.status).not.toBe(200)
          expect(res.data.code).not.toBe("XENDIT_PAYOUT_MISMATCH")
          expect(await payoutRow(payoutId)).toEqual(before)
        }
      })

      it("AC-384 (7): ยังในเพดาน + resend_stopped_at ว่าง หรือมี id แล้ว หรือไม่ใช่ processing → 400 AFFILIATE_PAYOUT_NOT_RESOLVABLE", async () => {
        const unconfirmed = await seedUnconfirmed("ann")
        const linked = await seedProcessing("bob")
        const requested = await seedRequested("cat")

        for (const id of [unconfirmed.payoutId, linked.payoutId, requested.payoutId]) {
          const before = await payoutRow(id)
          for (const body of [{ not_found_at_xendit: true }, { xendit_payout_id: "po-any" }]) {
            const res = await resolve(id, body)
            expect(res.status).toBe(400)
            expect(res.data.code).toBe("AFFILIATE_PAYOUT_NOT_RESOLVABLE")
          }
          expect(await payoutRow(id)).toEqual(before)
        }
      })

      it("body ต้องเป็นอย่างใดอย่างหนึ่งเท่านั้น (.strict()) และต้องเป็น admin", async () => {
        const { payoutId } = await seedUnconfirmed()
        await job(2 * HOUR)
        const before = await payoutRow(payoutId)

        for (const body of [{}, { not_found_at_xendit: false }, { xendit_payout_id: "" }, { xendit_payout_id: "po-x", not_found_at_xendit: true }, { extra: 1 }]) {
          const res = await resolve(payoutId, body)
          expect(res.status).toBe(400)
        }
        const anonymous = await resolve(payoutId, { not_found_at_xendit: true }, {})
        expect(anonymous.status).toBe(401)
        expect(await payoutRow(payoutId)).toEqual(before)
      })
    })
  },
})
