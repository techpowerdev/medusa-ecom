import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types"
import { Alert } from "@medusajs/ui"
import { useTranslation } from "react-i18next"
import { promotionTaxNote, promotionTaxNoteMessage } from "../lib/promotion-tax-note"

// CORE-N26 (spec 01 กฎข้อ 206): ฟอร์มสร้าง/แก้ promotion ของ dashboard 2.23.1 ไม่มี zone → บอกที่หน้า list และ detail แทนว่า
// ยอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT (CORE-N18 กฎ 198 ตั้ง Tax inclusive ให้เมื่อบันทึก) และหน้า detail ของ fixed ค่าส่งแสดงข้อความ
// ของกฎ 205 (CORE-N25 — สร้างไม่ได้ ปิดใช้งานได้ แต่เปิดกลับไม่ได้จนกว่าจะเป็น percentage) แทน
// ข้อมูลมาจาก `data` ของ widget (promotion ที่หน้า detail โหลดแล้ว — ไม่มี request เพิ่ม); หน้า list ไม่ส่ง data → แสดงเสมอ
// ไม่มีปุ่ม/ฟอร์ม — `Alert` ของ @medusajs/ui (dashboard ไม่มี component ที่ตรงกว่า — กฎ 206c)
const PromotionTaxInclusiveNoteWidget = ({ data }: Partial<DetailWidgetProps<HttpTypes.AdminPromotion>>) => {
  // spec 10: useTranslation ให้ widget render ใหม่เมื่อเปลี่ยนภาษา (ข้อความจาก lib แปลตอนเรียก)
  useTranslation("ecom-common")
  const note = promotionTaxNote(data)

  if (note === "fixedShipping") {
    return (
      <Alert variant="warning" data-testid="promotion-fixed-shipping-note">
        {promotionTaxNoteMessage(note)}
      </Alert>
    )
  }
  if (note === "fixed") {
    return (
      <Alert variant="info" data-testid="promotion-tax-inclusive-note">
        {promotionTaxNoteMessage(note)}
      </Alert>
    )
  }
  return null
}

// dashboard 2.23.1 ตัด `.before` แล้ววาง widget ต่อท้ายคอลัมน์หลักของ LayoutComposer (ตำแหน่งปรับได้ด้วย layout configuration)
export const config = defineWidgetConfig({
  id: "promotion-tax-inclusive-note",
  zone: ["promotion.list.before", "promotion.details.before"],
})

export default PromotionTaxInclusiveNoteWidget
