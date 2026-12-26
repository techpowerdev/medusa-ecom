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
 * CORE-N48 (กฎข้อ 227a — แทนรายชื่อ 4 attribute ของกฎ 223a): rule ระดับ promotion ที่**ไม่**ผูก context = allow-list ของของในตะกร้า
 * ที่ผู้ซื้อทำให้ผ่านเองได้ (สินค้า/ยอด/วิธีจัดส่ง — field ของ `cartFieldsForRefreshSteps` ใน `@medusajs/core-flows` 2.23.1 ที่ Medusa ส่งเป็น
 * context ของ `computeActions`) — attribute อื่นทั้งหมด (`region_id`, `shipping_address.*`, `sales_channel_id`, `currency_code`, `email`, `locale`,
 * `metadata.*` และชื่อที่ไม่รู้จัก) ผูก context → ไม่เป็นโค้ดสาธารณะ: route `POST /admin/promotions` รับ attribute อิสระ (validator เป็น `z.string()`)
 * จึงปฏิเสธเมื่อไม่รู้ปลอดภัยกว่าไล่รายชื่อที่ต้องตามทุก bump
 */
export const CART_CONTENT_RULE_PREFIXES = ["items.", "shipping_methods."] as const
export const CART_CONTENT_RULE_ATTRIBUTES = [
  "item_total",
  "item_subtotal",
  "original_item_total",
  "original_item_subtotal",
  "shipping_subtotal",
  "subtotal",
  "total",
] as const
const CART_CONTENT_RULES = new Set<string>(CART_CONTENT_RULE_ATTRIBUTES)

/** กฎข้อ 209e + 227a: rule ของลูกค้า (`customer.*` และ `customer_id` — review #1158) → `customer_specific` */
export const isCustomerRuleAttribute = (attribute: string | null | undefined) =>
  !!attribute && (attribute.startsWith("customer.") || attribute === "customer_id")

/** กฎข้อ 227a: `true` = rule นี้ผูก context ของตะกร้า (นอก allow-list) — `customer.*` ตรวจก่อนเป็น `customer_specific` (กฎ 209e) */
export const isContextRuleAttribute = (attribute: string | null | undefined) =>
  !CART_CONTENT_RULES.has(attribute ?? "") && !CART_CONTENT_RULE_PREFIXES.some((p) => (attribute ?? "").startsWith(p))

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
  if ((p.rules ?? []).some((r) => isCustomerRuleAttribute(r.attribute))) {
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

// กฎข้อ 227a–b: rule context หรือ `application_method.currency_code` ที่ไม่ใช่ของ region ใด — Medusa computeActions เทียบ currency
// ทุกชนิดของส่วนลดเมื่อมีค่าด้วย `===` (`promotion-module.js` isCurrencyCodeValid 2.23.1; promotion ไม่ normalize ตัวพิมพ์ ส่วน region/cart
// เก็บตัวเล็กผ่าน normalizeCurrencyCode) → เทียบตรงตัวแบบเดียวกัน "THB" จึงไม่แสดง (ใส่แล้ว Medusa ไม่ให้ส่วนลด)
function isContextSpecific(p: PublicPromotionSource, regionCurrencies: readonly string[] | null) {
  if ((p.rules ?? []).some((r) => isContextRuleAttribute(r.attribute))) {
    return true
  }
  const currency = p.application_method?.currency_code
  return !!currency && regionCurrencies !== null && !regionCurrencies.includes(currency)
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
