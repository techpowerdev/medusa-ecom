import { describe, expect, it, vi } from "vitest"

import { paymentSessionResult } from "./action-result"

import {
  GroupBuyOrder,
  hasPayment,
  orderPaySessionResult,
  orderPayView,
  paymentSettled,
  showRefundNotice,
  sessionCreateOutcome,
  stripeReturn,
} from "./order-pay"

const NOW = Date.parse("2026-10-28T10:00:00Z")
const LATER = "2026-10-29T10:00:00Z"
const EARLIER = "2026-10-27T10:00:00Z"

type Opts = {
  payment_status?: string
  collection?: string
  session?: string
  membership?: string
  deadline?: string | null
  collections?: boolean
}

const data = ({
  payment_status = "not_paid",
  collection = "not_paid",
  session,
  membership = "awaiting_payment",
  deadline = LATER,
  collections = true,
}: Opts = {}): GroupBuyOrder => ({
  membership: { id: "gbm_1", status: membership, units: 1 },
  group: { id: "gbg_1", status: "succeeded", ends_at: EARLIER, pay_deadline_at: deadline },
  order: {
    id: "order_1",
    display_id: 1,
    currency_code: "thb",
    total: 100,
    payment_status,
    items: [],
    shipping_methods: [],
    promotions: [],
    payment_collections: collections
      ? [
          {
            id: "pay_col_1",
            amount: 100,
            status: collection,
            payment_sessions: session
              ? [{ id: "payses_1", provider_id: "pp_stripe_stripe", status: session, amount: 100, data: {} }]
              : [],
          },
        ]
      : [],
  },
})

// spec 06 กฎข้อ 9 d2 (AC-19): predicate "มีการชำระแล้ว" — ตารางกรณีจริง/เท็จครบทุกค่าที่กฎระบุ
describe("hasPayment", () => {
  it.each(["authorized", "captured"])("session %s → จริง (แม้ payment_status ยัง not_paid)", (session) => {
    expect(hasPayment(data({ session, payment_status: "not_paid" }))).toBe(true)
  })

  it.each(["authorized", "partially_authorized", "partially_captured", "completed"])(
    "collection %s → จริง",
    (collection) => {
      expect(hasPayment(data({ collection }))).toBe(true)
    }
  )

  it.each(["authorized", "partially_authorized", "partially_captured", "captured"])(
    "payment_status %s → จริง",
    (payment_status) => {
      expect(hasPayment(data({ payment_status }))).toBe(true)
    }
  )

  it.each(["not_paid", "awaiting", "requires_action", "canceled", "refunded", "partially_refunded"])(
    "payment_status %s + collection not_paid + session pending → เท็จ",
    (payment_status) => {
      expect(hasPayment(data({ payment_status, session: "pending" }))).toBe(false)
    }
  )

  it.each(["not_paid", "awaiting", "canceled", "failed"])("collection %s → เท็จ", (collection) => {
    expect(hasPayment(data({ collection }))).toBe(false)
  })

  it.each(["pending", "requires_more", "error", "canceled"])("session %s → เท็จ", (session) => {
    expect(hasPayment(data({ session }))).toBe(false)
  })

  it("refunded + collection not_paid → เท็จ (admin refund ไม่ใช่ผลของ race)", () => {
    expect(hasPayment(data({ payment_status: "refunded", collection: "not_paid" }))).toBe(false)
  })

  it("ไม่มี collection → เท็จ", () => {
    expect(hasPayment(data({ collections: false }))).toBe(false)
  })
})

// review #184 (nit): (d) หยุด poll เมื่อ captured หรือ collection completed เท่านั้น — authorized ยังไม่หยุด
describe("paymentSettled", () => {
  it("payment_status captured → จริง", () => {
    expect(paymentSettled(data({ payment_status: "captured" }))).toBe(true)
  })

  it("collection completed → จริง", () => {
    expect(paymentSettled(data({ collection: "completed" }))).toBe(true)
  })

  it.each([
    { session: "authorized", payment_status: "not_paid" },
    { session: "captured", payment_status: "not_paid" },
    { payment_status: "authorized" },
    { payment_status: "partially_captured", collection: "partially_captured" },
    { payment_status: "not_paid" },
  ])("%o → เท็จ (ยังต้อง poll ต่อ)", (opts) => {
    expect(paymentSettled(data(opts))).toBe(false)
  })
})

