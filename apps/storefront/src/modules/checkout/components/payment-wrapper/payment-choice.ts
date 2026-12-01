import { createContext } from "react"

/**
 * CORE-112 (spec 01 กฎข้อ 173b): วิธีชำระที่ลูกค้าเลือกล่าสุด — PaymentWrapper ถือไว้เหนือ `Elements` ที่ key ตาม client secret
 * (CORE-19f กฎข้อ 75c) ขั้น payment ที่ mount ใหม่จึงไม่เด้งกลับวิธีของ session ที่ refresh มาช้า (null = ไม่อยู่ใต้ PaymentWrapper)
 */
export type PaymentChoice = {
  get: () => string | null
  set: (method: string) => void
}

export const PaymentChoiceContext = createContext<PaymentChoice | null>(null)

export const createPaymentChoice = (): PaymentChoice => {
  let method: string | null = null
  return {
    get: () => method,
    set: (next) => {
      method = next
    },
  }
}
