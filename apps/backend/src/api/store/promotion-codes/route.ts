import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { BigNumberInput, Logger } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MathBN } from "@medusajs/framework/utils"
import {
  isPromotionUsableNow,
  PUBLIC_PROMOTION_FILTERS,
  PUBLIC_PROMOTION_LIMIT,
  PUBLIC_PROMOTION_SCAN_LIMIT,
  publicPromotionIneligibility,
  type PromotionUsageSource,
  type PublicPromotionSource,
} from "../../../lib/public-promotion"

const PROMOTION_FIELDS = [
  "code",
  "type",
  "is_automatic",
  "metadata",
  "limit",
  "used",
  "rules.attribute",
  "application_method.type",
  "application_method.value",
  "application_method.raw_value",
  "application_method.currency_code",
  "application_method.target_type",
  "application_method.allocation",
  "application_method.max_quantity",
  "application_method.target_rules.attribute",
  "campaign.starts_at",
  "campaign.ends_at",
  "campaign.budget.type",
  "campaign.budget.limit",
  "campaign.budget.used",
  "group_buy_group.id",
  "group_buy_campaign.id",
]

type Row = PublicPromotionSource &
  PromotionUsageSource & {
    code: string
    application_method: {
      type: "percentage" | "fixed"
      value: BigNumberInput
      raw_value?: BigNumberInput | null
      currency_code?: string | null
      target_type: "items" | "order" | "shipping_methods"
      allocation?: "each" | "across" | null
      max_quantity?: number | null
      target_rules?: unknown[] | null
    }
  }

const toPublic = ({ code, application_method: am, campaign }: Row) => ({
  code,
  type: am.type,
  value: MathBN.convert(am.raw_value ?? am.value).toNumber(),
  currency_code: am.type === "fixed" ? am.currency_code ?? null : null,
  target: am.target_type,
  allocation: am.allocation ?? null,
  max_quantity: am.max_quantity ?? null,
  limited_items: (am.target_rules ?? []).length > 0,
  ends_at: campaign?.ends_at ? new Date(campaign.ends_at).toISOString() : null,
})
type PublicCode = ReturnType<typeof toPublic>

// ends_at ใกล้สุดก่อน (null ท้าย) แล้ว code (กฎข้อ 210d)
const byEndsAtThenCode = (a: PublicCode, b: PublicCode) => {
  if (a.ends_at !== b.ends_at) {
    if (a.ends_at === null) return 1
    if (b.ends_at === null) return -1
    return a.ends_at < b.ends_at ? -1 : 1
  }
  return a.code < b.code ? -1 : a.code > b.code ? 1 : 0
}

// CORE-N29 (spec 01 กฎข้อ 210, ADR-056): สาธารณะ อ่านอย่างเดียว ไม่อ่าน cart/customer — query.graph ≤ 3 ครั้งต่อ request (กฎข้อ 223c)
// (1) promotion กรองธงใน DB (ทาง ① กฎข้อ 210a1 — ไม่อ่าน GB-* ที่สะสมตามจำนวนกลุ่ม) + เพดานแถว เรียงใหม่ก่อน
// (2) affiliate เฉพาะ code ที่เหลือหลังกรอง (ไม่มีเหลือ = ไม่ query)
// (3) CORE-N41: สกุลเงินของ region เฉพาะเมื่อ code ที่เหลือมี application_method.currency_code (ขนานกับ (2))
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "promotion",
    fields: PROMOTION_FIELDS,
    filters: PUBLIC_PROMOTION_FILTERS as never,
    pagination: { take: PUBLIC_PROMOTION_SCAN_LIMIT, order: { created_at: "DESC" } },
  })
  const rows = data as unknown as Row[]
  if (rows.length >= PUBLIC_PROMOTION_SCAN_LIMIT) {
    // แถวที่มีธงแต่หมดเวลา/หมด budget ยัง active สะสมได้ — ไม่มี code ใน log
    req.scope
      .resolve<Logger>(ContainerRegistrationKeys.LOGGER)
      .warn(
        `[public-promotion-codes] read the scan limit of ${PUBLIC_PROMOTION_SCAN_LIMIT} flagged promotions; older public codes may be missing`
      )
  }

  const now = new Date()
  const candidates = rows.filter((p) => isPromotionUsableNow(p, now) && publicPromotionIneligibility(p, [], null) === null)
  if (!candidates.length) {
    res.json({ promotion_codes: [] })
    return
  }

  const codes = candidates.map((p) => p.code)
  const [{ data: affiliates }, regionCurrencies] = await Promise.all([
    query.graph({
      entity: "affiliate",
      fields: ["code"],
      filters: { code: [...new Set([...codes, ...codes.map((c) => c.toLowerCase())])] },
    }),
    candidates.some((p) => p.application_method.currency_code)
      ? query
          .graph({ entity: "region", fields: ["currency_code"] })
          .then(({ data }) => (data as { currency_code: string }[]).map((r) => r.currency_code))
      : [],
  ])
  const affiliateCodes = (affiliates as { code: string }[]).map((a) => a.code)

  res.json({
    promotion_codes: candidates
      .filter((p) => publicPromotionIneligibility(p, affiliateCodes, regionCurrencies) === null)
      .map(toPublic)
      .sort(byEndsAtThenCode)
      .slice(0, PUBLIC_PROMOTION_LIMIT),
  })
}
