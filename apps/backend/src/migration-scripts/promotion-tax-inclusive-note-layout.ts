import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  PROMOTION_TAX_NOTE_LAYOUT_ZONES,
  PROMOTION_TAX_NOTE_WIDGET_LAYOUT_KEY,
} from "../lib/promotion-tax-inclusive-note-layout"
import { withWidgetFirst } from "../lib/widget-layout"

// CORE-N28 (spec 01 กฎข้อ 208): ให้ข้อความ VAT ของ CORE-N26 ขึ้นบนสุดของหน้า list/detail ของ promotion ใน system default layout
// ของแต่ละ zone (เก็บ entry อื่นที่ตั้งไว้; zone ที่กำหนด widget นี้ไว้แล้วข้าม — ไม่แตะ layout ส่วนตัวของแอดมิน)
export default async function promotionTaxInclusiveNoteLayout({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const settings = container.resolve(Modules.SETTINGS)

  for (const zone of PROMOTION_TAX_NOTE_LAYOUT_ZONES) {
    const current = await settings.getSystemDefaultLayoutConfiguration(zone)
    const widgets = withWidgetFirst(current?.configuration?.widgets, PROMOTION_TAX_NOTE_WIDGET_LAYOUT_KEY)
    if (!widgets) {
      continue
    }
    await settings.setSystemDefaultLayoutConfiguration(zone, { widgets })
    logger.info(`Placed the promotion-tax-inclusive-note widget first in the default "${zone}" layout`)
  }
}
