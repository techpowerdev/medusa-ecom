import { formatDateTime } from "./date"
import { convertToLocale } from "./money"
import { GROUP_BUY_CODE_PREFIX } from "./price-breakdown"

/** CORE-N29 (spec 01 "API routes (r76)"): หนึ่งแถวของ `GET /store/promotion-codes` */
export type PublicPromotionCode = {
  code: string
  type: "percentage" | "fixed"
  /** fixed = บาทรวม VAT (กฎข้อ 198), percentage = % */
  value: number
  currency_code: string | null
  target: "items" | "order" | "shipping_methods"
  allocation: "each" | "across" | null
  max_quantity: number | null
  limited_items: boolean
  ends_at: string | null
}

/** CORE-N32 (spec 01 กฎข้อ 213a–b): ข้อความเงื่อนไขของการ์ด — ไทยล้วน (ยกเว้นตัว code/เงิน); ไม่มีบรรทัด "ขั้นต่ำ" (Q-R76-1) */
export function publicCodeTerms(code: PublicPromotionCode): { headline: string; details: string[] } {
  let headline: string
  if (code.type === "percentage") {
    if (code.target !== "shipping_methods") {
      headline = `ลด ${code.value}%`
    } else {
      headline = code.value >= 100 ? "ส่งฟรี" : `ลดค่าส่ง ${code.value}%`
    }
  } else {
    const amount = convertToLocale({ amount: code.value, currency_code: code.currency_code ?? "" })
    headline = code.target === "items" && code.allocation === "each" ? `ลด ${amount} ต่อชิ้น` : `ลด ${amount}`
  }

  const details: string[] = []
  if (code.allocation === "each" && code.max_quantity !== null && code.max_quantity >= 1) {
    details.push(`สูงสุด ${code.max_quantity} ชิ้น`)
  }
  if (code.limited_items) {
    details.push("เฉพาะสินค้าที่ร่วมรายการ")
  }
  if (code.ends_at) {
    details.push(`ใช้ได้ถึง ${formatDateTime(code.ends_at)}`)
  }
  return { headline, details }
}

/** CORE-N32 (กฎข้อ 213c): ตัดการ์ด fixed ที่สกุลเงินไม่ตรงกับ cart (ไม่แสดง) */
export function publicCodesForCart(codes: PublicPromotionCode[], cartCurrency: string | undefined) {
  const currency = cartCurrency?.toLowerCase()
  return codes.filter((code) => code.type !== "fixed" || code.currency_code?.toLowerCase() === currency)
}

/** CORE-N33 (กฎข้อ 215b): ข้อความเมื่อ cart มีโค้ดซื้อกลุ่ม (spec 04 กฎข้อ 7a — Medusa ปฏิเสธอยู่แล้ว) */
export const PROMO_CONFLICT_GROUP_BUY = "โค้ดส่วนลดใช้ร่วมกับราคาซื้อแบบกลุ่มไม่ได้"

/**
 * CORE-N33 (กฎข้อ 215a): ใส่โค้ดแล้วส่วนลดอื่นจะหลุดไหม — `GB-*` (ไม่สนตัวพิมพ์) → `"group_buy"`;
 * มี line ที่ `flashUnits[line] > 0` → `"flash"`; นอกนั้น `null` (allocation อ่านล้ม = `flashUnits` ว่าง → `null` — degrade ที่ยอมรับ)
 */
export function promoConflict({
  promotions,
  flashUnits,
}: {
  promotions: { code?: string | null }[] | null | undefined
  flashUnits: Record<string, number> | null | undefined
}): "group_buy" | "flash" | null {
  if ((promotions ?? []).some((p) => p.code?.toUpperCase().startsWith(GROUP_BUY_CODE_PREFIX))) {
    return "group_buy"
  }
  if (Object.values(flashUnits ?? {}).some((units) => units > 0)) {
    return "flash"
  }
  return null
}

/** CORE-N34 (spec 01 กฎข้อ 209h, 216): รูปแบบ code ที่ลิงก์ `/<cc>/promo/<code>` และ cookie `_pending_promo` รับ — ตรวจซ้ำทุกครั้งที่อ่าน cookie */
export const PROMO_LINK_CODE = /^[A-Za-z0-9_-]{1,64}$/
/** CORE-N34 (กฎข้อ 216a): cookie โค้ดที่รอใช้ (httpOnly) — มีแค่ code ของร้าน ไม่ผูกตัวตน */
export const PENDING_PROMO_COOKIE = "_pending_promo"
/** CORE-N34 (Q-R76-3 = ก): 24 ชม. */
export const PENDING_PROMO_MAX_AGE = 60 * 60 * 24

export const isPromoLinkCode = (code: string | null | undefined): code is string => !!code && PROMO_LINK_CODE.test(code)
