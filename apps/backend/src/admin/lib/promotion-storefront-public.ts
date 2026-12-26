import { t } from "../i18n/t"

/**
 * code ที่ใช้ในลิงก์ `/<cc>/promo/<code>` ได้ (spec 01 กฎข้อ 209h, 216) — สำเนาของ `PROMO_LINK_CODE` ใน `src/lib/public-promotion.ts`
 * (ไฟล์นั้น import `@medusajs/framework/utils` ซึ่งไม่ควรเข้า admin bundle) — unit ตรวจว่าตรงกัน
 */
export const PROMO_LINK_CODE = /^[A-Za-z0-9_-]{1,64}$/

/**
 * allow-list ของ rule ที่ไม่ผูก context ของตะกร้า (spec 01 กฎข้อ 227a) — สำเนาของ `CART_CONTENT_RULE_PREFIXES`/`CART_CONTENT_RULE_ATTRIBUTES`
 * ใน `src/lib/public-promotion.ts` (เหตุผลเดียวกับ PROMO_LINK_CODE) — unit ตรวจว่าตรงกัน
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

/** เหตุผลของ hint (กฎข้อ 212c, 223d, 224): หกตัวแรกปิดสวิตช์ ตามลำดับของกฎ 209; `inactive`/`not_started`/`expired` บอกอย่างเดียว */
export const STOREFRONT_PUBLIC_HINTS = [
  "automatic",
  "buyget",
  "group_buy",
  "context_specific",
  "fixed_shipping",
  "code_format",
  "inactive",
  "not_started",
  "expired",
] as const
export type StorefrontPublicHintReason = (typeof STOREFRONT_PUBLIC_HINTS)[number]

type PromotionLike = {
  code?: string | null
  type?: string | null
  status?: string | null
  is_automatic?: boolean | null
  metadata?: Record<string, unknown> | null
  rules?: { attribute?: string | null }[] | null
  application_method?: { type?: string | null; target_type?: string | null } | null
  campaign?: { starts_at?: string | Date | null; ends_at?: string | Date | null } | null
}

const GROUP_BUY_CODE = /^GBT?-/i
const CART_CONTENT_RULES = new Set<string>(CART_CONTENT_RULE_ATTRIBUTES)
// กฎข้อ 227a: นอก allow-list = ผูก context; `customer.*`/`customer_id` ไม่มี hint ฝั่ง admin (backend ตอบ customer_specific — กฎ 211b → toast)
const isContextRule = (attribute: string) =>
  !attribute.startsWith("customer.") &&
  attribute !== "customer_id" &&
  !CART_CONTENT_RULES.has(attribute) &&
  !CART_CONTENT_RULE_PREFIXES.some((prefix) => attribute.startsWith(prefix))

/** กฎข้อ 212a: สถานะสวิตช์ = boolean `true` เท่านั้น (แบบกฎ 209a) */
export const isStorefrontPublic = (promotion: PromotionLike | undefined) =>
  promotion?.metadata?.storefront_public === true

/**
 * กฎข้อ 212c: ตรวจจาก `data` ของ widget เท่านั้น (ไม่มี request เพิ่ม) — rule ลูกค้า/affiliate/สกุลเงินที่ไม่ใช่ของ region ตรวจที่ backend
 * (กฎ 211b, 223c → toast); rule context (กฎ 223d) อ่านจาก `data.rules` (fields เริ่มต้นของ GET /admin/promotions/:id มี `rules.attribute`)
 * `blocked` = สวิตช์ disabled; `null` = ไม่มี hint
 */
export const storefrontPublicHint = (
  promotion: PromotionLike,
  now: Date = new Date()
): { hint: StorefrontPublicHintReason; blocked: boolean } | null => {
  const code = promotion.code ?? ""
  const method = promotion.application_method
  const blocking: StorefrontPublicHintReason | null =
    promotion.is_automatic === true
      ? "automatic"
      : promotion.type !== "standard"
        ? "buyget"
        : GROUP_BUY_CODE.test(code)
          ? "group_buy"
          : (promotion.rules ?? []).some((r) => isContextRule(r.attribute ?? ""))
            ? "context_specific"
            : method?.type === "fixed" && method.target_type === "shipping_methods"
            ? "fixed_shipping"
            : !PROMO_LINK_CODE.test(code)
              ? "code_format"
              : null
  if (blocking) {
    return { hint: blocking, blocked: true }
  }
  if (promotion.status !== "active") {
    return { hint: "inactive", blocked: false }
  }
  // กฎข้อ 224 (CORE-N44): ช่วงเวลาเดียวกับที่ route สาธารณะตรวจ (กฎ 210b) — ยังไม่ถึง starts_at ก็ไม่แสดง
  const startsAt = promotion.campaign?.starts_at
  if (startsAt && new Date(startsAt).getTime() > now.getTime()) {
    return { hint: "not_started", blocked: false }
  }
  const endsAt = promotion.campaign?.ends_at
  if (endsAt && new Date(endsAt).getTime() <= now.getTime()) {
    return { hint: "expired", blocked: false }
  }
  return null
}

/** spec 10 กฎ 4d: แปลตอนเรียก (ห้ามเรียกตอนโหลด module) */
export const storefrontPublicHintMessage = (hint: StorefrontPublicHintReason) =>
  t("ecom-common", `storefrontPublic.hint.${hint}`)

/**
 * กฎข้อ 212d: ลิงก์แชร์ `<storefront_url>/th/promo/<code>` — แสดงเมื่อ code ผ่าน `PROMO_LINK_CODE` เท่านั้น (ไม่ขึ้นกับสวิตช์)
 * `storefront_url` null (dev ไม่ได้ตั้ง `STOREFRONT_URL`) → path
 */
export const storefrontPromoLink = (storefrontUrl: string | null | undefined, code: string | null | undefined) =>
  code && PROMO_LINK_CODE.test(code) ? `${storefrontUrl ?? ""}/th/promo/${encodeURIComponent(code)}` : null
