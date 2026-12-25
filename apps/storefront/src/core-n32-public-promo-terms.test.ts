import { describe, expect, it } from "vitest"

import { formatDateTime } from "@lib/util/date"
import { convertToLocale } from "@lib/util/money"
import {
  type PublicPromotionCode,
  publicCodesForCart,
  publicCodeTerms,
} from "@lib/util/public-promotion"

// CORE-N32 (spec 01 กฎข้อ 213, AC-645): ข้อความเงื่อนไขของการ์ดโค้ดสาธารณะ — ไทยล้วน (ยกเว้นตัว code/เงิน)
const code = (over: Partial<PublicPromotionCode> = {}): PublicPromotionCode => ({
  code: "PUB10",
  type: "percentage",
  value: 10,
  currency_code: null,
  target: "items",
  allocation: "across",
  max_quantity: null,
  limited_items: false,
  ends_at: null,
  ...over,
})

const money = (amount: number) => convertToLocale({ amount, currency_code: "thb" })
// อักษรละติน ≥ 2 ตัวติดกัน หลังตัดข้อความเงินออก (AC-645)
const latinRun = (text: string, ...amounts: number[]) =>
  /[A-Za-z]{2,}/.test(amounts.reduce((t, a) => t.split(money(a)).join(""), text))

describe("publicCodeTerms (CORE-N32 กฎข้อ 213, AC-645)", () => {
  it("percentage items/order → ลด {value}%", () => {
    expect(publicCodeTerms(code()).headline).toBe("ลด 10%")
    expect(publicCodeTerms(code({ target: "order" })).headline).toBe("ลด 10%")
  })

  it("percentage ค่าส่ง 100 → ส่งฟรี; 50 → ลดค่าส่ง 50%", () => {
    expect(publicCodeTerms(code({ target: "shipping_methods", value: 100 })).headline).toBe("ส่งฟรี")
    expect(publicCodeTerms(code({ target: "shipping_methods", value: 50 })).headline).toBe("ลดค่าส่ง 50%")
  })

  it("fixed 100 THB order → ลด + convertToLocale", () => {
    const terms = publicCodeTerms(code({ type: "fixed", value: 100, currency_code: "thb", target: "order" }))
    expect(terms.headline).toBe("ลด " + money(100))
    expect(terms.details).toEqual([])
  })

  it("fixed items each max 2 → ต่อชิ้น + สูงสุด 2 ชิ้น", () => {
    const terms = publicCodeTerms(
      code({ type: "fixed", value: 50, currency_code: "thb", target: "items", allocation: "each", max_quantity: 2 })
    )
    expect(terms.headline).toBe("ลด " + money(50) + " ต่อชิ้น")
    expect(terms.details).toEqual(["สูงสุด 2 ชิ้น"])
  })

  it("max_quantity ของ allocation across ไม่แสดง", () => {
    expect(publicCodeTerms(code({ allocation: "across", max_quantity: 3 })).details).toEqual([])
  })

  it("limited_items → เฉพาะสินค้าที่ร่วมรายการ; ends_at → ใช้ได้ถึง + formatDateTime", () => {
    const ends = "2026-12-31T16:59:00.000Z"
    expect(publicCodeTerms(code({ limited_items: true, ends_at: ends })).details).toEqual([
      "เฉพาะสินค้าที่ร่วมรายการ",
      "ใช้ได้ถึง " + formatDateTime(ends),
    ])
  })

  it("ทุก headline/detail ไม่มีอักษรละติน ≥ 2 ตัวติดกัน (ยกเว้นในเงิน)", () => {
    const samples = [
      code({ limited_items: true, ends_at: "2026-12-31T16:59:00.000Z", allocation: "each", max_quantity: 5 }),
      code({ target: "shipping_methods", value: 100 }),
      code({ target: "shipping_methods", value: 25 }),
      code({ type: "fixed", value: 100, currency_code: "thb", target: "order" }),
      code({ type: "fixed", value: 35, currency_code: "thb", target: "items", allocation: "each", max_quantity: 1 }),
    ]
    for (const sample of samples) {
      const { headline, details } = publicCodeTerms(sample)
      for (const text of [headline, ...details]) {
        expect(latinRun(text, 100, 35), text).toBe(false)
        expect(text).toMatch(/[฀-๿]/)
      }
    }
  })
})

describe("publicCodesForCart (กฎข้อ 213c)", () => {
  it("ตัดการ์ด fixed ที่ currency ≠ cart; percentage คงไว้", () => {
    const usd = code({ code: "USD5", type: "fixed", value: 5, currency_code: "usd", target: "order" })
    const thb = code({ code: "THB5", type: "fixed", value: 5, currency_code: "THB", target: "order" })
    const pct = code()
    expect(publicCodesForCart([usd, thb, pct], "thb").map((c) => c.code)).toEqual(["THB5", "PUB10"])
  })
})
