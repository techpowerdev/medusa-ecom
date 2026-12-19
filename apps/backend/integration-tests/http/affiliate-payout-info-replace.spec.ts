import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import {
  createStep,
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { createAdminUser } from "../helpers/admin"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import AffiliateModuleService from "../../src/modules/affiliate/service"
import { isXenditPayoutReady } from "../../src/modules/affiliate/utils/payout-info"
import { updateAffiliateStep, UpdateAffiliateInput } from "../../src/workflows/affiliate/update-affiliate"

jest.setTimeout(120 * 1000)

// XP-N1 (spec 12 กฎ 23, AC-390): payout_info ใน POST /admin/affiliate/affiliates/:id = แทนที่ทั้งก้อน (ไม่ merge กับค่าเดิม)
const failAfterUpdateStep = createStep("xp-n1-fail-after-update", async () => {
  throw new Error("xp-n1 forced failure")
})
const updateThenFailWorkflow = createWorkflow("xp-n1-update-then-fail", function (input: UpdateAffiliateInput) {
  const affiliate = updateAffiliateStep(input)
  failAfterUpdateStep()
  return new WorkflowResponse(affiliate)
})

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let headers: Record<string, string>
    let service: AffiliateModuleService

    beforeEach(async () => {
      const container = getContainer()
      service = container.resolve(AFFILIATE_MODULE)
      headers = (await createAdminUser(container)).headers
    })

    const createAffiliate = (payout_info: Record<string, unknown> | null) =>
      service.createAffiliates({ email: "ann@example.com", name: "Ann", code: "ann", status: "active", payout_info })

    const post = (id: string, body: unknown) =>
      api
        .post(`/admin/affiliate/affiliates/${id}`, body, { headers })
        .catch((e) => {
          if (!e.response) {
            throw new Error(String(e?.message))
          }
          return e.response
        })
        .then((r) => ({ status: r.status as number, data: r.data }))

    const stored = async (id: string) => (await service.retrieveAffiliate(id)).payout_info

    // ค่า PromptPay เดิมใน DB (ก่อน XP-N17 — กฎ 41g: ไม่มี data migration) ใส่ผ่าน service ตรง; API ไม่รับแล้ว (AC-427)
    const mobile = { bank_name: "PromptPay", account_name: "Ann", account_type: "MOBILE_NO", account_number: "0812345678" }
    // เลขบัญชีธนาคาร 10 หลักขึ้นต้น 0 — ถ้า account_type MOBILE_NO เดิมค้างจะถูกอ่านเป็นเบอร์ PromptPay (โอนผิดปลายทาง)
    const bank = { bank_name: "KBank", account_name: "Ann", account_number: "0123456789", bank_code: "TH_KKB" }

    it("MOBILE_NO → bank without account_type: stored value has no account_type (= BANK_ACCOUNT)", async () => {
      const ann = await createAffiliate(mobile)
      const res = await post(ann.id, { payout_info: bank })
      expect(res.status).toEqual(200)
      expect(res.data.affiliate.payout_info).toEqual(bank)
      expect(await stored(ann.id)).toEqual(bank)
      expect(isXenditPayoutReady(await stored(ann.id))).toBe(true)
    })

    // AC-427 (กฎ 41a): PromptPay → 400 invalid_data ค่าเดิมไม่เปลี่ยน; ธนาคาร (ไม่ส่ง account_type / "BANK_ACCOUNT") → 200
    it.each([
      ["MOBILE_NO", mobile],
      ["NATIONAL_ID", { ...mobile, account_type: "NATIONAL_ID", account_number: "1101700230708" }],
    ])("AC-427 bank → PromptPay %s: 400 invalid_data and the stored bank value is unchanged", async (_, payout_info) => {
      const ann = await createAffiliate(bank)
      const res = await post(ann.id, { payout_info })
      expect(res.status).toEqual(400)
      expect(res.data.type).toEqual("invalid_data")
      expect(JSON.stringify(res.data)).not.toContain(payout_info.account_number)
      expect(await stored(ann.id)).toEqual(bank)
    })

    it("AC-427 legacy PromptPay in DB is not ready; bank with account_type BANK_ACCOUNT → 200 and ready", async () => {
      const ann = await createAffiliate(mobile)
      expect(isXenditPayoutReady(await stored(ann.id))).toBe(false)
      const res = await post(ann.id, { payout_info: { ...bank, account_type: "BANK_ACCOUNT" } })
      expect(res.status).toEqual(200)
      expect(await stored(ann.id)).toEqual({ ...bank, account_type: "BANK_ACCOUNT" })
      expect(isXenditPayoutReady(await stored(ann.id))).toBe(true)
    })

    it("bank with bank_code → bank without bank_code: bank_code is removed (manual only)", async () => {
      const ann = await createAffiliate(bank)
      const { bank_code: _, ...manual } = bank
      const res = await post(ann.id, { payout_info: manual })
      expect(res.status).toEqual(200)
      expect(await stored(ann.id)).toEqual(manual)
      expect(isXenditPayoutReady(await stored(ann.id))).toBe(false)
    })

    it("null clears payout_info, then a new value is stored as sent", async () => {
      const ann = await createAffiliate(mobile)
      expect((await post(ann.id, { payout_info: null })).status).toEqual(200)
      expect(await stored(ann.id)).toBeNull()
      expect((await post(ann.id, { payout_info: bank })).status).toEqual(200)
      expect(await stored(ann.id)).toEqual(bank)
    })

    it("a body without payout_info keeps the stored payout_info", async () => {
      const ann = await createAffiliate(mobile)
      const res = await post(ann.id, { status: "suspended", expected_status: "active" })
      expect(res.status).toEqual(200)
      expect(res.data.affiliate.status).toEqual("suspended")
      expect(await stored(ann.id)).toEqual(mobile)
    })

    it("a partial payout_info is rejected (400) and the stored value is unchanged", async () => {
      const ann = await createAffiliate(mobile)
      const res = await post(ann.id, { payout_info: { account_number: "0123456789", bank_code: "TH_KKB" } })
      expect(res.status).toEqual(400)
      expect(res.data.type).toEqual("invalid_data")
      expect(await stored(ann.id)).toEqual(mobile)
    })

    it("compensation restores the previous payout_info as a whole", async () => {
      const ann = await createAffiliate(mobile)
      const { errors } = await updateThenFailWorkflow(getContainer()).run({
        input: { id: ann.id, payout_info: bank },
        throwOnError: false,
      })
      expect(errors).toHaveLength(1)
      expect(await stored(ann.id)).toEqual(mobile)

      // ค่าเดิมเป็น null → compensation คืน null
      await service.updateAffiliates({ id: ann.id, payout_info: null })
      await updateThenFailWorkflow(getContainer()).run({ input: { id: ann.id, payout_info: bank }, throwOnError: false })
      expect(await stored(ann.id)).toBeNull()
    })
  },
})
