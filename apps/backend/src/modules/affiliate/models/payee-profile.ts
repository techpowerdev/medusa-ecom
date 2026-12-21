import { model } from "@medusajs/framework/utils"
import Affiliate from "./affiliate"

// spec 13 Data model (KYC-2, ADR-051 D1): ข้อมูลผู้รับเงิน/KYC ของ affiliate 1:1 — บัญชีธนาคาร (แทนข้อมูลรับเงินเดิมบนแถว affiliate — กฎ 5, 22),
// ที่อยู่ชื่อไทยไม่เก็บ id (กฎ 4, ADR-053), เอกสารเก็บแค่ file id ของ File Module (กฎ 6), ข้อตกลง (กฎ 16), การตรวจของแอดมิน (กฎ 20)
// PII ทั้งแถว — ห้ามลง log (กฎ 13: redactPii); tax_id plaintext ตาม Q-KYC-7 = ก
export const PAYEE_ACCOUNT_TYPES = ["individual", "business"] as const
export const PAYEE_VERIFICATION_STATUSES = ["pending_review", "verified", "rejected"] as const

const AffiliatePayeeProfile = model.define("affiliate_payee_profile", {
  id: model.id({ prefix: "affpayee" }).primaryKey(),
  // KYC-10b (AC-448): relation belongsTo → คอลัมน์ `affiliate_id` เดิม (unique ต่อแถวที่ไม่ถูกลบ + foreign key ไป affiliate)
  // foreign key ไม่มี ON DELETE (ตั้งใจ — review #939): hard delete แถว affiliate ที่ยังมี profile จะล้ม → ต้องลบ profile ก่อน
  // (compensation ของการสมัครย้อนตามลำดับ step: ลบ profile ก่อน affiliate จึงไม่ติด); ไม่ใช้ `.cascades` เพราะ soft delete affiliate
  // ต้องไม่ลบ profile ตาม (ระยะเก็บเอกสารนับจาก profile ของ affiliate ที่ยุติ — กฎ 26, KYC-9)
  affiliate: model.belongsTo(() => Affiliate, { mappedBy: "payee_profile" }),
  // v1 รับเฉพาะ individual (กฎ 1; ADR-051 D3)
  account_type: model.enum([...PAYEE_ACCOUNT_TYPES]).default("individual"),
  first_name: model.text(),
  last_name: model.text(),
  tax_id: model.text(),
  phone: model.text(),
  contact_email: model.text(),
  address_line: model.text(),
  subdistrict: model.text(),
  district: model.text(),
  province: model.text(),
  postal_code: model.text(),
  // true = กรอกเองเพราะไม่พบในรายการ (กฎ 24)
  address_manual: model.boolean().default(false),
  bank_code: model.text(),
  bank_account_number: model.text(),
  bank_account_name: model.text(),
  id_card_file_id: model.text().nullable(),
  id_card_mime: model.text().nullable(),
  id_card_uploaded_at: model.dateTime().nullable(),
  bank_book_file_id: model.text().nullable(),
  bank_book_mime: model.text().nullable(),
  bank_book_uploaded_at: model.dateTime().nullable(),
  terms_version: model.text(),
  terms_accepted_at: model.dateTime(),
  terms_ip: model.text().nullable(),
  terms_user_agent: model.text().nullable(),
  verification_status: model.enum([...PAYEE_VERIFICATION_STATUSES]).default("pending_review"),
  verified_at: model.dateTime().nullable(),
  verified_by: model.text().nullable(),
  rejection_reason: model.text().nullable(),
  // เวลาที่ affiliate แก้ล่าสุด (กฎ 20)
  submitted_at: model.dateTime(),
})

export default AffiliatePayeeProfile
