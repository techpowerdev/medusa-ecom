import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, MathBN, Modules } from "@medusajs/framework/utils"
import winston from "winston"
import { createAdminUser } from "../helpers/admin"
import { affiliateHeaders } from "../helpers/affiliate"
import { createVerifiedPayeeProfile, PAYEE_ADDRESS } from "../helpers/affiliate-payee"
import { useXenditMock, XENDIT_TEST_SECRET_KEY, XENDIT_TEST_WEBHOOK_TOKEN } from "../helpers/xendit"
import { setAffiliateSettings } from "../helpers/affiliate-settings"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import AffiliateModuleService from "../../src/modules/affiliate/service"
import { toPayeeDestination } from "../../src/modules/affiliate/utils/payout-info"
import { toXenditPayoutRequest } from "../../src/modules/xendit-payout/request"
import { payoutPaidLockKey } from "../../src/workflows/affiliate/affiliate-payout"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

// กฎ 11: timeout = ผลไม่แน่ชัด — ตั้งสั้นให้ test ไม่ต้องรอ 15 วิ (medusa-config อ่านตอนบูต)
process.env.XENDIT_HTTP_TIMEOUT_MS = "1500"
const getMock = useXenditMock()

type HttpResult = { status: number; data: any }

const OPS_EMAIL = "ops-xp6a@example.com"
// ข้อมูลรับเงินปลอม — ใช้ตรวจว่าไม่หลุดออก log/response (กฎ 17)
const ACCOUNT_NUMBER = "1234567890"
const ACCOUNT_NAME = "Somchai Xpsixaholder"

const expectNoPii = (value: unknown) => {
  const json = typeof value === "string" ? value : JSON.stringify(value)
  expect(json).not.toContain(ACCOUNT_NUMBER)
  expect(json).not.toContain(ACCOUNT_NAME)
}

// XP-6b (AC-383, กฎ 17): spy transport ของ winston ครอบทั้งไฟล์ (แบบ line-email-request.spec.ts — ผ่านทั้ง in-band และ jest worker ของ CI)
// ติดตั้งก่อน runner บูต medusa และตรวจทุกบรรทัดใน afterEach ของทุก test + afterAll ของไฟล์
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

/** บรรทัด log ที่เกิดระหว่าง fn (จาก spy ระดับไฟล์) */
async function captureLogs<T>(fn: () => Promise<T>): Promise<{ result: T; logs: string[] }> {
  const start = fileLogs.length
  const result = await fn()
  return { result, logs: fileLogs.slice(start) }
}

