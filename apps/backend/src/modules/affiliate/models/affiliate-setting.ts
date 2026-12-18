import { model } from "@medusajs/framework/utils"

// spec 12 Data model / กฎ 22 (XP-3b, ADR-050 D3): ค่าตั้งของ affiliate ทั้งร้าน — แถวเดียว scope "global"
// (ไม่ใช้ store.metadata: หน้า Store ของ Medusa ส่ง metadata ทั้งก้อนจน key ของเราหายได้)
// unique (partial deleted_at IS NULL ตาม DML) กันแถวที่สองระดับ DB แม้ lock ถูกข้าม
const AffiliateSetting = model.define("affiliate_setting", {
  id: model.id({ prefix: "affset" }).primaryKey(),
  scope: model.text().unique().default("global"),
  // null = ยังไม่ตั้ง → ปิดการถอน
  withdrawal_fee: model.bigNumber().nullable(),
  // admin user id ที่บันทึกล่าสุด
  updated_by: model.text().nullable(),
})

export default AffiliateSetting
