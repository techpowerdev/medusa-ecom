import { z } from "@medusajs/framework/zod"
import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import { PAYOUT_METHODS, PAYOUT_STATUSES } from "../../../modules/affiliate/models/payout"
import { isValidWithdrawalFeeInput, WITHDRAWAL_FEE_MAX } from "../../../modules/affiliate/utils/withdrawal-fee"
import { isValidWhtRateInput, WHT_RATE_MAX } from "../../../modules/affiliate/utils/withholding"
import { isoDateTime } from "../../../lib/iso-datetime"
import { isWhtExportRangeAllowed, WHT_EXPORT_MAX_DAYS } from "../../../modules/affiliate/utils/wht-export-range"

// Stable pagination: newest first by default, limit capped at 200
const listParams = () =>
  createFindParams({ limit: 50, order: "-created_at" }).extend({
    limit: z.coerce.number().int().min(1).max(200).default(50),
  })

const id = z.string().min(1)

// GB-17 (spec 04 กฎข้อ 40 (ข), spec 05 Q21): 100 ปี — เพดานทางเทคนิคกัน matures_at เป็น Invalid Date (ต่ำกว่า int4)
const MAX_DAYS = 36500

const ProgramScope = z
  .object({
    all: z.boolean().optional(),
    variant_ids: z.array(id).optional(),
    // AF-29 (spec 05 กฎ 54a): ไม่จำกัดจำนวน แต่ห้ามซ้ำ — id ที่มีจริงตรวจใน workflow (step validate-affiliate-scope-products)
    product_ids: z
      .array(id)
      .refine((ids) => new Set(ids).size === ids.length, { message: "product_ids must be unique" })
      .optional(),
    collection_ids: z.array(id).optional(),
    category_ids: z.array(id).optional(),
  })
  .strict()
  // AF-N5 (spec 05 กฎ 58): scope ว่าง (`{}`, `{ all: false }`, รายการว่างทุก key) = โปรแกรมที่ไม่มีสินค้าใดได้ค่าคอม → 400 ทั้งสร้าง/แก้
  .refine(
    (scope) =>
      scope.all === true ||
      [scope.variant_ids, scope.product_ids, scope.collection_ids, scope.category_ids].some((ids) => !!ids?.length),
    { message: "scope must set all: true or list at least one variant, product, collection or category" }
  )

const programFields = {
  name: z.string().trim().min(1),
  starts_at: isoDateTime,
  ends_at: isoDateTime,
  announce_text: z.string().nullish(),
  commission_value: z.number().positive().max(100),
  scope: ProgramScope,
  attribution_window_days: z.number().int().min(1).max(MAX_DAYS).optional(),
  cap_per_order: z.number().positive().nullish(),
  hold_days: z.number().int().min(0).max(MAX_DAYS).optional(),
}

// Window is [starts_at, ends_at) (rule 10); "ended" is reached through an update only
export const AdminCreateAffiliateProgram = z
  .object({ ...programFields, status: z.enum(["draft", "published"]).optional() })
  .strict()
  // XP-N27 (spec 12 AC-456): zod 4 รัน refine ของ object แม้ช่องข้างในไม่ผ่าน — เทียบเฉพาะเมื่อแปลงเป็น Date ได้ทั้งคู่ (แบบ AdminWhtExportParams)
  .refine((p) => !(p.starts_at instanceof Date && p.ends_at instanceof Date) || p.starts_at < p.ends_at, {
    message: "ends_at must be after starts_at",
    path: ["ends_at"],
  })
export type AdminCreateAffiliateProgram = z.infer<typeof AdminCreateAffiliateProgram>

export const AdminUpdateAffiliateProgram = z
  .object({ ...programFields, status: z.enum(["draft", "published", "ended"]) })
  .partial()
  // AF-N5 (spec 05 กฎ 57): updated_at ที่ฟอร์มโหลดมา — ไม่ตรงค่าปัจจุบัน → 409 AFFILIATE_PROGRAM_CHANGED (ไม่ส่ง = ไม่ตรวจ)
  // AF-N6 (กฎ 59): รับเฉพาะ string วันเวลา ISO — coerce เคยรับ null/ตัวเลขเป็น epoch → 409 แทน 400
  .extend({ expected_updated_at: isoDateTime.optional() })
  .strict()
