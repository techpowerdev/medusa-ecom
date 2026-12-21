import { model } from "@medusajs/framework/utils"
import AffiliatePayeeProfile from "./payee-profile"

// Separate actor (not a customer); linked via auth_identity.app_metadata.affiliate_id
const Affiliate = model.define("affiliate", {
  id: model.id({ prefix: "aff" }).primaryKey(),
  // ADM-17 (spec 08 กฎ 21) + ADM-43 (กฎ 47a): `q` ของ GET /admin/affiliate/affiliates ค้น email/name/code (ilike ของ Medusa — ไม่เปลี่ยน schema)
  email: model.text().unique().searchable(),
  name: model.text().searchable(),
  code: model.text().unique().searchable(),
  status: model.enum(["pending", "active", "suspended"]).default("pending"),
  // spec 13 KYC-10b (กฎ 22): ข้อมูลรับเงินย้ายไป profile แล้ว — relation 1:1 ภายใน module (AC-448: ตาราง admin ขอ `payee_profile.verification_status` ผ่าน `fields`)
  payee_profile: model.hasOne(() => AffiliatePayeeProfile, { mappedBy: "affiliate" }).nullable(),
})

export default Affiliate
