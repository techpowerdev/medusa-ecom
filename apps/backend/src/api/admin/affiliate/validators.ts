import { z } from "@medusajs/framework/zod"
import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import { isAccountNumber, normalizeAccountNumber } from "../../../modules/affiliate/utils/account-number"

// Stable pagination: newest first by default, limit capped at 200
const listParams = () =>
  createFindParams({ limit: 50, order: "-created_at" }).extend({
    limit: z.coerce.number().int().min(1).max(200).default(50),
  })

const id = z.string().min(1)

// GB-17 (spec 04 กฎข้อ 40 (ข), spec 05 Q21): 100 ปี — เพดานทางเทคนิคกัน matures_at เป็น Invalid Date (ต่ำกว่า int4)
const MAX_DAYS = 36500

// AF-N6/AF-N7 (spec 05 กฎ 59–60): วันเวลาใน body รับเฉพาะ string ISO 8601 ที่มี Z หรือ offset แบบมี colon (เช่น +07:00) แล้วแปลงเป็น Date
// — z.coerce.date() เคยรับ null/ตัวเลข/boolean เป็น epoch/วันที่ และวันที่ล้วน/ไม่มี offset ที่ตีความกำกวม
const isoDateTime = z.iso.datetime({ offset: true }).transform((value) => new Date(value))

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
  .refine((p) => p.starts_at < p.ends_at, {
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
const requiredText = z.string().trim().min(1)

// AF-15 (กฎ 39a, owner Q18/Q20): null หรือ 3 ช่องนี้เท่านั้น; account_number เก็บค่าที่ตัด `-`/ช่องว่างแล้ว
const PayoutInfo = z
  .object({
    bank_name: requiredText,
    account_name: requiredText,
    account_number: z
      .string()
      .transform(normalizeAccountNumber)
      .refine(isAccountNumber, { message: "account_number must be 10-12 digits" }),
  })
  .strict()

export const AdminUpdateAffiliate = z
  .object({
    status: affiliateStatus.optional(),
    payout_info: PayoutInfo.nullish(),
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
  status: z.enum(["draft", "paid"]).optional(),
})

export const AdminCreatePayout = z
  .object({
    affiliate_id: id,
    period_from: isoDateTime,
    period_to: isoDateTime,
  })
  .strict()
  .refine((p) => p.period_from < p.period_to, {
    message: "period_to must be after period_from",
    path: ["period_to"],
  })
export type AdminCreatePayout = z.infer<typeof AdminCreatePayout>

export const AdminMarkPayoutPaid = z.object({ reference: z.string().trim().min(1).optional() }).strict()
export type AdminMarkPayoutPaid = z.infer<typeof AdminMarkPayoutPaid>

export const AdminAffiliateSummaryParams = z.object({
  affiliate_id: id.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
})
export type AdminAffiliateSummaryParams = z.infer<typeof AdminAffiliateSummaryParams>
