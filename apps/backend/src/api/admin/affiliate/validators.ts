import { z } from "@medusajs/framework/zod"
import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import { PAYOUT_METHODS, PAYOUT_STATUSES } from "../../../modules/affiliate/models/payout"
import { normalizeAccountNumber } from "../../../modules/affiliate/utils/account-number"
import {
  accountNameLength,
  isAccountNumberOfType,
  PAYOUT_ACCOUNT_NAME_MAX,
  PAYOUT_ACCOUNT_TYPES,
} from "../../../modules/affiliate/utils/payout-info"
import { isValidWithdrawalFeeInput, WITHDRAWAL_FEE_MAX } from "../../../modules/affiliate/utils/withdrawal-fee"
import { XENDIT_TH_BANK_CODES } from "../../../modules/xendit-payout/banks"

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

const bankCodes = XENDIT_TH_BANK_CODES.map((bank) => bank.code) as [string, ...string[]]

// AF-15 (กฎ 39a, owner Q18/Q20): null หรือช่องเหล่านี้เท่านั้น; account_number เก็บค่าที่ตัด `-`/ช่องว่างแล้ว
// spec 12 กฎ 7 (XP-3): account_type ไม่มี = BANK_ACCOUNT (10–12 หลัก); bank_code ไม่บังคับ (ไม่มี = ไม่พร้อมโอนผ่าน Xendit แต่ manual ใช้ได้)
// แต่ต้องอยู่ในรายการ และห้ามมากับ PromptPay; MOBILE_NO = ^0\d{9}$, NATIONAL_ID = 13 หลัก + check digit
// account_name ≤ 255 ตาม account_holder_name ของ Xendit (review #844); ข้อความ error ไม่สะท้อนเลขที่ส่งมา (กฎ 17)
const PayoutInfo = z
  .object({
    bank_name: requiredText,
    account_name: requiredText.refine((value) => accountNameLength(value) <= PAYOUT_ACCOUNT_NAME_MAX, {
      message: `account_name must be at most ${PAYOUT_ACCOUNT_NAME_MAX} characters`,
    }),
    account_number: z.string().transform(normalizeAccountNumber),
    account_type: z.enum(PAYOUT_ACCOUNT_TYPES).optional(),
    bank_code: z.enum(bankCodes).optional(),
  })
  .strict()
  .superRefine((info, ctx) => {
    const type = info.account_type ?? "BANK_ACCOUNT"
    if (type !== "BANK_ACCOUNT" && info.bank_code !== undefined) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["bank_code"], message: "bank_code is only for BANK_ACCOUNT" })
    }
    if (!isAccountNumberOfType(type, info.account_number)) {
      const message = {
        BANK_ACCOUNT: "account_number must be 10-12 digits",
        MOBILE_NO: "account_number must be a 10-digit mobile number starting with 0",
        NATIONAL_ID: "account_number must be a valid 13-digit Thai national ID",
      }[type]
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["account_number"], message })
    }
  })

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
  .refine((p) => p.period_from < p.period_to, {
    message: "period_to must be after period_from",
    path: ["period_to"],
  })
export type AdminCreatePayout = z.infer<typeof AdminCreatePayout>

export const AdminMarkPayoutPaid = z.object({ reference: z.string().trim().min(1).optional() }).strict()
export type AdminMarkPayoutPaid = z.infer<typeof AdminMarkPayoutPaid>

// spec 12 XP-5a: body ว่าง — approved_by มาจาก actor ของ request (กฎ 10)
export const AdminApprovePayout = z.object({}).strict()
export type AdminApprovePayout = z.infer<typeof AdminApprovePayout>
// spec 12 XP-5b: เหตุผลไม่บังคับ แต่ถ้าส่งต้อง trim แล้วยาว 1–500
export const AdminRejectPayout = z.object({ reason: z.string().trim().min(1).max(500).optional() }).strict()
export type AdminRejectPayout = z.infer<typeof AdminRejectPayout>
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
export const AdminUpdateAffiliateSettings = z
  .object({
    withdrawal_fee: z.string().refine(isValidWithdrawalFeeInput, {
      message: `withdrawal_fee must be a decimal string (max 2 places) from 0 to less than ${WITHDRAWAL_FEE_MAX}`,
    }),
  })
  .strict()
export type AdminUpdateAffiliateSettings = z.infer<typeof AdminUpdateAffiliateSettings>
