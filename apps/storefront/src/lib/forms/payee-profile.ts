import * as z from "zod/mini"

import { patternMismatchMessage, typeMismatchMessage, valueMissingMessage } from "@lib/util/field-validation"
import { trimInvisible } from "@lib/util/trim-invisible"

// KYC-6b (spec 13 กฎ 1–3, 5, 6, 16; ADR-043 D3): schema ของช่องข้อมูลผู้รับเงิน — ใช้ทั้ง zodResolver (client) และ `safeParse` ของ server action
// กฎเดียวกับ validator ของ backend (`modules/affiliate/utils/payee-profile.ts` — คนละ app ไม่มี package ร่วม) ซึ่งตรวจซ้ำตอนบันทึก;
// output = ค่าที่ normalize แล้ว (ส่งเป็น body ตรง) · ฟอร์มสมัคร (KYC-6b), สมัครด้วย LINE (KYC-6b1), โปรไฟล์ (KYC-6c1) ใช้ร่วม

export const PAYEE_LABELS = {
  first_name: "ชื่อ",
  last_name: "นามสกุล",
  tax_id: "เลขประจำตัวผู้เสียภาษี (เลขบัตรประชาชน)",
  phone: "เบอร์โทรศัพท์",
  contact_email: "อีเมลติดต่อ",
  bank_code: "ธนาคาร",
  account_name: "ชื่อบัญชี",
  account_number: "เลขที่บัญชี",
  id_card: "รูปบัตรประชาชน (ด้านหน้า)",
  bank_book: "รูปหน้าสมุดบัญชี",
} as const

const NAME_MAX = 50 // เพดาน given_name/surname ของ Xendit (กฎ 2)
const EMAIL_MAX = 254
const ACCOUNT_NAME_MAX = 255

const codePoints = (v: string) => [...v].length
// \p{Nd} = ตัวเลขทุกระบบ (รวมเลขไทย) แบบเดียวกับ backend — สร้างด้วย RegExp เพราะ tsconfig target ไม่รับ flag `u` แบบ literal
const DIGIT = new RegExp("\\p{Nd}", "u")
const stripSeparators = (v: string) => v.replace(/[-\s]/g, "")
const tooLongMessage = (label: string, max: number) => `${label}ยาวได้ไม่เกิน ${max} ตัวอักษร`

/** ช่องบังคับแบบข้อความ: ว่างหลังตัดช่องว่าง/zero-width → กรุณากรอก<label> (spec 09 กฎ 96c) */
const requiredText = (label: string) =>
  z.string({ error: valueMissingMessage(label) }).check(z.refine((v) => trimInvisible(v) !== "", valueMissingMessage(label)))

/** กฎ 2: ชื่อ/นามสกุลตามบัตร — trim + NFC, 1–50 code point, ไม่มีตัวเลข (รวมเลขไทย) */
const personName = (label: string) =>
  z.pipe(
    requiredText(label).check(
      z.refine((v) => codePoints(v.normalize("NFC").trim()) <= NAME_MAX, tooLongMessage(label, NAME_MAX)),
      z.refine((v) => !DIGIT.test(v), `${label}ต้องไม่มีตัวเลข`)
    ),
    z.transform((v: string) => v.normalize("NFC").trim())
  )

/** กฎ 3: เลขประจำตัวประชาชน 13 หลัก — หลักที่ 13 = (11 − Σ dᵢ × (14 − i) mod 11) mod 10 */
export const isThaiTaxId = (normalized: string) => {
  if (!/^\d{13}$/.test(normalized)) return false
  let sum = 0
  for (let i = 0; i < 12; i++) sum += Number(normalized[i]) * (13 - i)
  return (11 - (sum % 11)) % 10 === Number(normalized[12])
}

/** กฎ 2: `0XXXXXXXXX`/`XXXXXXXXX`/`+66XXXXXXXXX` (ตัด `-`/ช่องว่าง) → `+66` + 8–9 หลักที่ไม่ขึ้นต้น 0; ผิด → null */
export const normalizeThaiPhone = (raw: string): string | null => {
  const value = stripSeparators(raw)
  const national = value.startsWith("+66") ? value.slice(3) : value.startsWith("0") ? value.slice(1) : value
  return /^[1-9]\d{7,8}$/.test(national) ? `+66${national}` : null
}

export const payeeFirstNameSchema = personName(PAYEE_LABELS.first_name)
export const payeeLastNameSchema = personName(PAYEE_LABELS.last_name)

export const payeeTaxIdSchema = z.pipe(
  requiredText(PAYEE_LABELS.tax_id).check(
    z.refine(
      (v) => isThaiTaxId(stripSeparators(v)),
      patternMismatchMessage(PAYEE_LABELS.tax_id, "กรุณากรอกเลขบัตรประชาชน 13 หลักให้ถูกต้อง")
    )
  ),
  z.transform((v: string) => stripSeparators(v))
)

export const payeePhoneSchema = z.pipe(
  requiredText(PAYEE_LABELS.phone).check(
    z.refine(
      (v) => normalizeThaiPhone(v) !== null,
      patternMismatchMessage(PAYEE_LABELS.phone, "กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง เช่น 0812345678")
    )
  ),
  z.transform((v: string) => normalizeThaiPhone(v) ?? v)
)