export type AdminUpdateAffiliateProgram = z.infer<typeof AdminUpdateAffiliateProgram>

export const AdminListAffiliatePrograms = listParams().extend({
  status: z.enum(["draft", "published", "ended"]).optional(),
})

export const AdminGetAffiliateParams = createFindParams()

const affiliateStatus = z.enum(["pending", "active", "suspended"])

// AF-14 (กฎ 38): filter id ค่าเดียวหรือ id[] — รูปเดียวกับ validator ของ Medusa core (เช่น AdminCustomersParams)
// ADM-17 (spec 08 กฎ 21): q ค้น name/email ผ่าน .searchable() ของ model (combobox ของฟอร์ม payout)
// ADM-24 (spec 08 กฎ 28a): status ค่าเดียวหรือ status[] (query.graph แปลง array เป็น $in)
// ADM-43 (spec 08 กฎ 47b): q ถูก trim (ว่าง = ไม่มี q) และ escape `\` `%` `_` — free-text search ของ Medusa 2.22.1
// (mikro-orm-free-text-search-filter) ใส่ token ลง `$ilike: %token%` ตรงๆ ไม่ escape; `\` คือ escape เริ่มต้นของ LIKE ใน Postgres
const searchTerm = z
  .string()
  .optional()
  .transform((value) => value?.trim().replace(/[\\%_]/g, "\\$&") || undefined)

export const AdminListAffiliates = listParams().extend({
  q: searchTerm,
  id: z.union([z.string(), z.array(z.string())]).optional(),
  status: z.union([affiliateStatus, z.array(affiliateStatus)]).optional(),
})
// spec 13 KYC-10b (AC-433, กฎ 22): แอดมินไม่เขียนข้อมูลรับเงินแล้ว (ย้ายไป profile ที่ affiliate กรอก) — key เดิมไม่อยู่ใน schema → `.strict()` ตอบ 400
export const AdminUpdateAffiliate = z
  .object({
    status: affiliateStatus.optional(),
    // AF-15 (กฎ 39b): ไม่ตรงสถานะปัจจุบัน → 409 AFFILIATE_STATUS_CHANGED
    expected_status: affiliateStatus.optional(),
  })
  .strict()
export type AdminUpdateAffiliate = z.infer<typeof AdminUpdateAffiliate>

export const AdminListCommissionEntries = listParams().extend({
  affiliate_id: id.optional(),
  program_id: id.optional(),
  order_id: id.optional(),
  status: z.enum(["pending", "approved", "reversed", "paid"]).optional(),
})

export const AdminListPayouts = listParams().extend({
  affiliate_id: id.optional(),
  status: z.enum(PAYOUT_STATUSES).optional(),
  method: z.enum(PAYOUT_METHODS).optional(),
})

export const AdminCreatePayout = z
  .object({
    affiliate_id: id,
    period_from: isoDateTime,
    period_to: isoDateTime,
  })
  .strict()
  // XP-N27 (spec 12 AC-456): เทียบเฉพาะเมื่อแปลงเป็น Date ได้ทั้งคู่ — ไม่งั้นได้ issue ช่วงวันที่ปลอมปนกับ error รูปแบบ
  .refine((p) => !(p.period_from instanceof Date && p.period_to instanceof Date) || p.period_from < p.period_to, {
    message: "period_to must be after period_from",
    path: ["period_to"],
  })
export type AdminCreatePayout = z.infer<typeof AdminCreatePayout>

// spec 12 กฎ 44 (XP-N21): ช่วง paid_at [paid_from, paid_to) — ISO มี offset แบบ AF-N7 (กฎ 60), paid_from < paid_to, ≤ 366 วัน; ผิด → 400 invalid_data
export const AdminWhtExportParams = z
  .object({ paid_from: isoDateTime, paid_to: isoDateTime })
  .strict()
  // zod 4 รัน refine ของ object แม้ช่องข้างในไม่ผ่าน (ค่ายังเป็น string) — ตรวจช่วงเฉพาะเมื่อแปลงเป็น Date ได้ทั้งคู่ (ไม่งั้น 500)
  .refine((q) => !(q.paid_from instanceof Date && q.paid_to instanceof Date) || isWhtExportRangeAllowed(q.paid_from, q.paid_to), {
    message: `paid_to must be after paid_from and at most ${WHT_EXPORT_MAX_DAYS} days later`,
    path: ["paid_to"],
  })
