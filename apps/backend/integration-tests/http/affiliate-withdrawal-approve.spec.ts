import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, MathBN, Modules } from "@medusajs/framework/utils"
import winston from "winston"
import { createAdminUser } from "../helpers/admin"
import { affiliateHeaders } from "../helpers/affiliate"
import { createVerifiedPayeeProfile, PAYEE_ACCOUNT_NUMBER, PAYEE_ADDRESS, PAYEE_BANK } from "../helpers/affiliate-payee"
import { useXenditMock } from "../helpers/xendit"
import { setAffiliateSettings } from "../helpers/affiliate-settings"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import AffiliateModuleService from "../../src/modules/affiliate/service"
import { toPayeeDestination } from "../../src/modules/affiliate/utils/payout-info"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

// กฎ 11: timeout = ผลไม่แน่ชัด — ตั้งสั้นให้ test ไม่ต้องรอ 15 วิ (medusa-config อ่านตอนบูต)
process.env.XENDIT_HTTP_TIMEOUT_MS = "1500"
const getMock = useXenditMock()

type HttpResult = { status: number; data: any }

const DAY = 24 * 60 * 60 * 1000
const OPS_EMAIL = "ops-xp5a@example.com"
// ข้อมูลรับเงินปลอม — ใช้ตรวจว่าไม่หลุดออก log/response/error (กฎ 17)
// spec 13 KYC-5a (spec 12 กฎ 42): บัญชีปลายทาง + ชื่อ/ที่อยู่ผู้รับอยู่ใน profile (helper สร้างครบ + verified)
const ACCOUNT_NUMBER = PAYEE_ACCOUNT_NUMBER
const ACCOUNT_NAME = PAYEE_BANK.account_name
const NEW_ACCOUNT_NUMBER = "9876543210"
/** snapshot ที่คาดจาก profile ของ helper (spec 13 กฎ 9) */
const EXPECTED_DESTINATION = {
  account_type: "BANK_ACCOUNT",
  bank_code: "TH_KKB",
  account_number: ACCOUNT_NUMBER,
  account_name: ACCOUNT_NAME,
  recipient: {
    type: "INDIVIDUAL",
    given_name: "ทดสอบ",
    surname: "ระบบ",
    address: {
      street_line_1: PAYEE_ADDRESS.address_line,
      street_line_2: PAYEE_ADDRESS.subdistrict,
      city: PAYEE_ADDRESS.district,
      province_state: PAYEE_ADDRESS.province,
      postal_code: PAYEE_ADDRESS.postal_code,
      country: "TH",
    },
  },
}

/** จับทุกบรรทัด log ของ winston (แบบ line-email-request.spec.ts — ผ่านทั้ง in-band และ jest worker ของ CI) */
async function captureLogs<T>(fn: () => Promise<T>): Promise<{ result: T; logs: string[] }> {
  const logs: string[] = []
  const spies: jest.SpyInstance[] = []
  for (const Transport of [winston.transports.Console, winston.transports.Stream]) {
    const original = Transport.prototype.log!
    spies.push(
      jest.spyOn(Transport.prototype, "log").mockImplementation(function (this: unknown, info: any, next: () => void) {
        logs.push(String(info?.[Symbol.for("message")] ?? JSON.stringify(info)))
        return original.call(this, info, next)
      })
    )
  }
  try {
    return { result: await fn(), logs }
  } finally {
    spies.forEach((s) => s.mockRestore())
  }
}

