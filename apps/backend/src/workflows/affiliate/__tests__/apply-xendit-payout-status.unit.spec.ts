import { planXenditTransition } from "../apply-xendit-payout-status"

// spec 12 XP-6a กฎ 14: state machine ของ payout xendit — สถานะจาก GET ของ Xendit, เดินหน้าอย่างเดียว, ซ้ำ = no-op
describe("planXenditTransition (กฎ 14)", () => {
  it("processing + SUCCEEDED → paid + บันทึก xendit_status", () => {
    expect(planXenditTransition("processing", { status: "SUCCEEDED", failure_code: null })).toEqual({
      status: "paid",
      xendit_status: "SUCCEEDED",
      mark_entries_paid: true,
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
    ["failed", "FAILED"],
    ["failed", "EXPIRED"],
    ["reversed", "REVERSED"],
  ])("%s + %s → ไม่เปลี่ยน ไม่ alert (ซ้ำ/สลับลำดับ = no-op)", (current, status) => {
    expect(planXenditTransition(current, { status, failure_code: null })).toEqual({})
  })

  // XP-6b (กฎ 14, 15)
  it("processing + FAILED/INSUFFICIENT_BALANCE → failed + alert insufficient_balance", () => {
    expect(planXenditTransition("processing", { status: "FAILED", failure_code: "INSUFFICIENT_BALANCE" })).toEqual({
      status: "failed",
      xendit_status: "FAILED",
      failure_code: "INSUFFICIENT_BALANCE",
      alert: "insufficient_balance",
    })
  })

  it("paid + REVERSED → reversed + alert reversed (entry คง paid — Q-XP-4 = ก)", () => {
    expect(planXenditTransition("paid", { status: "REVERSED", failure_code: null })).toEqual({
      status: "reversed",
      xendit_status: "REVERSED",
      alert: "reversed",
    })
  })

  it("processing + REVERSED (พลาด SUCCEEDED) → reversed + entry → paid + paid_at/reference + alert reversed (review #859)", () => {
    expect(planXenditTransition("processing", { status: "REVERSED", failure_code: null })).toEqual({
      status: "reversed",
      xendit_status: "REVERSED",
      alert: "reversed",
      mark_entries_paid: true,
    })
  })

  it("processing + SUCCEEDED → paid ตั้ง mark_entries_paid", () => {
    expect(planXenditTransition("processing", { status: "SUCCEEDED", failure_code: null }).mark_entries_paid).toBe(true)
  })

  it("failed + SUCCEEDED → ไม่เปลี่ยน + alert duplicate_risk (entry ถูกคืนแล้ว)", () => {
    expect(planXenditTransition("failed", { status: "SUCCEEDED", failure_code: null })).toEqual({ alert: "duplicate_risk" })
  })

  it.each([
    ["requested", "SUCCEEDED"],
    ["requested", "ACCEPTED"],
    ["rejected", "FAILED"],
    ["draft", "SUCCEEDED"],
    ["paid", "FAILED"],
    ["paid", "ROUTING"],
    ["failed", "REVERSED"],
    ["reversed", "SUCCEEDED"],
  ])("%s + %s (คู่อื่น) → ไม่เปลี่ยน + alert unexpected_status", (current, status) => {
    expect(planXenditTransition(current, { status, failure_code: null })).toEqual({ alert: "unexpected_status" })
  })
})
