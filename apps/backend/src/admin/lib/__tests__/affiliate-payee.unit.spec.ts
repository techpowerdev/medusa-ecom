import { FetchError } from "@medusajs/js-sdk"
import { readFileSync } from "fs"
import { join } from "path"
import { getI18n } from "react-i18next"

import { THAI } from "../../__tests__/i18n-check"
import { AdminRejectAffiliatePayee } from "../../../api/admin/affiliate/validators"
import { AFFILIATE_PAYEE_CHANGED_MESSAGE, AFFILIATE_PAYEE_INCOMPLETE_MESSAGE } from "../../../modules/affiliate/errors"
import {
  canRejectPayee,
  canVerifyPayee,
  PAYEE_REJECT_REASON_MAX,
  payeeActionErrorMessage,
  payeeRejectReason,
} from "../affiliate-payee"

// spec 13 KYC-7b2 (AC-429, กฎ 20): ปุ่ม Verify/Reject ใน drawer "Payee profile" + ข้อความ error ของ route verify/reject (KYC-7b1)
afterEach(async () => {
  await getI18n().changeLanguage("en")
})

describe("canVerifyPayee / canRejectPayee — ปุ่มตามสถานะและความครบ (กฎ 20)", () => {
  it("Verify ได้เมื่อยังไม่ verified และ missing เหลือแค่ verification", () => {
    expect(canVerifyPayee("pending_review", ["verification"])).toBe(true)
    expect(canVerifyPayee("rejected", ["verification"])).toBe(true)
    expect(canVerifyPayee("verified", [])).toBe(false)
    // ขาดเอกสาร/ช่อง → backend ตอบ 400 AFFILIATE_PAYEE_INCOMPLETE — ปุ่ม disable
    expect(canVerifyPayee("pending_review", ["bank_book_document", "verification"])).toBe(false)
  })

  it("Reject ได้เมื่อยังไม่ rejected (ถอนการยืนยันที่ verified แล้วได้)", () => {
    expect(canRejectPayee("pending_review")).toBe(true)
    expect(canRejectPayee("verified")).toBe(true)
    expect(canRejectPayee("rejected")).toBe(false)
  })
})

describe("payeeRejectReason — เหตุผลบังคับ trim 1–500 (validator ของ KYC-7b1)", () => {
  it("ว่าง/ช่องว่างล้วน → error required, เกิน 500 → error tooLong (ไม่มี request)", () => {
    expect(payeeRejectReason("   ")).toEqual({ error: "Enter a reason" })
    expect(payeeRejectReason("ก".repeat(PAYEE_REJECT_REASON_MAX + 1))).toEqual({
      error: "Must be at most 500 characters",
    })
  })

  it("ค่าที่ผ่าน = trim แล้ว และผ่าน validator ของ backend", () => {
    expect(payeeRejectReason("  รูปบัตรไม่ชัด  ")).toEqual({ reason: "รูปบัตรไม่ชัด" })
    const max = payeeRejectReason("ก".repeat(PAYEE_REJECT_REASON_MAX))
    expect(max).toEqual({ reason: "ก".repeat(500) })
    expect(
      AdminRejectAffiliatePayee.safeParse({ expected_updated_at: new Date().toISOString(), reason: (max as { reason: string }).reason })
        .success
    ).toBe(true)
    expect(
      AdminRejectAffiliatePayee.safeParse({ expected_updated_at: new Date().toISOString(), reason: "ก".repeat(501) }).success
    ).toBe(false)
  })

  it("ข้อความ error เป็นไทยเมื่อ lng=th", async () => {
    await getI18n().changeLanguage("th")
    expect((payeeRejectReason("") as { error: string }).error).toMatch(THAI)
    expect((payeeRejectReason("ก".repeat(501)) as { error: string }).error).toMatch(THAI)
  })
})

describe("payeeActionErrorMessage — 409 AFFILIATE_PAYEE_CHANGED / 400 AFFILIATE_PAYEE_INCOMPLETE → ข้อความ i18n", () => {
  // FetchError ของ JS SDK 2.23.1 เก็บแค่ message + status (ไม่มี `code`) — 409 ตัดสินจาก status (แบบ AF-N5), 400 จากข้อความคงที่ของ backend
  it("409 → ข้อมูลถูกแก้แล้ว โหลดใหม่ (ไม่ใช่ข้อความดิบ)", () => {
    const msg = payeeActionErrorMessage(new FetchError(AFFILIATE_PAYEE_CHANGED_MESSAGE, "Conflict", 409))
    expect(msg).toBe("The affiliate changed the payee profile after you opened it. The latest details have been reloaded — review them again.")
    expect(msg).not.toBe(AFFILIATE_PAYEE_CHANGED_MESSAGE)
  })

  it("400 incomplete → ข้อความ i18n; อื่น → message เดิม", () => {
    expect(payeeActionErrorMessage(new FetchError(AFFILIATE_PAYEE_INCOMPLETE_MESSAGE, "Bad Request", 400))).toBe(
      "The payee profile is still missing details or documents and cannot be verified."
    )
    expect(payeeActionErrorMessage(new FetchError("Something else", "Bad Request", 400))).toBe("Something else")
  })

  it("lng=th → ไทยทั้งสองรหัส", async () => {
    await getI18n().changeLanguage("th")
    expect(payeeActionErrorMessage(new FetchError(AFFILIATE_PAYEE_CHANGED_MESSAGE, "Conflict", 409))).toMatch(THAI)
    expect(payeeActionErrorMessage(new FetchError(AFFILIATE_PAYEE_INCOMPLETE_MESSAGE, "Bad Request", 400))).toMatch(THAI)
  })

  it("workflow throw ด้วย constant ข้อความ (ไม่มี literal ซ้ำ)", () => {
    const src = readFileSync(join(__dirname, "../../../workflows/affiliate/payee-verification.ts"), "utf8")
    expect(src).toMatch(/AFFILIATE_PAYEE_CHANGED_MESSAGE,\s*AFFILIATE_PAYEE_CHANGED\b/)
    expect(src).toMatch(/AFFILIATE_PAYEE_INCOMPLETE_MESSAGE,\s*AFFILIATE_PAYEE_INCOMPLETE\b/)
    expect(src).not.toContain(AFFILIATE_PAYEE_CHANGED_MESSAGE)
    expect(src).not.toContain(AFFILIATE_PAYEE_INCOMPLETE_MESSAGE)
  })
})