// spec 12 XP-5a (AC-380; กฎ 8–12, 17, 19): แอดมินอนุมัติคำขอถอน → ส่งโอนผ่าน Xendit (mock)
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let service: AffiliateModuleService
    let admin: Record<string, string>
    let adminId: string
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
      const created = await createAdminUser(getContainer())
      admin = created.headers
      adminId = created.userId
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

    const approve = (id: string, headers: Record<string, string> = admin) =>
      call(api.post(`/admin/affiliate/payouts/${id}/approve`, {}, { headers }))

    /** Ann active + entry ฿300 + ฿250 + ค่าธรรมเนียม 15.5 → ขอถอนผ่าน portal: payout requested ยอดสุทธิ 534.5 (= 53450 สตางค์) */
    const seedRequested = async () => {
      expect((await call(api.post("/admin/affiliate/settings", { withdrawal_fee: "15.5" }, { headers: admin }))).status).toBe(200)
      const ann = await service.createAffiliates({
        email: "ann@example.com",
        name: "ann",
        code: "ann",
        status: "active",
      })
      await createVerifiedPayeeProfile(getContainer(), api, ann.id)
      await service.createAffiliateCommissionEntries(
        [
          ["o1", 300],
          ["o2", 250],
        ].map(([order, amount]) => ({
          affiliate_id: ann.id,
          program_id: "affprog_xp5a",
          order_id: order as string,
          line_item_id: `${order}_line`,
          amount: amount as number,
          currency: "thb",
          status: "approved" as const,
        }))
      )
      const headers = affiliateHeaders(getContainer(), ann.id)
      const res = await call(
        api.post("/affiliate/me/withdrawals", { expected_amount: "550", expected_fee: "15.5", expected_wht_amount: "0" }, { headers })
      )
      expect(res.status).toBe(200)
      return { ann, headers, payoutId: res.data.payout.id as string }
    }

    /** profile ของ affiliate (1:1) — ใช้จำลอง affiliate แก้ข้อมูล/บัญชีหลังขอถอน */
    const updatePayee = async (affiliateId: string, data: Record<string, unknown>) => {
      const [profile] = await service.listAffiliatePayeeProfiles({ affiliate_id: affiliateId }, { select: ["id"], take: 1 })
      await service.updateAffiliatePayeeProfiles({ id: profile.id, ...data } as never)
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
          "method",
          "net_amount",
          "destination",
          "approved_at",
          "approved_by",
          "xendit_payout_id",
          "xendit_status",
          "entry_ids",
        ],
        filters: { id },
      })
      return row as Record<string, any>
    }

    // idempotency_key เป็น column ของ notification แต่ NotificationDTO ยังไม่ประกาศ (แบบ src/lib/ops-alert.ts)
    const opsAlerts = async () =>
      (await getContainer()
        .resolve(Modules.NOTIFICATION)
        .listNotifications({ to: OPS_EMAIL }, { select: ["id", "data", "idempotency_key"] as any })) as unknown as {
        id: string
        data: Record<string, unknown>
        idempotency_key: string
      }[]

    const expectNoPii = (value: unknown) => {
      const json = typeof value === "string" ? value : JSON.stringify(value)
      expect(json).not.toContain(ACCOUNT_NUMBER)
      expect(json).not.toContain(ACCOUNT_NAME)
      // spec 13 กฎ 13 (KYC-5a): ชื่อ/ที่อยู่ของผู้รับใน snapshot ไม่หลุดไป log/error/alert
      expect(json).not.toContain(PAYEE_ADDRESS.address_line)
      expect(json).not.toContain(PAYEE_ADDRESS.subdistrict)
    }

    describe("AC-401 destination_preview ของ GET /admin/affiliate/payouts/:id (XP-N8 กฎ 30, 17)", () => {
      const getPayout = (id: string, query = "") => call(api.get(`/admin/affiliate/payouts/${id}${query}`, { headers: admin }))

      it("AC-421 requested + profile ครบ verified → ปลายทางจาก profile แบบ mask (ไม่ขึ้นกับ fields ที่ขอ) และ response ไม่มีเลขบัญชีเต็ม", async () => {
        const { payoutId } = await seedRequested()
        const expected = {
          account_type: "BANK_ACCOUNT",
          bank_code: PAYEE_BANK.bank_code,
          account_last4: ACCOUNT_NUMBER.slice(-4),
          account_name: ACCOUNT_NAME,
        }
        for (const query of ["", "?fields=id"]) {
          const res = await getPayout(payoutId, query)
          expect(res.status).toBe(200)
          expect(res.data.payout.destination_preview).toEqual(expected)
          expect(JSON.stringify(res.data)).not.toContain(ACCOUNT_NUMBER)
        }
      })

      it("AC-421 profile ไม่ verified / bank_code ถูกถอด → null; หลัง approve (มี destination) → null และ destination แบบ mask เดิม", async () => {
        const { ann, payoutId } = await seedRequested()
        await updatePayee(ann.id, { verification_status: "pending_review" })
        let res = await getPayout(payoutId)
        expect(res.status).toBe(200)
        expect(res.data.payout).toHaveProperty("destination_preview", null)

        await updatePayee(ann.id, { verification_status: "verified", bank_code: "TH_NOPE" })
        res = await getPayout(payoutId)
        expect(res.data.payout).toHaveProperty("destination_preview", null)

        await updatePayee(ann.id, { bank_code: "TH_KKB" })
        expect((await approve(payoutId)).status).toBe(200)
        res = await getPayout(payoutId)
        expect(res.data.payout).toHaveProperty("destination_preview", null)
        expect(res.data.payout.destination).toEqual(expect.objectContaining({ account_last4: ACCOUNT_NUMBER.slice(-4) }))
        expect(JSON.stringify(res.data)).not.toContain(ACCOUNT_NUMBER)
      })

      it("payout manual draft → null; GET /admin/affiliate/payouts (list) ไม่มี key destination_preview", async () => {
        const bob = await service.createAffiliates({ email: "bob@example.com", name: "bob", code: "bob", status: "active" })
        // spec 13 กฎ 25 (KYC-12a): ทาง manual ต้อง profile ครบ + verified
        await createVerifiedPayeeProfile(getContainer(), api, bob.id)
        await service.createAffiliateCommissionEntries([
          { affiliate_id: bob.id, program_id: "affprog_xp5a", order_id: "o9", line_item_id: "o9_line", amount: 700, currency: "thb", status: "approved" },
        ])
        const created = await call(
          api.post(
            "/admin/affiliate/payouts",
            { affiliate_id: bob.id, period_from: new Date(Date.now() - 30 * DAY).toISOString(), period_to: new Date(Date.now() + DAY).toISOString() },
            { headers: admin }
          )
        )
        expect(created.status).toBe(200)
        const draft = await getPayout(created.data.payout.id)
        expect(draft.data.payout).toHaveProperty("destination_preview", null)

        await seedRequested()
        const list = await call(api.get("/admin/affiliate/payouts", { headers: admin }))
        expect(list.status).toBe(200)
        expect(list.data.payouts.length).toBe(2)
        for (const payout of list.data.payouts) {
          expect(payout).not.toHaveProperty("destination_preview")
        }
      })
    })

    describe("อนุมัติสำเร็จ (กฎ 8, 10, 11)", () => {
      it("AC-380: requested → 200 processing, approved_by = admin, create 1 ครั้ง key = payout id, จำนวน = net_amount × 100", async () => {
        const { payoutId } = await seedRequested()

        const res = await approve(payoutId)
        expect(res.status).toBe(200)
        expect(res.data.payout).toEqual(expect.objectContaining({ id: payoutId, status: "processing" }))
        // admin response: destination แบบ mask (เลขเหลือ 4 ตัวท้าย; ชื่อบัญชีแสดงได้ในฝั่ง admin — หัวข้อ API) (กฎ 17)
        expect(JSON.stringify(res.data)).not.toContain(ACCOUNT_NUMBER)
        expect(res.data.payout.destination).toEqual(expect.objectContaining({ account_last4: "7890", bank_code: "TH_KKB" }))

        const row = await payoutRow(payoutId)
        expect(row.status).toBe("processing")
        expect(row.approved_by).toBe(adminId)
        expect(row.approved_at).toBeTruthy()
        // AC-421 (spec 13 กฎ 9; spec 12 กฎ 42): snapshot = บัญชีจาก profile + recipient
        expect(row.destination).toEqual(EXPECTED_DESTINATION)
        // admin response ของ payout ไม่มี recipient (ชื่อ/ที่อยู่ — spec 13 กฎ 13)
        expect(res.data.payout.destination).not.toHaveProperty("recipient")
        expect(JSON.stringify(res.data)).not.toContain(PAYEE_ADDRESS.address_line)

        const stats = await getMock().stats()
        expect(stats.creates).toEqual({ [payoutId]: 1 })
        const [sent] = await getMock().findByReference(payoutId)
        // AC-421 (กฎ 10): body ที่ mock ได้มีชื่อ/ที่อยู่ไทยตาม mapping (mock บังคับ city + street_line_1 — กฎ 21)
        expect(sent.recipient).toEqual(
          expect.objectContaining({
            type: "INDIVIDUAL",
            given_name: "ทดสอบ",
            surname: "ระบบ",
            address: {
              street_line_1: PAYEE_ADDRESS.address_line,
              street_line_2: "แขวงพระบรมมหาราชวัง",
              city: "เขตพระนคร",
              province_state: "กรุงเทพมหานคร",
              postal_code: "10200",
              country: "TH",
            },
          })
        )
        expect(sent.recipient.account_details).toEqual(
          expect.objectContaining({ account_number: ACCOUNT_NUMBER, account_holder_name: ACCOUNT_NAME })
        )
        expect(sent.destination_amount).toBe(53450)
        expect(MathBN.eq(MathBN.mult(row.net_amount, 100), sent.destination_amount)).toBe(true)
        expect(sent.destination_currency).toBe("THB")
        expect(row.xendit_payout_id).toBe(sent.payout_id)
        expect(row.xendit_status).toBe("ACCEPTED")
      })

      it("ขอ lock affiliate-payout:<affiliate_id> แล้ว affiliate-payout-paid:<payout_id> เป็นคนละครั้งตามลำดับ (LINE-N1)", async () => {
        const { ann, payoutId } = await seedRequested()
        const locking = getContainer().resolve(Modules.LOCKING)
        const acquired: (string | string[])[] = []
        const original = locking.acquire.bind(locking)
        const spy = jest.spyOn(locking, "acquire").mockImplementation(async (keys: string | string[], args?: any) => {
          acquired.push(keys)
          return original(keys, args)
        })
        try {
          expect((await approve(payoutId)).status).toBe(200)
        } finally {
          spy.mockRestore()
        }
        expect(acquired).toEqual([`affiliate-payout:${ann.id}`, `affiliate-payout-paid:${payoutId}`])
      })
    })

    describe("ถอนซ้ำไม่ได้ (กฎ 9, 12)", () => {
      it("AC-380: approve พร้อมกัน 2 ครั้ง → 1×200 + 1×400 AFFILIATE_PAYOUT_NOT_REQUESTED และ create ต่อ key = 1", async () => {
        const { payoutId } = await seedRequested()
        // หน่วงการอ่าน payout ให้สอง request อ่านซ้อนกันแน่นอนถ้าไม่มี lock
        const original = service.retrieveAffiliatePayout.bind(service)
        const slow = jest.spyOn(service, "retrieveAffiliatePayout").mockImplementation(async (...args: any[]) => {
          const row = await (original as any)(...args)
          await new Promise((r) => setTimeout(r, 300))
          return row
        })
        let results: HttpResult[]
        try {
          results = await Promise.all([approve(payoutId), approve(payoutId)])
        } finally {
          slow.mockRestore()
        }
        expect(results.map((r) => r.status).sort()).toEqual([200, 400])
        expect(results.find((r) => r.status === 400)!.data.code).toBe("AFFILIATE_PAYOUT_NOT_REQUESTED")
        expect((await getMock().stats()).creates).toEqual({ [payoutId]: 1 })
        expect((await payoutRow(payoutId)).status).toBe("processing")
      })

      it("approve ∥ reject ของ payout เดียวกัน → 1×200 + 1×400 NOT_REQUESTED, สถานะตามฝั่งที่ชนะ, create ≤ 1 (ตรวจสถานะใต้ lock — review #853)", async () => {
        const { headers, payoutId } = await seedRequested()
        // mock หน่วงคำตอบ create (ยังไม่เกิน timeout) ให้ approve ถือ lock นานพอที่ reject จะซ้อนแน่นอน
        await getMock().failNext({ when: "after", delay_ms: 800 })

        const [approved, rejected] = await Promise.all([
          approve(payoutId),
          call(api.post(`/admin/affiliate/payouts/${payoutId}/reject`, { reason: "race" }, { headers: admin })),
        ])
        expect([approved.status, rejected.status].sort()).toEqual([200, 400])
        const loser = approved.status === 200 ? rejected : approved
        expect(loser.data.code).toBe("AFFILIATE_PAYOUT_NOT_REQUESTED")

        const row = await payoutRow(payoutId)
        const creates = (await getMock().stats()).creates[payoutId] ?? 0
        expect(creates).toBeLessThanOrEqual(1)
        const quote = await call(api.get("/affiliate/me/withdrawable", { headers }))
        if (approved.status === 200) {
          // เงินถูกส่งโอนแล้ว → payout ต้องไม่เป็น rejected และ entry ยังถูกจอง (ถอนซ้ำไม่ได้)
          expect(row.status).toBe("processing")
          expect(creates).toBe(1)
          expect(row.xendit_payout_id).toBeTruthy()
          expect(quote.data.open_payout_id).toBe(payoutId)
          expect(MathBN.eq(quote.data.amount, 0)).toBe(true)
        } else {
          expect(row.status).toBe("rejected")
          expect(creates).toBe(0)
          expect(quote.data.open_payout_id).toBeNull()
          expect(MathBN.eq(quote.data.amount, 550)).toBe(true)
        }
      })

      it("approve payout manual draft / paid → 400 AFFILIATE_PAYOUT_NOT_REQUESTED และไม่เรียก Xendit", async () => {
        const ann = await service.createAffiliates({
          email: "bob@example.com",
          name: "bob",
          code: "bob",
          status: "active",
        })
        // spec 13 กฎ 25 (KYC-12a): ทาง manual ต้อง profile ครบ + verified
        await createVerifiedPayeeProfile(getContainer(), api, ann.id)
        await service.createAffiliateCommissionEntries([
          {
            affiliate_id: ann.id,
            program_id: "affprog_xp5a",
            order_id: "o9",
            line_item_id: "o9_line",
            amount: 700,
            currency: "thb",
            status: "approved",
          },
        ])
        const created = await call(
          api.post(
            "/admin/affiliate/payouts",
            {
              affiliate_id: ann.id,
              period_from: new Date(Date.now() - 30 * DAY).toISOString(),
              period_to: new Date(Date.now() + DAY).toISOString(),
            },
            { headers: admin }
          )
        )
        expect(created.status).toBe(200)
        const draftId = created.data.payout.id

        const draft = await approve(draftId)
        expect(draft.status).toBe(400)
        expect(draft.data.code).toBe("AFFILIATE_PAYOUT_NOT_REQUESTED")

        expect((await call(api.post(`/admin/affiliate/payouts/${draftId}/mark-paid`, {}, { headers: admin }))).status).toBe(200)
        const paid = await approve(draftId)
        expect(paid.status).toBe(400)
        expect(paid.data.code).toBe("AFFILIATE_PAYOUT_NOT_REQUESTED")
        expect((await getMock().stats()).total_creates).toBe(0)
      })

      it("Ann ถูก suspend หลังขอ → 400 AFFILIATE_NOT_ACTIVE, payout ยัง requested, ไม่เรียก Xendit", async () => {
        const { ann, payoutId } = await seedRequested()
        await service.updateAffiliates({ id: ann.id, status: "suspended" })

        const res = await approve(payoutId)
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_NOT_ACTIVE")
        const row = await payoutRow(payoutId)
        expect(row.status).toBe("requested")
        expect(row.approved_by).toBeNull()
        expect((await getMock().stats()).total_creates).toBe(0)
      })

      it("ไม่มี token admin → 401", async () => {
        const { payoutId, headers } = await seedRequested()
        expect((await call(api.post(`/admin/affiliate/payouts/${payoutId}/approve`, {}))).status).toBe(401)
        expect((await approve(payoutId, headers)).status).toBe(401)
        expect((await payoutRow(payoutId)).status).toBe("requested")
      })
    })

    // XP-N14 (AC-412, กฎ 37d) → XP-N17 (AC-427, กฎ 41c, 41g): ปลายทางเหลือบัญชีธนาคาร เพดานค่าเดียว 700,000 ตรวจใต้ lock ก่อนเขียน
    // payout requested ที่ destination เป็น PromptPay (snapshot ก่อน XP-N17 — ไม่มี data migration) ใส่ผ่าน service ตรง
    describe("ปลายทาง PromptPay เดิมและเพดานยอดสุทธิ (AC-412, AC-427)", () => {
      const PROMPTPAY_DESTINATION = { account_type: "MOBILE_NO", account_number: "0812345678", account_name: ACCOUNT_NAME }

      it("AC-427 destination PromptPay เดิม → approve 400 XENDIT_PAYOUT_REJECTED (invalid_request) ไม่เขียน payout เลย ไม่เรียก Xendit; reject ได้", async () => {
        const { payoutId } = await seedRequested()
        await service.updateAffiliatePayouts({ id: payoutId, destination: PROMPTPAY_DESTINATION as never })

        // review #899: ตรวจชนิดปลายทางก่อนเขียน — ไม่มีการเขียน processing แล้ว compensate (บทเรียน #813)
        const writes: unknown[] = []
        const original = service.updateAffiliatePayouts.bind(service)
        const spy = jest.spyOn(service, "updateAffiliatePayouts").mockImplementation(async (...args: any[]) => {
          writes.push(args[0])
          return (original as any)(...args)
        })
        let res: HttpResult
        try {
          res = await approve(payoutId)
        } finally {
          spy.mockRestore()
        }
        expect(writes).toEqual([])
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("XENDIT_PAYOUT_REJECTED")
        expect(res.data.message).toContain("invalid_request")
        expect(JSON.stringify(res.data)).not.toContain(PROMPTPAY_DESTINATION.account_number)
        expectNoPii(res.data)

        const row = await payoutRow(payoutId)
        expect(row.status).toBe("requested")
        expect(row.approved_by).toBeNull()
        expect(row.xendit_payout_id).toBeNull()
        expect((await getMock().stats()).total_creates).toBe(0)

        const rejected = await call(api.post(`/admin/affiliate/payouts/${payoutId}/reject`, {}, { headers: admin }))
        expect(rejected.status).toBe(200)
        expect((await payoutRow(payoutId)).status).toBe("rejected")
      })

      // review #915 nit 1 (spec 13 กฎ 10; บทเรียน #813): snapshot ธนาคารที่ส่งไม่ได้ (ไม่มี recipient / city ว่าง) ปฏิเสธก่อนเขียนแบบเดียวกับ PromptPay เดิม
      it.each([
        ["ไม่มี recipient (snapshot ก่อน KYC-5a)", (d: Record<string, any>) => ({ ...d, recipient: undefined })],
        ["recipient.address.city ว่าง", (d: Record<string, any>) => ({ ...d, recipient: { ...d.recipient, address: { ...d.recipient.address, city: "" } } })],
      ])("AC-421 destination ธนาคาร %s → approve 400 XENDIT_PAYOUT_REJECTED (invalid_request) ไม่เขียน payout ไม่เรียก Xendit", async (_label, patch) => {
        const { ann, payoutId } = await seedRequested()
        const profile = (await service.listAffiliatePayeeProfiles({ affiliate_id: ann.id }))[0]
        await service.updateAffiliatePayouts({ id: payoutId, destination: patch(toPayeeDestination(profile as never)) as never })

        const writes: unknown[] = []
        const original = service.updateAffiliatePayouts.bind(service)
        const spy = jest.spyOn(service, "updateAffiliatePayouts").mockImplementation(async (...args: any[]) => {
          writes.push(args[0])
          return (original as any)(...args)
        })
        let res: HttpResult
        try {
          res = await approve(payoutId)
        } finally {
          spy.mockRestore()
        }
        expect(writes).toEqual([])
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("XENDIT_PAYOUT_REJECTED")
        expect(res.data.message).toContain("invalid_request")
        expectNoPii(res.data)

        const row = await payoutRow(payoutId)
        expect(row.status).toBe("requested")
        expect(row.approved_by).toBeNull()
        expect(row.xendit_payout_id).toBeNull()
        expect((await getMock().stats()).total_creates).toBe(0)
      })

      it("AC-427 destination PromptPay เดิม สุทธิ ฿1,000,000 → 400 ABOVE_MAXIMUM 700000 (ไม่มีเพดาน 2,000,000) คง requested ไม่เรียก Xendit", async () => {
        const { payoutId } = await seedRequested()
        await service.updateAffiliatePayouts({
          id: payoutId,
          net_amount: "1000000" as unknown as number,
          destination: PROMPTPAY_DESTINATION as never,
        })

        const res = await approve(payoutId)
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM")
        expect(res.data.message).toContain("700000")
        expectNoPii(res.data)
        expect((await payoutRow(payoutId)).status).toBe("requested")
        expect((await getMock().stats()).total_creates).toBe(0)
      })

      // spec 13 AC-421 (กฎ 8; spec 12 กฎ 9, 42): affiliate แก้ข้อมูลหลังขอถอน → กลับ pending_review (กฎ 20) → อนุมัติไม่ได้จนแอดมิน verify ใหม่
      it("AC-421 profile กลับเป็น pending_review (ไม่มี destination) → approve 400 AFFILIATE_PAYOUT_INFO_REQUIRED ไม่เขียน ไม่เรียก Xendit", async () => {
        const { ann, payoutId } = await seedRequested()
        await updatePayee(ann.id, { verification_status: "pending_review", verified_at: null, verified_by: null })

        const res = await approve(payoutId)
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_PAYOUT_INFO_REQUIRED")
        expectNoPii(res.data)
        const row = await payoutRow(payoutId)
        expect(row.status).toBe("requested")
        expect(row.destination).toBeNull()
        expect((await getMock().stats()).total_creates).toBe(0)
      })
    })

    // review #854: สองทางที่กันไม่ให้คืน requested หลังคำสั่งโอนถึง Xendit แล้ว (คืน requested → reject → entry คืน → ถอน/จ่ายซ้ำ)
    describe("หลัง Xendit รับคำสั่งแล้ว ห้ามย้อนกลับเป็น requested (กฎ 11, 12)", () => {
      it("บันทึก xendit_payout_id ลง DB ล้ม → 200 processing, id null, create 1 ครั้ง, entry ยังจอง และ reject ได้ 400", async () => {
        const { headers, payoutId } = await seedRequested()
        const original = service.updateAffiliatePayouts.bind(service)
        const spy = jest.spyOn(service, "updateAffiliatePayouts").mockImplementation(async (...args: any[]) => {
          if (args[0] && typeof args[0] === "object" && "xendit_payout_id" in args[0]) {
            throw new Error("xp5a forced db failure")
          }
          return (original as any)(...args)
        })
        let res: HttpResult
        try {
          res = await approve(payoutId)
        } finally {
          spy.mockRestore()
        }
        expect(res.status).toBe(200)
        const row = await payoutRow(payoutId)
        expect(row.status).toBe("processing")
        expect(row.xendit_payout_id).toBeNull()
        expect(row.approved_by).toBe(adminId)
        expect((await getMock().stats()).creates).toEqual({ [payoutId]: 1 })
        const quote = await call(api.get("/affiliate/me/withdrawable", { headers }))
        expect(quote.data.open_payout_id).toBe(payoutId)
        expect(MathBN.eq(quote.data.amount, 0)).toBe(true)

        const rejected = await call(api.post(`/admin/affiliate/payouts/${payoutId}/reject`, {}, { headers: admin }))
        expect(rejected.status).toBe(400)
        expect(rejected.data.code).toBe("AFFILIATE_PAYOUT_NOT_REQUESTED")
      })

      it("ปล่อย lock ล้มหลังส่งโอนสำเร็จ → 200 processing + มี xendit_payout_id (ไม่ compensate)", async () => {
        const { payoutId } = await seedRequested()
        const locking = getContainer().resolve(Modules.LOCKING)
        const spy = jest.spyOn(locking, "release").mockImplementation(async () => {
          throw new Error("xp5a forced release failure")
        })
        let res: HttpResult
        try {
          res = await approve(payoutId)
        } finally {
          spy.mockRestore()
        }
        expect(res.status).toBe(200)
        const row = await payoutRow(payoutId)
        expect(row.status).toBe("processing")
        expect(row.xendit_payout_id).toBeTruthy()
        expect((await getMock().stats()).creates).toEqual({ [payoutId]: 1 })
      })
    })

    describe("Xendit ปฏิเสธถาวร (กฎ 8, 11)", () => {
      it("AC-380/AC-421: mock 400 → API 400 XENDIT_PAYOUT_REJECTED, payout กลับ requested, destination คงเดิม; แก้ profile แล้ว destination_preview = null (AC-409) และ approve ใหม่ → body เท่าครั้งแรกทุกตัวอักษร", async () => {
        const { ann, headers, payoutId } = await seedRequested()
        // "after" = mock บันทึก body ไว้แล้วค่อยตอบ 400 — ครั้งถัดไป body ต่างจะได้ 409 DUPLICATE_ERROR, body เดิมได้ payout เดิม
        await getMock().failNext({ when: "after", status: 400, error_code: "API_VALIDATION_ERROR" })

        const { result: rejected, logs } = await captureLogs(() => approve(payoutId))
        expect(rejected.status).toBe(400)
        expect(rejected.data.code).toBe("XENDIT_PAYOUT_REJECTED")
        expect(rejected.data.message).toContain("API_VALIDATION_ERROR")
        expectNoPii(rejected.data)
        expectNoPii(logs.join("\n"))

        const back = await payoutRow(payoutId)
        expect(back.status).toBe("requested")
        expect(back.approved_at).toBeNull()
        expect(back.approved_by).toBeNull()
        expect(back.xendit_payout_id).toBeNull()
        expect(back.destination).toEqual(expect.objectContaining({ account_number: ACCOUNT_NUMBER }))
        // entry ยังถูกจองโดยคำขอนี้ (requested — กฎ 2) ไม่ถูกปล่อยหรือจองซ้ำ
        const quote = await call(api.get("/affiliate/me/withdrawable", { headers }))
        expect(quote.data.open_payout_id).toBe(payoutId)
        expect(MathBN.eq(quote.data.amount, 0)).toBe(true)

        // body ครั้งแรกที่ mock บันทึก (ก่อนตอบ 400)
        const [first] = await getMock().findByReference(payoutId)
        expect(first.recipient.address.city).toBe("เขตพระนคร")

        // affiliate แก้บัญชี/ชื่อ/ที่อยู่หลังอนุมัติครั้งแรก (แล้วแอดมิน verify ใหม่) — ต้องไม่กระทบปลายทางของ payout นี้ (กฎ 8; spec 13 กฎ 9)
        await updatePayee(ann.id, {
          bank_code: "TH_SCB",
          bank_account_number: NEW_ACCOUNT_NUMBER,
          first_name: "เปลี่ยน",
          last_name: "ชื่อใหม่",
          address_line: "1 ถนนใหม่",
          subdistrict: "ศรีภูมิ",
          district: "เมืองเชียงใหม่",
          province: "เชียงใหม่",
          postal_code: "50200",
        })

        // AC-409 (1), กฎ 30: requested แต่มี destination แล้ว (snapshot ครั้งแรก) → ไม่ preview profile ใหม่ (TH_SCB พร้อมโอน)
        const detail = await call(api.get(`/admin/affiliate/payouts/${payoutId}`, { headers: admin }))
        expect(detail.status).toBe(200)
        expect(detail.data.payout.status).toBe("requested")
        expect(detail.data.payout.destination).toEqual(
          expect.objectContaining({ bank_code: "TH_KKB", account_last4: ACCOUNT_NUMBER.slice(-4) })
        )
        expect(detail.data.payout).toHaveProperty("destination_preview", null)
        expect(JSON.stringify(detail.data)).not.toContain(ACCOUNT_NUMBER)
        expect(JSON.stringify(detail.data)).not.toContain(NEW_ACCOUNT_NUMBER)

        const again = await approve(payoutId)
        expect(again.status).toBe(200)
        expect(again.data.payout.status).toBe("processing")
        const sent = await getMock().findByReference(payoutId)
        expect(sent).toHaveLength(1)
        expect(sent[0].recipient.account_details.account_number).toBe(ACCOUNT_NUMBER)
        // AC-421: ส่งซ้ำได้ body เดิมทุกตัวอักษร (mock ตอบ 409 ถ้า body ต่าง — กฎ 8) และไม่มีค่าใหม่ของ profile
        expect(JSON.stringify(sent[0].recipient)).toBe(JSON.stringify(first.recipient))
        expect(JSON.stringify(sent[0])).not.toMatch(/เปลี่ยน|เชียงใหม่|ถนนใหม่/)
        expect((await getMock().stats()).creates).toEqual({ [payoutId]: 2 })
        const row = await payoutRow(payoutId)
        expect(row.xendit_payout_id).toBe(sent[0].payout_id)
        expect(row.destination).toEqual(EXPECTED_DESTINATION)
      })
    })

    describe("ผลไม่แน่ชัด (กฎ 11, 12c)", () => {
      it("AC-380: mock บันทึกแล้วตอบ 503 → API 200 processing, xendit_payout_id null, mock มี 1 รายการ; approve ซ้ำไม่ส่ง create", async () => {
        const { headers, payoutId } = await seedRequested()
        await getMock().failNext({ when: "after", status: 503 })

        const { result: res, logs } = await captureLogs(() => approve(payoutId))
        expect(res.status).toBe(200)
        expect(res.data.payout.status).toBe("processing")
        expectNoPii(logs.join("\n"))
        const row = await payoutRow(payoutId)
        expect(row.status).toBe("processing")
        expect(row.xendit_payout_id).toBeNull()
        expect(row.approved_by).toBe(adminId)
        expect(await getMock().findByReference(payoutId)).toHaveLength(1)

        // ห้ามคืน entry — ยังถูกจองโดย payout processing
        const quote = await call(api.get("/affiliate/me/withdrawable", { headers }))
        expect(quote.data.open_payout_id).toBe(payoutId)
        expect(MathBN.eq(quote.data.amount, 0)).toBe(true)

        // ส่ง create ซ้ำได้จาก job (XP-7) เท่านั้น — approve ซ้ำถูกปฏิเสธ
        const again = await approve(payoutId)
        expect(again.status).toBe(400)
        expect(again.data.code).toBe("AFFILIATE_PAYOUT_NOT_REQUESTED")
        expect((await getMock().stats()).creates).toEqual({ [payoutId]: 1 })
      })

      it("AC-380: mock หน่วงเกิน timeout (บันทึกแล้ว) → API 200 processing, xendit_payout_id null, mock มี 1 รายการ", async () => {
        const { payoutId } = await seedRequested()
        await getMock().failNext({ when: "after", delay_ms: 4000 })

        const res = await approve(payoutId)
        expect(res.status).toBe(200)
        const row = await payoutRow(payoutId)
        expect(row.status).toBe("processing")
        expect(row.xendit_payout_id).toBeNull()
        expect(await getMock().findByReference(payoutId)).toHaveLength(1)
        expect((await getMock().stats()).creates).toEqual({ [payoutId]: 1 })
      })

      it("AC-380: mock 409 DUPLICATE_ERROR → processing + ops alert duplicate_risk (ไม่มีข้อมูลบัญชี)", async () => {
        const { ann, payoutId } = await seedRequested()
        await getMock().failNext({ when: "before", status: 409, error_code: "DUPLICATE_ERROR" })

        const res = await approve(payoutId)
        expect(res.status).toBe(200)
        const row = await payoutRow(payoutId)
        expect(row.status).toBe("processing")
        expect(row.xendit_payout_id).toBeNull()

        const alerts = await opsAlerts()
        expect(alerts).toHaveLength(1)
        expect(alerts[0].idempotency_key).toBe(`xendit-payout:${payoutId}:duplicate_risk:conflict_409`)
        expect(alerts[0].data).toEqual(expect.objectContaining({ payout_id: payoutId, affiliate_id: ann.id }))
        expect(JSON.stringify(alerts[0].data)).toContain("เสี่ยงจ่ายซ้ำ")
        expectNoPii(alerts[0])
      })
    })
  },
})
