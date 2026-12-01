import type { Stripe } from "@stripe/stripe-js"
import { describe, expect, it, vi } from "vitest"

import { STRIPE_CARD_INVALID } from "@lib/util/stripe-error"

import { PROMPTPAY_CONFIRM_FAILED, openQr } from "./open-qr"

// PAY-3b2: ขั้นเปิด QR พร้อมเพย์ที่ใช้ร่วมระหว่าง checkout และหน้าชำระเงินของ order (spec 06 กฎข้อ 9c)
const NOW_SEC = Math.floor(Date.now() / 1000)
const QR = { type: "promptpay_display_qr_code", promptpay_display_qr_code: { image_url_svg: "https://qr/svg" } }
const intent = (status: string, created = NOW_SEC) => ({ status, created, next_action: status === "requires_action" ? QR : null })

const stripeWith = (confirmed: unknown) => {
  const confirmPromptPayPayment = vi.fn().mockResolvedValue(confirmed)
  return { stripe: { confirmPromptPayPayment } as unknown as Stripe, confirmPromptPayPayment }
}

describe("openQr", () => {
  it.each(["succeeded", "processing"])("PI %s → paid ไม่ confirm ซ้ำ", async (status) => {
    const { stripe, confirmPromptPayPayment } = stripeWith({})
    expect(await openQr(stripe, "cs", "a@b.c", intent(status) as never)).toEqual({ kind: "paid" })
    expect(confirmPromptPayPayment).not.toHaveBeenCalled()
  })

  it("เลย 10 นาทีนับจาก created → expired", async () => {
    const { stripe, confirmPromptPayPayment } = stripeWith({})
    expect(await openQr(stripe, "cs", "a@b.c", intent("requires_action", NOW_SEC - 601) as never)).toEqual({ kind: "expired" })
    expect(confirmPromptPayPayment).not.toHaveBeenCalled()
  })

  it("PI รอสแกนอยู่ (requires_action) → ใช้ QR เดิม ไม่ confirm ซ้ำ", async () => {
    const { stripe, confirmPromptPayPayment } = stripeWith({})
    const step = await openQr(stripe, "cs", "a@b.c", intent("requires_action") as never)
    expect(step).toEqual({ kind: "qr", image: "https://qr/svg", deadline: (NOW_SEC + 600) * 1000 })
    expect(confirmPromptPayPayment).not.toHaveBeenCalled()
  })

  it("PI ใหม่ → confirm ด้วยอีเมล (handleActions: false) แล้วคืน QR", async () => {
    const { stripe, confirmPromptPayPayment } = stripeWith({ paymentIntent: intent("requires_action") })
    const step = await openQr(stripe, "cs", "a@b.c", intent("requires_payment_method") as never)
    expect(step.kind).toBe("qr")
    expect(confirmPromptPayPayment).toHaveBeenCalledWith(
      "cs",
      { payment_method: { billing_details: { email: "a@b.c" } } },
      { handleActions: false }
    )
  })

  // PAY-25 (spec 06 กฎข้อ 28, AC-38): ไม่แสดง `error.message` ของ Stripe ตรง — map เป็นข้อความไทยของพร้อมเพย์
  // ข้อความอังกฤษของ Stripe ส่งผ่าน argument (user-messages-thai.test.ts อ่านค่า literal ของ property `message` ทุกไฟล์ใน modules/checkout)
  it.each([
    ["invalid_request_error", "The PaymentIntent could not be confirmed with PromptPay."],
    ["api_error", "An unexpected error occurred."],
    ["api_error", undefined],
  ])("confirm ล้ม (%s) → error ภาษาไทยของพร้อมเพย์ ไม่ใช่ข้อความของ Stripe", async (type, stripeText) => {
    const { stripe } = stripeWith({ error: { type, message: stripeText } })
    const step = await openQr(stripe, "cs", "a@b.c", undefined)
    expect(step).toEqual({ kind: "error", message: PROMPTPAY_CONFIRM_FAILED })
    expect(PROMPTPAY_CONFIRM_FAILED).toMatch(/[฀-๿]/)
    expect(PROMPTPAY_CONFIRM_FAILED).toMatch(/พร้อมเพย์/)
  })

  // PAY-31 (กฎข้อ 33b, AC-233): validation_error ของพร้อมเพย์ไม่ใช่ข้อความ "ข้อมูลบัตรไม่ถูกต้อง"
  it("confirm ได้ validation_error → PROMPTPAY_CONFIRM_FAILED ไม่ใช่ข้อความของบัตร", async () => {
    const { stripe } = stripeWith({ error: { type: "validation_error" } })
    const step = await openQr(stripe, "cs", "a@b.c", undefined)
    expect(step).toEqual({ kind: "error", message: PROMPTPAY_CONFIRM_FAILED })
    expect(step.kind === "error" && step.message).not.toBe(STRIPE_CARD_INVALID)
  })

  it("confirm แล้วไม่มีรูป QR → error ภาษาไทย", async () => {
    const { stripe } = stripeWith({ paymentIntent: intent("processing") })
    const step = await openQr(stripe, "cs", "a@b.c", undefined)
    expect(step.kind).toBe("error")
    expect(step.kind === "error" && /[฀-๿]/.test(step.message)).toBe(true)
  })
})
