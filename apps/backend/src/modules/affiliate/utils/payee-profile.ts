import { isIP } from "net"
import { isEmail, MedusaError } from "@medusajs/framework/utils"
import { stripThaiAreaPrefix, type ThaiAreaLevel } from "../../../lib/thai-address-prefix"
import { findXenditThBank } from "../../xendit-payout/banks"
import {
  AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED,
  AFFILIATE_PAYEE_ADDRESS_INVALID,
  AFFILIATE_PAYEE_INVALID,
  AFFILIATE_PAYEE_TERMS_REQUIRED,
} from "../errors"
import { isAccountNumber, normalizeAccountNumber } from "./account-number"
import { accountNameLength, isThaiNationalId, isXenditPayoutReady, PAYOUT_ACCOUNT_NAME_MAX } from "./payout-info"
import { isValidThaiAddress } from "./thai-address"

// spec 13 (KYC-2): validator/normalize ข้อมูลผู้รับเงิน (กฎ 1–5) + ความครบ (กฎ 7) — pure logic ไม่แตะ DB
// message ของ error บอกชื่อ field เท่านั้น ไม่ต่อค่าของผู้ใช้ (กฎ 13)

/** version ของข้อตกลงโปรแกรมปัจจุบัน (กฎ 16) — เปลี่ยนค่า = affiliate ต้องยอมรับใหม่ (Q-KYC-13 = ก) */
export const AFFILIATE_TERMS_VERSION = "2026-12-20"

/** กฎ 7: ลำดับคงที่ของรหัสใน `missing` */
export const PAYEE_MISSING_CODES = [
  "account_type",
  "name",
  "tax_id",
  "phone",
  "email",
  "terms",
  "address",
  "id_card_document",
  "bank_account",
  "bank_book_document",
  "verification",
] as const

export type PayeeMissingCode = (typeof PAYEE_MISSING_CODES)[number]

export type PayeeAddressInput = {
  address_line: string
  subdistrict: string
  district: string
  province: string
  postal_code: string
  manual?: boolean
}

export type PayeeBankInput = { bank_code: string; account_number: string; account_name: string }

/** body ของสมัคร/แก้ (หัวข้อ API) เฉพาะส่วนข้อมูลผู้รับเงิน — terms อยู่กฎ 16 */
export type PayeeProfileInput = {
  account_type?: "individual" | "business"
  first_name?: string
  last_name?: string
  tax_id?: string
  phone?: string
  contact_email?: string
  address?: PayeeAddressInput
  bank?: PayeeBankInput
}

/** ค่าที่เก็บในแถว `affiliate_payee_profile` (field ที่ได้จาก input) */
export type NormalizedPayeeProfile = Partial<{
  account_type: "individual"
  first_name: string
  last_name: string
  tax_id: string
  phone: string
  contact_email: string
  address_line: string
  subdistrict: string
  district: string
  province: string
  postal_code: string
  address_manual: boolean
  bank_code: string
  bank_account_number: string
  bank_account_name: string
}>

const NAME_MAX = 50 // เพดาน given_name/surname ของ Xendit (กฎ 2)
const EMAIL_MAX = 254
const ADDRESS_LINE_MAX = 255
const AREA_MAX = 100

const codePoints = (value: string) => Array.from(value).length
const stripSeparators = (value: string) => value.replace(/[-\s]/g, "")

const invalid = (field: string) =>
  new MedusaError(MedusaError.Types.INVALID_DATA, `Invalid payee field: ${field}`, AFFILIATE_PAYEE_INVALID)

const invalidAddress = () =>
  new MedusaError(MedusaError.Types.INVALID_DATA, "Invalid payee address", AFFILIATE_PAYEE_ADDRESS_INVALID)

