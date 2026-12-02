import { createContext } from "react"

/**
 * CORE-114 (spec 01 กฎข้อ 175a): Continue ที่รอ session ของ `method` อยู่ (กฎข้อ 75b) — `since` = เวลาที่เริ่มรอของกฎข้อ 71
 * ถือเหนือจุด remount เพื่อให้ `Payment` ที่ mount ใหม่ไปขั้น review ต่อ/นับเวลาต่อจากเดิม
 */
export type PendingContinue = { method: string; since: number }

/**
 * CORE-112 (spec 01 กฎข้อ 173b): วิธีชำระที่ลูกค้าเลือกล่าสุด — PaymentWrapper ถือไว้เหนือ `Elements` ที่ key ตาม client secret
 * (CORE-19f กฎข้อ 75c) ขั้น payment ที่ mount ใหม่จึงไม่เด้งกลับวิธีของ session ที่ refresh มาช้า (null = ไม่อยู่ใต้ PaymentWrapper)
 * CORE-114 (กฎข้อ 175): + Continue ที่รอ session อยู่ (wrapper สลับ `StripeWrapper` ↔ `<div>` ทำให้ `Payment` mount ใหม่)
 */
export type PaymentChoice = {
  get: () => string | null
  set: (method: string) => void
  getContinue: () => PendingContinue | null
  setContinue: (pending: PendingContinue | null) => void
}

export const PaymentChoiceContext = createContext<PaymentChoice | null>(null)

export const createPaymentChoice = (): PaymentChoice => {
  let method: string | null = null
  let pending: PendingContinue | null = null
  return {
    get: () => method,
    set: (next) => {
      method = next
    },
    getContinue: () => pending,
    setContinue: (next) => {
      pending = next
    },
  }
}
