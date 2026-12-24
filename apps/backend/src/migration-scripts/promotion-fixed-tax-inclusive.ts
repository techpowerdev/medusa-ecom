import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { updatePromotionsWorkflow } from "@medusajs/medusa/core-flows"
import { fixedMethodCurrency, taxInclusiveCurrencies } from "../lib/promotion-fixed-tax-inclusive"

/**
 * CORE-N18 (spec 01 กฎข้อ 198c, ADR-011 ภาคผนวก r73): promotion fixed (items/order/buy-get) ของสกุลที่รวมภาษีที่ยังเป็น
 * is_tax_inclusive: false (สร้างจากฟอร์มของ dashboard ก่อน middleware `fixed-tax-inclusive`) → true
 * ยกเว้นโค้ดกลุ่ม GB-* (link `group_buy_group` — ส่วนลดของกลุ่มล็อก กฎข้อ 48 spec 04); ต้นแบบ GBT-* แก้ได้ (มีผลกับกลุ่มใหม่ — ADR-011 ข้อ 3)
 * รันตอน `medusa db:migrate` ครั้งเดียว และรันซ้ำได้: แก้เฉพาะตัวที่ยังเป็น false (log จำนวน ไม่ log code)
 */
export default async function promotionFixedTaxInclusive({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "promotion",
    fields: [
      "id",
      "group_buy_group.id",
      "application_method.type",
      "application_method.target_type",
      "application_method.currency_code",
    ],
    filters: { is_tax_inclusive: false },
  })
  const candidates = data
    .filter((p) => !p.group_buy_group?.id)
    .map((p) => ({ id: p.id, currency: fixedMethodCurrency(p.application_method) }))
    .filter((p): p is { id: string; currency: string } => !!p.currency)
  const inclusive = await taxInclusiveCurrencies(query, [...new Set(candidates.map((p) => p.currency))])
  const ids = candidates.filter((p) => inclusive.has(p.currency)).map((p) => p.id)
  if (!ids.length) {
    return
  }
  await updatePromotionsWorkflow(container).run({
    input: { promotionsData: ids.map((id) => ({ id, is_tax_inclusive: true })) },
  })
  logger.info(`Set is_tax_inclusive: true on ${ids.length} fixed promotion(s) of tax-inclusive currencies (ADR-011 appendix r73)`)
}
