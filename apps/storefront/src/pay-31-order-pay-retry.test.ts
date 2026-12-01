// @vitest-environment jsdom
import { readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { STRIPE_CARD_DECLINED } from "@lib/util/stripe-error"
import { PROMPTPAY_CONFIRM_FAILED } from "@modules/checkout/components/promptpay-payment/open-qr"

// PAY-31 (spec 06 กฎข้อ 33a/c, AC-233): หน้าจ่ายเงินของ order — หลังบัตรล้ม ปุ่มบัตรกดได้ทันทีแม้ `ready` (complete ของ PaymentElement)
// เป็น false (Stripe ส่ง change complete:false หลัง decline) เหมือน checkout; และข้อความพร้อมเพย์ล้มเป็น literal ที่เดียวใน src
const confirmPayment = vi.fn()

vi.mock("@stripe/react-stripe-js", () => ({
  useStripe: () => ({ confirmPayment: (...a: unknown[]) => confirmPayment(...a) }),
  useElements: () => ({}),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("OrderCardButton: ปุ่มบัตรกดได้หลัง confirm ล้ม (กฎข้อ 33a)", () => {
  let container: HTMLDivElement
  let root: Root
  const button = () => container.querySelector<HTMLButtonElement>('[data-testid="order-pay-card-button"]')!

  const renderWith = async (ready: boolean, onPaid = vi.fn()) => {
    const { OrderCardButton } = await import("@modules/order/components/order-pay/pay-buttons")
    await act(async () => {
      root.render(createElement(OrderCardButton, { ready, onPaid }))
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  it("ก่อนล้มครั้งแรก: ready false → disabled (เงื่อนไขเดิม)", async () => {
    await renderWith(false)
    expect(button().disabled).toBe(true)
  })

  it("confirm คืน card_error → ปุ่มไม่ disabled แม้ ready เปลี่ยนเป็น false ภายหลัง และกดซ้ำได้", async () => {
    confirmPayment.mockResolvedValue({ error: { type: "card_error", code: "card_declined", message: "Your card was declined." } })
    await renderWith(true)
    await act(async () => {
      button().click()
    })
    expect(container.querySelector('[data-testid="order-pay-card-error"]')?.textContent).toContain(STRIPE_CARD_DECLINED)

    // Stripe ส่ง change complete:false หลัง decline → ผู้เรียก render ready=false
    await renderWith(false)
    expect(button().disabled).toBe(false)

    await act(async () => {
      button().click()
    })
    expect(confirmPayment).toHaveBeenCalledTimes(2)
    expect(button().disabled).toBe(false)
  })
})

describe("PROMPTPAY_CONFIRM_FAILED เป็น literal ที่เดียวใน src (กฎข้อ 33c)", () => {
  const SRC = path.resolve(__dirname)
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name)
      if (statSync(full).isDirectory()) return files(full)
      return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : []
    })

  it("ข้อความ \"ชำระด้วยพร้อมเพย์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง\" อยู่ใน open-qr.ts ไฟล์เดียว ครั้งเดียว", () => {
    const hits = files(SRC).flatMap((file) => {
      const count = readFileSync(file, "utf-8").split(PROMPTPAY_CONFIRM_FAILED).length - 1
      return count ? [[path.relative(SRC, file), count] as const] : []
    })
    expect(hits).toEqual([["modules/checkout/components/promptpay-payment/open-qr.ts", 1]])
  })
})
