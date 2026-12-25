import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
  MiddlewareRoute,
} from "@medusajs/framework/http"
import type { RemoteQueryFunction } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import {
  fixedMethodCurrency,
  fixedShippingCurrency,
  taxInclusiveCurrencies,
} from "../../../lib/promotion-fixed-tax-inclusive"
import { promotionLinks } from "./group-buy-lock"

type PromotionBody = {
  status?: string
  is_tax_inclusive?: boolean
  application_method?: Parameters<typeof fixedMethodCurrency>[0]
}

// CORE-N18 (spec 01 กฎข้อ 198, ADR-011 ภาคผนวก r73): ส่วนลด fixed (items/order/buy-get) ของสกุลที่รวมภาษี → บันทึก is_tax_inclusive: true เสมอ
// ฟอร์มของ dashboard ส่ง false เป็นค่าเริ่มต้น (Medusa คิด fixed ที่ false เป็นยอดก่อนภาษี — ลด ฿100 ได้ ฿107)
// เขียนทับ req.validatedBody ที่ handler ของ Medusa อ่าน (validator ของ Medusa ลงทะเบียนก่อน middleware ของเรา)
// workflow ภายใน (group buy, script) ไม่ผ่าน route นี้ — API group buy คงรับ false (Q-R73-2 = ก)
export async function forceFixedTaxInclusive(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  const body = req.validatedBody as PromotionBody | undefined
  if (!body || body.is_tax_inclusive === true) {
    return next()
  }
  const existing = req.params?.id ? (await promotionLinks(req))?.application_method : undefined
  const currency = fixedMethodCurrency(body.application_method, existing)
  if (currency) {
    const query = req.scope.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY)
    if ((await taxInclusiveCurrencies(query, [currency])).has(currency)) {
      body.is_tax_inclusive = true
    }
  }
  next()
}

// CORE-N25 (spec 01 กฎข้อ 205b): dashboard แสดงข้อความดิบใน toast — สองภาษา (admin e2e ล็อก lng=en)
export const FIXED_SHIPPING_DISCOUNT_MESSAGE =
  "ส่วนลดค่าส่งแบบจำนวนเงินคิดภาษีเกิน กรุณาใช้แบบเปอร์เซ็นต์ (100% = ส่งฟรี) / Fixed-amount shipping discounts over-deduct VAT; use a percentage instead (100% = free shipping)"

// CORE-N25 (กฎข้อ 205b): Medusa 2.23.1 คิดส่วนลดค่าส่งจาก subtotal ก่อนภาษีและไม่อ่าน is_tax_inclusive
// (integration `core-n25-fixed-shipping-discount.spec.ts`: fixed ฿5 ของค่าส่ง ฿10 รวม VAT หัก 5.35 ทั้ง true/false)
// → ปฏิเสธ fixed + shipping_methods ของสกุลรวมภาษี (ค่าผล field ต่อ field); percentage ผ่านตามเดิม
// กฎข้อ 205e (owner 2026-12-25 ทาง ก): update ที่ status ผลลัพธ์ (body ก่อน ค่าเดิมรอง) ไม่ใช่ active ผ่าน — ปิดใช้งาน/แก้ตอนปิดได้,
// เปิดใช้งานกลับไม่ได้จนกว่าจะเปลี่ยนเป็น percentage; create ปฏิเสธเสมอ (205b)
export async function rejectFixedShippingDiscount(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  const body = req.validatedBody as PromotionBody | undefined
  if (!body) {
    return next()
  }
  const promotion = req.params?.id ? await promotionLinks(req) : undefined
  if (promotion && (body.status ?? promotion.status) !== "active") {
    return next()
  }
  const currency = fixedShippingCurrency(body.application_method, promotion?.application_method)
  if (currency) {
    const query = req.scope.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY)
    if ((await taxInclusiveCurrencies(query, [currency])).has(currency)) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, FIXED_SHIPPING_DISCOUNT_MESSAGE)
    }
  }
  next()
}

// ลงทะเบียนหลัง adminPromotionLockMiddlewares — guard ของ GB (locked, campaign, status) ทำก่อน ข้อความ error เดิมไม่เปลี่ยน (กฎข้อ 198b)
export const adminPromotionTaxInclusiveMiddlewares: MiddlewareRoute[] = [
  { method: ["POST"], matcher: "/admin/promotions", middlewares: [rejectFixedShippingDiscount, forceFixedTaxInclusive] },
  {
    method: ["POST"],
    matcher: "/admin/promotions/:id",
    middlewares: [rejectFixedShippingDiscount, forceFixedTaxInclusive],
  },
]
