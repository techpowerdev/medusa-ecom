import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import winston from "winston"
import { createAdminUser } from "../helpers/admin"
import { affiliateHeaders } from "../helpers/affiliate"
import { createVerifiedPayeeProfile } from "../helpers/affiliate-payee"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { XENDIT_PAYOUT_MODULE } from "../../src/modules/xendit-payout"
import { WITHDRAWAL_FEE_INVALID_LOG } from "../../src/modules/affiliate/utils/withdrawal-fee"
import {
  upsertAffiliateSettingStep,
  type UpsertAffiliateSettingInput,
} from "../../src/workflows/affiliate/affiliate-settings"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(120 * 1000)

type HttpResult = { status: number; data: any }

const PATH = "/admin/affiliate/settings"

// workflow ทดสอบ compensation ของ upsertAffiliateSettingStep: step ถัดไป throw เสมอ
const failAfterUpsertStep = createStep("xp3b-fail-after-upsert", async () => {
  throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "xp3b forced failure")
})
const upsertThenFailWorkflow = createWorkflow("xp3b-upsert-then-fail", function (input: UpsertAffiliateSettingInput) {
  upsertAffiliateSettingStep(input)
  failAfterUpsertStep()
  return new WorkflowResponse(undefined)
})

// spec 12 XP-3b (AC-377, กฎ 22, ADR-050 D3): ค่าธรรมเนียมถอนในตาราง affiliate_setting แถวเดียว scope "global"
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer, dbConnection }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let headers: Record<string, string>
    let adminId: string

    beforeEach(async () => {
      const admin = await createAdminUser(getContainer())
      headers = admin.headers
      adminId = admin.userId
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

    const getFee = () => call(api.get(PATH, { headers }))
    const postFee = (body: unknown) => call(api.post(PATH, body, { headers }))

    const settingRows = async () => {
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "affiliate_setting",
        fields: ["id", "scope", "withdrawal_fee", "updated_by"],
      })
      return data
    }

    it("ยังไม่ตั้ง → GET { withdrawal_fee: null }", async () => {
      const res = await getFee()
      expect(res.status).toBe(200)
      expect(res.data).toEqual({ withdrawal_fee: null, withdrawal_wht_rate: null })
    })

    it("POST \"15\" → 1 แถว scope global + updated_by = admin; POST \"20\" → ยัง 1 แถว", async () => {
      const first = await postFee({ withdrawal_fee: "15" })
      expect(first.status).toBe(200)
      expect(first.data).toEqual({ withdrawal_fee: "15", withdrawal_wht_rate: null })
      expect((await getFee()).data).toEqual({ withdrawal_fee: "15", withdrawal_wht_rate: null })

      let rows = await settingRows()
      expect(rows).toHaveLength(1)
      expect(rows[0]).toEqual(expect.objectContaining({ scope: "global", updated_by: adminId }))
      expect(rows[0].id).toMatch(/^affset_/)

      const second = await postFee({ withdrawal_fee: "20" })
      expect(second.status).toBe(200)
      expect(second.data).toEqual({ withdrawal_fee: "20", withdrawal_wht_rate: null })
      rows = await settingRows()
      expect(rows).toHaveLength(1)
      expect(Number(rows[0].withdrawal_fee)).toBe(20)
    })

    it.each(["0", "499.99"])("ขอบล่าง/บน %j → 200", async (value) => {
      const res = await postFee({ withdrawal_fee: value })
      expect(res.status).toBe(200)
      expect((await getFee()).data).toEqual({ withdrawal_fee: value, withdrawal_wht_rate: null })
    })

    it.each([["500"], ["-1"], ["1.234"], ["abc"], [15]])("%j → 400 invalid_data และค่าเดิมไม่เปลี่ยน", async (value) => {
      expect((await postFee({ withdrawal_fee: "15" })).status).toBe(200)
      const res = await postFee({ withdrawal_fee: value })
      expect(res.status).toBe(400)
      expect(res.data.type).toBe("invalid_data")
      expect((await getFee()).data).toEqual({ withdrawal_fee: "15", withdrawal_wht_rate: null })
    })

    it("field อื่นใน body → 400 (.strict())", async () => {
      const res = await postFee({ withdrawal_fee: "15", updated_by: "someone" })
      expect(res.status).toBe(400)
      expect((await getFee()).data).toEqual({ withdrawal_fee: null, withdrawal_wht_rate: null })
    })

    it("ไม่มี token admin → 401 ทั้ง GET และ POST", async () => {
      expect((await call(api.get(PATH))).status).toBe(401)
      expect((await call(api.post(PATH, { withdrawal_fee: "15" }))).status).toBe(401)
      expect(await settingRows()).toHaveLength(0)
    })

    it("POST พร้อมกัน \"10\" กับ \"12\" → ทั้งคู่ 200, 1 แถว ค่าเป็นหนึ่งในสองค่า", async () => {
      const [a, b] = await Promise.all([postFee({ withdrawal_fee: "10" }), postFee({ withdrawal_fee: "12" })])
      expect([a.status, b.status]).toEqual([200, 200])
      const rows = await settingRows()
      expect(rows).toHaveLength(1)
      expect(["10", "12"]).toContain((await getFee()).data.withdrawal_fee)
    })

    it("แก้ใน DB ตรงเป็น 900 → ถือว่ายังไม่ตั้ง (null) + log warn affiliate_withdrawal_fee_invalid", async () => {
      expect((await postFee({ withdrawal_fee: "15" })).status).toBe(200)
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
      try {
        const res = await getFee()
        expect(res.status).toBe(200)
        expect(res.data).toEqual({ withdrawal_fee: null, withdrawal_wht_rate: null })
      } finally {
        spies.forEach((s) => s.mockRestore())
      }
      expect(logged.some((line) => line.includes(WITHDRAWAL_FEE_INVALID_LOG))).toBe(true)
    })

    // XP-4 (AC-378, กฎ 19): ไฟล์นี้ไม่ตั้ง XENDIT_SECRET_KEY → module xendit_payout ไม่ลงทะเบียน แม้ตั้งค่าธรรมเนียมแล้วก็ถอนไม่ได้
    it("ไม่ตั้ง XENDIT_SECRET_KEY + ตั้งค่าธรรมเนียมแล้ว → withdrawable enabled=false และ POST withdrawals → 400 AFFILIATE_WITHDRAWAL_UNAVAILABLE", async () => {
      expect(getContainer().hasRegistration(XENDIT_PAYOUT_MODULE)).toBe(false)
      expect((await postFee({ withdrawal_fee: "15", withdrawal_wht_rate: "0" })).status).toBe(200)
      const service: AffiliateModuleService = getContainer().resolve(AFFILIATE_MODULE)
      const ann = await service.createAffiliates({
        email: "ann@example.com",
        name: "ann",
        code: "ann",
        status: "active",
      })
      // spec 13 KYC-5b (AC-421; spec 12 กฎ 42): ความพร้อมถอนมาจาก profile ครบ + verified แทนข้อมูลรับเงินเดิมของ affiliate (ลบแล้ว — spec 13 กฎ 22)
      await createVerifiedPayeeProfile(getContainer(), api, ann.id)
      await service.createAffiliateCommissionEntries([
        { affiliate_id: ann.id, program_id: "affprog_x", order_id: "o1", line_item_id: "o1_line", amount: 600, currency: "thb", status: "approved" },
      ])
      const affHeaders = affiliateHeaders(getContainer(), ann.id)

      const withdrawable = await call(api.get("/affiliate/me/withdrawable", { headers: affHeaders }))
      expect(withdrawable.status).toBe(200)
      expect(withdrawable.data).toEqual(expect.objectContaining({ enabled: false, fee: "15", payout_ready: true }))

      const post = await call(
        api.post(
          "/affiliate/me/withdrawals",
          { expected_amount: "600", expected_fee: "15", expected_wht_amount: "0" },
          { headers: affHeaders }
        )
      )
      expect(post.status).toBe(400)
      expect(post.data.code).toBe("AFFILIATE_WITHDRAWAL_UNAVAILABLE")
      expect(await service.listAffiliatePayouts({ affiliate_id: ann.id })).toHaveLength(0)
    })

    // XP-5a (กฎ 19): approve ของคำขอที่ค้างอยู่ก็ถูกปิดเมื่อไม่ตั้ง XENDIT_SECRET_KEY — payout ไม่เปลี่ยน
    it("ไม่ตั้ง XENDIT_SECRET_KEY → POST /admin/affiliate/payouts/:id/approve → 400 AFFILIATE_WITHDRAWAL_UNAVAILABLE", async () => {
      expect(getContainer().hasRegistration(XENDIT_PAYOUT_MODULE)).toBe(false)
      const service: AffiliateModuleService = getContainer().resolve(AFFILIATE_MODULE)
      const ann = await service.createAffiliates({
        email: "ann@example.com",
        name: "ann",
        code: "ann",
        status: "active",
      })
      // spec 13 KYC-5b (AC-421; spec 12 กฎ 42): ความพร้อมถอนมาจาก profile ครบ + verified แทนข้อมูลรับเงินเดิมของ affiliate (ลบแล้ว — spec 13 กฎ 22)
      await createVerifiedPayeeProfile(getContainer(), api, ann.id)
      const payout = await service.createAffiliatePayouts({
        affiliate_id: ann.id,
        amount: 600,
        fee: 15,
        net_amount: 585,
        currency: "thb",
        method: "xendit",
        status: "requested",
        period_from: new Date(Date.now() - 60_000),
        period_to: new Date(),
        requested_at: new Date(),
        entry_ids: [],
      })

      const res = await call(api.post(`/admin/affiliate/payouts/${payout.id}/approve`, {}, { headers }))
      expect(res.status).toBe(400)
      expect(res.data.code).toBe("AFFILIATE_WITHDRAWAL_UNAVAILABLE")
      const [after] = await service.listAffiliatePayouts({ id: payout.id }, { select: ["status", "approved_by"] })
      expect(after).toEqual(expect.objectContaining({ status: "requested", approved_by: null }))
    })

    it("แก้ metadata ของ store ผ่าน POST /admin/stores/:id → ค่าธรรมเนียมไม่เปลี่ยน", async () => {
      expect((await postFee({ withdrawal_fee: "15" })).status).toBe(200)
      const [store] = await getContainer().resolve(Modules.STORE).listStores({}, { take: 1 })
      const storeId = store?.id ?? (await getContainer().resolve(Modules.STORE).createStores({ name: "xp3b" })).id
      const res = await call(api.post(`/admin/stores/${storeId}`, { metadata: { withdrawal_fee: "99" } }, { headers }))
      expect(res.status).toBe(200)
      expect((await getFee()).data).toEqual({ withdrawal_fee: "15", withdrawal_wht_rate: null })
    })

    // XP-N19 (AC-439, กฎ 43a): อัตราหักภาษี ณ ที่จ่าย — สองช่องไม่บังคับ แก้เฉพาะ key ที่ส่ง
    describe("withdrawal_wht_rate (AC-439, กฎ 43a)", () => {
      it("\"3\" → 200 และ GET คืนทั้งสองค่า", async () => {
        const res = await postFee({ withdrawal_wht_rate: "3" })
        expect(res.status).toBe(200)
        expect(res.data).toEqual({ withdrawal_fee: null, withdrawal_wht_rate: "3" })
        expect((await getFee()).data).toEqual({ withdrawal_fee: null, withdrawal_wht_rate: "3" })
      })

      it.each(["0", "35"])("ขอบ %j → 200", async (value) => {
        expect((await postFee({ withdrawal_wht_rate: value })).status).toBe(200)
        expect((await getFee()).data.withdrawal_wht_rate).toBe(value)
      })

      it.each([["35.01"], ["-1"], ["3.001"], ["abc"], [3]])("%j → 400 invalid_data และค่าเดิมไม่เปลี่ยน", async (value) => {
        expect((await postFee({ withdrawal_fee: "15", withdrawal_wht_rate: "3" })).status).toBe(200)
        const res = await postFee({ withdrawal_wht_rate: value })
        expect(res.status).toBe(400)
        expect(res.data.type).toBe("invalid_data")
        expect((await getFee()).data).toEqual({ withdrawal_fee: "15", withdrawal_wht_rate: "3" })
      })

      it("ส่งเฉพาะ withdrawal_wht_rate → withdrawal_fee คงค่าเดิม; ส่งเฉพาะ withdrawal_fee → rate คงค่าเดิม", async () => {
        expect((await postFee({ withdrawal_fee: "15" })).status).toBe(200)
        expect((await postFee({ withdrawal_wht_rate: "3" })).status).toBe(200)
        expect((await getFee()).data).toEqual({ withdrawal_fee: "15", withdrawal_wht_rate: "3" })

        expect((await postFee({ withdrawal_fee: "20" })).status).toBe(200)
        expect((await getFee()).data).toEqual({ withdrawal_fee: "20", withdrawal_wht_rate: "3" })
        expect(await settingRows()).toHaveLength(1)
      })

      it("body {} → 400 invalid_data ไม่สร้างแถว", async () => {
        const res = await postFee({})
        expect(res.status).toBe(400)
        expect(res.data.type).toBe("invalid_data")
        expect(await settingRows()).toHaveLength(0)
      })

      it("key อื่นคู่กับ withdrawal_wht_rate → 400 (.strict())", async () => {
        const res = await postFee({ withdrawal_wht_rate: "3", wht: "3" })
        expect(res.status).toBe(400)
        expect((await getFee()).data).toEqual({ withdrawal_fee: null, withdrawal_wht_rate: null })
      })
    })

    describe("compensation ของ upsertAffiliateSettingStep", () => {
      it("สร้างใหม่แล้วล้ม → ลบแถวจริง (hard delete) แล้วสร้างแถว global ใหม่ได้", async () => {
        const { errors } = await upsertThenFailWorkflow(getContainer()).run({
          input: { withdrawal_fee: "15", updated_by: adminId },
          throwOnError: false,
        })
        expect(errors.length).toBeGreaterThan(0)
        expect(await settingRows()).toHaveLength(0)
        const { rows } = await dbConnection.raw(`SELECT count(*)::int AS n FROM affiliate_setting`)
        expect(rows[0].n).toBe(0)

        expect((await postFee({ withdrawal_fee: "20" })).status).toBe(200)
        const after = await settingRows()
        expect(after).toHaveLength(1)
        expect(after[0].scope).toBe("global")
      })

      it("แก้แล้วล้ม → คืนทั้ง withdrawal_fee และ updated_by เดิม", async () => {
        expect((await postFee({ withdrawal_fee: "15" })).status).toBe(200)
        const { errors } = await upsertThenFailWorkflow(getContainer()).run({
          input: { withdrawal_fee: "30", updated_by: "user_other" },
          throwOnError: false,
        })
        expect(errors.length).toBeGreaterThan(0)
        const rows = await settingRows()
        expect(rows).toHaveLength(1)
        expect(Number(rows[0].withdrawal_fee)).toBe(15)
        expect(rows[0].updated_by).toBe(adminId)
      })

      // XP-N19 (กฎ 43a): compensation คืนอัตราหักภาษีเดิมด้วย
      it("แก้อัตราแล้วล้ม → คืน withdrawal_wht_rate เดิม (ค่าธรรมเนียมไม่เปลี่ยน)", async () => {
        expect((await postFee({ withdrawal_fee: "15", withdrawal_wht_rate: "3" })).status).toBe(200)
        const { errors } = await upsertThenFailWorkflow(getContainer()).run({
          input: { withdrawal_wht_rate: "5", updated_by: "user_other" },
          throwOnError: false,
        })
        expect(errors.length).toBeGreaterThan(0)
        expect((await getFee()).data).toEqual({ withdrawal_fee: "15", withdrawal_wht_rate: "3" })
      })

      it("แถวที่สอง scope global ชน unique ระดับ DB", async () => {
        expect((await postFee({ withdrawal_fee: "15" })).status).toBe(200)
        await expect(
          dbConnection.raw(`INSERT INTO affiliate_setting (id, scope) VALUES ('affset_dup', 'global')`)
        ).rejects.toThrow(/unique/i)
      })
    })
  },
})
