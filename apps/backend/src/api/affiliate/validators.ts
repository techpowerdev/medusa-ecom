import { z } from "@medusajs/framework/zod"

// AF-21 (spec 05 กฎ 45 + Q4): คำสงวน เทียบแบบไม่สนตัวพิมพ์; `r` ไม่อยู่ในรายการเพราะ regex บังคับ ≥ 3 ตัวอยู่แล้ว
// ข้อความคงที่ ไม่ต่อค่าจาก input; storefront ตัดสินจาก code `AFFILIATE_CODE_RESERVED` (CORE-84 — middleware ใน middlewares.ts)
const RESERVED_CODES = new Set(["admin", "affiliate", "store", "auth", "api", "app", "www", "support", "shop"])
export const RESERVED_CODE_MESSAGE = "This referral code is reserved"
export const isReservedAffiliateCode = (code: unknown) => typeof code === "string" && RESERVED_CODES.has(code.toLowerCase())

// code is the public slug in tracking links (`/r/<code>`)
const AffiliateCodeSchema = z
  .string()
  .regex(/^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$/, "code must be a 3-32 char lowercase slug")
  .refine((code) => !isReservedAffiliateCode(code), RESERVED_CODE_MESSAGE)

// body เดิม (spec 05) — คง object schema เพราะ zodValidator ของ Medusa เรียก `.strict()`; ปิดใน KYC-6b2 (spec 13 กฎ 18c)
export const PostAffiliateRegisterSchema = z.object({
  name: z.string().trim().min(1),
  code: AffiliateCodeSchema,
})

export type PostAffiliateRegisterSchemaType = z.infer<typeof PostAffiliateRegisterSchema>

// spec 13 (KYC-3): key ของข้อมูลผู้รับเงิน — zod ตรวจแค่ชื่อ key (strict) ค่าจริงตรวจที่ normalizePayeeProfileInput/normalizePayeeTerms
// เพื่อให้ error มี code ของกฎ (AFFILIATE_PAYEE_* — ADR-028) ทั้งช่องขาด, `null` และรูปแบบผิด
const PAYEE_FIELDS = {
  account_type: z.unknown().optional(),
  first_name: z.unknown().optional(),
  last_name: z.unknown().optional(),
  tax_id: z.unknown().optional(),
  phone: z.unknown().optional(),
  contact_email: z.unknown().optional(),
  address: z.unknown().optional(),
  bank: z.unknown().optional(),
  accept_terms_version: z.unknown().optional(),
  terms_ip: z.unknown().optional(),
  terms_user_agent: z.unknown().optional(),
}

// spec 13 หัวข้อ API: body ใหม่ของสมัคร (`name` คำนวณ; ไม่มี `email` — spec 05 กฎ 13)
export const PostAffiliateRegisterPayeeSchema = z.object({ code: AffiliateCodeSchema, ...PAYEE_FIELDS })
export type PostAffiliateRegisterPayeeSchemaType = z.infer<typeof PostAffiliateRegisterPayeeSchema>

/**
 * spec 13 กฎ 18a (ช่วงเปลี่ยนผ่าน KYC-3 → KYC-6b2): มี key `name` = body เดิม ไม่งั้น body ใหม่ — แต่ละรูป strict
 * จึง body ผสม (`name` + key ของ body ใหม่) → 400 Unrecognized fields
 */
export const pickAffiliateRegisterSchema = (body: unknown) =>
  typeof body === "object" && body !== null && Object.prototype.hasOwnProperty.call(body, "name")
    ? PostAffiliateRegisterSchema
    : PostAffiliateRegisterPayeeSchema

// spec 13 (KYC-3): POST /affiliate/me/payee — field ที่ไม่ส่ง = คงเดิม (กฎ 2)
export const PostAffiliatePayeeSchema = z.object(PAYEE_FIELDS)
export type PostAffiliatePayeeSchemaType = z.infer<typeof PostAffiliatePayeeSchema>

// spec 13 (KYC-4b, กฎ 6): POST /affiliate/me/payee/documents/:kind — ค่าตรวจที่ parsePayeeDocument (code AFFILIATE_PAYEE_DOCUMENT_INVALID)
export const PostAffiliatePayeeDocumentSchema = z.object({ content_base64: z.unknown().optional() })
export type PostAffiliatePayeeDocumentSchemaType = z.infer<typeof PostAffiliatePayeeDocumentSchema>

// AF-7: status = active (อยู่ในช่วงเวลา) | upcoming (starts_at > now) ของโปรแกรม published (กฎ 9); page เริ่มที่ 1
export const GetAffiliateProductsSchema = z
  .object({
    status: z.enum(["active", "upcoming"]).default("active"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict()
export type GetAffiliateProductsSchemaType = z.infer<typeof GetAffiliateProductsSchema>

// ช่วง [from, to) ของ created_at ของ entry
export const GetAffiliateEarningsSchema = z
  .object({ from: z.coerce.date().optional(), to: z.coerce.date().optional() })
  .strict()
export type GetAffiliateEarningsSchemaType = z.infer<typeof GetAffiliateEarningsSchema>

// รายการของ portal (programs, payouts): limit/offset แบบ Medusa จำกัด limit ไม่เกิน 100
export const GetAffiliateListSchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .strict()
export type GetAffiliateListSchemaType = z.infer<typeof GetAffiliateListSchema>

// spec 12 XP-4 (กฎ 5): ยอดที่ portal แสดงก่อนยืนยัน — string ทศนิยม (เทียบด้วย MathBN ใน workflow) ไม่รับ number
const MONEY_STRING = /^\d+(\.\d+)?$/
export const PostAffiliateWithdrawalSchema = z
  .object({
    expected_amount: z.string().regex(MONEY_STRING),
    expected_fee: z.string().regex(MONEY_STRING),
  })
  .strict()
export type PostAffiliateWithdrawalSchemaType = z.infer<typeof PostAffiliateWithdrawalSchema>
