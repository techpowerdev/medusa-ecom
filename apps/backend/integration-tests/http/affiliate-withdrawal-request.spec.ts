import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createStep, createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, MathBN, Modules } from "@medusajs/framework/utils"
import { createCustomerAccountWorkflow } from "@medusajs/medusa/core-flows"
import winston from "winston"
import { createAdminUser } from "../helpers/admin"
import { affiliateHeaders } from "../helpers/affiliate"
import {
  createVerifiedPayeeProfile,
  PAYEE_ACCOUNT_NUMBER,
  PAYEE_ADDRESS,
  PAYEE_BANK,
  PAYEE_TAX_ID,
} from "../helpers/affiliate-payee"
import { setAffiliateSettings } from "../helpers/affiliate-settings"
import { useXenditMock } from "../helpers/xendit"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import AffiliateModuleService from "../../src/modules/affiliate/service"
import { WITHDRAWAL_FEE_INVALID_LOG } from "../../src/modules/affiliate/utils/withdrawal-fee"
import {
  rejectAffiliateWithdrawalStep,
  type RejectAffiliateWithdrawalInput,
} from "../../src/workflows/affiliate/affiliate-withdrawal"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(180 * 1000)

// module xendit_payout ลงทะเบียนตาม XENDIT_SECRET_KEY (กฎ 19) — mock ตั้ง env ก่อน runner บูต
const getMock = useXenditMock()

type HttpResult = { status: number; data: any }

const DAY = 24 * 60 * 60 * 1000
// ข้อมูลรับเงินปลอม — ใช้ตรวจว่าไม่หลุดออก response ของ portal (กฎ 6, 17)
// spec 13 KYC-5a (spec 12 กฎ 42): บัญชีอยู่ใน profile (helper สร้างครบ + verified)
const ACCOUNT_NUMBER = PAYEE_ACCOUNT_NUMBER
const ACCOUNT_NAME = PAYEE_BANK.account_name

// XP-N3 (AC-395, review #853): step หลัง reject-affiliate-withdrawal ล้ม → compensation คืน requested + ล้าง rejection_reason
const failAfterRejectStep = createStep("xp-n3-fail-after-reject", async () => {
  throw new Error("xp-n3 forced failure")
})
const rejectThenFailWorkflow = createWorkflow("xp-n3-reject-then-fail", function (input: RejectAffiliateWithdrawalInput) {
  const payout = rejectAffiliateWithdrawalStep(input)
  failAfterRejectStep()
  return new WorkflowResponse(payout)
})

