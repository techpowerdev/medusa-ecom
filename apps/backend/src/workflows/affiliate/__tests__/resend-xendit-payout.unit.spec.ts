import type { MedusaContainer } from "@medusajs/framework/types"
import {
  canResendXenditPayout,
  checkXenditResend,
  decideResend,
  xenditResolvability,
  XENDIT_RESEND_WINDOW_MS,
} from "../resend-xendit-payout"

// spec 12 XP-7 (AC-384 ค่าเพดาน; กฎ 16b, 16c)
const approvedAt = new Date("2026-12-19T03:00:00.000Z")
const at = (ms: number) => new Date(approvedAt.getTime() + ms)
const base = {
  method: "xendit",
  status: "processing",
  xendit_payout_id: null,
  approved_at: approvedAt,
  resend_stopped_at: null,
  xendit_conflict_at: null,
}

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

describe("xenditResolvability (กฎ 16c, 24c)", () => {
  it("{ xendit_payout_id }: processing + xendit + ไม่มี id + (เลยเพดาน หรือ resend_stopped_at ตั้งแล้ว)", () => {
    expect(xenditResolvability(base, at(XENDIT_RESEND_WINDOW_MS), "link")).toBe("ok")
    expect(xenditResolvability({ ...base, resend_stopped_at: at(1) }, at(60_000), "link")).toBe("ok")
    expect(xenditResolvability(base, at(30 * 60_000), "link")).toBe("not_resolvable")
    expect(xenditResolvability({ ...base, xendit_payout_id: "po-1" }, at(2 * XENDIT_RESEND_WINDOW_MS), "link")).toBe("not_resolvable")
    expect(xenditResolvability({ ...base, status: "failed" }, at(2 * XENDIT_RESEND_WINDOW_MS), "link")).toBe("not_resolvable")
    expect(xenditResolvability({ ...base, method: "manual" }, at(2 * XENDIT_RESEND_WINDOW_MS), "link")).toBe("not_resolvable")
  })

  it("{ not_found_at_xendit }: เฉพาะเมื่อ resend_stopped_at ตั้งแล้ว (job หยุดใต้ lock) — เลยเพดานตามนาฬิกาอย่างเดียวไม่พอ (review #861)", () => {
    expect(xenditResolvability({ ...base, resend_stopped_at: at(1) }, at(60_000), "not_found")).toBe("ok")
    expect(xenditResolvability(base, at(2 * XENDIT_RESEND_WINDOW_MS), "not_found")).toBe("not_resolvable")
    expect(xenditResolvability({ ...base, resend_stopped_at: at(1), xendit_payout_id: "po-1" }, at(1), "not_found")).toBe("not_resolvable")
  })

  // XP-N5 (AC-394, กฎ 24c): เคย 409 → not_found ได้ conflict (ตรวจหลังเงื่อนไขเดิม); link ไม่เปลี่ยน
  it("xendit_conflict_at ตั้ง: not_found → conflict หลังเงื่อนไขเดิมผ่าน; ไม่ผ่านเงื่อนไขเดิม → not_resolvable ก่อน", () => {
    const conflict = { ...base, xendit_conflict_at: at(1) }
    expect(xenditResolvability({ ...conflict, resend_stopped_at: at(1) }, at(60_000), "not_found")).toBe("conflict")
    expect(xenditResolvability(conflict, at(60_000), "not_found")).toBe("not_resolvable")
    expect(xenditResolvability({ ...conflict, resend_stopped_at: at(1), status: "failed" }, at(60_000), "not_found")).toBe(
      "not_resolvable"
    )
    expect(xenditResolvability({ ...conflict, resend_stopped_at: at(1), xendit_payout_id: "po-1" }, at(1), "not_found")).toBe(
      "not_resolvable"
    )
  })

  it("xendit_conflict_at ตั้ง: link ไม่ได้รับผล (ผูก id ได้ตามกฎ 16c เดิม)", () => {
    const conflict = { ...base, xendit_conflict_at: at(1) }
    expect(xenditResolvability({ ...conflict, resend_stopped_at: at(1) }, at(60_000), "link")).toBe("ok")
    expect(xenditResolvability(conflict, at(XENDIT_RESEND_WINDOW_MS), "link")).toBe("ok")
    expect(xenditResolvability(conflict, at(30 * 60_000), "link")).toBe("not_resolvable")
  })
})

describe("checkXenditResend (กฎ 16b, 24b)", () => {
  const retrieveAffiliatePayout = jest.fn()
  const container = { resolve: jest.fn(() => ({ retrieveAffiliatePayout })) } as unknown as MedusaContainer
  // เวลาอนาคต: decisionTime = max(now, Date.now())
  const future = (ms: number) => new Date(Date.now() + ms)
  const row = (overrides: Record<string, unknown> = {}) => ({ ...base, id: "affpay_1", approved_at: future(0), ...overrides })

  beforeEach(() => jest.clearAllMocks())

  it("ภายในเพดาน ไม่เคย 409 → send; เลยเพดาน → stop", async () => {
    retrieveAffiliatePayout.mockResolvedValue(row())
    expect((await checkXenditResend({ id: "affpay_1", now: future(30 * 60_000).toISOString() }, { container })).output).toBe("send")
    expect((await checkXenditResend({ id: "affpay_1", now: future(2 * XENDIT_RESEND_WINDOW_MS).toISOString() }, { container })).output).toBe(
      "stop"
    )
    expect(retrieveAffiliatePayout).toHaveBeenCalledWith("affpay_1", {
      select: expect.arrayContaining(["xendit_conflict_at", "resend_stopped_at"]),
    })
  })

  it("xendit_conflict_at ตั้ง (แม้ resend_stopped_at ว่าง — เขียนได้ไม่ครบ) → none ทั้งในและเลยเพดาน", async () => {
    retrieveAffiliatePayout.mockResolvedValue(row({ xendit_conflict_at: future(0) }))
    for (const ms of [30 * 60_000, 2 * XENDIT_RESEND_WINDOW_MS]) {
      expect((await checkXenditResend({ id: "affpay_1", now: future(ms).toISOString() }, { container })).output).toBe("none")
    }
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
