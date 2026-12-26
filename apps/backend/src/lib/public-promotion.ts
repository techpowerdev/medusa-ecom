import type { BigNumberInput } from "@medusajs/framework/types"
import { MathBN } from "@medusajs/framework/utils"

// CORE-N29 (spec 01 กฎข้อ 209–210, ADR-056): "โค้ดสาธารณะ" ที่ร้านเลือกแสดงใน /cart + checkout

/** code ที่ใช้ในลิงก์ `/<cc>/promo/<code>` และ cookie ได้ (กฎข้อ 209h, 216) */
export const PROMO_LINK_CODE = /^[A-Za-z0-9_-]{1,64}$/

/** จำนวนโค้ดสูงสุดที่ route ส่ง (กฎข้อ 210d) */
export const PUBLIC_PROMOTION_LIMIT = 20
/** เพดานแถว promotion ที่ route อ่านต่อ request (กฎข้อ 210a1 — ไม่โตตามจำนวน `GB-*`) */
export const PUBLIC_PROMOTION_SCAN_LIMIT = 200

/** filter ใน DB ของ `query.graph` promotion — ทาง ① (JSON property ของ metadata, กฎข้อ 210a1) */
export const PUBLIC_PROMOTION_FILTERS = {
  status: "active",
  is_automatic: false,
  metadata: { storefront_public: true },
} as const

/**
 * CORE-N41 (กฎข้อ 223a, Q-CORE-N41 = ข): rule ระดับ promotion ที่ผูกกับ context ของตะกร้า (ชื่อ attribute ตาม
 * `@medusajs/medusa/dist/api/admin/promotions/utils/rule-attributes-map.js` 2.23.1 + `currency_code`) — โค้ดแบบนี้ไม่เป็นโค้ดสาธารณะ
 */
export const CONTEXT_RULE_ATTRIBUTES = [
  "region.id",
  "shipping_address.country_code",
  "sales_channel_id",
  "currency_code",
] as const
const CONTEXT_RULES = new Set<string>(CONTEXT_RULE_ATTRIBUTES)

export type PublicPromotionIneligibility =
  | "not_flagged"
  | "automatic"
  | "buyget"
  | "group_buy"
  | "customer_specific"
  | "context_specific"
  | "affiliate"
  | "fixed_shipping"
  | "code_format"

export type PublicPromotionSource = {
  code?: string | null
  type?: string | null
  is_automatic?: boolean | null
  metadata?: Record<string, unknown> | null
  rules?: { attribute?: string | null }[] | null
  application_method?: { type?: string | null; target_type?: string | null; currency_code?: string | null } | null
  group_buy_group?: { id?: string | null } | null
  group_buy_campaign?: { id?: string | null } | null
}

const GROUP_BUY_CODE = /^GBT?-/i

/**
 * กฎข้อ 209: `null` = แสดงได้ ไม่งั้นคืนเหตุผลแรกตามลำดับ (a)–(h); สถานะเวลา/budget ตรวจแยก (`isPromotionUsableNow`)
 * `regionCurrencies` = สกุลเงินของ region ในร้าน (กฎข้อ 223b) — `null` = ยังไม่รู้ ข้ามการเทียบสกุลเงิน (รอบกรองแรกของ route)
 */
export function publicPromotionIneligibility(
  p: PublicPromotionSource,
  affiliateCodes: readonly string[],
  regionCurrencies: readonly string[] | null
): PublicPromotionIneligibility | null {
  const code = p.code ?? ""
  if (p.metadata?.storefront_public !== true) {
    return "not_flagged"
  }
  if (p.is_automatic === true) {
    return "automatic"
  }
  if (p.type !== "standard") {
    return "buyget"
  }
  if (p.group_buy_group?.id || p.group_buy_campaign?.id || GROUP_BUY_CODE.test(code)) {
    return "group_buy"
  }
  if ((p.rules ?? []).some((r) => r.attribute?.startsWith("customer."))) {
    return "customer_specific"
  }
  if (isContextSpecific(p, regionCurrencies)) {
    return "context_specific"
  }
  const lower = code.toLowerCase()
  if (affiliateCodes.some((a) => a.toLowerCase() === lower)) {
    return "affiliate"
  }
  if (p.application_method?.type === "fixed" && p.application_method.target_type === "shipping_methods") {
    return "fixed_shipping"
  }
  if (!PROMO_LINK_CODE.test(code)) {
    return "code_format"
  }
  return null
}

// กฎข้อ 223a–b: rule context หรือ `application_method.currency_code` ที่ไม่ใช่ของ region ใด (Medusa computeActions
// เทียบ currency ทุกชนิดของส่วนลดเมื่อมีค่า — `promotion-module.js` isCurrencyCodeValid)
function isContextSpecific(p: PublicPromotionSource, regionCurrencies: readonly string[] | null) {
  if ((p.rules ?? []).some((r) => CONTEXT_RULES.has(r.attribute ?? ""))) {
    return true
  }
  const currency = p.application_method?.currency_code?.toLowerCase()
  return !!currency && regionCurrencies !== null && !regionCurrencies.some((c) => c.toLowerCase() === currency)
}

type Budget = { type?: string | null; limit?: BigNumberInput | null; used?: BigNumberInput | null }
export type PromotionUsageSource = {
  limit?: number | null
  used?: number | null
  campaign?: {
    starts_at?: string | Date | null
    ends_at?: string | Date | null
    budget?: Budget | null
  } | null
}

const PER_CUSTOMER_BUDGET = new Set(["use_by_attribute", "spend_by_attribute"])

/** กฎข้อ 210b: ใช้ได้ ณ `now` — ช่วงเวลาของ campaign, `limit` ของ promotion และ budget รวม (budget ต่อคนแสดงเสมอ) */
export function isPromotionUsableNow(p: PromotionUsageSource, now: Date): boolean {
  const c = p.campaign
  if (c?.starts_at && new Date(c.starts_at).getTime() > now.getTime()) {
    return false
  }
  if (c?.ends_at && new Date(c.ends_at).getTime() <= now.getTime()) {
    return false
  }
  if (p.limit != null && !MathBN.lt(p.used ?? 0, p.limit)) {
    return false
  }
  const b = c?.budget
  if (b && !PER_CUSTOMER_BUDGET.has(b.type ?? "") && b.limit != null && !MathBN.lt(b.used ?? 0, b.limit)) {
    return false
  }
  return true
}
