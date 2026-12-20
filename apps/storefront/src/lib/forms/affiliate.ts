import * as z from "zod/mini"

import { patternMismatchMessage, typeMismatchMessage, valueMissingMessage } from "@lib/util/field-validation"
import { payeeAddressSchema } from "./payee-address"
import {
  payeeAccountTypeSchema,
  payeeBankSchema,
  payeeContactEmailSchema,
  payeeDocumentsSchema,
  payeeFirstNameSchema,
  payeeLastNameSchema,
  payeePhoneSchema,
  payeeTaxIdSchema,
  payeeTermsSchema,
} from "./payee-profile"
import { trimInvisible } from "@lib/util/trim-invisible"

// SFUI-26i (spec 09 กฎ 94, 96, 97; ADR-043 D3): schema ของฟอร์ม login/สมัครของ portal affiliate — ใช้ทั้ง zodResolver (client)
// และ `safeParse` ใน `affiliateLogin`/`affiliateRegister` ก่อนเรียก Medusa; กฎ = attribute เดิมของช่อง (required, type="email", pattern + title)

export const AFFILIATE_CODE_LABEL = "รหัสแนะนำ (a-z, 0-9, - ยาว 3-32 ตัว)"
export const AFFILIATE_CODE_PATTERN = "[a-z0-9][a-z0-9\\-]{1,30}[a-z0-9]"
export const AFFILIATE_CODE_TITLE = "ใช้ตัวอักษร a-z ตัวเลข และขีด ยาว 3-32 ตัว"

// attribute `pattern` ของ HTML จับทั้งค่า (เทียบ ^(?:…)$)
const CODE_REGEX = new RegExp(`^(?:${AFFILIATE_CODE_PATTERN})$`)

/** ช่องบังคับแบบข้อความ: ว่างหลังตัดช่องว่าง/zero-width → กรุณากรอก<label> (กฎ 96c) */
const requiredText = (label: string) =>
  z.string({ error: valueMissingMessage(label) }).check(z.refine((v) => trimInvisible(v) !== "", valueMissingMessage(label)))

/** `required` ของรหัสผ่าน = ไม่ว่าง (ไม่ตัดช่องว่าง — ช่องว่างเป็นอักขระของรหัสผ่านได้ และ backend ไม่ตัด) */
const requiredPassword = (label: string) =>
  z.string({ error: valueMissingMessage(label) }).check(z.minLength(1, valueMissingMessage(label)))

/**
 * `type="email"`: ตรวจแบบ browser (html5Email) หลังตัดเฉพาะ white space หัวท้าย (`trim` — browser ตัดให้เอง, server ได้ค่าดิบจาก FormData)
 * zero-width ไม่ถูกตัด → ผิดรูปแบบเหมือน browser และ `normalizeEmail` (trim) ไม่ส่งค่าที่มี zero-width ไป Medusa
 */
const email = (label: string) =>
  requiredText(label).check(z.refine((v) => z.regexes.html5Email.test(v.trim()), typeMismatchMessage(label)))

const code = requiredText(AFFILIATE_CODE_LABEL).check(
  z.refine((v) => CODE_REGEX.test(v), patternMismatchMessage(AFFILIATE_CODE_LABEL, AFFILIATE_CODE_TITLE))
)

export const affiliateLoginSchema = z.object({
  email: email("อีเมล"),
  password: requiredPassword("รหัสผ่าน"),
})

/**
 * KYC-6b (spec 13 กฎ 1–5, 16, 18): ช่องผู้รับเงินของฟอร์มสมัคร (ทุกช่องบังคับ) — ใช้ร่วมระหว่างหน้าสมัคร (emailpass) และสมัครด้วย LINE (KYC-6b1)
 * output = ค่าที่ normalize แล้วส่งเป็น body ใหม่ของ `POST /affiliate/register`
 */
const payeeRegisterShape = {
  account_type: payeeAccountTypeSchema,
  first_name: payeeFirstNameSchema,
  last_name: payeeLastNameSchema,
  tax_id: payeeTaxIdSchema,
  phone: payeePhoneSchema,
  contact_email: payeeContactEmailSchema,
  address: payeeAddressSchema,
  bank: payeeBankSchema,
  terms: payeeTermsSchema,
  /** version ที่หน้าโหลดจาก `GET /store/affiliate/terms-version` (hidden) — backend ตรวจว่าเท่าค่าปัจจุบัน (กฎ 16) */
  accept_terms_version: z.string().check(z.minLength(1)),
}

/**
 * KYC-6b (spec 13 กฎ 2–5, 16, 18): ฟอร์มสมัครแบบใหม่ — บัญชีเข้าใช้งาน (อีเมล/รหัสผ่าน/รหัสแนะนำ) + ข้อมูลผู้รับเงินทุกช่องบังคับ;
 * schema ตัวเดียวกับ server action (FormData ไม่มีไฟล์)
 */
export const affiliateRegisterSchema = z.object({
  code,
  email: email("อีเมล"),
  password: requiredPassword("รหัสผ่าน"),
  ...payeeRegisterShape,
})

/** schema ของ client (zodResolver): + เอกสารสองใบที่ตรวจฝั่ง client เท่านั้น (กฎ 6 — ไม่อยู่ใน FormData ของ server action) */
export const affiliateRegisterFormSchema = z.extend(affiliateRegisterSchema, { documents: payeeDocumentsSchema })

/**
 * LINE-8a (spec 11 กฎ 16) + KYC-6b1 (spec 13 กฎ 18b, AC-444): สมัคร affiliate ด้วย LINE — อีเมลมาจาก identity LINE (spec 05 กฎ 13 ไม่รับใน body)
 * ไม่มีรหัสผ่าน; รหัสแนะนำ + ช่องผู้รับเงินชุดเดียวกับหน้าสมัคร (ไม่มี `name` — `Affiliate.name` = ชื่อ + นามสกุล ที่ backend)
 */
export const affiliateLineRegisterSchema = z.object({ code, ...payeeRegisterShape })

/** schema ของ client ของฟอร์ม LINE: + เอกสารสองใบ (ตรวจฝั่ง client เท่านั้น เหมือนหน้าสมัคร) */
export const affiliateLineRegisterFormSchema = z.extend(affiliateLineRegisterSchema, { documents: payeeDocumentsSchema })

export type AffiliateLoginValues = z.input<typeof affiliateLoginSchema>
export type AffiliateRegisterValues = z.input<typeof affiliateRegisterFormSchema>
export type AffiliateLineRegisterValues = z.input<typeof affiliateLineRegisterFormSchema>
