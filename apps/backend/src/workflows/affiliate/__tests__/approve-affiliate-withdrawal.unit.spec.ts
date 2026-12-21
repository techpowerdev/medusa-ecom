import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { sendOpsAlert } from "../../../lib/ops-alert"
import { AFFILIATE_MODULE } from "../../../modules/affiliate"
import { XENDIT_PAYOUT_MODULE } from "../../../modules/xendit-payout"
import { XenditPayoutError } from "../../../modules/xendit-payout/errors"
import { AFFILIATE_TERMS_VERSION } from "../../../modules/affiliate/utils/payee-profile"
import { toPayeeDestination } from "../../../modules/affiliate/utils/payout-info"
import { payoutPaidLockKey, sendXenditPayout, validateApprovableWithdrawal } from "../approve-affiliate-withdrawal"

jest.mock("../../../lib/ops-alert", () => ({ sendOpsAlert: jest.fn() }))

/** profile ครบ + verified (spec 13 กฎ 7–8) — ค่าปลอมทั้งหมด */
const PROFILE = {
  account_type: "individual",
  first_name: "สมชาย",
  last_name: "ใจดี",
  tax_id: "1101700230708",
  phone: "+66812345678",
  contact_email: "payee@example.com",
  terms_version: AFFILIATE_TERMS_VERSION,
  terms_accepted_at: new Date("2026-12-20T00:00:00Z"),
  address_line: "99/1 หมู่บ้านทดสอบ",
  subdistrict: "พระบรมมหาราชวัง",
  district: "พระนคร",
  province: "กรุงเทพมหานคร",
  postal_code: "10200",
  bank_code: "TH_KKB",
  bank_account_number: "1234567890",
  bank_account_name: "นาย สมชาย ใจดี",
  id_card_file_id: "kyc-fake-id-card",
  bank_book_file_id: "kyc-fake-bank-book",
  verification_status: "verified",
}

describe("payoutPaidLockKey", () => {
  it("key เดียวกับ mark-paid/cancel (spec 05 กฎ 25)", () => {
    expect(payoutPaidLockKey("affpay_1")).toBe("affiliate-payout-paid:affpay_1")
  })
})

