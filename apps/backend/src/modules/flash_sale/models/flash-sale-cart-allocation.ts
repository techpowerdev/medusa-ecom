import { model } from "@medusajs/framework/utils"

// FS-29 (spec 03 รอบ 52 "Data model", ADR-038 ทาง S1): หน่วยราคา flash ต่อ line ของ cart ต่อ campaign
// เขียนโดย hook `setPromotionContext` เท่านั้น (กฎข้อ 35) — ลูกค้าแก้ผ่าน store API ไม่ได้ (ต่างจาก metadata)
const FlashSaleCartAllocation = model
  .define("flash_sale_cart_allocation", {
    id: model.id({ prefix: "fsalloc" }).primaryKey(),
    cart_id: model.text(),
    line_item_id: model.text(),
    // line item ของ Medusa มี variant_id เป็น nullable — คงตามนั้น
    variant_id: model.text().nullable(),
    campaign_id: model.text(),
    // quantity ของ line ตอนจัดสรร — complete นับ units เฉพาะเมื่อยังเท่ากับ quantity ของ line (กฎข้อ 36)
    quantity: model.number(),
    units: model.number(),
  })
  .indexes([
    {
      on: ["cart_id", "line_item_id", "campaign_id"],
      unique: true,
      where: "deleted_at IS NULL",
    },
    {
      on: ["cart_id"],
      where: "deleted_at IS NULL",
    },
  ])
  .checks([
    {
      name: "flash_sale_cart_allocation_units_check",
      expression: (c) => `${c.units} >= 0 AND ${c.units} <= ${c.quantity}`,
    },
  ])

export default FlashSaleCartAllocation