export type AdminWhtExportParams = z.infer<typeof AdminWhtExportParams>

export const AdminMarkPayoutPaid = z.object({ reference: z.string().trim().min(1).optional() }).strict()
export type AdminMarkPayoutPaid = z.infer<typeof AdminMarkPayoutPaid>

// spec 12 XP-5a: body ว่าง — approved_by มาจาก actor ของ request (กฎ 10)
export const AdminApprovePayout = z.object({}).strict()
export type AdminApprovePayout = z.infer<typeof AdminApprovePayout>
// spec 12 XP-5b: เหตุผลไม่บังคับ แต่ถ้าส่งต้อง trim แล้วยาว 1–500
export const AdminRejectPayout = z.object({ reason: z.string().trim().min(1).max(500).optional() }).strict()
export type AdminRejectPayout = z.infer<typeof AdminRejectPayout>
// spec 13 KYC-7b1 (กฎ 20): expected_updated_at = updated_at ของข้อมูลที่แอดมินเห็น (บังคับ; ISO มี offset แบบ AF-N6 — ไม่ใช่ → 400, ไม่ตรง → 409)
// reject ต้องมีเหตุผล trim 1–500 (portal แสดงเหตุผลนี้)
export const AdminVerifyAffiliatePayee = z.object({ expected_updated_at: isoDateTime }).strict()
export type AdminVerifyAffiliatePayee = z.infer<typeof AdminVerifyAffiliatePayee>
export const AdminRejectAffiliatePayee = z
  .object({ expected_updated_at: isoDateTime, reason: z.string().trim().min(1).max(500) })
  .strict()
export type AdminRejectAffiliatePayee = z.infer<typeof AdminRejectAffiliatePayee>
// spec 12 XP-7 (กฎ 16c): ระบุ id ของรายการที่พบใน dashboard ของ Xendit หรือยืนยันว่าไม่มี — อย่างใดอย่างหนึ่งเท่านั้น
export const AdminResolvePayout = z.union([
  z.object({ xendit_payout_id: z.string().trim().min(1).max(255) }).strict(),
  z.object({ not_found_at_xendit: z.literal(true) }).strict(),
])
export type AdminResolvePayout = z.infer<typeof AdminResolvePayout>

export const AdminAffiliateSummaryParams = z.object({
  affiliate_id: id.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
})
export type AdminAffiliateSummaryParams = z.infer<typeof AdminAffiliateSummaryParams>

// spec 12 กฎ 22 (XP-3b): string ทศนิยม ≤ 2 ตำแหน่ง ใน [0, 500) (เทียบด้วย MathBN) — number ไม่รับ
// กฎ 43a (XP-N19): withdrawal_wht_rate string ทศนิยม ≤ 2 ใน [0, 35]; สองช่องไม่บังคับ (ไม่ส่ง = คงค่าเดิม) แต่ต้องมีอย่างน้อยหนึ่ง
export const AdminUpdateAffiliateSettings = z
  .object({
    withdrawal_fee: z
      .string()
      .refine(isValidWithdrawalFeeInput, {
        message: `withdrawal_fee must be a decimal string (max 2 places) from 0 to less than ${WITHDRAWAL_FEE_MAX}`,
      })
      .optional(),
    withdrawal_wht_rate: z
      .string()
      .refine(isValidWhtRateInput, {
        message: `withdrawal_wht_rate must be a decimal string (max 2 places) from 0 to ${WHT_RATE_MAX}`,
      })
      .optional(),
  })
  .strict()
  .refine((body) => body.withdrawal_fee !== undefined || body.withdrawal_wht_rate !== undefined, {
    message: "Provide withdrawal_fee or withdrawal_wht_rate",
  })
export type AdminUpdateAffiliateSettings = z.infer<typeof AdminUpdateAffiliateSettings>