/** กฎ 2: `0XXXXXXXXX`/`XXXXXXXXX`/`+66XXXXXXXXX` (ตัด `-`/ช่องว่าง) → `+66` + 8–9 หลักที่ไม่ขึ้นต้น 0; ผิด → null */
export const normalizeThaiPhone = (raw: string): string | null => {
  const value = stripSeparators(raw)
  const national = value.startsWith("+66") ? value.slice(3) : value.startsWith("0") ? value.slice(1) : value
  return /^[1-9]\d{7,8}$/.test(national) ? `+66${national}` : null
}

const isText = (value: unknown): value is string => typeof value === "string"

/** กฎ 2: trim, 1–50 code point, ไม่มีตัวเลข (รวมเลขไทย) */
const normalizePersonName = (value: unknown, field: string): string => {
  const name = isText(value) ? value.normalize("NFC").trim() : ""
  if (!name || codePoints(name) > NAME_MAX || /\p{Nd}/u.test(name)) {
    throw invalid(field)
  }
  return name
}

/** กฎ 4: ตรวจรูปแบบ (trim + NFC) แล้วตรวจชุดกับ dataset เมื่อไม่ใช่ manual */
const normalizeAddress = async (address: unknown): Promise<NormalizedPayeeProfile> => {
  if (!address || typeof address !== "object") {
    throw invalidAddress()
  }
  const { address_line, subdistrict, district, province, postal_code, manual } = address as Record<string, unknown>
  const text = (value: unknown, max: number) => {
    const out = isText(value) ? value.normalize("NFC").trim() : ""
    if (!out || codePoints(out) > max) {
      throw invalidAddress()
    }
    return out
  }
  const line = text(address_line, ADDRESS_LINE_MAX)
  const area = { subdistrict: text(subdistrict, AREA_MAX), district: text(district, AREA_MAX), province: text(province, AREA_MAX) }
  const postal = isText(postal_code) ? postal_code.trim() : ""
  if (!/^\d{5}$/.test(postal) || (manual !== undefined && typeof manual !== "boolean")) {
    throw invalidAddress()
  }
  const isManual = manual === true
  if (isManual) {
    // กฎ 27a (KYC-N1): กรอกเองตัดคำนำหน้าเขตปกครอง + ชื่อกรุงเทพฯ เป็นรูปเต็ม; เหลือว่าง → AFFILIATE_PAYEE_ADDRESS_INVALID
    // เหมือนช่องว่างตามกฎ 4 (session หลักตัดสิน 2026-12-20, review #920)
    for (const level of ["subdistrict", "district", "province"] as ThaiAreaLevel[]) {
      area[level] = stripThaiAreaPrefix(level, area[level])
      if (!area[level]) {
        throw invalidAddress()
      }
    }
  } else if (!(await isValidThaiAddress(area.subdistrict, area.district, area.province, postal))) {
    throw invalidAddress()
  }
  return { address_line: line, ...area, postal_code: postal, address_manual: isManual }
}

/** กฎ 5: ก้อน bank แทนที่ทั้งก้อน — กฎเดียวกับ spec 12 กฎ 7/41 */
const normalizeBank = (bank: unknown): NormalizedPayeeProfile => {
  if (!bank || typeof bank !== "object") {
    throw invalid("bank")
  }
  const { bank_code, account_number, account_name } = bank as Record<string, unknown>
  const number = isText(account_number) ? normalizeAccountNumber(account_number) : ""
  const name = isText(account_name) ? account_name.trim() : ""
  if (
    !isText(bank_code) ||
    !findXenditThBank(bank_code) ||
    !isAccountNumber(number) ||
    !name ||
    accountNameLength(name) > PAYOUT_ACCOUNT_NAME_MAX
  ) {
    throw invalid("bank")
  }
  return { bank_code, bank_account_number: number, bank_account_name: name }
}

// address ขาด/null ใช้ AFFILIATE_PAYEE_ADDRESS_INVALID เหมือนก้อนผิดรูปแบบ (กฎ 2 "ที่อยู่ → กฎ 4") — ตรวจใน normalizeAddress
const REQUIRED_FIELDS = ["first_name", "last_name", "tax_id", "phone", "contact_email", "bank"] as const