// spec 06 กฎข้อ 9 (b): ฟอร์มเฉพาะ awaiting_payment + ก่อนเส้นตาย + collection ยังไม่ completed
describe("orderPayView", () => {
  it("awaiting_payment ก่อนเส้นตาย มี collection not_paid → form", () => {
    expect(orderPayView(data(), NOW)).toBe("form")
  })

  // GB-22 (session หลักตัดสิน 2026-11-21, เจตนากฎข้อ 45b): เงินเข้าแล้วแต่ membership ยัง awaiting_payment (draft ยังไม่แปลง/convert_failed)
  // → processing ข้อความเดียวกับหน้าบัญชี; "ชำระเงินเรียบร้อยแล้ว" เฉพาะ membership paid (แปลง order แล้ว)
  it("awaiting_payment + collection completed → processing", () => {
    expect(orderPayView(data({ collection: "completed" }), NOW)).toBe("processing")
  })

  it("awaiting_payment + payment_status captured → processing (แม้เลยเส้นตาย)", () => {
    expect(orderPayView(data({ payment_status: "captured" }), NOW)).toBe("processing")
    expect(orderPayView(data({ payment_status: "captured", deadline: EARLIER }), NOW)).toBe("processing")
  })

  it("membership paid → paid", () => {
    expect(orderPayView(data({ membership: "paid" }), NOW)).toBe("paid")
    expect(orderPayView(data({ membership: "paid", collection: "completed", payment_status: "captured" }), NOW)).toBe("paid")
  })

  it("joined (กลุ่มยังไม่สำเร็จ) → waiting", () => {
    expect(orderPayView(data({ membership: "joined", collections: false, deadline: null }), NOW)).toBe("waiting")
  })

  it("cancelled → closed", () => {
    expect(orderPayView(data({ membership: "cancelled" }), NOW)).toBe("closed")
  })

  it("เลย pay_deadline_at → closed", () => {
    expect(orderPayView(data({ deadline: EARLIER }), NOW)).toBe("closed")
  })

  it("ตรงเส้นตายพอดี → closed (now < deadline เท่านั้น)", () => {
    expect(orderPayView(data({ deadline: new Date(NOW).toISOString() }), NOW)).toBe("closed")
  })

  it("awaiting_payment แต่ไม่มี collection → closed", () => {
    expect(orderPayView(data({ collections: false }), NOW)).toBe("closed")
  })

  // GB-22 (spec 04 กฎข้อ 45a, AC-64a — GB-BUG-1 ก): สิทธิ์ยกเลิกแล้วต้องไม่บอกว่า "ชำระเงินเรียบร้อยแล้ว"
  it.each([
    { collection: "completed" },
    { payment_status: "captured" },
    { payment_status: "captured", collection: "completed", session: "captured" },
  ])("cancelled + %o → closed (ไม่ใช่ paid)", (opts) => {
    expect(orderPayView(data({ membership: "cancelled", ...opts }), NOW)).toBe("closed")
  })

  it("awaiting_payment ก่อนเส้นตาย + collection completed → processing (ไม่ใช่ paid — session หลักตัดสิน 2026-11-21)", () => {
    expect(orderPayView(data({ collection: "completed" }), NOW)).toBe("processing")
  })
})

// GB-22 (กฎข้อ 45a): ข้อความคืนเงินเฉพาะสิทธิ์ที่ยกเลิกและมีการชำระแล้ว (predicate hasPayment)
describe("showRefundNotice", () => {
  it.each([{ collection: "completed" }, { session: "authorized" }, { payment_status: "captured" }])(
    "cancelled + %o → จริง",
    (opts) => {
      expect(showRefundNotice(data({ membership: "cancelled", ...opts }))).toBe(true)
    }
  )

  it("cancelled ไม่มีการชำระ → เท็จ", () => {
    expect(showRefundNotice(data({ membership: "cancelled", session: "pending" }))).toBe(false)
  })

  it.each(["awaiting_payment", "paid"])("%s + มีการชำระ → เท็จ", (membership) => {
    expect(showRefundNotice(data({ membership, collection: "completed" }))).toBe(false)
  })
})