// spec 12 XP-6a (AC-382; กฎ 12c, 13, 14): webhook ของ Xendit → apply-xendit-payout-status (สถานะจาก GET ไม่ใช่ payload)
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
      await getMock().configure({ webhook_url: `${api.defaults.baseURL}/hooks/xendit/payout`, balance: null })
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

    const webhook = (body: unknown, token: string | null = XENDIT_TEST_WEBHOOK_TOKEN) =>
      call(
        api.post("/hooks/xendit/payout", body, {
          headers: token === null ? {} : { "x-callback-token": token },
        })
      )

    /** webhook v3 ที่เราสร้างเอง (payload อาจไม่ตรงกับ GET — ระบบต้องเชื่อ GET) */
    const event = (referenceId: string, xenditId: string, status: string, failure_code?: string) => ({
      event: status === "SUCCEEDED" ? "v3_payout.succeeded" : "v3_payout.failed",
      business_id: "xendit-mock-business",
      created: new Date().toISOString(),
      data: { payout_id: xenditId, reference_id: referenceId, status, ...(failure_code ? { failure_code } : {}) },
    })

    /** affiliate active + entry ฿300 + ฿250 + reversed −฿20 (line เดียวกับ o1) + ค่าธรรมเนียม 15 → ขอถอน ฿530 สุทธิ ฿515 */
    const seedRequested = async (code = "ann", accountNumber = ACCOUNT_NUMBER) => {
      expect((await call(api.post("/admin/affiliate/settings", { withdrawal_fee: "15" }, { headers: admin }))).status).toBe(200)
      const affiliate = await service.createAffiliates({
        email: `${code}@example.com`,
        name: code,
        code,
        status: "active",
      })
      // spec 13 KYC-5b (AC-421; spec 12 กฎ 42): บัญชีรับเงินมาจาก profile ครบ + verified แทนข้อมูลรับเงินเดิมของ affiliate (ลบแล้ว — spec 13 กฎ 22) — เลข/ชื่อบัญชีเดิมเพื่อให้ expectNoPii ยังตรวจค่าจริง
      await createVerifiedPayeeProfile(getContainer(), api, affiliate.id, {
        bank_account_number: accountNumber,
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
          program_id: "affprog_xp6a",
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

    const seedProcessing = async (code?: string, accountNumber?: string) => {
      const seeded = await seedRequested(code, accountNumber)
      const res = await call(api.post(`/admin/affiliate/payouts/${seeded.payoutId}/approve`, {}, { headers: admin }))
      expect(res.status).toBe(200)
      return seeded
    }

    const payoutRow = async (id: string) => {
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const {
        data: [row],
      } = await query.graph({
        entity: "affiliate_payout",
        fields: ["id", "status", "reference", "paid_at", "xendit_payout_id", "xendit_status", "failure_code", "entry_ids"],
        filters: { id },
      })
      return row as Record<string, any>
    }

    const entryStatuses = async (affiliateId: string) =>
      Object.fromEntries(
        (await service.listAffiliateCommissionEntries({ affiliate_id: affiliateId }, { select: ["order_id", "status", "amount"] })).map(
          (e) => [`${e.order_id}:${Number(e.amount)}`, e.status]
        )
      )

    const opsAlerts = async () =>
      (await getContainer()
        .resolve(Modules.NOTIFICATION)
        .listNotifications({ to: OPS_EMAIL }, { select: ["id", "data", "idempotency_key"] as any })) as unknown as {
        id: string
        data: Record<string, unknown>
        idempotency_key: string
      }[]

    // AC-383: ทุก notification ที่สร้างใน test (ก่อน runner reset DB) + log สะสมของไฟล์ ไม่มีเลข/ชื่อบัญชี
    afterEach(async () => {
      const all = await getContainer()
        .resolve(Modules.NOTIFICATION)
        .listNotifications({}, { select: ["id", "to", "data", "idempotency_key"] as any })
      expectNoPii(all)
      expectNoPii(fileLogs.join("\n"))
    })

    /** สร้างรายการที่สองของ reference เดียวกันที่ mock ตรงๆ (idempotency key อื่น) — จำลอง Xendit มีสองรายการ/จำนวนไม่ตรง */
    const createAtMock = async (payoutId: string, netAmount: string, key: string, currency?: string) => {
      const request = toXenditPayoutRequest({
        id: payoutId,
        net_amount: netAmount,
        currency_code: "thb",
        // snapshot รูปเดียวกับที่ approve บันทึก (บัญชี + recipient จาก profile — spec 13 กฎ 9)
        destination: toPayeeDestination({
          first_name: "ทดสอบ",
          last_name: "ระบบ",
          ...PAYEE_ADDRESS,
          bank_code: "TH_KKB",
          bank_account_number: ACCOUNT_NUMBER,
          bank_account_name: ACCOUNT_NAME,
        }),
      })
      const body = currency
        ? { ...request, payout_details: { ...request.payout_details, source_currency: currency, destination_currency: currency } }
        : request
      const created = await fetch(`${getMock().baseUrl}/v3/payouts`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Basic ${Buffer.from(`${XENDIT_TEST_SECRET_KEY}:`).toString("base64")}`,
          "api-version": "2025-09-01",
          "idempotency-key": key,
        },
        body: JSON.stringify(body),
      })
      expect(created.status).toBe(200)
      return ((await created.json()) as { payout_id: string }).payout_id
    }

    const alertsOf = async (payoutId: string, reason: string) =>
      (await opsAlerts()).filter((a) => a.idempotency_key === `xendit-payout:${payoutId}:${reason}`)

    describe("ตรวจ x-callback-token (กฎ 13a)", () => {
      it("AC-382: ไม่มี/ผิด token → 401, payout ไม่เปลี่ยน และ mock ไม่ถูกเรียก GET", async () => {
        const { payoutId } = await seedProcessing()
        const before = await payoutRow(payoutId)
        const xenditId = before.xendit_payout_id as string
        const gets = (await getMock().stats()).gets

        for (const token of [null, "wrong-token", ""]) {
          const res = await webhook(event(payoutId, xenditId, "SUCCEEDED"), token)
          expect(res.status).toBe(401)
        }
        // token ถูกแต่ตั้งผ่าน mock ด้วย token ผิด (Xendit ปลอม)
        const forged = await getMock().setStatus(xenditId, "SUCCEEDED", { token: "forged" })
        expect(forged.webhook).toEqual({ status: 401 })

        expect(await payoutRow(payoutId)).toEqual(before)
        expect((await getMock().stats()).gets).toBe(gets)
      })
    })

    describe("state machine (กฎ 14)", () => {
      it("AC-382: SUCCEEDED → paid, reference = xendit_payout_id, entry approved → paid (reversed คงเดิม), Earnings ย้ายเข้า paid; webhook ซ้ำ = no-op", async () => {
        const { affiliate, headers, payoutId } = await seedProcessing()
        const xenditId = (await payoutRow(payoutId)).xendit_payout_id as string

        const { result, logs } = await captureLogs(() => getMock().setStatus(xenditId, "SUCCEEDED"))
        expect(result.webhook).toEqual({ status: 200 })
        expectNoPii(logs.join("\n"))

        const row = await payoutRow(payoutId)
        expect(row).toEqual(
          expect.objectContaining({ status: "paid", reference: xenditId, xendit_payout_id: xenditId, xendit_status: "SUCCEEDED" })
        )
        expect(row.paid_at).toBeTruthy()
        expect(await entryStatuses(affiliate.id)).toEqual({
          "ann_o1:300": "paid",
          "ann_o2:250": "paid",
          "ann_o1:-20": "reversed",
        })
        const earnings = await call(api.get("/affiliate/me/earnings", { headers }))
        const paid = earnings.data.totals.find((t: any) => t.status === "paid")
        expect(MathBN.eq(paid.amount, 550)).toBe(true)
        expect(earnings.data.totals.find((t: any) => t.status === "approved")).toBeUndefined()

        // ซ้ำ → 200 ไม่เปลี่ยนเพิ่ม
        const again = await webhook(event(payoutId, xenditId, "SUCCEEDED"))
        expect(again.status).toBe(200)
        expect(await payoutRow(payoutId)).toEqual(row)
        expect((await getMock().stats()).creates).toEqual({ [payoutId]: 1 })
      })

      it("AC-382: FAILED → failed + failure_code, ยอดถอนได้กลับเป็นยอดเดิม และขอถอนใหม่ได้", async () => {
        const { affiliate, headers, payoutId } = await seedProcessing()
        const xenditId = (await payoutRow(payoutId)).xendit_payout_id as string

        const res = await getMock().setStatus(xenditId, "FAILED", { failure_code: "INVALID_DESTINATION" })
        expect(res.webhook).toEqual({ status: 200 })

        const row = await payoutRow(payoutId)
        expect(row).toEqual(expect.objectContaining({ status: "failed", failure_code: "INVALID_DESTINATION", xendit_status: "FAILED" }))
        expect(row.paid_at).toBeNull()
        expect((await entryStatuses(affiliate.id))["ann_o1:300"]).toBe("approved")

        const quote = await call(api.get("/affiliate/me/withdrawable", { headers }))
        expect(MathBN.eq(quote.data.amount, 530)).toBe(true)
        expect(quote.data.open_payout_id ?? null).toBeNull()
        const again = await call(api.post("/affiliate/me/withdrawals", { expected_amount: "530", expected_fee: "15", expected_wht_amount: "0" }, { headers }))
        expect(again.status).toBe(200)
      })

      it("AC-382: payload บอก SUCCEEDED แต่ GET = FAILED → failed (เชื่อ GET)", async () => {
        const { payoutId } = await seedProcessing()
        const xenditId = (await payoutRow(payoutId)).xendit_payout_id as string
        await getMock().setStatus(xenditId, "FAILED", { failure_code: "REJECTED_BY_CHANNEL", webhook: false })

        const res = await webhook(event(payoutId, xenditId, "SUCCEEDED"))
        expect(res.status).toBe(200)
        expect(await payoutRow(payoutId)).toEqual(expect.objectContaining({ status: "failed", failure_code: "REJECTED_BY_CHANNEL" }))
      })

      it("AC-382: webhook failed มาหลัง paid (GET = SUCCEEDED) → ยัง paid", async () => {
        const { payoutId } = await seedProcessing()
        const xenditId = (await payoutRow(payoutId)).xendit_payout_id as string
        await getMock().setStatus(xenditId, "SUCCEEDED")
        const paid = await payoutRow(payoutId)
        expect(paid.status).toBe("paid")

        const res = await webhook(event(payoutId, xenditId, "FAILED", "TRANSFER_ERROR"))
        expect(res.status).toBe(200)
        expect(await payoutRow(payoutId)).toEqual(paid)
      })

      it("สถานะกลางทาง (ROUTING) → บันทึก xendit_status เท่านั้น", async () => {
        const { payoutId } = await seedProcessing()
        const xenditId = (await payoutRow(payoutId)).xendit_payout_id as string
        await getMock().setStatus(xenditId, "ROUTING", { webhook: false })

        expect((await webhook(event(payoutId, xenditId, "ROUTING"))).status).toBe(200)
        expect(await payoutRow(payoutId)).toEqual(expect.objectContaining({ status: "processing", xendit_status: "ROUTING" }))
      })
    })

    describe("ผูก xendit_payout_id (กฎ 12c, 13b)", () => {
      it("AC-382: reference ไม่รู้จัก → 200 ignored และไม่เรียก GET", async () => {
        const gets = (await getMock().stats()).gets
        const res = await webhook(event("affpay_unknown", "po-unknown", "SUCCEEDED"))
        expect(res.status).toBe(200)
        expect(res.data).toEqual({ received: true, ignored: true })
        expect((await getMock().stats()).gets).toBe(gets)
      })

      it("AC-382: payout processing ที่ xendit_payout_id = null (fail-next หลังบันทึก) + webhook SUCCEEDED → ผูก id, paid, create เพิ่ม 0", async () => {
        const { payoutId } = await seedRequested()
        await getMock().failNext({ when: "after", status: 503 })
        expect((await call(api.post(`/admin/affiliate/payouts/${payoutId}/approve`, {}, { headers: admin }))).status).toBe(200)
        expect((await payoutRow(payoutId)).xendit_payout_id).toBeNull()

        const [sent] = await getMock().findByReference(payoutId)
        const res = await getMock().setStatus(sent.payout_id, "SUCCEEDED")
        expect(res.webhook).toEqual({ status: 200 })

        expect(await payoutRow(payoutId)).toEqual(
          expect.objectContaining({ status: "paid", xendit_payout_id: sent.payout_id, reference: sent.payout_id })
        )
        expect((await getMock().stats()).creates).toEqual({ [payoutId]: 1 })
      })

      it("AC-382: data.payout_id ของ payout อื่น (reference ไม่ตรงเมื่อ GET) → ไม่บันทึก id และไม่เปลี่ยนสถานะ", async () => {
        const ann = await seedRequested("ann")
        await getMock().failNext({ when: "after", status: 503 })
        expect((await call(api.post(`/admin/affiliate/payouts/${ann.payoutId}/approve`, {}, { headers: admin }))).status).toBe(200)
        const ben = await seedProcessing("ben", "2234567890")
        const benXenditId = (await payoutRow(ben.payoutId)).xendit_payout_id as string
        await getMock().setStatus(benXenditId, "SUCCEEDED", { webhook: false })

        const res = await webhook(event(ann.payoutId, benXenditId, "SUCCEEDED"))
        expect(res.status).toBe(200)
        expect(await payoutRow(ann.payoutId)).toEqual(expect.objectContaining({ status: "processing", xendit_payout_id: null }))
        expect((await payoutRow(ben.payoutId)).status).toBe("processing")
      })

      it("payout มี id แล้วได้ id อื่นที่ reference ตรง → ไม่เปลี่ยน + ops alert duplicate_risk (ไม่มีข้อมูลบัญชี)", async () => {
        const { affiliate, payoutId } = await seedProcessing()
        const before = await payoutRow(payoutId)

        // Xendit มีรายการที่สองของ reference เดียวกัน (idempotency key อื่น) — สร้างตรงที่ mock
        const secondId = await createAtMock(payoutId, "515", `${payoutId}-second`)

        const { result: res, logs } = await captureLogs(() => getMock().setStatus(secondId, "SUCCEEDED"))
        expect(res.webhook).toEqual({ status: 200 })
        expectNoPii(logs.join("\n"))
        expect(await payoutRow(payoutId)).toEqual(before)

        const alerts = await opsAlerts()
        expect(alerts).toHaveLength(1)
        expect(alerts[0].idempotency_key).toBe(`xendit-payout:${payoutId}:duplicate_risk:second_id`)
        expect(alerts[0].data).toEqual(expect.objectContaining({ payout_id: payoutId, affiliate_id: affiliate.id }))
        expect(JSON.stringify(alerts[0].data)).toContain("เสี่ยงจ่ายซ้ำ")
        expectNoPii(alerts[0])
      })
    })

    describe("ops alert (XP-6b — AC-383; กฎ 13b, 14, 15, 17)", () => {
      it("AC-383: GET destination_amount ≠ payout → ไม่เปลี่ยน + alert mismatch 1 รายการ (webhook ซ้ำไม่เพิ่ม)", async () => {
        const { affiliate, payoutId } = await seedProcessing()
        const before = await payoutRow(payoutId)
        const otherId = await createAtMock(payoutId, "500", `${payoutId}-amount`)

        const res = await getMock().setStatus(otherId, "SUCCEEDED")
        expect(res.webhook).toEqual({ status: 200 })
        expect((await webhook(event(payoutId, otherId, "SUCCEEDED"))).status).toBe(200)
        expect(await payoutRow(payoutId)).toEqual(before)

        const alerts = await alertsOf(payoutId, "mismatch")
        expect(alerts).toHaveLength(1)
        expect(alerts[0].data).toEqual(
          expect.objectContaining({
            code: "XENDIT_PAYOUT_MISMATCH",
            reason: "mismatch",
            payout_id: payoutId,
            affiliate_id: affiliate.id,
            xendit_payout_id: otherId,
          })
        )
        expect(await opsAlerts()).toHaveLength(1)
      })

      it.each([
        ["destination_amount ไม่ตรง (฿514.99)", "514.99", undefined],
        ["สกุลเงินไม่ใช่ THB (ยอดสตางค์ตรง)", "515", "SGD"],
      ])(
        "AC-383: payout processing ที่ยังไม่มี id + GET %s → ไม่ผูก id ไม่เปลี่ยน + alert mismatch",
        async (_label, net, currency) => {
          const { affiliate, payoutId } = await seedRequested()
          await getMock().failNext({ when: "after", status: 503 })
          expect((await call(api.post(`/admin/affiliate/payouts/${payoutId}/approve`, {}, { headers: admin }))).status).toBe(200)
          const before = await payoutRow(payoutId)
          expect(before).toEqual(expect.objectContaining({ status: "processing", xendit_payout_id: null }))
          const wrongId = await createAtMock(payoutId, net, `${payoutId}-wrong`, currency)

          const res = await getMock().setStatus(wrongId, "SUCCEEDED")
          expect(res.webhook).toEqual({ status: 200 })
          expect(await payoutRow(payoutId)).toEqual(before)

          const alerts = await alertsOf(payoutId, "mismatch")
          expect(alerts).toHaveLength(1)
          expect(alerts[0].data).toEqual(
            expect.objectContaining({ code: "XENDIT_PAYOUT_MISMATCH", affiliate_id: affiliate.id, xendit_payout_id: wrongId })
          )
          expect(String(alerts[0].data.note)).toContain(currency ? "destination_currency" : "destination_amount")
        }
      )

      it("AC-383: paid + REVERSED → reversed, entry คง paid, alert reversed 1 รายการ (webhook ซ้ำไม่เพิ่ม)", async () => {
        const { affiliate, payoutId } = await seedProcessing()
        const xenditId = (await payoutRow(payoutId)).xendit_payout_id as string
        await getMock().setStatus(xenditId, "SUCCEEDED")
        expect((await payoutRow(payoutId)).status).toBe("paid")

        const res = await getMock().setStatus(xenditId, "REVERSED", { failure_code: "BANK_REVERSAL" })
        expect(res.webhook).toEqual({ status: 200 })
        const row = await payoutRow(payoutId)
        expect(row).toEqual(expect.objectContaining({ status: "reversed", xendit_status: "REVERSED", reference: xenditId }))
        expect(await entryStatuses(affiliate.id)).toEqual({
          "ann_o1:300": "paid",
          "ann_o2:250": "paid",
          "ann_o1:-20": "reversed",
        })

        expect((await webhook(event(payoutId, xenditId, "REVERSED"))).status).toBe(200)
        expect(await payoutRow(payoutId)).toEqual(row)
        const alerts = await alertsOf(payoutId, "reversed")
        expect(alerts).toHaveLength(1)
        expect(alerts[0].data).toEqual(
          expect.objectContaining({ code: "XENDIT_PAYOUT_REVERSED", reason: "reversed", affiliate_id: affiliate.id, status: "reversed" })
        )
        expect(await opsAlerts()).toHaveLength(1)
      })

      it("blocker review #859: มี alert 409 (duplicate_risk:conflict_409) อยู่ก่อน → failed + SUCCEEDED ยังได้ alert ใหม่ 1 รายการ", async () => {
        const { payoutId } = await seedRequested()
        // mock บันทึก payout แล้วตอบ 409 DUPLICATE_ERROR → approve คง processing (id ว่าง) + alert conflict_409
        await getMock().failNext({ when: "after", status: 409, error_code: "DUPLICATE_ERROR" })
        expect((await call(api.post(`/admin/affiliate/payouts/${payoutId}/approve`, {}, { headers: admin }))).status).toBe(200)
        expect(await alertsOf(payoutId, "duplicate_risk:conflict_409")).toHaveLength(1)

        const [sent] = await getMock().findByReference(payoutId)
        await getMock().setStatus(sent.payout_id, "FAILED", { failure_code: "TRANSFER_ERROR" })
        expect((await payoutRow(payoutId)).status).toBe("failed")
        await getMock().setStatus(sent.payout_id, "SUCCEEDED")
        expect((await payoutRow(payoutId)).status).toBe("failed")

        const later = await alertsOf(payoutId, "duplicate_risk:failed_succeeded")
        expect(later).toHaveLength(1)
        expect(String(later[0].data.note)).toContain("เสี่ยงจ่ายซ้ำ: entry ถูกคืนแล้ว")
        expect((await opsAlerts()).filter((a) => a.data.reason === "duplicate_risk")).toHaveLength(2)
      })

      it("processing + GET REVERSED (พลาด SUCCEEDED) → reversed, entry → paid, paid_at + reference, alert reversed (review #859)", async () => {
        const { affiliate, payoutId } = await seedProcessing()
        const xenditId = (await payoutRow(payoutId)).xendit_payout_id as string
        await getMock().setStatus(xenditId, "REVERSED", { webhook: false })

        expect((await webhook(event(payoutId, xenditId, "REVERSED"))).status).toBe(200)
        const row = await payoutRow(payoutId)
        expect(row).toEqual(expect.objectContaining({ status: "reversed", xendit_status: "REVERSED", reference: xenditId }))
        expect(row.paid_at).toBeTruthy()
        expect(await entryStatuses(affiliate.id)).toEqual({
          "ann_o1:300": "paid",
          "ann_o2:250": "paid",
          "ann_o1:-20": "reversed",
        })
        expect(await alertsOf(payoutId, "reversed")).toHaveLength(1)
        expect(await opsAlerts()).toHaveLength(1)
      })

      it("AC-383: FAILED/INSUFFICIENT_BALANCE → failed + alert insufficient_balance", async () => {
        await getMock().configure({ balance: 100 })
        const { affiliate, payoutId } = await seedProcessing()
        const xenditId = (await payoutRow(payoutId)).xendit_payout_id as string

        // GET ครั้งแรก settle ตาม balance ของ mock → FAILED/INSUFFICIENT_BALANCE
        expect((await webhook(event(payoutId, xenditId, "SUCCEEDED"))).status).toBe(200)
        expect(await payoutRow(payoutId)).toEqual(
          expect.objectContaining({ status: "failed", failure_code: "INSUFFICIENT_BALANCE", xendit_status: "FAILED" })
        )
        const alerts = await alertsOf(payoutId, "insufficient_balance")
        expect(alerts).toHaveLength(1)
        expect(alerts[0].data).toEqual(
          expect.objectContaining({
            code: "XENDIT_PAYOUT_INSUFFICIENT_BALANCE",
            reason: "insufficient_balance",
            affiliate_id: affiliate.id,
            failure_code: "INSUFFICIENT_BALANCE",
          })
        )
      })

      it("AC-383: failed + GET SUCCEEDED → ไม่เปลี่ยน + alert duplicate_risk ที่มีคำว่าเสี่ยงจ่ายซ้ำ + id ของ payout ใหม่ที่ใช้ entry เดียวกัน", async () => {
        const { headers, payoutId } = await seedProcessing()
        const xenditId = (await payoutRow(payoutId)).xendit_payout_id as string
        await getMock().setStatus(xenditId, "FAILED", { failure_code: "TRANSFER_ERROR" })
        const failed = await payoutRow(payoutId)
        expect(failed.status).toBe("failed")
        // entry ถูกคืนแล้ว → ขอถอนใหม่ได้ (payout ใหม่ใช้ entry เดียวกัน)
        const again = await call(api.post("/affiliate/me/withdrawals", { expected_amount: "530", expected_fee: "15", expected_wht_amount: "0" }, { headers }))
        expect(again.status).toBe(200)
        const newPayoutId = again.data.payout.id as string

        const res = await getMock().setStatus(xenditId, "SUCCEEDED")
        expect(res.webhook).toEqual({ status: 200 })
        expect(await payoutRow(payoutId)).toEqual(failed)

        const alerts = await alertsOf(payoutId, "duplicate_risk:failed_succeeded")
        expect(alerts).toHaveLength(1)
        expect(alerts[0].data).toEqual(
          expect.objectContaining({ code: "XENDIT_PAYOUT_DUPLICATE_RISK", reason: "duplicate_risk", status: "failed", xendit_payout_id: xenditId })
        )
        expect(String(alerts[0].data.note)).toContain("เสี่ยงจ่ายซ้ำ: entry ถูกคืนแล้วและอาจถูกถอน/จ่ายซ้ำ")
        expect(String(alerts[0].data.note)).toContain(newPayoutId)
      })

      it("requested + สถานะใดๆ (คู่อื่น) → ไม่เปลี่ยน ไม่ผูก id + alert unexpected_status", async () => {
        const { affiliate, payoutId } = await seedRequested()
        const before = await payoutRow(payoutId)
        const strayId = await createAtMock(payoutId, "515", `${payoutId}-stray`)

        const res = await getMock().setStatus(strayId, "SUCCEEDED")
        expect(res.webhook).toEqual({ status: 200 })
        expect(await payoutRow(payoutId)).toEqual(before)
        expect(before.xendit_payout_id).toBeNull()

        const alerts = await alertsOf(payoutId, "unexpected_status:requested_SUCCEEDED")
        expect(alerts).toHaveLength(1)
        expect(alerts[0].data).toEqual(
          expect.objectContaining({
            code: "XENDIT_PAYOUT_UNEXPECTED_STATUS",
            reason: "unexpected_status",
            affiliate_id: affiliate.id,
            status: "requested",
            xendit_payout_id: strayId,
          })
        )
      })
    })

    describe("lock (หัวข้อ Workflows, Non-functional)", () => {
      it("AC-382: lock ถูกถือค้าง → 503 และ payout ไม่เปลี่ยน; ปล่อยแล้ว Xendit ส่งซ้ำได้ผล", async () => {
        const { payoutId } = await seedProcessing()
        const xenditId = (await payoutRow(payoutId)).xendit_payout_id as string
        await getMock().setStatus(xenditId, "SUCCEEDED", { webhook: false })

        const locking = getContainer().resolve(Modules.LOCKING)
        const key = payoutPaidLockKey(payoutId)
        await locking.acquire(key, { ownerId: "xp6a-test", expire: 30 })
        try {
          const res = await webhook(event(payoutId, xenditId, "SUCCEEDED"))
          expect(res.status).toBe(503)
          expect((await payoutRow(payoutId)).status).toBe("processing")
        } finally {
          await locking.release(key, { ownerId: "xp6a-test" })
        }
        expect((await webhook(event(payoutId, xenditId, "SUCCEEDED"))).status).toBe(200)
        expect((await payoutRow(payoutId)).status).toBe("paid")
      })
    })
  },
})