// XP-N5 (AC-394, กฎ 24a): create ได้ 409 (ทุกรหัส) → ตั้ง xendit_conflict_at + resend_stopped_at (เฉพาะที่ว่าง) ใน update เดียวก่อน alert
describe("sendXenditPayout แขนง 409", () => {
  const service = { retrieveAffiliatePayout: jest.fn(), updateAffiliatePayouts: jest.fn() }
  const xendit = { createPayout: jest.fn() }
  const logger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() }
  const container = {
    resolve: jest.fn((key: string) =>
      key === AFFILIATE_MODULE ? service : key === XENDIT_PAYOUT_MODULE ? xendit : key === ContainerRegistrationKeys.LOGGER ? logger : undefined
    ),
  } as unknown as MedusaContainer
  const alert = sendOpsAlert as jest.Mock
  const payout = (overrides: Record<string, unknown> = {}) => ({
    id: "affpay_1",
    affiliate_id: "aff_1",
    net_amount: 515,
    raw_net_amount: { value: "515" },
    currency: "thb",
    destination: { account_type: "BANK_ACCOUNT", bank_code: "TH_KKB", account_number: "1234567890", account_name: "Somchai Test" },
    xendit_conflict_at: null,
    resend_stopped_at: null,
    ...overrides,
  })
  const conflict = (error_code?: string) =>
    new XenditPayoutError("create", { kind: "uncertain", reason: "http", status: 409, error_code })

  beforeEach(() => {
    jest.clearAllMocks()
    alert.mockResolvedValue("sent")
  })

  it.each([["DUPLICATE_ERROR"], ["IDEMPOTENCY_KEY_CONFLICT"], [undefined]])(
    "409 %s → update เดียวตั้งสอง field ก่อน alert conflict_409 (error_code จริงหรือ NONE), outcome uncertain",
    async (code) => {
      service.retrieveAffiliatePayout.mockResolvedValue(payout())
      xendit.createPayout.mockRejectedValue(conflict(code))
      const order: string[] = []
      service.updateAffiliatePayouts.mockImplementation(async () => order.push("update"))
      alert.mockImplementation(async () => {
        order.push("alert")
        return "sent"
      })

      const res = await sendXenditPayout({ id: "affpay_1" }, { container })

      expect(res.output).toEqual({ outcome: "uncertain", xendit_payout_id: null })
      expect(service.updateAffiliatePayouts).toHaveBeenCalledTimes(1)
      const [data] = service.updateAffiliatePayouts.mock.calls[0]
      expect(data).toEqual({ id: "affpay_1", xendit_conflict_at: expect.any(Date), resend_stopped_at: expect.any(Date) })
      expect(order).toEqual(["update", "alert"])
      expect(alert).toHaveBeenCalledTimes(1)
      expect(alert.mock.calls[0][1]).toEqual(
        expect.objectContaining({
          idempotency_key: "xendit-payout:affpay_1:duplicate_risk:conflict_409",
          data: expect.objectContaining({ reason: "duplicate_risk", error_code: code ?? "NONE", payout_id: "affpay_1" }),
        })
      )
    }
  )

  it("409 ซ้ำ: field ที่ตั้งแล้วไม่ถูกเขียนทับ (ตั้งเฉพาะที่ว่าง); ตั้งครบแล้ว → ไม่ update แต่ยัง alert", async () => {
    const earlier = new Date("2026-12-19T03:00:00.000Z")
    service.retrieveAffiliatePayout.mockResolvedValue(payout({ resend_stopped_at: earlier }))
    xendit.createPayout.mockRejectedValue(conflict("DUPLICATE_ERROR"))
    await sendXenditPayout({ id: "affpay_1", on_rejected: "return" }, { container })
    expect(service.updateAffiliatePayouts).toHaveBeenCalledWith({ id: "affpay_1", xendit_conflict_at: expect.any(Date) })

    jest.clearAllMocks()
    service.retrieveAffiliatePayout.mockResolvedValue(payout({ resend_stopped_at: earlier, xendit_conflict_at: earlier }))
    xendit.createPayout.mockRejectedValue(conflict("DUPLICATE_ERROR"))
    const res = await sendXenditPayout({ id: "affpay_1", on_rejected: "return" }, { container })
    expect(service.updateAffiliatePayouts).not.toHaveBeenCalled()
    expect(alert).toHaveBeenCalledTimes(1)
    expect(res.output.outcome).toBe("uncertain")
  })

  it("updateAffiliatePayouts throw → ไม่ throw, log xendit_payout_conflict_mark_failed, ยัง alert, outcome uncertain", async () => {
    service.retrieveAffiliatePayout.mockResolvedValue(payout())
    xendit.createPayout.mockRejectedValue(conflict("DUPLICATE_ERROR"))
    service.updateAffiliatePayouts.mockRejectedValue(new Error("db down"))

    const res = await sendXenditPayout({ id: "affpay_1" }, { container })

    expect(res.output).toEqual({ outcome: "uncertain", xendit_payout_id: null })
    expect(logger.error).toHaveBeenCalledWith("xendit_payout_conflict_mark_failed payout=affpay_1")
    expect(alert).toHaveBeenCalledTimes(1)
    expect(alert.mock.calls[0][1].idempotency_key).toBe("xendit-payout:affpay_1:duplicate_risk:conflict_409")
  })

  it.each([[503], [429]])("%i (ไม่ใช่ 409) → ไม่แตะสอง field และไม่ alert", async (status) => {
    service.retrieveAffiliatePayout.mockResolvedValue(payout())
    xendit.createPayout.mockRejectedValue(new XenditPayoutError("create", { kind: "uncertain", reason: "http", status }))
    const res = await sendXenditPayout({ id: "affpay_1" }, { container })
    expect(res.output.outcome).toBe("uncertain")
    expect(service.updateAffiliatePayouts).not.toHaveBeenCalled()
    expect(alert).not.toHaveBeenCalled()
  })
})

