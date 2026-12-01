import { describe, expect, it } from "vitest"

import { PROMPTPAY_CONFIRM_FAILED } from "@modules/checkout/components/promptpay-payment/open-qr"

import { STRIPE_CARD_DECLINED, STRIPE_CARD_INVALID, STRIPE_PAYMENT_FAILED, stripeErrorMessage } from "./stripe-error"

// PAY-17 (spec 06 กฎข้อ 19a, AC-30a): error ของ stripe.confirmPayment ขั้น review → ข้อความไทยตาม type/code
// ไม่แสดง `message` ของ Stripe (ภาษาอังกฤษ/ตาม locale ของ Elements — ขัด ADR-014)
const THAI = /[฀-๿]/
const ENGLISH = /[A-Za-z]/

describe("stripeErrorMessage", () => {
  it.each([
    ["card_declined", { type: "card_error", code: "card_declined", decline_code: "generic_decline" }],
    ["insufficient_funds (decline_code)", { type: "card_error", code: "card_declined", decline_code: "insufficient_funds" }],
    ["ไม่มี code แต่มี decline_code", { type: "card_error", decline_code: "do_not_honor" }],
    ["บัตรหมดอายุ expired_card", { type: "card_error", code: "expired_card" }],
  ])("บัตรถูกปฏิเสธ: %s → STRIPE_CARD_DECLINED", (_label, error) => {
    expect(stripeErrorMessage({ ...error, message: "Your card was declined." })).toBe(STRIPE_CARD_DECLINED)
  })

  it.each([
    "incorrect_number",
    "invalid_number",
    "invalid_expiry_month",
    "invalid_expiry_year",
    "incorrect_cvc",
    "invalid_cvc",
    "incorrect_zip",
  ])("ข้อมูลบัตรผิด card_error/%s → STRIPE_CARD_INVALID", (code) => {
    expect(stripeErrorMessage({ type: "card_error", code, message: "Your card number is incorrect." })).toBe(
      STRIPE_CARD_INVALID
    )
  })

  it("validation_error (ช่องใน Elements ไม่ครบ) → STRIPE_CARD_INVALID", () => {
    expect(stripeErrorMessage({ type: "validation_error", code: "incomplete_number", message: "Your card number is incomplete." })).toBe(
      STRIPE_CARD_INVALID
    )
  })

  it.each([
    ["card_error อื่น", { type: "card_error", code: "processing_error" }],
    ["3DS ไม่ผ่าน", { type: "invalid_request_error", code: "payment_intent_authentication_failure" }],
    ["api_error", { type: "api_error" }],
    ["ไม่มี type", {}],
  ])("%s → STRIPE_PAYMENT_FAILED", (_label, error) => {
    expect(stripeErrorMessage({ ...error, message: "An error occurred while processing your card." })).toBe(STRIPE_PAYMENT_FAILED)
  })

  // PAY-25 (กฎข้อ 28): ผู้เรียกที่ไม่ใช่บัตร (พร้อมเพย์) ส่ง fallback ของตัวเอง — error ของบัตรยัง map ตามเดิม
  it("fallback แทน STRIPE_PAYMENT_FAILED เฉพาะ error ที่ไม่ใช่ของบัตร", () => {
    expect(stripeErrorMessage({ type: "api_error", message: "x" }, "ชำระด้วยพร้อมเพย์ไม่สำเร็จ")).toBe("ชำระด้วยพร้อมเพย์ไม่สำเร็จ")
    expect(stripeErrorMessage({ type: "card_error", code: "card_declined" }, "ชำระด้วยพร้อมเพย์ไม่สำเร็จ")).toBe(STRIPE_CARD_DECLINED)
  })

  // PAY-31 (กฎข้อ 33b, AC-233): validation_error เป็นข้อความของบัตรเฉพาะบัตร — พร้อมเพย์ได้ข้อความของพร้อมเพย์
  it("validation_error: บัตร (default/\"card\") → STRIPE_CARD_INVALID, พร้อมเพย์ → PROMPTPAY_CONFIRM_FAILED", () => {
    const error = { type: "validation_error", message: "Invalid value." }
    expect(stripeErrorMessage(error)).toBe(STRIPE_CARD_INVALID)
    expect(stripeErrorMessage(error, STRIPE_PAYMENT_FAILED, { method: "card" })).toBe(STRIPE_CARD_INVALID)
    expect(stripeErrorMessage(error, PROMPTPAY_CONFIRM_FAILED, { method: "promptpay" })).toBe(PROMPTPAY_CONFIRM_FAILED)
    expect(stripeErrorMessage(error, PROMPTPAY_CONFIRM_FAILED, { method: "promptpay" })).not.toBe(STRIPE_CARD_INVALID)
  })

  it("ข้อความทุกแบบเป็นอักษรไทย ไม่มีอักษรอังกฤษ และไม่ซ้ำกัน", () => {
    const all = [STRIPE_CARD_DECLINED, STRIPE_CARD_INVALID, STRIPE_PAYMENT_FAILED]
    for (const text of all) {
      expect(text).toMatch(THAI)
      expect(text).not.toMatch(ENGLISH)
    }
    expect(new Set(all).size).toBe(3)
  })
})
