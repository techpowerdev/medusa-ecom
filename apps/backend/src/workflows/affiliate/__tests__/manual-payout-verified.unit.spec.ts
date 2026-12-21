import { Modules } from "@medusajs/framework/utils"
import { AFFILIATE_MODULE } from "../../../modules/affiliate"
import {
  AFFILIATE_PAYOUT_INFO_MISSING_MESSAGE_PREFIX,
  AFFILIATE_PAYOUT_INFO_REQUIRED,
} from "../../../modules/affiliate/errors"
import { createAffiliatePayoutWorkflow, markAffiliatePayoutPaidWorkflow } from "../affiliate-payout"

// spec 13 AC-436 (KYC-12a, กฎ 25): ทาง manual ต้อง verified — service/locking ปลอมในหน่วยความจำ (ข้อมูลปลอมทั้งหมด)
// unit (spy lock): mark-paid ขอ affiliate-payout:<affiliate_id> ก่อน affiliate-payout-paid:<payout_id> เป็นสอง step (บทเรียน LINE-N1)

type Profile = Record<string, unknown> | null

const verifiedProfile = (): Record<string, unknown> => ({
  affiliate_id: "aff_1",
  account_type: "individual",
  first_name: "ทดสอบ",
  last_name: "ระบบ",
  tax_id: "1101700230708",
  phone: "+66812345678",
  contact_email: "payee@example.com",
  address_line: "1",
  subdistrict: "พระบรมมหาราชวัง",
  district: "พระนคร",
  province: "กรุงเทพมหานคร",
  postal_code: "10200",
  address_manual: false,
  bank_code: "TH_KKB",
  bank_account_number: "1234567890",
  bank_account_name: "ทดสอบ ระบบ",
  id_card_file_id: "private/fake-id",
  bank_book_file_id: "private/fake-book",
  terms_version: jest.requireActual("../../../modules/affiliate/utils/payee-profile").AFFILIATE_TERMS_VERSION,
  terms_accepted_at: new Date("2026-11-30T00:00:00Z"),
  verification_status: "verified",
})

const setup = (profile: Profile) => {
  const { createMedusaContainer } = jest.requireActual("@medusajs/framework/utils")
  const { asValue } = jest.requireActual("@medusajs/framework/awilix")
  const container = createMedusaContainer()
  const events: string[] = []
  const service = {
    retrieveAffiliate: jest.fn(async (id: string) => ({ id })),
    retrieveAffiliatePayout: jest.fn(async (id: string) => ({
      id,
      affiliate_id: "aff_1",
      method: "manual",
      status: "draft",
      entry_ids: ["e1"],
      // XP-N19 (spec 12 กฎ 43d): draft ที่สร้างหลัง XP-N19 มี snapshot ภาษี
      wht_rate: 0,
      raw_wht_rate: { value: "0", precision: 20 },
    })),
    // XP-N19 (spec 12 กฎ 43a): ตั้งอัตราหักภาษีแล้ว ("0")
    listAffiliateSettings: jest.fn(async () => [{ withdrawal_wht_rate: 0, raw_withdrawal_wht_rate: { value: "0", precision: 20 } }]),
    listAffiliatePayeeProfiles: jest.fn(async () => {
      events.push("check-profile")
      return profile ? [profile] : []
    }),
    listPayableCommissionEntries: jest.fn(async () => [
      { id: "e1", amount: 100, raw_amount: { value: "100", precision: 20 }, currency: "thb", status: "approved" },
    ]),
    listAffiliateCommissionEntries: jest.fn(async () => [{ id: "e1" }]),
    updateAffiliateCommissionEntries: jest.fn(async () => {
      events.push("write-entries")
    }),
    updateAffiliatePayouts: jest.fn(async (data: Record<string, unknown>) => {
      events.push("write-payout")
      return data
    }),
    createAffiliatePayouts: jest.fn(async (data: Record<string, unknown>) => {
      events.push("create-payout")
      return { id: "affpay_new", ...data }
    }),
    deleteAffiliatePayouts: jest.fn(async () => undefined),
  }
  const locking = {
    acquire: jest.fn(async (key: string | string[]) => {
      events.push(`acquire:${[key].flat().join(",")}`)
    }),
    release: jest.fn(async (key: string | string[]) => {
      events.push(`release:${[key].flat().join(",")}`)
      return true
    }),
  }
  container.register({
    [AFFILIATE_MODULE]: asValue(service),
    [Modules.LOCKING]: asValue(locking),
    // XP-N19: prepare-affiliate-payout อ่านอัตราหักภาษีด้วย logger (ค่านอกช่วง → warn)
    logger: asValue({ warn: jest.fn() }),
  })
  return { container, events, service }
}