// XP-N14 (AC-412, กฎ 37d) → XP-N17 (AC-427, กฎ 41c, 41g): เพดานยอดสุทธิค่าเดียว 700,000 ไม่ว่าปลายทางเป็นอะไร
// spec 13 AC-421 (KYC-5a, กฎ 8–9; spec 12 กฎ 42): ความพร้อม + ปลายทางที่ snapshot อ่านจาก profile (ไม่ใช่ข้อมูลรับเงินเดิมบนแถว affiliate)
describe("validateApprovableWithdrawal (validateApprovableStep)", () => {
  // snapshot ธนาคารรูปตั้งแต่ KYC-5a (มี recipient — spec 13 กฎ 9)
  const RECIPIENT = toPayeeDestination(PROFILE).recipient!
  const BANK = {
    account_type: "BANK_ACCOUNT",
    bank_code: "TH_KKB",
    account_number: "1234567890",
    account_name: "Somchai Test",
    recipient: RECIPIENT,
  }
  const PROMPTPAY = { account_type: "MOBILE_NO", account_number: "0812345678", account_name: "Somchai Test" }
  const service = { retrieveAffiliatePayout: jest.fn(), retrieveAffiliate: jest.fn(), listAffiliatePayeeProfiles: jest.fn() }
  const container = {
    hasRegistration: jest.fn(() => true),
    resolve: jest.fn((key: string) => (key === AFFILIATE_MODULE ? service : undefined)),
  } as unknown as MedusaContainer
  const payout = (net: string, destination: Record<string, unknown> | null) => ({
    id: "affpay_1",
    affiliate_id: "aff_1",
    method: "xendit",
    status: "requested",
    net_amount: Number(net),
    raw_net_amount: { value: net },
    destination,
  })
  const run = () => validateApprovableWithdrawal({ id: "affpay_1", approved_by: "user_1" }, { container })
  const withProfile = (profile: Record<string, unknown> | null) =>
    service.listAffiliatePayeeProfiles.mockResolvedValue(profile ? [profile] : [])

  beforeEach(() => {
    jest.clearAllMocks()
    service.retrieveAffiliate.mockResolvedValue({ id: "aff_1", status: "active" })
    withProfile(PROFILE)
  })

  it("destination ธนาคาร + net 700000.01 → throw AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM", async () => {
    service.retrieveAffiliatePayout.mockResolvedValue(payout("700000.01", BANK))
    await expect(run()).rejects.toMatchObject({ code: "AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM" })
  })

  it("destination มีแล้ว + net 700000 → ผ่าน ไม่ snapshot ใหม่ และไม่ตรวจ profile (spec 13 กฎ 8)", async () => {
    service.retrieveAffiliatePayout.mockResolvedValue(payout("700000", BANK))
    withProfile({ ...PROFILE, verification_status: "pending_review" })
    await expect(run()).resolves.toMatchObject({ output: { destination: null } })
  })

  it("AC-427 destination PromptPay เดิม (กฎ 41g) + net 700000.01 → throw AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM (ไม่มีเพดาน 2,000,000 แล้ว)", async () => {
    service.retrieveAffiliatePayout.mockResolvedValue(payout("700000.01", PROMPTPAY))
    await expect(run()).rejects.toMatchObject({ code: "AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM" })
  })

  // review #899 (บทเรียน #813 — ตรวจก่อน เขียนทีหลัง): ชนิดปลายทางตรวจใต้ lock ก่อน mark processing — ไม่เขียนแล้วค่อย compensate
  it.each([["MOBILE_NO"], ["NATIONAL_ID"], [undefined]])(
    "AC-427 destination account_type %s (snapshot เดิม — กฎ 41g) ยอดในเพดาน → throw XENDIT_PAYOUT_REJECTED invalid_request ก่อนเขียน",
    async (accountType) => {
      service.retrieveAffiliatePayout.mockResolvedValue(payout("100", { ...PROMPTPAY, account_type: accountType }))
      await expect(run()).rejects.toMatchObject({
        type: "invalid_data",
        code: "XENDIT_PAYOUT_REJECTED",
        message: "Xendit rejected the payout: invalid_request",
      })
    }
  )

  // review #915 nit 1 (บทเรียน #813): snapshot ธนาคารที่ toXenditPayoutRequest ปฏิเสธ (spec 13 กฎ 10) ตรวจใต้ lock ก่อน mark processing
  // ด้วย code/ข้อความเดียวกับ snapshot PromptPay เดิม (XENDIT_PAYOUT_REJECTED invalid_request) — ไม่เขียนแล้วค่อย compensate
  it.each([
    ["ไม่มี recipient (snapshot ก่อน KYC-5a)", { recipient: undefined }],
    ["recipient.type ไม่ใช่ INDIVIDUAL", { recipient: { ...RECIPIENT, type: "BUSINESS" } }],
    ["address.city ว่าง", { recipient: { ...RECIPIENT, address: { ...RECIPIENT.address, city: " " } } }],
    ["address.street_line_1 ว่าง", { recipient: { ...RECIPIENT, address: { ...RECIPIENT.address, street_line_1: "" } } }],
    ["given_name ว่าง", { recipient: { ...RECIPIENT, given_name: "" } }],
  ])("AC-421 destination ธนาคาร %s → throw XENDIT_PAYOUT_REJECTED invalid_request ก่อนเขียน ไม่อ่าน profile", async (_label, patch) => {
    service.retrieveAffiliatePayout.mockResolvedValue(payout("100", { ...BANK, ...patch }))
    await expect(run()).rejects.toMatchObject({
      type: "invalid_data",
      code: "XENDIT_PAYOUT_REJECTED",
      message: "Xendit rejected the payout: invalid_request",
    })
    expect(service.listAffiliatePayeeProfiles).not.toHaveBeenCalled()
  })

  // review #917 (KYC-N1): bank_code ที่ routingOf ของ toXenditPayoutRequest ปฏิเสธ ตรวจใต้ lock ก่อน mark processing เช่นเดียวกับ recipient
  it.each([
    ["bank_code ไม่อยู่ในรายการ", { bank_code: "TH_NOPE" }],
    ["bank_code null", { bank_code: null }],
  ])("destination ธนาคาร %s → throw XENDIT_PAYOUT_REJECTED invalid_request ก่อนเขียน ไม่อ่าน profile", async (_label, patch) => {
    service.retrieveAffiliatePayout.mockResolvedValue(payout("100", { ...BANK, ...patch }))
    await expect(run()).rejects.toMatchObject({
      type: "invalid_data",
      code: "XENDIT_PAYOUT_REJECTED",
      message: "Xendit rejected the payout: invalid_request",
    })
    expect(service.listAffiliatePayeeProfiles).not.toHaveBeenCalled()
  })

  // review #917: error ที่ไม่ใช่ XenditPayoutError (bug/ข้อมูลผิดรูป) ไม่ถูกกลืนเป็น invalid_request — throw ต่อ
  it("ตรวจ snapshot แล้วเจอ error ชนิดอื่น → throw error นั้นต่อ (ไม่แปลงเป็น XENDIT_PAYOUT_REJECTED)", async () => {
    const destination = { ...BANK }
    Object.defineProperty(destination, "recipient", {
      enumerable: true,
      get() {
        throw new TypeError("unexpected snapshot read")
      },
    })
    service.retrieveAffiliatePayout.mockResolvedValue(payout("100", destination))
    await expect(run()).rejects.toThrow(TypeError)
  })

  it("AC-421 ไม่มี destination + profile ครบ verified → snapshot = บัญชีจาก profile + recipient (กฎ 9)", async () => {
    service.retrieveAffiliatePayout.mockResolvedValue(payout("515", null))
    const res = await run()
    expect(res.output.destination).toEqual(toPayeeDestination(PROFILE))
    expect(res.output.destination).toEqual(
      expect.objectContaining({ account_number: "1234567890", recipient: expect.objectContaining({ given_name: "สมชาย" }) })
    )
    expect(service.listAffiliatePayeeProfiles).toHaveBeenCalledWith({ affiliate_id: "aff_1" }, expect.anything())
  })

  it.each([
    ["profile pending_review", { ...PROFILE, verification_status: "pending_review" }],
    ["profile ขาดเอกสาร", { ...PROFILE, bank_book_file_id: null }],
    ["profile bank_code ถูกถอด (แก้ DB ตรง)", { ...PROFILE, bank_code: "TH_NOPE" }],
    ["ไม่มีแถว profile", null],
  ])("AC-421 ไม่มี destination + %s → AFFILIATE_PAYOUT_INFO_REQUIRED", async (_label, profile) => {
    service.retrieveAffiliatePayout.mockResolvedValue(payout("100", null))
    withProfile(profile)
    await expect(run()).rejects.toMatchObject({ code: "AFFILIATE_PAYOUT_INFO_REQUIRED" })
  })

  it("ไม่มี destination: profile พร้อม + net 700000.01 → throw ABOVE_MAXIMUM", async () => {
    service.retrieveAffiliatePayout.mockResolvedValue(payout("700000.01", null))
    await expect(run()).rejects.toMatchObject({ code: "AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM" })
  })

  it("ตรวจหลัง AFFILIATE_NOT_ACTIVE และ AFFILIATE_PAYOUT_INFO_REQUIRED", async () => {
    service.retrieveAffiliatePayout.mockResolvedValue(payout("700000.01", null))
    service.retrieveAffiliate.mockResolvedValue({ id: "aff_1", status: "suspended" })
    await expect(run()).rejects.toMatchObject({ code: "AFFILIATE_NOT_ACTIVE" })

    service.retrieveAffiliate.mockResolvedValue({ id: "aff_1", status: "active" })
    withProfile({ ...PROFILE, verification_status: "rejected" })
    await expect(run()).rejects.toMatchObject({ code: "AFFILIATE_PAYOUT_INFO_REQUIRED" })
  })
})
