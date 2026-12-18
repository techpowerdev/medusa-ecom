import { planXenditTransition } from "../apply-xendit-payout-status"

// spec 12 XP-6a กฎ 14: state machine ของ payout xendit — สถานะจาก GET ของ Xendit, เดินหน้าอย่างเดียว, ซ้ำ = no-op
describe("planXenditTransition (กฎ 14)", () => {
  it("processing + SUCCEEDED → paid + บันทึก xendit_status", () => {
    expect(planXenditTransition("processing", { status: "SUCCEEDED", failure_code: null })).toEqual({
      status: "paid",
      xendit_status: "SUCCEEDED",
    })
  })

  it.each(["FAILED", "REJECTED", "COMPLIANCE_REJECTED", "CANCELLED", "EXPIRED"])(
    "processing + %s → failed + failure_code (ไม่มีรหัสจาก Xendit = ใช้สถานะ)",
    (status) => {
      expect(planXenditTransition("processing", { status, failure_code: null })).toEqual({
        status: "failed",
        xendit_status: status,
        failure_code: status,
      })
      expect(planXenditTransition("processing", { status, failure_code: "INVALID_DESTINATION" })).toEqual({
        status: "failed",
        xendit_status: status,
        failure_code: "INVALID_DESTINATION",
      })
    }
  )

  it.each(["ACCEPTED", "REQUESTED", "PENDING_COMPLIANCE_ASSESSMENT", "ROUTING", "READY", "LOCKED"])(
    "processing + %s → บันทึก xendit_status เท่านั้น",
    (status) => {
      expect(planXenditTransition("processing", { status, failure_code: null })).toEqual({ xendit_status: status })
    }
  )

  it.each([
    ["paid", "SUCCEEDED"],
    ["paid", "FAILED"],
    ["failed", "FAILED"],
    ["failed", "SUCCEEDED"],
    ["requested", "SUCCEEDED"],
    ["rejected", "FAILED"],
    ["draft", "SUCCEEDED"],
  ])("%s + %s → ไม่เปลี่ยน (ซ้ำ/สลับลำดับ = no-op; alert ของคู่ผิดปกติอยู่ใน XP-6b)", (current, status) => {
    expect(planXenditTransition(current, { status, failure_code: null })).toEqual({})
  })
})
