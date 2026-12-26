import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
  MiddlewareRoute,
} from "@medusajs/framework/http"
import type { RemoteQueryFunction } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import {
  type PublicPromotionIneligibility,
  type PublicPromotionSource,
  publicPromotionIneligibility,
} from "../../../lib/public-promotion"
import { promotionLinks } from "./group-buy-lock"

// CORE-N30 (spec 01 กฎข้อ 211b): dashboard แสดงข้อความดิบใน toast — สองภาษา (admin e2e ล็อก lng=en)
export const STOREFRONT_PUBLIC_MESSAGES: Record<PublicPromotionIneligibility, string> = {
  not_flagged: "โค้ดนี้ไม่ได้เปิดให้แสดงต่อสาธารณะ / This code is not marked to be shown publicly",
  automatic: "ส่วนลดอัตโนมัติแสดงต่อสาธารณะไม่ได้ / Automatic promotions cannot be shown publicly",
  buyget: "ส่วนลดแบบซื้อแล้วได้แสดงต่อสาธารณะไม่ได้ / Buy X get Y promotions cannot be shown publicly",
  group_buy: "โค้ดซื้อแบบกลุ่มแสดงต่อสาธารณะไม่ได้ / Group-buy codes cannot be shown publicly",
  customer_specific:
    "โค้ดที่จำกัดลูกค้า/กลุ่มลูกค้าแสดงต่อสาธารณะไม่ได้ / Codes limited to customers or customer groups cannot be shown publicly",
  context_specific:
    "โค้ดที่จำกัดภูมิภาค/ประเทศ/ช่องทางการขาย/สกุลเงิน แสดงต่อสาธารณะไม่ได้ / Codes limited to a region, country, sales channel or currency cannot be shown publicly",
  affiliate:
    "โค้ดนี้ตรงกับรหัส affiliate แสดงต่อสาธารณะไม่ได้ / This code matches an affiliate code and cannot be shown publicly",
  fixed_shipping:
    "ส่วนลดค่าส่งแบบจำนวนเงินแสดงต่อสาธารณะไม่ได้ / Fixed-amount shipping discounts cannot be shown publicly",
  code_format:
    "โค้ดที่แสดงต่อสาธารณะใช้ได้เฉพาะ A-Z a-z 0-9 _ - ไม่เกิน 64 ตัว / Public codes may only contain A-Z a-z 0-9 _ - (up to 64 characters)",
}

type PromotionBody = {
  code?: string
  type?: string
  is_automatic?: boolean
  metadata?: Record<string, unknown> | null
  rules?: { attribute?: string }[]
  application_method?: { type?: string; target_type?: string; currency_code?: string | null }
}

// ค่าผลของธง: body ก่อน ค่าเดิมรอง (Promotion module merge metadata — body ที่ไม่มี key คงค่าเดิม; null ล้างทั้งก้อน)
function flagOf(body: PromotionBody, existing?: PublicPromotionSource) {
  if (body.metadata === null) {
    return undefined
  }
  if (body.metadata && "storefront_public" in body.metadata) {
    return body.metadata.storefront_public
  }
  return existing?.metadata?.storefront_public
}

// CORE-N30 (กฎข้อ 211, ADR-056): ตั้ง metadata.storefront_public = true ได้เฉพาะโค้ดที่ helper กฎข้อ 209 ยอมรับ
// ค่าผลอื่นของธง → next() เสมอ (ปิดได้ทุกเมื่อ); rule ที่เพิ่มภายหลังผ่าน rules/batch route อ่านกรองทิ้งเอง (211c)
export async function guardStorefrontPublic(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  const body = (req.validatedBody ?? {}) as PromotionBody
  const existing: PublicPromotionSource | undefined = req.params?.id ? await promotionLinks(req) : undefined
  if (flagOf(body, existing) !== true) {
    return next()
  }
  const promotion: PublicPromotionSource = {
    ...existing,
    code: body.code ?? existing?.code,
    type: body.type ?? existing?.type,
    is_automatic: body.is_automatic ?? existing?.is_automatic,
    metadata: { storefront_public: true },
    rules: [...(existing?.rules ?? []), ...(body.rules ?? [])],
    application_method: {
      type: body.application_method?.type ?? existing?.application_method?.type,
      target_type: body.application_method?.target_type ?? existing?.application_method?.target_type,
      currency_code:
        body.application_method && "currency_code" in body.application_method
          ? body.application_method.currency_code
          : existing?.application_method?.currency_code,
    },
  }
  const code = promotion.code ?? ""
  const query = req.scope.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY)
  // CORE-N41 (กฎข้อ 223c): region เฉพาะเมื่อมี currency_code → ≤ 3 query.graph เพิ่มต่อ request (promotion, affiliate, region)
  const [affiliateCodes, regionCurrencies] = await Promise.all([
    code
      ? query
          .graph({ entity: "affiliate", fields: ["code"], filters: { code: [...new Set([code, code.toLowerCase()])] } })
          .then(({ data }) => (data as { code: string }[]).map((a) => a.code))
      : [],
    promotion.application_method?.currency_code
      ? query
          .graph({ entity: "region", fields: ["currency_code"] })
          .then(({ data }) => (data as { currency_code: string }[]).map((r) => r.currency_code))
      : null,
  ])
  const reason = publicPromotionIneligibility(promotion, affiliateCodes, regionCurrencies)
  if (reason) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, STOREFRONT_PUBLIC_MESSAGES[reason])
  }
  next()
}

// ลงทะเบียนหลัง guard เดิมทั้งหมด (GB locked → campaign → status → fixed ค่าส่ง) — ข้อความ error เดิมมาก่อน (กฎข้อ 211, แบบ 198b)
export const adminPromotionStorefrontPublicMiddlewares: MiddlewareRoute[] = [
  { method: ["POST"], matcher: "/admin/promotions", middlewares: [guardStorefrontPublic] },
  { method: ["POST"], matcher: "/admin/promotions/:id", middlewares: [guardStorefrontPublic] },
]