/**
 * กฎ 1–5: ตรวจและ normalize field ที่ส่งมา → ค่าที่เก็บ; ผิด → throw MedusaError (ไม่มีการเขียนใดๆ — ผู้เรียกตรวจก่อนเขียน)
 * `requireAll` = สร้างแถวใหม่ (สมัคร / POST แรก) ต้องมีทุกช่อง; แก้ภายหลัง field ที่ไม่ส่ง = คงเดิม, ส่ง `null` → 400 (กฎ 2)
 * ตรวจที่อยู่กับ dataset (async) เป็นอย่างสุดท้าย
 */
export const normalizePayeeProfileInput = async (
  input: PayeeProfileInput,
  { requireAll }: { requireAll: boolean }
): Promise<NormalizedPayeeProfile> => {
  const out: NormalizedPayeeProfile = {}

  // กฎ 2: ส่ง null → 400 (ไม่ตีความเป็นค่าเริ่มต้น)
  switch (input.account_type === undefined ? "individual" : input.account_type) {
    case "individual":
      if (requireAll || input.account_type !== undefined) {
        out.account_type = "individual"
      }
      break
    case "business":
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Only individual payee accounts are supported",
        AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED
      )
    default:
      throw invalid("account_type")
  }

  for (const field of REQUIRED_FIELDS) {
    if (input[field] === null || (requireAll && input[field] === undefined)) {
      throw invalid(field)
    }
  }

  if (input.first_name !== undefined) {
    out.first_name = normalizePersonName(input.first_name, "first_name")
  }
  if (input.last_name !== undefined) {
    out.last_name = normalizePersonName(input.last_name, "last_name")
  }
  if (input.tax_id !== undefined) {
    // กฎ 3 + ADR-051 D3: individual = เลขประจำตัวประชาชน 13 หลัก + check digit
    const taxId = isText(input.tax_id) ? stripSeparators(input.tax_id) : ""
    if (!isThaiNationalId(taxId)) {
      throw invalid("tax_id")
    }
    out.tax_id = taxId
  }
  if (input.phone !== undefined) {
    const phone = isText(input.phone) ? normalizeThaiPhone(input.phone) : null
    if (!phone) {
      throw invalid("phone")
    }
    out.phone = phone
  }
  if (input.contact_email !== undefined) {
    const email = isText(input.contact_email) ? input.contact_email.trim() : ""
    if (!email || email.length > EMAIL_MAX || !isEmail(email)) {
      throw invalid("contact_email")
    }
    out.contact_email = email
  }
  if (input.bank !== undefined) {
    Object.assign(out, normalizeBank(input.bank))
  }
  if (input.address !== undefined || requireAll) {
    Object.assign(out, await normalizeAddress(input.address))
  }
  return out
}

export type PayeeTermsInput = {
  accept_terms_version?: unknown
  terms_ip?: unknown
  terms_user_agent?: unknown
}

export type NormalizedPayeeTerms = { terms_version: string; terms_ip: string | null; terms_user_agent: string | null }

const TERMS_USER_AGENT_MAX = 512

const termsRequired = () =>
  new MedusaError(
    MedusaError.Types.INVALID_DATA,
    "The current affiliate terms must be accepted",
    AFFILIATE_PAYEE_TERMS_REQUIRED
  )

/**
 * กฎ 16: ยอมรับข้อตกลง — `accept_terms_version` ต้องเท่า AFFILIATE_TERMS_VERSION; ip ตรวจด้วย net.isIP, user agent 1–512 code point
 * (ไม่ส่ง = null — ไม่มี header CF-Connecting-IP); ไม่ส่ง accept → null (คงค่าเดิม) ยกเว้น `requireAll` (สร้างแถว) หรือส่ง terms_* มาด้วย → 400
 */
