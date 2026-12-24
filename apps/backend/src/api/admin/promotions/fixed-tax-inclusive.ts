import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
  MiddlewareRoute,
} from "@medusajs/framework/http"
import type { RemoteQueryFunction } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { fixedMethodCurrency, taxInclusiveCurrencies } from "../../../lib/promotion-fixed-tax-inclusive"
import { promotionLinks } from "./group-buy-lock"

type PromotionBody = {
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

// ลงทะเบียนหลัง adminPromotionLockMiddlewares — guard ของ GB (locked, campaign, status) ทำก่อน ข้อความ error เดิมไม่เปลี่ยน (กฎข้อ 198b)
export const adminPromotionTaxInclusiveMiddlewares: MiddlewareRoute[] = [
  { method: ["POST"], matcher: "/admin/promotions", middlewares: [forceFixedTaxInclusive] },
  { method: ["POST"], matcher: "/admin/promotions/:id", middlewares: [forceFixedTaxInclusive] },
]