/**
 * review #922 nit 1: backend ตรวจด้วย `isEmail` ของ `@medusajs/utils` 2.23.1 (`common/is-email.js` — storefront ไม่มี package นี้จึงคัด regex มา)
 * ซึ่งเข้มกว่า html5Email ของ browser (โดเมนต้องมีจุดและ TLD ≥ 2 ตัวอักษร) — ไม่ตรวจที่นี่ `me@gmail` จะผ่าน client แล้วได้ error ระดับฟอร์มจาก server
 */
const MEDUSA_EMAIL_REGEX =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|.(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
const isContactEmail = (v: string) => z.regexes.html5Email.test(v) && MEDUSA_EMAIL_REGEX.test(v.toLowerCase())

/** อีเมลติดต่อ (Q-KYC-10 = ข — ไม่มีค่าเริ่มต้น): รูปแบบแบบ browser และ `isEmail` ของ backend หลัง trim, ≤ 254 */
export const payeeContactEmailSchema = z.pipe(
  requiredText(PAYEE_LABELS.contact_email).check(
    z.refine((v) => isContactEmail(v.trim()), typeMismatchMessage(PAYEE_LABELS.contact_email)),
    z.refine((v) => v.trim().length <= EMAIL_MAX, tooLongMessage(PAYEE_LABELS.contact_email, EMAIL_MAX))
  ),
  z.transform((v: string) => v.trim())
)

/** กฎ 5: ก้อน `bank` (แทนที่ทั้งก้อน) — รหัสธนาคารตรวจกับรายการที่ backend (ตัวเลือกมาจาก `GET /store/affiliate/banks`) */
export const payeeBankSchema = z.object({
  bank_code: z.string({ error: valueMissingMessage(PAYEE_LABELS.bank_code, "select") }).check(
    z.minLength(1, valueMissingMessage(PAYEE_LABELS.bank_code, "select"))
  ),
  account_number: z.pipe(
    requiredText(PAYEE_LABELS.account_number).check(
      z.refine(
        (v) => /^\d{10,12}$/.test(stripSeparators(v)),
        patternMismatchMessage(PAYEE_LABELS.account_number, "เลขที่บัญชีต้องเป็นตัวเลข 10–12 หลัก")
      )
    ),
    z.transform((v: string) => stripSeparators(v))
  ),
  account_name: z.pipe(
    requiredText(PAYEE_LABELS.account_name).check(
      z.refine((v) => codePoints(v.trim()) <= ACCOUNT_NAME_MAX, tooLongMessage(PAYEE_LABELS.account_name, ACCOUNT_NAME_MAX))
    ),
    z.transform((v: string) => v.trim())
  ),
})

export const EMPTY_PAYEE_BANK = { bank_code: "", account_number: "", account_name: "" }

/** กฎ 1: v1 รับเฉพาะบุคคลธรรมดา (นิติบุคคล disabled ใน UI) */
export const payeeAccountTypeSchema = z.literal("individual", { error: "ขณะนี้รับสมัครเฉพาะบุคคลธรรมดา" })

/** กฎ 16: Checkbox ยอมรับข้อตกลง — client = boolean ของ Checkbox, server = "on" (Radix ส่งเมื่อติ๊ก / ไม่มี key เมื่อไม่ติ๊ก) */
export const PAYEE_TERMS_REQUIRED_MESSAGE = "กรุณายอมรับข้อตกลงโปรแกรมก่อนสมัคร"
export const payeeTermsSchema = z.custom<boolean | "on">((v) => v === true || v === "on", { error: PAYEE_TERMS_REQUIRED_MESSAGE })

// ---- เอกสาร (กฎ 6) — ตรวจฝั่ง client เท่านั้น (ไฟล์ไม่อยู่ใน FormData ของ server action; อัปโหลดหลังสมัครใน KYC-6c1) ----

export const PAYEE_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024
export const PAYEE_DOCUMENT_ACCEPT = "image/jpeg,image/png,application/pdf"
const DOCUMENT_TYPES = PAYEE_DOCUMENT_ACCEPT.split(",")

const isFile = (v: unknown): v is File => typeof File !== "undefined" && v instanceof File

const documentFile = (label: string) =>
  z.custom<File | null>().check(
    z.superRefine((v, ctx) => {
      if (!isFile(v)) ctx.addIssue({ code: "custom", message: valueMissingMessage(label, "select") })
      else if (!DOCUMENT_TYPES.includes(v.type)) ctx.addIssue({ code: "custom", message: "ไฟล์ต้องเป็น JPG, PNG หรือ PDF" })
      // review #922 nit 5: ไฟล์ 0 ไบต์ได้ข้อความตรงสาเหตุ (เดิมรวมกับ "ไม่เกิน 10 MB")
      else if (v.size < 1) ctx.addIssue({ code: "custom", message: "ไฟล์นี้ว่างเปล่า กรุณาเลือกไฟล์อื่น" })
      else if (v.size > PAYEE_DOCUMENT_MAX_BYTES) ctx.addIssue({ code: "custom", message: "ไฟล์ต้องมีขนาดไม่เกิน 10 MB" })
    })
  )

export const payeeDocumentsSchema = z.object({
  id_card: documentFile(PAYEE_LABELS.id_card),
  bank_book: documentFile(PAYEE_LABELS.bank_book),
})

export type PayeeDocumentsInput = { id_card: File | null; bank_book: File | null }