// spec 12 XP-4 (AC-378, AC-379; กฎ 3–6, 12d, 18, 19, 22): portal ขอถอน — GET /affiliate/me/withdrawable + POST /affiliate/me/withdrawals
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer, dbConnection }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let service: AffiliateModuleService
    let admin: Record<string, string>

    beforeEach(async () => {
      service = getContainer().resolve(AFFILIATE_MODULE)
      admin = (await createAdminUser(getContainer())).headers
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

    // XP-N19 (กฎ 43a): ไม่ตั้งอัตราหักภาษี = ปิดการถอน — เคสเดิมตั้ง "0" (ค่าที่คาดเดิมไม่เปลี่ยน)
    const setFee = async (fee: string, whtRate = "0") => {
      await setAffiliateSettings(api, admin, { withdrawal_fee: fee, withdrawal_wht_rate: whtRate })
    }

    const entry = (affiliateId: string, orderId: string, amount: number | string, extra: Record<string, unknown> = {}) => ({
      affiliate_id: affiliateId,
      program_id: "affprog_xp4",
      order_id: orderId,
      line_item_id: `${orderId}_line`,
      amount: amount as number,
      currency: "thb",
      status: "approved" as const,
      ...extra,
    })

    /** affiliate + profile ครบ verified ผ่าน helper (AC-421) — `payee` = override ของ profile, `null` = ไม่มีแถว profile */
    const createReadyAffiliate = async (
      data: {
        email: string
        name: string
        code: string
        status: "active" | "pending" | "suspended"
      },
      payee: Record<string, unknown> | null = {}
    ) => {
      const affiliate = await service.createAffiliates(data as never)
      if (payee) {
        await createVerifiedPayeeProfile(getContainer(), api, affiliate.id, payee)
      }
      return affiliate as unknown as { id: string }
    }

    /** Ann active: approved ฿300 + ฿250 + reversed −฿20 ของ line ที่ approved = ฿530 (AC-378) */
    const seedAnn = async (
      options: {
        status?: "active" | "pending" | "suspended"
        payee?: Record<string, unknown> | null
      } = {}
    ) => {
      const ann = await createReadyAffiliate(
        {
          email: "ann@example.com",
          name: "ann",
          code: "ann",
          status: options.status ?? "active",
        },
        options.payee === undefined ? {} : options.payee
      )
      const entries = await service.createAffiliateCommissionEntries([
        entry(ann.id, "o1", 300),
        entry(ann.id, "o2", 250),
        entry(ann.id, "o1", -20, { status: "reversed" }),
      ])
      return { ann, entries, headers: affiliateHeaders(getContainer(), ann.id) }
    }

    const getWithdrawable = (headers: Record<string, string>) => call(api.get("/affiliate/me/withdrawable", { headers }))
    const postWithdrawal = (headers: Record<string, string>, body: unknown = { expected_amount: "530", expected_fee: "15", expected_wht_amount: "0" }) =>
      call(api.post("/affiliate/me/withdrawals", body, { headers }))

    const payoutsOf = async (affiliateId: string) => {
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "affiliate_payout",
        fields: ["id", "status", "method", "amount", "fee", "net_amount", "entry_ids"],
        filters: { affiliate_id: affiliateId },
      })
      return data
    }

    const expectNoPii = (body: unknown) => {
      const json = JSON.stringify(body)
      expect(json).not.toContain(ACCOUNT_NUMBER)
      expect(json).not.toContain(ACCOUNT_NAME)
    }

    describe("GET /affiliate/me/withdrawable (กฎ 3, 6, 19, 22)", () => {
      it("AC-378: ฿530, ค่าธรรมเนียม 15 → net 515 + ปลายทาง mask (ธนาคาร)", async () => {
        await setFee("15")
        const { headers } = await seedAnn()

        const res = await getWithdrawable(headers)
        expect(res.status).toBe(200)
        const body = res.data
        expect(body).toEqual(
          expect.objectContaining({
            enabled: true,
            currency_code: "thb",
            payout_ready: true,
            open_payout_id: null,
            destination_hint: { label: "กสิกรไทย", account_last4: "7890" },
          })
        )
        expect(MathBN.eq(body.amount, 530)).toBe(true)
        expect(MathBN.eq(body.fee, 15)).toBe(true)
        expect(MathBN.eq(body.net_amount, 515)).toBe(true)
        expect(MathBN.eq(body.minimum, 500)).toBe(true)
        expectNoPii(body)
      })

      // spec 13 AC-421 (กฎ 8; spec 12 กฎ 42): ความพร้อม = profile ครบ + verified
      it("AC-421 profile ไม่ verified → payout_ready false, payee_missing [\"verification\"], POST → 400 AFFILIATE_PAYOUT_INFO_REQUIRED", async () => {
        await setFee("15")
        const { ann, headers } = await seedAnn({ payee: { verification_status: "pending_review" } })
        const res = await getWithdrawable(headers)
        expect(res.status).toBe(200)
        // ป้ายปลายทางมาจากก้อน bank ของ profile (กฎ 6, 42b) — ไม่ขึ้นกับการตรวจของแอดมิน
        expect(res.data).toEqual(
          expect.objectContaining({
            enabled: true,
            payout_ready: false,
            payee_missing: ["verification"],
            destination_hint: { label: "กสิกรไทย", account_last4: ACCOUNT_NUMBER.slice(-4) },
          })
        )
        expectNoPii(res.data)

        const post = await postWithdrawal(headers)
        expect(post.status).toBe(400)
        expect(post.data.code).toBe("AFFILIATE_PAYOUT_INFO_REQUIRED")
        expectNoPii(post.data)
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it("AC-421 ไม่มีแถว profile → payout_ready false, payee_missing เต็ม, hint null, POST → 400", async () => {
        await setFee("15")
        const { ann, headers } = await seedAnn({ payee: null })
        const res = await getWithdrawable(headers)
        expect(res.data).toEqual(expect.objectContaining({ payout_ready: false, destination_hint: null, maximum_net: "700000" }))
        expect(res.data.payee_missing).toEqual(expect.arrayContaining(["name", "bank_account", "verification"]))
        expectNoPii(res.data)

        const post = await postWithdrawal(headers)
        expect(post.status).toBe(400)
        expect(post.data.code).toBe("AFFILIATE_PAYOUT_INFO_REQUIRED")
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it("profile bank_code ถูกถอด (แก้ DB ตรง) → payee_missing [\"bank_account\"], destination_hint null และ POST → 400 AFFILIATE_PAYOUT_INFO_REQUIRED", async () => {
        await setFee("15")
        const { ann, headers } = await seedAnn()
        // KYC-7b1: helper verify ผ่าน route ของแอดมิน (ซึ่งไม่ยอมให้ verify ข้อมูลไม่ครบ) → ถอดรหัสธนาคารหลัง verify แบบแก้ DB ตรง
        const [profile] = await service.listAffiliatePayeeProfiles({ affiliate_id: ann.id })
        await service.updateAffiliatePayeeProfiles({ id: profile.id, bank_code: "TH_NOPE" })
        const res = await getWithdrawable(headers)
        expect(res.data).toEqual(
          expect.objectContaining({ enabled: true, payout_ready: false, payee_missing: ["bank_account"], destination_hint: null })
        )
        expectNoPii(res.data)

        const post = await postWithdrawal(headers)
        expect(post.status).toBe(400)
        expect(post.data.code).toBe("AFFILIATE_PAYOUT_INFO_REQUIRED")
        expectNoPii(post.data)
      })

      it("ยังไม่ตั้งค่าธรรมเนียม → enabled false และ POST → 400 AFFILIATE_WITHDRAWAL_UNAVAILABLE", async () => {
        const { headers } = await seedAnn()
        const res = await getWithdrawable(headers)
        expect(res.status).toBe(200)
        expect(res.data.enabled).toBe(false)

        const post = await postWithdrawal(headers)
        expect(post.status).toBe(400)
        expect(post.data.code).toBe("AFFILIATE_WITHDRAWAL_UNAVAILABLE")
        expect(await payoutsOf((await service.listAffiliates({ code: "ann" }))[0].id)).toHaveLength(0)
      })

      it("AC-377: ค่าธรรมเนียมใน DB = 900 → enabled false + log warn affiliate_withdrawal_fee_invalid", async () => {
        await setFee("15")
        const { headers } = await seedAnn()
        await dbConnection.raw(
          `UPDATE affiliate_setting SET withdrawal_fee = 900, raw_withdrawal_fee = '{"value":"900","precision":20}'::jsonb`
        )

        const logged: string[] = []
        const spies: jest.SpyInstance[] = []
        for (const Transport of [winston.transports.Console, winston.transports.Stream]) {
          const original = Transport.prototype.log!
          spies.push(
            jest.spyOn(Transport.prototype, "log").mockImplementation(function (this: unknown, info: any, next: () => void) {
              logged.push(String(info?.[Symbol.for("message")] ?? JSON.stringify(info)))
              return original.call(this, info, next)
            })
          )
        }
        let res: HttpResult
        try {
          res = await getWithdrawable(headers)
        } finally {
          spies.forEach((s) => s.mockRestore())
        }
        expect(res.status).toBe(200)
        expect(res.data.enabled).toBe(false)
        expect(logged.some((line) => line.includes(WITHDRAWAL_FEE_INVALID_LOG))).toBe(true)
      })

      it.each(["suspended", "pending"] as const)("Ann %s → 403 ทั้ง GET และ POST", async (status) => {
        await setFee("15")
        const { ann, headers } = await seedAnn({ status })
        expect((await getWithdrawable(headers)).status).toBe(403)
        expect((await postWithdrawal(headers)).status).toBe(403)
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it("ไม่มี token / token customer → 401", async () => {
        await setFee("15")
        await seedAnn()
        expect((await call(api.get("/affiliate/me/withdrawable"))).status).toBe(401)
        expect((await call(api.post("/affiliate/me/withdrawals", { expected_amount: "530", expected_fee: "15", expected_wht_amount: "0" }))).status).toBe(401)

        const customer = { email: "xp4-cust@example.com", password: "cust-password" }
        const { authIdentity } = await getContainer().resolve(Modules.AUTH).register("emailpass", { body: customer })
        await createCustomerAccountWorkflow(getContainer()).run({
          input: { authIdentityId: authIdentity!.id, customerData: { email: customer.email } },
        })
        const { data } = await api.post("/auth/customer/emailpass", customer)
        const headers = { authorization: `Bearer ${data.token}` }
        expect((await getWithdrawable(headers)).status).toBe(401)
        expect((await postWithdrawal(headers)).status).toBe(401)
      })
    })

    describe("POST /affiliate/me/withdrawals (กฎ 3–5)", () => {
      it("AC-378: สร้าง payout requested แบบ xendit snapshot ค่าธรรมเนียม; เปลี่ยนค่าทีหลังไม่กระทบ; ขอซ้ำ → 409 IN_PROGRESS", async () => {
        await setFee("15")
        const { ann, entries, headers } = await seedAnn()

        const res = await postWithdrawal(headers)
        expect(res.status).toBe(200)
        const payout = res.data.payout
        expect(payout).toEqual(
          expect.objectContaining({ affiliate_id: ann.id, method: "xendit", status: "requested", currency: "thb" })
        )
        expect(MathBN.eq(payout.amount, 530)).toBe(true)
        expect(MathBN.eq(payout.fee, 15)).toBe(true)
        expect(MathBN.eq(payout.net_amount, 515)).toBe(true)
        expect(payout.requested_at).toBeTruthy()
        // portal allow-list (กฎ 18)
        for (const key of ["destination", "xendit_payout_id", "rejection_reason", "entry_ids", "reference"]) {
          expect(payout).not.toHaveProperty(key)
        }
        expectNoPii(res.data)

        const [stored] = await payoutsOf(ann.id)
        expect([...(stored.entry_ids as string[])].sort()).toEqual(entries.map((e) => e.id).sort())

        await setFee("20")
        const [after] = await payoutsOf(ann.id)
        expect(MathBN.eq(after.fee as any, 15)).toBe(true)

        const again = await postWithdrawal(headers, { expected_amount: "0", expected_fee: "20", expected_wht_amount: "0" })
        expect(again.status).toBe(409)
        expect(again.data).toEqual(expect.objectContaining({ type: "conflict", code: "AFFILIATE_WITHDRAWAL_IN_PROGRESS" }))

        const withdrawable = await getWithdrawable(headers)
        expect(withdrawable.data.open_payout_id).toBe(payout.id)
        expect(await payoutsOf(ann.id)).toHaveLength(1)
      })

      it.each([
        [{ expected_amount: "529", expected_fee: "15", expected_wht_amount: "0" }],
        [{ expected_amount: "530", expected_fee: "10", expected_wht_amount: "0" }],
      ])("ยอดไม่ตรง %j → 409 AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED (message มียอดปัจจุบัน)", async (body) => {
        await setFee("15")
        const { ann, headers } = await seedAnn()
        const res = await postWithdrawal(headers, body)
        expect(res.status).toBe(409)
        expect(res.data.code).toBe("AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED")
        expect(res.data.message).toContain("530")
        expect(res.data.message).toContain("15")
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it("ยอด ฿499.99 → 400 AFFILIATE_WITHDRAWAL_BELOW_MINIMUM", async () => {
        await setFee("15")
        const ann = await createReadyAffiliate({
          email: "ann@example.com",
          name: "ann",
          code: "ann",
          status: "active",
        })
        await service.createAffiliateCommissionEntries([entry(ann.id, "o1", 300), entry(ann.id, "o2", "199.99")])
        const headers = affiliateHeaders(getContainer(), ann.id)

        const withdrawable = await getWithdrawable(headers)
        expect(MathBN.eq(withdrawable.data.amount, "499.99")).toBe(true)

        const res = await postWithdrawal(headers, { expected_amount: "499.99", expected_fee: "15", expected_wht_amount: "0" })
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_WITHDRAWAL_BELOW_MINIMUM")
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it("ยอดสุทธิเกิน 2,000,000 → 400 AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM", async () => {
        await setFee("15")
        const ann = await createReadyAffiliate({
          email: "ann@example.com",
          name: "ann",
          code: "ann",
          status: "active",
        })
        await service.createAffiliateCommissionEntries([entry(ann.id, "o1", "2000015.01")])
        const res = await postWithdrawal(affiliateHeaders(getContainer(), ann.id), {
          expected_amount: "2000015.01",
          expected_fee: "15",
          expected_wht_amount: "0",
        })
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM")
      })

      it("entry สกุล usd → 400 AFFILIATE_WITHDRAWAL_UNAVAILABLE", async () => {
        await setFee("15")
        const ann = await createReadyAffiliate({
          email: "ann@example.com",
          name: "ann",
          code: "ann",
          status: "active",
        })
        await service.createAffiliateCommissionEntries([entry(ann.id, "o1", 600, { currency: "usd" })])
        const res = await postWithdrawal(affiliateHeaders(getContainer(), ann.id), {
          expected_amount: "600",
          expected_fee: "15",
          expected_wht_amount: "0",
        })
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_WITHDRAWAL_UNAVAILABLE")
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it.each([
        [{ expected_amount: "530" }],
        [{ expected_amount: 530, expected_fee: "15", expected_wht_amount: "0" }],
        [{ expected_amount: "530", expected_fee: "15", expected_wht_amount: "0", amount: "1" }],
        // XP-N19 (กฎ 43d): expected_wht_amount บังคับ
        [{ expected_amount: "530", expected_fee: "15" }],
        [{ expected_amount: "abc", expected_fee: "15", expected_wht_amount: "0" }],
      ])("body ไม่ถูกต้อง %j → 400", async (body) => {
        await setFee("15")
        const { ann, headers } = await seedAnn()
        expect((await postWithdrawal(headers, body)).status).toBe(400)
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it("ยอดทศนิยม (0.1 + 0.1 + 600.1, ค่าธรรมเนียม 15.2) ตรงทุกสตางค์ ไม่ผ่าน float", async () => {
        await setFee("15.2")
        const ann = await createReadyAffiliate({
          email: "ann@example.com",
          name: "ann",
          code: "ann",
          status: "active",
        })
        await service.createAffiliateCommissionEntries([
          entry(ann.id, "o1", "0.1"),
          entry(ann.id, "o2", "0.1"),
          entry(ann.id, "o3", "600.1"),
        ])
        const headers = affiliateHeaders(getContainer(), ann.id)

        const quote = (await getWithdrawable(headers)).data
        // float: ผลบวกทุกลำดับ = 600.3000000000001 และ 600.3 − 15.2 = 585.0999999999999 → string ต้องตรงตัว
        expect([quote.amount, quote.fee, quote.net_amount]).toEqual(["600.3", "15.2", "585.1"])

        const res = await postWithdrawal(headers, { expected_amount: "600.3", expected_fee: "15.2", expected_wht_amount: "0" })
        expect(res.status).toBe(200)
        const [stored] = await getContainer()
          .resolve(ContainerRegistrationKeys.QUERY)
          .graph({
            entity: "affiliate_payout",
            fields: ["raw_amount", "raw_fee", "raw_net_amount"],
            filters: { id: res.data.payout.id },
          })
          .then((r) => r.data)
        expect([stored.raw_amount, stored.raw_fee, stored.raw_net_amount].map((raw: any) => raw.value)).toEqual([
          "600.3",
          "15.2",
          "585.1",
        ])
      })

      it("AC-32: POST /affiliate/me/payouts ยัง 404", async () => {
        await setFee("15")
        const { headers } = await seedAnn()
        expect((await call(api.post("/affiliate/me/payouts", {}, { headers }))).status).toBe(404)
      })
    })

    describe("ถอนซ้ำไม่ได้ (AC-379, กฎ 12d)", () => {
      it("POST พร้อมกัน 2 ครั้ง → 1×200 + 1×409 และ payout requested 1 แถว; ขอ lock affiliate-payout:<affiliate_id>", async () => {
        await setFee("15")
        const { ann, headers } = await seedAnn()
        const locking = getContainer().resolve(Modules.LOCKING)
        const acquired: string[] = []
        const original = locking.acquire.bind(locking)
        const spy = jest.spyOn(locking, "acquire").mockImplementation(async (keys: string | string[], args?: any) => {
          acquired.push(...(Array.isArray(keys) ? keys : [keys]))
          return original(keys, args)
        })
        let results: HttpResult[]
        try {
          results = await Promise.all([postWithdrawal(headers), postWithdrawal(headers)])
        } finally {
          spy.mockRestore()
        }
        expect(results.map((r) => r.status).sort()).toEqual([200, 409])
        expect(results.find((r) => r.status === 409)!.data.code).toBe("AFFILIATE_WITHDRAWAL_IN_PROGRESS")
        expect(acquired).toContain(`affiliate-payout:${ann.id}`)
        const payouts = await payoutsOf(ann.id)
        expect(payouts.filter((p) => p.status === "requested")).toHaveLength(1)
      })

      it("ขอถอนพร้อมกับแอดมินสร้าง payout manual → ฝั่งหนึ่ง 200 อีกฝั่งถูกปฏิเสธ และ entry ถูกจองใน payout เดียว", async () => {
        await setFee("15")
        const { ann, entries, headers } = await seedAnn()
        // หน่วงการอ่าน entry ที่จ่ายได้ให้สอง request อ่านซ้อนกันแน่นอนถ้าไม่มี lock (ตัด lock แล้ว test นี้ต้องล้ม — review #848)
        const original = service.listPayableCommissionEntries.bind(service)
        const slow = jest.spyOn(service, "listPayableCommissionEntries").mockImplementation(async (...args: any[]) => {
          const rows = await (original as any)(...args)
          await new Promise((r) => setTimeout(r, 500))
          return rows
        })
        let withdrawal: HttpResult
        let manual: HttpResult
        try {
          ;[withdrawal, manual] = await Promise.all([
            postWithdrawal(headers),
            call(
              api.post(
                "/admin/affiliate/payouts",
                {
                  affiliate_id: ann.id,
                  period_from: new Date(Date.now() - 30 * DAY).toISOString(),
                  period_to: new Date(Date.now() + DAY).toISOString(),
                },
                { headers: admin }
              )
            ),
          ])
        } finally {
          slow.mockRestore()
        }

        if (withdrawal.status === 200) {
          // ขอถอนได้ lock ก่อน → manual ไม่เหลือ entry ให้จ่าย
          expect(withdrawal.data.payout).toEqual(expect.objectContaining({ method: "xendit", status: "requested" }))
          expect(manual.status).toBe(400)
          expect(manual.data.message).toContain("Nothing to pay")
        } else {
          // manual ได้ lock ก่อน → ยอดถอนได้เหลือ 0 ไม่ตรงกับที่แสดง
          expect(manual.status).toBe(200)
          expect(manual.data.payout).toEqual(expect.objectContaining({ method: "manual", status: "draft" }))
          expect(withdrawal.status).toBe(409)
          expect(withdrawal.data.code).toBe("AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED")
        }

        const reserved = (await payoutsOf(ann.id)).filter((p) => !["failed", "rejected"].includes(p.status as string))
        expect(reserved).toHaveLength(1)
        for (const e of entries) {
          expect(reserved.filter((p) => (p.entry_ids as string[]).includes(e.id))).toHaveLength(1)
        }
      })
    })

    describe("XP-N3 (AC-395, กฎ 3, 14, 25)", () => {
      const seedEntries = async (rows: Array<[string, number | string, Record<string, unknown>?]>) => {
        const ann = await createReadyAffiliate({
          email: "ann@example.com",
          name: "ann",
          code: "ann",
          status: "active",
        })
        const entries = rows.length
          ? await service.createAffiliateCommissionEntries(rows.map(([order, amount, extra]) => entry(ann.id, order, amount, extra)))
          : []
        return { ann, entries, headers: affiliateHeaders(getContainer(), ann.id) }
      }

      it("ยอด 0 → amount \"0\", net_amount null (ไม่ติดลบ), maximum_net \"700000\" (ธนาคาร — XP-N14)", async () => {
        await setFee("15")
        const { headers } = await seedEntries([])
        const res = await getWithdrawable(headers)
        expect(res.status).toBe(200)
        expect(res.data).toEqual(
          expect.objectContaining({ enabled: true, amount: "0", fee: "15", net_amount: null, maximum_net: "700000" })
        )
      })

      it("ยอด ฿499.99 → net_amount null แต่ POST ยังได้ 400 AFFILIATE_WITHDRAWAL_BELOW_MINIMUM", async () => {
        await setFee("15")
        const { ann, headers } = await seedEntries([["o1", 300], ["o2", "199.99"]])
        const res = await getWithdrawable(headers)
        expect(res.data).toEqual(expect.objectContaining({ amount: "499.99", net_amount: null, maximum_net: "700000" }))

        const post = await postWithdrawal(headers, { expected_amount: "499.99", expected_fee: "15", expected_wht_amount: "0" })
        expect(post.status).toBe(400)
        expect(post.data.code).toBe("AFFILIATE_WITHDRAWAL_BELOW_MINIMUM")
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it("ยอด ฿530 → net_amount \"515\" + maximum_net \"700000\" (AC-378 เดิม; ธนาคาร — XP-N14)", async () => {
        await setFee("15")
        const { headers } = await seedAnn()
        const res = await getWithdrawable(headers)
        expect(res.data).toEqual(expect.objectContaining({ amount: "530", net_amount: "515", maximum_net: "700000" }))
      })

      it("entry thb + usd ปน → GET และ POST 400 code AFFILIATE_WITHDRAWAL_UNAVAILABLE", async () => {
        await setFee("15")
        const { ann, headers } = await seedEntries([["o1", 600], ["o2", 100, { currency: "usd" }]])
        const get = await getWithdrawable(headers)
        expect(get.status).toBe(400)
        expect(get.data.code).toBe("AFFILIATE_WITHDRAWAL_UNAVAILABLE")

        const post = await postWithdrawal(headers, { expected_amount: "700", expected_fee: "15", expected_wht_amount: "0" })
        expect(post.status).toBe(400)
        expect(post.data.code).toBe("AFFILIATE_WITHDRAWAL_UNAVAILABLE")
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it("POST สำเร็จ → period_from = created_at ต่ำสุดของ entry ใน entry_ids, period_to = requested_at", async () => {
        await setFee("15")
        const { ann, entries, headers } = await seedAnn()
        // created_at ต่างกันชัดเจน — ต่ำสุดอยู่ที่ entry ตัวกลาง (ไม่ใช่ตัวแรกที่สร้าง)
        const oldest = new Date(Date.now() - 10 * DAY)
        await dbConnection.raw(`UPDATE affiliate_commission_entry SET created_at = ? WHERE id = ?`, [
          new Date(Date.now() - 3 * DAY),
          entries[0].id,
        ])
        await dbConnection.raw(`UPDATE affiliate_commission_entry SET created_at = ? WHERE id = ?`, [oldest, entries[1].id])

        const res = await postWithdrawal(headers)
        expect(res.status).toBe(200)

        const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
        const {
          data: [stored],
        } = await query.graph({
          entity: "affiliate_payout",
          fields: ["entry_ids", "period_from", "period_to", "requested_at"],
          filters: { affiliate_id: ann.id },
        })
        expect([...(stored.entry_ids as string[])].sort()).toEqual(entries.map((e) => e.id).sort())
        expect(new Date(stored.period_from as any).getTime()).toBe(oldest.getTime())
        expect(stored.requested_at).toBeTruthy()
        expect(new Date(stored.period_to as any).getTime()).toBe(new Date(stored.requested_at as any).getTime())
      })

      it("reject แล้ว step ถัดไปล้ม → compensation คืน requested และ rejection_reason = null", async () => {
        await setFee("15")
        const { ann, headers } = await seedAnn()
        const res = await postWithdrawal(headers)
        expect(res.status).toBe(200)
        const id = res.data.payout.id as string

        const { errors } = await rejectThenFailWorkflow(getContainer()).run({
          input: { id, reason: "บัญชีไม่ตรง" },
          throwOnError: false,
        })
        expect(errors.map((e) => String((e.error as Error)?.message))).toEqual(
          expect.arrayContaining([expect.stringContaining("xp-n3 forced failure")])
        )

        const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
        const {
          data: [stored],
        } = await query.graph({
          entity: "affiliate_payout",
          fields: ["id", "status", "rejection_reason"],
          filters: { affiliate_id: ann.id },
        })
        expect(stored).toEqual({ id, status: "requested", rejection_reason: null })
      })
    })

    // XP-N14 (AC-412, กฎ 37 b, c, 4, 5) → XP-N17 (AC-427, กฎ 41c): เพดานยอดสุทธิค่าเดียว 700,000 (ปลายทางเหลือบัญชีธนาคาร)
    describe("XP-N14/XP-N17 เพดานยอดสุทธิ (AC-412, AC-427)", () => {
      const seedAmount = async (amount: string, payee: Record<string, unknown> = {}) => {
        const ann = await createReadyAffiliate(
          { email: "ann@example.com", name: "ann", code: "ann", status: "active" },
          payee
        )
        await service.createAffiliateCommissionEntries([entry(ann.id, "o1", amount)])
        return { ann, headers: affiliateHeaders(getContainer(), ann.id) }
      }

      it("ธนาคาร: maximum_net \"700000\"; สุทธิ 700,000 → POST 200", async () => {
        await setFee("15")
        const { ann, headers } = await seedAmount("700015")
        const res = await getWithdrawable(headers)
        expect(res.data).toEqual(expect.objectContaining({ maximum_net: "700000", net_amount: "700000" }))

        const post = await postWithdrawal(headers, { expected_amount: "700015", expected_fee: "15", expected_wht_amount: "0" })
        expect(post.status).toBe(200)
        const [payout] = await payoutsOf(ann.id)
        expect(payout).toEqual(expect.objectContaining({ status: "requested", method: "xendit" }))
        expect(MathBN.eq(payout.net_amount, "700000")).toBe(true)
      })

      it("ธนาคาร: สุทธิ 700,000.01 → POST 400 AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM ไม่สร้าง payout", async () => {
        await setFee("15")
        const { ann, headers } = await seedAmount("700015.01")
        const post = await postWithdrawal(headers, { expected_amount: "700015.01", expected_fee: "15", expected_wht_amount: "0" })
        expect(post.status).toBe(400)
        expect(post.data.code).toBe("AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM")
        expect(post.data.message).toContain("700000")
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      // AC-427 (กฎ 41c): เพดานค่าเดียว — profile ไม่พร้อมก็ได้ 700000 (ปลายทาง PromptPay ไม่มีใน profile แล้ว — spec 12 กฎ 42)
      it("profile ไม่พร้อม (bank_code ถูกถอด) → payout_ready false, maximum_net \"700000\"; POST 400 ไม่สร้าง payout", async () => {
        await setFee("15")
        const { ann, headers } = await seedAmount("700015.01")
        // KYC-7b1: helper verify ผ่าน route ของแอดมิน → ถอดรหัสธนาคารหลัง verify แบบแก้ DB ตรง
        const [profile] = await service.listAffiliatePayeeProfiles({ affiliate_id: ann.id })
        await service.updateAffiliatePayeeProfiles({ id: profile.id, bank_code: "TH_NOPE" })
        const res = await getWithdrawable(headers)
        expect(res.data).toEqual(expect.objectContaining({ payout_ready: false, maximum_net: "700000" }))

        const post = await postWithdrawal(headers, { expected_amount: "700015.01", expected_fee: "15", expected_wht_amount: "0" })
        expect(post.status).toBe(400)
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })
    })

    describe("GET /affiliate/me/payouts allow-list (AC-379, กฎ 18)", () => {
      it("แถว xendit มี method/fee/net_amount/status/failure_code/requested_at และไม่มี field ภายใน", async () => {
        await setFee("15")
        const { headers } = await seedAnn()
        expect((await postWithdrawal(headers)).status).toBe(200)

        const res = await call(api.get("/affiliate/me/payouts", { headers }))
        expect(res.status).toBe(200)
        const [row] = res.data.payouts
        expect(row).toEqual(
          expect.objectContaining({ method: "xendit", status: "requested", failure_code: null })
        )
        expect(MathBN.eq(row.fee, 15)).toBe(true)
        expect(MathBN.eq(row.net_amount, 515)).toBe(true)
        expect(row.requested_at).toBeTruthy()
        for (const key of ["destination", "xendit_payout_id", "xendit_status", "rejection_reason", "entry_ids", "reference"]) {
          expect(row).not.toHaveProperty(key)
        }
        expectNoPii(res.data)
      })
    })

    // XP-N19 (AC-439, กฎ 43 a–e): ภาษีหัก ณ ที่จ่าย — ค่าธรรมเนียม "15", อัตรา "3", ยอด ฿1,000 → ภาษี 30, สุทธิ 955
    describe("ภาษีหัก ณ ที่จ่าย (AC-439, กฎ 43)", () => {
      const EXPECTED_WHT_PAYEE = {
        first_name: "ทดสอบ",
        last_name: "ระบบ",
        tax_id: PAYEE_TAX_ID,
        ...PAYEE_ADDRESS,
      }

      const seedAmount = async (amount: string) => {
        const ann = await createReadyAffiliate({ email: "ann@example.com", name: "ann", code: "ann", status: "active" })
        await service.createAffiliateCommissionEntries([entry(ann.id, "o1", amount)])
        return { ann, headers: affiliateHeaders(getContainer(), ann.id) }
      }

      const storedPayout = async (id: string) => {
        const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
        const { data } = await query.graph({
          entity: "affiliate_payout",
          fields: ["id", "amount", "fee", "net_amount", "wht_rate", "wht_amount", "wht_payee", "raw_wht_rate", "raw_wht_amount", "raw_net_amount"],
          filters: { id },
        })
        return data[0] as Record<string, any>
      }

      const manualDraft = (affiliateId: string) =>
        call(
          api.post(
            "/admin/affiliate/payouts",
            {
              affiliate_id: affiliateId,
              period_from: new Date(Date.now() - 30 * DAY).toISOString(),
              period_to: new Date(Date.now() + DAY).toISOString(),
            },
            { headers: admin }
          )
        )

      it("withdrawable wht_rate \"3\" wht_amount \"30\" net \"955\"; POST → snapshot ภาษี + wht_payee ตรง profile; เปลี่ยนอัตราภายหลังไม่กระทบ; ไม่มี wht_payee ใน response ใด", async () => {
        await setFee("15", "3")
        const { ann, headers } = await seedAmount("1000")

        const quote = await getWithdrawable(headers)
        expect(quote.status).toBe(200)
        expect(quote.data).toEqual(
          expect.objectContaining({ enabled: true, amount: "1000", fee: "15", wht_rate: "3", wht_amount: "30", net_amount: "955" })
        )
        expect(quote.data).not.toHaveProperty("wht_payee")

        const res = await postWithdrawal(headers, { expected_amount: "1000", expected_fee: "15", expected_wht_amount: "30" })
        expect(res.status).toBe(200)
        expect(res.data.payout).not.toHaveProperty("wht_payee")
        const id = res.data.payout.id as string

        const stored = await storedPayout(id)
        expect([stored.raw_wht_rate.value, stored.raw_wht_amount.value, stored.raw_net_amount.value]).toEqual(["3", "30", "955"])
        expect(stored.wht_payee).toEqual(EXPECTED_WHT_PAYEE)

        // กฎ 43d: snapshot — เปลี่ยนอัตราภายหลังไม่กระทบ payout ที่สร้างแล้ว
        await setFee("15", "5")
        const after = await storedPayout(id)
        expect([after.raw_wht_rate.value, after.raw_wht_amount.value, after.raw_net_amount.value]).toEqual(["3", "30", "955"])

        // กฎ 43e: wht_payee ไม่อยู่ใน response ของ portal/admin (ใช้เฉพาะ export — กฎ 44)
        const portal = await call(api.get("/affiliate/me/payouts", { headers }))
        expect(portal.status).toBe(200)
        expect(portal.data.payouts[0]).not.toHaveProperty("wht_payee")
        const adminList = await call(api.get("/admin/affiliate/payouts", { headers: admin }))
        expect(adminList.status).toBe(200)
        expect(adminList.data.payouts.find((p: { id: string }) => p.id === id)).not.toHaveProperty("wht_payee")
        const adminOne = await call(api.get(`/admin/affiliate/payouts/${id}`, { headers: admin }))
        expect(adminOne.status).toBe(200)
        expect(adminOne.data.payout).not.toHaveProperty("wht_payee")
        for (const body of [quote.data, res.data, portal.data, adminList.data, adminOne.data]) {
          expect(JSON.stringify(body)).not.toContain(PAYEE_TAX_ID)
        }
        expect(ann.id).toBeTruthy()
      })

      // review #941 (blocker — กฎ 43e, 44): route payout ของ admin ใช้ `allowed` ของ Medusa — ขอ wht_payee ผ่าน `fields` ไม่ได้ทุกรูปแบบ
      it("admin ขอ wht_payee ผ่าน fields (ทุก route payout) → ไม่คืน wht_payee/tax_id; ขอ +wht_rate,+wht_amount ได้", async () => {
        await setFee("15", "3")
        const { ann, headers } = await seedAmount("1000")
        const withdrawal = await postWithdrawal(headers, { expected_amount: "1000", expected_fee: "15", expected_wht_amount: "30" })
        expect(withdrawal.status).toBe(200)
        const xenditId = withdrawal.data.payout.id as string
        await service.createAffiliateCommissionEntries([entry(ann.id, "o2", "500")])
        const draft = await manualDraft(ann.id)
        expect(draft.status).toBe(200)
        const draftId = draft.data.payout.id as string

        const FORBIDDEN = [
          "id,wht_payee",
          "+wht_payee",
          "-wht_payee",
          "id,-wht_payee",
          "*",
          "*wht_payee",
          "wht_payee.*",
          "+wht_payee.tax_id",
          "id,wht_payee.first_name",
        ]
        const leaks: string[] = []
        const check = (label: string, res: HttpResult) => {
          const body = JSON.stringify(res.data)
          if (res.status >= 500 || body.includes("wht_payee") || body.includes(PAYEE_TAX_ID) || body.includes(PAYEE_ADDRESS.address_line)) {
            leaks.push(`${label} → ${res.status}`)
          }
        }
        for (const fields of FORBIDDEN) {
          const q = `fields=${encodeURIComponent(fields)}`
          check(`GET list ${fields}`, await call(api.get(`/admin/affiliate/payouts?${q}`, { headers: admin })))
          check(`GET one ${fields}`, await call(api.get(`/admin/affiliate/payouts/${xenditId}?${q}`, { headers: admin })))
        }
        // route POST ที่คืน payout ใช้ allow-list เดียวกัน
        const q = `fields=${encodeURIComponent("+wht_payee")}`
        check("POST reject", await call(api.post(`/admin/affiliate/payouts/${xenditId}/reject?${q}`, {}, { headers: admin })))
        check("POST mark-paid", await call(api.post(`/admin/affiliate/payouts/${draftId}/mark-paid?${q}`, {}, { headers: admin })))
        expect(leaks).toEqual([])

        // XP-N20 ขอยอดภาษีเพิ่มได้ (allowed มี wht_rate, wht_amount)
        const extra = await call(
          api.get(`/admin/affiliate/payouts/${draftId}?fields=${encodeURIComponent("+wht_rate,+wht_amount")}`, { headers: admin })
        )
        expect(extra.status).toBe(200)
        expect(MathBN.eq(extra.data.payout.wht_rate, 3)).toBe(true)
        expect(MathBN.eq(extra.data.payout.wht_amount, 15)).toBe(true)
      })

      it("expected_wht_amount \"29\" → 409 AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED ไม่สร้าง payout", async () => {
        await setFee("15", "3")
        const { ann, headers } = await seedAmount("1000")
        const res = await postWithdrawal(headers, { expected_amount: "1000", expected_fee: "15", expected_wht_amount: "29" })
        expect(res.status).toBe(409)
        expect(res.data.code).toBe("AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED")
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      // XP-N20 (กฎ 43f): แถว payout ของ portal มี wht_amount (ไม่มี wht_payee); admin ขอ `+wht_rate,+wht_amount` ได้ (ตาราง Payouts)
      it("portal GET /affiliate/me/payouts มี wht_amount \"30\" ไม่มี wht_payee; admin ?fields=+wht_rate,+wht_amount ได้ snapshot ภาษี", async () => {
        await setFee("15", "3")
        const { headers } = await seedAmount("1000")
        const res = await postWithdrawal(headers, { expected_amount: "1000", expected_fee: "15", expected_wht_amount: "30" })
        expect(res.status).toBe(200)
        const id = res.data.payout.id as string

        const portal = await call(api.get("/affiliate/me/payouts", { headers }))
        expect(portal.status).toBe(200)
        const [row] = portal.data.payouts
        expect(row).toHaveProperty("wht_amount")
        expect(MathBN.eq(row.wht_amount, 30)).toBe(true)
        expect(row).not.toHaveProperty("wht_payee")
        expect(JSON.stringify(portal.data)).not.toContain(PAYEE_TAX_ID)

        const adminList = await call(api.get("/admin/affiliate/payouts?fields=+wht_rate,+wht_amount", { headers: admin }))
        expect(adminList.status).toBe(200)
        const adminRow = adminList.data.payouts.find((p: { id: string }) => p.id === id)
        expect(MathBN.eq(adminRow.wht_rate, 3)).toBe(true)
        expect(MathBN.eq(adminRow.wht_amount, 30)).toBe(true)
        expect(MathBN.eq(adminRow.net_amount, 955)).toBe(true)
        expect(adminRow).not.toHaveProperty("wht_payee")
      })

      it("ตั้งค่าธรรมเนียมแต่ยังไม่ตั้งอัตรา → enabled false และ POST 400 AFFILIATE_WITHDRAWAL_UNAVAILABLE", async () => {
        await setAffiliateSettings(api, admin, { withdrawal_fee: "15" })
        const { ann, headers } = await seedAmount("1000")
        const quote = await getWithdrawable(headers)
        expect(quote.data).toEqual(expect.objectContaining({ enabled: false, wht_rate: null, wht_amount: null, net_amount: null }))

        const res = await postWithdrawal(headers, { expected_amount: "1000", expected_fee: "15", expected_wht_amount: "0" })
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_WITHDRAWAL_UNAVAILABLE")
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it("ยอด ฿500 อัตรา \"35\" ค่าธรรมเนียม \"400\" (สุทธิ ≤ 0) → 400 AFFILIATE_WITHDRAWAL_BELOW_MINIMUM", async () => {
        await setFee("400", "35")
        const { ann, headers } = await seedAmount("500")
        const quote = await getWithdrawable(headers)
        // owner 2026-12-21 Q1 (กฎ 25a, 43c): ยอดถึงขั้นต่ำแต่สุทธิ ≤ 0 → ถือว่ายังถอนไม่ได้ net_amount = null (ไม่คืน "-75")
        expect(quote.data).toEqual(expect.objectContaining({ amount: "500", wht_amount: "175", net_amount: null }))

        const res = await postWithdrawal(headers, { expected_amount: "500", expected_fee: "400", expected_wht_amount: "175" })
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_WITHDRAWAL_BELOW_MINIMUM")
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it("ขอบ: ยอด ฿500 อัตรา \"3\" ค่าธรรมเนียม \"485\" (สุทธิ = 0 พอดี) → GET net_amount null, POST 400 AFFILIATE_WITHDRAWAL_BELOW_MINIMUM", async () => {
        await setFee("485", "3")
        const { ann, headers } = await seedAmount("500")
        const quote = await getWithdrawable(headers)
        expect(quote.data).toEqual(expect.objectContaining({ amount: "500", fee: "485", wht_amount: "15", net_amount: null }))

        const res = await postWithdrawal(headers, { expected_amount: "500", expected_fee: "485", expected_wht_amount: "15" })
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_WITHDRAWAL_BELOW_MINIMUM")
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it("ขอบ: ยอด ฿500 อัตรา \"3\" ค่าธรรมเนียม \"484.99\" (สุทธิ 0.01) → GET net_amount \"0.01\"", async () => {
        await setFee("484.99", "3")
        const { headers } = await seedAmount("500")
        const quote = await getWithdrawable(headers)
        expect(quote.data).toEqual(expect.objectContaining({ amount: "500", wht_amount: "15", net_amount: "0.01" }))
      })

      it("อนุมัติหลังเปลี่ยนอัตราเป็น 5 → body ที่ Xendit จำลองได้ destination_amount = 95500 สตางค์ (snapshot อัตรา 3 — กฎ 43d)", async () => {
        await setFee("15", "3")
        const { headers } = await seedAmount("1000")
        const res = await postWithdrawal(headers, { expected_amount: "1000", expected_fee: "15", expected_wht_amount: "30" })
        expect(res.status).toBe(200)
        const id = res.data.payout.id as string
        // review #941 nit: เปลี่ยนอัตราก่อนอนุมัติ — ยอดที่โอนต้องมาจาก snapshot ไม่ใช่อัตราปัจจุบัน (อัตรา 5 → 93500)
        await setFee("15", "5")

        const approved = await call(api.post(`/admin/affiliate/payouts/${id}/approve`, {}, { headers: admin }))
        expect(approved.status).toBe(200)
        const [sent] = await getMock().findByReference(id)
        expect(sent.destination_amount).toBe(95500)
      })

      it("manual (verified) อัตรา \"3\" → draft wht_rate \"3\" wht_amount \"30\" net_amount = amount − wht + wht_payee; เปลี่ยนอัตราแล้ว mark-paid ยอดคงเดิม", async () => {
        await setFee("15", "3")
        const { ann } = await seedAmount("1000")
        const created = await manualDraft(ann.id)
        expect(created.status).toBe(200)
        expect(created.data.payout).toEqual(expect.objectContaining({ method: "manual", status: "draft" }))
        expect(created.data.payout).not.toHaveProperty("wht_payee")
        const id = created.data.payout.id as string

        const stored = await storedPayout(id)
        expect([stored.raw_wht_rate.value, stored.raw_wht_amount.value, stored.raw_net_amount.value]).toEqual(["3", "30", "970"])
        expect(stored.fee).toBeNull()
        expect(stored.wht_payee).toEqual(EXPECTED_WHT_PAYEE)

        // review #941 nit: เปลี่ยนอัตราก่อน mark paid — ยอดคง snapshot (กฎ 43d)
        await setFee("15", "5")
        const paid = await call(api.post(`/admin/affiliate/payouts/${id}/mark-paid`, {}, { headers: admin }))
        expect(paid.status).toBe(200)
        expect(paid.data.payout).toEqual(expect.objectContaining({ status: "paid" }))
        expect(MathBN.eq(paid.data.payout.net_amount, 970)).toBe(true)
        const afterPaid = await storedPayout(id)
        expect([afterPaid.raw_wht_rate.value, afterPaid.raw_wht_amount.value, afterPaid.raw_net_amount.value]).toEqual(["3", "30", "970"])
        expect(paid.data.payout).not.toHaveProperty("wht_payee")
      })

      it("manual ยอดทศนิยม 333.33 อัตรา \"3\" → ภาษี 9.99 (ปัดลง) สุทธิ 323.34", async () => {
        await setFee("15", "3")
        const { ann } = await seedAmount("333.33")
        const created = await manualDraft(ann.id)
        expect(created.status).toBe(200)
        const stored = await storedPayout(created.data.payout.id)
        expect([stored.raw_wht_amount.value, stored.raw_net_amount.value]).toEqual(["9.99", "323.34"])
      })

      it("manual ยังไม่ตั้งอัตรา → 400 AFFILIATE_WHT_RATE_REQUIRED ไม่มีแถว", async () => {
        await setAffiliateSettings(api, admin, { withdrawal_fee: "15" })
        const { ann } = await seedAmount("1000")
        const res = await manualDraft(ann.id)
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_WHT_RATE_REQUIRED")
        expect(await payoutsOf(ann.id)).toHaveLength(0)
      })

      it("draft manual ที่ไม่มี snapshot ภาษี (สร้างก่อน XP-N19) → mark-paid 400 AFFILIATE_WHT_RATE_REQUIRED, entry ไม่เปลี่ยน", async () => {
        await setFee("15", "3")
        const { ann } = await seedAmount("1000")
        const created = await manualDraft(ann.id)
        expect(created.status).toBe(200)
        const id = created.data.payout.id as string
        await dbConnection.raw(
          `UPDATE affiliate_payout SET wht_rate = NULL, raw_wht_rate = NULL, wht_amount = NULL, raw_wht_amount = NULL, wht_payee = NULL WHERE id = ?`,
          [id]
        )

        const res = await call(api.post(`/admin/affiliate/payouts/${id}/mark-paid`, {}, { headers: admin }))
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_WHT_RATE_REQUIRED")
        const [row] = await payoutsOf(ann.id)
        expect(row.status).toBe("draft")
        const entries = await service.listAffiliateCommissionEntries({ affiliate_id: ann.id }, { select: ["status"] })
        expect(entries.map((e) => e.status)).toEqual(["approved"])
      })
    })
  },
})