// spec 06 กฎข้อ 9 (d)/(d2): ไม่ดู status code อื่นนอกจาก 409 + code ของเรา และ 401
// CORE-4i-b: รับผลจาก helper กลาง (`paymentSessionResult` แปลง status/code — test ใน action-result.test.ts)
describe("sessionCreateOutcome", () => {
  it("ok → created", () => {
    expect(sessionCreateOutcome({ ok: true })).toBe("created")
  })

  it("PAYMENT_ALREADY_COMPLETED → already-paid", () => {
    expect(sessionCreateOutcome({ error: "PAYMENT_ALREADY_COMPLETED" })).toBe("already-paid")
  })

  it("unauthorized → unauthorized", () => {
    expect(sessionCreateOutcome({ error: "unauthorized" })).toBe("unauthorized")
  })

  it("failed → check-status", () => {
    expect(sessionCreateOutcome({ error: "failed" })).toBe("check-status")
  })

  it("GB_PAYMENT_CLOSED → closed (GB-22 กฎข้อ 45a)", () => {
    expect(sessionCreateOutcome({ error: "GB_PAYMENT_CLOSED" })).toBe("closed")
  })
})

// GB-22 (spec 04 กฎข้อ 45a): 400 GB_PAYMENT_CLOSED ของ guard GB-20 → closed; อื่นๆ ตาม helper กลางเดิม
describe("orderPaySessionResult → sessionCreateOutcome", () => {
  it.each([
    [400, "GB_PAYMENT_CLOSED", "closed"],
    [200, null, "created"],
    [409, "PAYMENT_ALREADY_COMPLETED", "already-paid"],
    [401, null, "unauthorized"],
    [400, "invalid_data", "check-status"],
    [409, "GB_PAYMENT_CLOSED", "check-status"],
    [500, "GB_PAYMENT_CLOSED", "check-status"],
  ] as const)("%i %s → %s", (status, code, outcome) => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect(sessionCreateOutcome(orderPaySessionResult({ status, code }))).toBe(outcome)
  })
})

describe("paymentSessionResult → sessionCreateOutcome (กฎข้อ 9 d/d2 คงเดิม)", () => {
  it.each([
    [200, null, "created"],
    [201, null, "created"],
    [409, "PAYMENT_ALREADY_COMPLETED", "already-paid"],
    [401, null, "unauthorized"],
    [500, null, "check-status"],
    [400, null, "check-status"],
    [409, null, "check-status"],
    [409, "OTHER", "check-status"],
    [500, "PAYMENT_ALREADY_COMPLETED", "check-status"],
    [403, null, "check-status"],
    [0, null, "check-status"], // network error
  ] as const)("%i %s → %s", (status, code, outcome) => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect(sessionCreateOutcome(paymentSessionResult({ status, code }))).toBe(outcome)
  })
})

// PAY-3b2 (กฎข้อ 9 d3, AC-20): query ที่ Stripe แนบมาตอน redirect กลับหน้า pay
describe("stripeReturn", () => {
  it.each(["succeeded", "processing"])("redirect_status %s → poll GB-8", (redirect_status) => {
    expect(stripeReturn({ payment_intent: "pi_x", redirect_status })).toBe("poll")
  })

  it.each(["failed", "requires_payment_method"])("redirect_status %s → failed", (redirect_status) => {
    expect(stripeReturn({ payment_intent: "pi_x", redirect_status })).toBe("failed")
  })

  it.each([
    [{}],
    [{ redirect_status: "succeeded" }],
    [{ payment_intent: "pi_x" }],
    [{ payment_intent: "pi_x", redirect_status: "canceled" }],
    [{ payment_intent: ["pi_x", "pi_y"], redirect_status: ["succeeded", "failed"] }],
  ])("ไม่ครบ/ไม่รู้จัก/ซ้ำ %j → null (แสดงตามข้อ b)", (query) => {
    expect(stripeReturn(query)).toBeNull()
  })
})