const PERIOD = { affiliate_id: "aff_1", period_from: new Date("2026-11-01"), period_to: new Date("2026-12-01") }

describe("KYC-12a mark-paid (กฎ 25b, 25c)", () => {
  it("ขอ lock affiliate-payout:<affiliate_id> ก่อน affiliate-payout-paid:<payout_id> ทีละ key (สอง acquire) แล้วตรวจ profile ก่อนเขียน", async () => {
    const { container, events } = setup(verifiedProfile())
    const { errors } = await markAffiliatePayoutPaidWorkflow(container).run({ input: { id: "affpay_1" }, throwOnError: false })
    expect(errors).toEqual([])

    const acquires = events.filter((e) => e.startsWith("acquire:"))
    expect(acquires).toEqual(["acquire:affiliate-payout:aff_1", "acquire:affiliate-payout-paid:affpay_1"])
    expect(events.indexOf("acquire:affiliate-payout-paid:affpay_1")).toBeLessThan(events.indexOf("check-profile"))
    expect(events.indexOf("check-profile")).toBeLessThan(events.indexOf("write-entries"))
  })

  it.each([
    ["ไม่มี profile", null],
    ["pending_review", { ...verifiedProfile(), verification_status: "pending_review" }],
  ])("%s → AFFILIATE_PAYOUT_INFO_REQUIRED ไม่เขียน entry/payout และคืน lock ทั้งสอง", async (_label, profile) => {
    const { container, events } = setup(profile)
    const { errors } = await markAffiliatePayoutPaidWorkflow(container).run({ input: { id: "affpay_1" }, throwOnError: false })

    expect(errors).toHaveLength(1)
    const error = errors[0].error as { code?: string; type?: string; message: string }
    expect(error).toEqual(expect.objectContaining({ code: AFFILIATE_PAYOUT_INFO_REQUIRED, type: "invalid_data" }))
    expect(error.message.startsWith(AFFILIATE_PAYOUT_INFO_MISSING_MESSAGE_PREFIX)).toBe(true)
    expect(error.message).toContain("verification")
    expect(events).not.toContain("write-entries")
    expect(events).not.toContain("write-payout")
    const released = events.filter((e) => e.startsWith("release:")).join(",")
    expect(released).toContain("affiliate-payout:aff_1")
    expect(released).toContain("affiliate-payout-paid:affpay_1")
  })
})

describe("KYC-12a create draft (กฎ 25a)", () => {
  it("ไม่ verified → AFFILIATE_PAYOUT_INFO_REQUIRED ไม่สร้าง payout (ตรวจใต้ lock affiliate-payout:<id>)", async () => {
    const { container, events } = setup({ ...verifiedProfile(), verification_status: "rejected" })
    const { errors } = await createAffiliatePayoutWorkflow(container).run({ input: PERIOD, throwOnError: false })

    expect(errors).toHaveLength(1)
    expect(errors[0].error).toEqual(expect.objectContaining({ code: AFFILIATE_PAYOUT_INFO_REQUIRED }))
    expect(events).not.toContain("create-payout")
    expect(events.indexOf("acquire:affiliate-payout:aff_1")).toBeLessThan(events.indexOf("check-profile"))
  })

  it("verified → สร้าง draft", async () => {
    const { container, events } = setup(verifiedProfile())
    const { errors } = await createAffiliatePayoutWorkflow(container).run({ input: PERIOD, throwOnError: false })
    expect(errors).toEqual([])
    expect(events).toContain("create-payout")
  })
})
