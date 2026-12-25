import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { fixedShippingCurrency, taxInclusiveCurrencies } from "../lib/promotion-fixed-tax-inclusive"

/**
 * CORE-N25 (spec 01 กฎข้อ 205c): รายงานส่วนลดค่าส่งแบบ fixed ของสกุลรวมภาษีที่มีอยู่แล้ว (สร้างก่อน middleware `rejectFixedShippingDiscount`)
 * **ไม่แก้อัตโนมัติ** — เปลี่ยน fixed → percentage เปลี่ยนความหมายของส่วนลด ให้ ops ตัดสินเอง (คู่มือ `docs/guides/admin-promotions.md`):
 * ปิดใช้งานได้ (กฎข้อ 205e) แล้วเปลี่ยนเป็น percentage ก่อนเปิดกลับ หรือลบ
 * log จำนวน + id (ไม่ log code); ไม่มี → ไม่ log; อ่านอย่างเดียวจึงรันซ้ำได้
 */
export default async function promotionFixedShippingReport({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "promotion",
    fields: ["id", "application_method.type", "application_method.target_type", "application_method.currency_code"],
    filters: { application_method: { type: "fixed", target_type: "shipping_methods" } },
  })
  const candidates = data
    .map((p) => ({ id: p.id, currency: fixedShippingCurrency(p.application_method) }))
    .filter((p): p is { id: string; currency: string } => !!p.currency)
  const inclusive = await taxInclusiveCurrencies(query, [...new Set(candidates.map((p) => p.currency))])
  const ids = candidates.filter((p) => inclusive.has(p.currency)).map((p) => p.id)
  if (!ids.length) {
    return
  }
  logger.warn(
    `Found ${ids.length} fixed shipping promotion(s) of tax-inclusive currencies that over-deduct VAT — deactivate them, then change to percentage (required to re-activate) or delete (spec 01 rule 205): ${ids.join(", ")}`
  )
}
