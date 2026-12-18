import {
  canResendXenditPayout,
  decideResend,
  isXenditPayoutResolvable,
  XENDIT_RESEND_WINDOW_MS,
} from "../resend-xendit-payout"

// spec 12 XP-7 (AC-384 ค่าเพดาน; กฎ 16b, 16c)
const approvedAt = new Date("2026-12-19T03:00:00.000Z")
const at = (ms: number) => new Date(approvedAt.getTime() + ms)
const base = { method: "xendit", status: "processing", xendit_payout_id: null, approved_at: approvedAt, resend_stopped_at: null }

describe("XENDIT_RESEND_WINDOW (กฎ 16b)", () => {
  it("= 1 ชม. (ต่ำกว่าอายุ idempotency key ที่ XP-11 ต้องยืนยัน)", () => {
    expect(XENDIT_RESEND_WINDOW_MS).toBe(60 * 60 * 1000)
  })

  it("ส่งซ้ำได้เฉพาะ now − approved_at < 1 ชม. และ resend_stopped_at ว่าง", () => {
    expect(canResendXenditPayout(base, at(30 * 60_000))).toBe(true)
    expect(canResendXenditPayout(base, at(XENDIT_RESEND_WINDOW_MS - 1))).toBe(true)
    expect(canResendXenditPayout(base, at(XENDIT_RESEND_WINDOW_MS))).toBe(false)
    expect(canResendXenditPayout(base, at(2 * XENDIT_RESEND_WINDOW_MS))).toBe(false)
    expect(canResendXenditPayout({ ...base, resend_stopped_at: at(1) }, at(10 * 60_000))).toBe(false)
    // ไม่มี approved_at = ไม่รู้ว่าอยู่ในเพดานไหม → ไม่ส่ง
    expect(canResendXenditPayout({ ...base, approved_at: null }, at(1))).toBe(false)
    // approved_at เป็น string จาก DB ก็ได้
    expect(canResendXenditPayout({ ...base, approved_at: approvedAt.toISOString() }, at(1))).toBe(true)
  })
})

describe("isXenditPayoutResolvable (กฎ 16c)", () => {
  it("{ xendit_payout_id }: processing + xendit + ไม่มี id + (เลยเพดาน หรือ resend_stopped_at ตั้งแล้ว)", () => {
    expect(isXenditPayoutResolvable(base, at(XENDIT_RESEND_WINDOW_MS), "link")).toBe(true)
    expect(isXenditPayoutResolvable({ ...base, resend_stopped_at: at(1) }, at(60_000), "link")).toBe(true)
    expect(isXenditPayoutResolvable(base, at(30 * 60_000), "link")).toBe(false)
    expect(isXenditPayoutResolvable({ ...base, xendit_payout_id: "po-1" }, at(2 * XENDIT_RESEND_WINDOW_MS), "link")).toBe(false)
    expect(isXenditPayoutResolvable({ ...base, status: "failed" }, at(2 * XENDIT_RESEND_WINDOW_MS), "link")).toBe(false)
    expect(isXenditPayoutResolvable({ ...base, method: "manual" }, at(2 * XENDIT_RESEND_WINDOW_MS), "link")).toBe(false)
  })

  it("{ not_found_at_xendit }: เฉพาะเมื่อ resend_stopped_at ตั้งแล้ว (job หยุดใต้ lock) — เลยเพดานตามนาฬิกาอย่างเดียวไม่พอ (review #861)", () => {
    expect(isXenditPayoutResolvable({ ...base, resend_stopped_at: at(1) }, at(60_000), "not_found")).toBe(true)
    expect(isXenditPayoutResolvable(base, at(2 * XENDIT_RESEND_WINDOW_MS), "not_found")).toBe(false)
    expect(isXenditPayoutResolvable({ ...base, resend_stopped_at: at(1), xendit_payout_id: "po-1" }, at(1), "not_found")).toBe(false)
  })
})

describe("decideResend (กฎ 16b)", () => {
  it("ส่งสำเร็จได้ id → apply-xendit-payout-status", () => {
    expect(decideResend("send", { outcome: "accepted", xendit_payout_id: "po-1" })).toEqual({
      action: "apply",
      xendit_payout_id: "po-1",
    })
  })

  it("400 → failed + XENDIT_<error_code>", () => {
    expect(
      decideResend("send", { outcome: "rejected", xendit_payout_id: null, http_status: 400, error_code: "API_VALIDATION_ERROR" })
    ).toEqual({ action: "fail", failure_code: "XENDIT_API_VALIDATION_ERROR" })
    expect(decideResend("send", { outcome: "rejected", xendit_payout_id: null, http_status: 400 })).toEqual({
      action: "fail",
      failure_code: "XENDIT_HTTP_400",
    })
  })

  it.each([401, 403, 404])("%i → ห้าม failed: หยุดส่งซ้ำ + unconfirmed", (status) => {
    expect(decideResend("send", { outcome: "rejected", xendit_payout_id: null, http_status: status, error_code: "X" })).toEqual({
      action: "stop",
      cause: `http_${status}`,
    })
  })

  it("แปลง request ไม่ได้ (ไม่มี HTTP status) → หยุด ไม่ failed", () => {
    expect(decideResend("send", { outcome: "rejected", xendit_payout_id: null })).toEqual({ action: "stop", cause: "invalid_request" })
  })

  it("ผลไม่แน่ชัด → ไม่ทำอะไร (รอบหน้า)", () => {
    expect(decideResend("send", { outcome: "uncertain", xendit_payout_id: null })).toEqual({ action: "none" })
  })

  it("เลยเพดาน → หยุด (window); ไม่เข้าเงื่อนไข → none", () => {
    expect(decideResend("stop", undefined)).toEqual({ action: "stop", cause: "window" })
    expect(decideResend("none", undefined)).toEqual({ action: "none" })
  })
})
