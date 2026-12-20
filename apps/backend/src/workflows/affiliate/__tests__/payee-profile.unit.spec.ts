import { AFFILIATE_MODULE } from "../../../modules/affiliate"
import { type PayeeWrite, upsertPayeeProfileStep } from "../payee-profile"

// spec 13 AC-419 (KYC-3, กฎ 20): compensation ของ upsertPayeeProfileStep คืนค่าเดิมทุก field เมื่อ step ถัดไป throw
// service ปลอมในหน่วยความจำ — ข้อมูลปลอมทั้งหมด

type Row = Record<string, unknown> & { id: string; affiliate_id: string }

const fakeService = (rows: Row[]) => ({
  listAffiliatePayeeProfiles: jest.fn(async ({ affiliate_id }: { affiliate_id: string }) =>
    rows.filter((r) => r.affiliate_id === affiliate_id).map((r) => ({ ...r }))
  ),
  createAffiliatePayeeProfiles: jest.fn(async (data: Record<string, unknown>) => {
    const row = { id: `affpayee_${rows.length + 1}`, ...data } as Row
    rows.push(row)
    return { ...row }
  }),
  updateAffiliatePayeeProfiles: jest.fn(async ({ id, ...data }: Row) => {
    const row = rows.find((r) => r.id === id)!
    Object.assign(row, data)
    return { ...row }
  }),
  deleteAffiliatePayeeProfiles: jest.fn(async (id: string | string[]) => {
    for (const one of [id].flat()) {
      rows.splice(rows.findIndex((r) => r.id === one), 1)
    }
  }),
})

const VERIFIED_AT = new Date("2026-12-01T00:00:00Z")
const SUBMITTED_AT = new Date("2026-11-30T00:00:00Z")
const original = (): Row => ({
  id: "affpayee_1",
  affiliate_id: "aff_1",
  account_type: "individual",
  first_name: "เดิม",
  last_name: "ทดสอบ",
  tax_id: "1101700230708",
  phone: "+66812345678",
  contact_email: "old@example.com",
  address_line: "1",
  subdistrict: "พระบรมมหาราชวัง",
  district: "พระนคร",
  province: "กรุงเทพมหานคร",
  postal_code: "10200",
  address_manual: false,
  bank_code: "TH_KKB",
  bank_account_number: "1234567890",
  bank_account_name: "เดิม ทดสอบ",
  terms_version: "old",
  terms_accepted_at: SUBMITTED_AT,
  terms_ip: null,
  terms_user_agent: null,
  verification_status: "verified",
  verified_at: VERIFIED_AT,
  verified_by: "user_admin",
  rejection_reason: null,
  submitted_at: SUBMITTED_AT,
})

const run = async (rows: Row[], data: Record<string, unknown>, failAfter: boolean) => {
  const { createWorkflow, createStep, WorkflowResponse } = jest.requireActual("@medusajs/framework/workflows-sdk")
  const { createMedusaContainer } = jest.requireActual("@medusajs/framework/utils")
  const { asValue } = jest.requireActual("@medusajs/framework/awilix")
  const container = createMedusaContainer()
  const service = fakeService(rows)
  container.register({ [AFFILIATE_MODULE]: asValue(service) })
  const boom = createStep(`kyc3-test-boom-${failAfter}`, async () => {
    if (failAfter) {
      throw new Error("next step failed")
    }
  })
  const workflow = createWorkflow(
    `kyc3-test-upsert-payee-${Math.random()}`,
    function (input: { affiliate_id: string; data: PayeeWrite }) {
      const row = upsertPayeeProfileStep(input)
      boom()
      return new WorkflowResponse(row)
    }
  )
  return workflow(container).run({ input: { affiliate_id: "aff_1", data: data as PayeeWrite }, throwOnError: false })
}

describe("upsertPayeeProfileStep", () => {
  it("แก้แถวเดิม → รีเซ็ตการตรวจเป็น pending_review + submitted_at ใหม่ (กฎ 20)", async () => {
    const rows = [original()]
    const { errors } = await run(rows, { address_line: "2" }, false)
    expect(errors).toEqual([])
    expect(rows[0]).toEqual(
      expect.objectContaining({
        address_line: "2",
        verification_status: "pending_review",
        verified_at: null,
        verified_by: null,
        rejection_reason: null,
      })
    )
    expect((rows[0].submitted_at as Date).getTime()).toBeGreaterThan(SUBMITTED_AT.getTime())
  })

  it("step ถัดไป throw → compensation คืนค่าเดิมทุก field", async () => {
    const rows = [original()]
    const { errors } = await run(
      rows,
      {
        first_name: "ใหม่",
        phone: "+66899999999",
        bank_code: "TH_BBL",
        bank_account_number: "9999999999",
        bank_account_name: "ใหม่ ทดสอบ",
        terms_version: "new",
        terms_ip: "203.0.113.7",
        terms_user_agent: "TestAgent/1.0",
      },
      true
    )
    expect(errors).toHaveLength(1)
    expect(rows).toEqual([original()])
  })

  it("ยังไม่มีแถว → สร้าง; step ถัดไป throw → ลบแถวที่เพิ่งสร้าง", async () => {
    const rows: Row[] = []
    const { errors } = await run(rows, { first_name: "ใหม่" }, true)
    expect(errors).toHaveLength(1)
    expect(rows).toEqual([])
  })
})