export const normalizePayeeTerms = (
  input: PayeeTermsInput,
  { requireAll }: { requireAll: boolean }
): NormalizedPayeeTerms | null => {
  if (input.accept_terms_version === undefined) {
    if (requireAll || input.terms_ip !== undefined || input.terms_user_agent !== undefined) {
      throw termsRequired()
    }
    return null
  }
  if (input.accept_terms_version !== AFFILIATE_TERMS_VERSION) {
    throw termsRequired()
  }
  if (input.terms_ip !== undefined && !(isText(input.terms_ip) && isIP(input.terms_ip) !== 0)) {
    throw invalid("terms_ip")
  }
  const userAgent = input.terms_user_agent
  if (userAgent !== undefined && !(isText(userAgent) && userAgent && codePoints(userAgent) <= TERMS_USER_AGENT_MAX)) {
    throw invalid("terms_user_agent")
  }
  return {
    terms_version: AFFILIATE_TERMS_VERSION,
    terms_ip: (input.terms_ip as string | undefined) ?? null,
    terms_user_agent: (userAgent as string | undefined) ?? null,
  }
}

/** field ของแถวที่ getPayeeMissing อ่าน (รับค่าจาก DB ซึ่งอาจถูกแก้ตรง จึงเป็น string กว้าง) */
export type PayeeProfileState = {
  account_type: string
  first_name: string | null
  last_name: string | null
  tax_id: string | null
  phone: string | null
  contact_email: string | null
  terms_version: string | null
  terms_accepted_at: Date | string | null
  address_line: string | null
  subdistrict: string | null
  district: string | null
  province: string | null
  postal_code: string | null
  bank_code: string | null
  bank_account_number: string | null
  bank_account_name: string | null
  id_card_file_id: string | null
  bank_book_file_id: string | null
  verification_status: string
}

/**
 * กฎ 7: รหัสที่ยังขาด เรียงตาม PAYEE_MISSING_CODES — ไม่มีแถว = ทุกรหัส; ที่อยู่ไม่ตรวจกับ dataset ซ้ำ (กฎ 4, 23)
 * `ready_for_withdrawal` = ผลว่าง
 */
export const getPayeeMissing = (
  profile: PayeeProfileState | null | undefined,
  currentTermsVersion: string = AFFILIATE_TERMS_VERSION
): PayeeMissingCode[] => {
  if (!profile) {
    return [...PAYEE_MISSING_CODES]
  }
  const missing = new Set<PayeeMissingCode>()
  // ADR-051 D3: ความครบที่ต่างตามประเภทอยู่ใน switch นี้ที่เดียว
  switch (profile.account_type) {
    case "individual":
      if (!profile.tax_id || !isThaiNationalId(profile.tax_id)) {
        missing.add("tax_id")
      }
      break
    default:
      missing.add("account_type")
  }
  if (!profile.first_name || !profile.last_name) {
    missing.add("name")
  }
  if (!profile.phone) {
    missing.add("phone")
  }
  if (!profile.contact_email) {
    missing.add("email")
  }
  if (profile.terms_version !== currentTermsVersion || !profile.terms_accepted_at) {
    missing.add("terms")
  }
  if (
    !profile.address_line ||
    !profile.subdistrict ||
    !profile.district ||
    !profile.province ||
    !profile.postal_code
  ) {
    missing.add("address")
  }
  if (!profile.id_card_file_id) {
    missing.add("id_card_document")
  }
  if (
    !isXenditPayoutReady({
      bank_code: profile.bank_code,
      account_number: profile.bank_account_number,
      account_name: profile.bank_account_name,
    })
  ) {
    missing.add("bank_account")
  }
  if (!profile.bank_book_file_id) {
    missing.add("bank_book_document")
  }
  if (profile.verification_status !== "verified") {
    missing.add("verification")
  }
  return PAYEE_MISSING_CODES.filter((code) => missing.has(code))
}
