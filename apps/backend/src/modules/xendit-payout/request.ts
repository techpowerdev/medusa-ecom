import type { BigNumberInput } from "@medusajs/framework/types"
import { MathBN } from "@medusajs/framework/utils"
import { hasFullAreaPrefix, isBangkokName } from "../../lib/thai-address-prefix"
import { findXenditThBank } from "./banks"
import { XenditPayoutError } from "./errors"

// spec 12 กฎ 11 (ADR-050 D6): การแปลง payout → body ของ `POST /v3/payouts` อยู่ฟังก์ชันนี้ที่เดียว
// field บังคับตาม OpenAPI ของ docs (CreatePayoutRequest, Recipient, RecipientAccountDetails — 2026-12-19);
// ยืนยันกับ test mode จริงแล้ว (XP-11 probe 2026-12-20, api-version 2025-09-01 — กฎ 39, XP-N16): ธนาคาร `SWIFT` + รหัส SWIFT ใช้ได้
// กฎ 41 (XP-N17): ปลายทางถอนเหลือบัญชีธนาคารอย่างเดียว — PromptPay ถูกตัด; snapshot เดิมที่เป็นชนิดอื่น → invalid_request (ถาวร)
// spec 13 กฎ 10 (KYC-5a): ชื่อ/ที่อยู่ผู้รับมาจาก snapshot `recipient` (profile ของ affiliate — กฎ 9) ภาษาไทยทั้งหมด (probe 2026-12-20 รับแล้ว);
// Xendit บังคับ `recipient.address.city` + `street_line_1` — ไม่มี → invalid_request ก่อนยิง (ห้ามเติมที่อยู่ปลอม); ไม่ส่ง `details` (ADR-051 D4)
export type XenditAccountType = "BANK_ACCOUNT"

/**
 * snapshot ผู้รับใน `destination.recipient` (spec 13 กฎ 9) — ค่าจาก profile ตามที่เก็บ: street_line_2 = ตำบล/แขวง, city = อำเภอ/เขต (ยังไม่มีคำนำหน้า —
 * `toXenditPayoutRequest` เติมตามกฎ 10 ที่เดียว)
 */
export type XenditPayoutRecipient = {
  type: "INDIVIDUAL"
  given_name: string
  surname: string
  address: {
    street_line_1: string
    street_line_2?: string | null
    city: string
    province_state: string
    postal_code: string
    country: "TH"
  }
}

/** snapshot ปลายทางของ payout (`affiliate_payout.destination` — กฎ 8; ตั้งแต่ KYC-5a มี `recipient` — spec 13 กฎ 9) */
export type XenditPayoutDestination = {
  account_type: XenditAccountType
  bank_code?: string | null
  account_number: string
  account_name: string
  /** ไม่มี = snapshot ก่อน KYC-5a → invalid_request (spec 13 กฎ 10) */
  recipient?: XenditPayoutRecipient
}

export type XenditPayoutSource = {
  /** affiliate_payout.id = reference_id = idempotency-key */
  id: string
  net_amount: BigNumberInput
  currency_code: string
  destination: XenditPayoutDestination
}

export type XenditCreatePayoutRequest = {
  reference_id: string
  recipient: {
    type: "INDIVIDUAL"
    given_name: string
    surname: string
    relationship: string
    address: {
      street_line_1: string
      street_line_2?: string
      city: string
      province_state: string
      postal_code: string
      country: "TH"
    }
    account_details: {
      currency: "THB"
      account_country: "TH"
      account_holder_name: string
      account_number: string
      routing_type_1: "SWIFT"
      routing_value_1: string
    }
  }
  payout_details: { source_currency: "THB"; destination_currency: "THB"; destination_amount: number }
  source_of_fund: string
  purpose_code: string
}

// แปลงไม่ได้ = ถาวร (ยังไม่ได้ยิง — workflow compensate คืน `requested` ได้); ข้อความไม่มีค่าใดของปลายทาง (กฎ 17)
const invalid = (note: string) => new XenditPayoutError("create", { kind: "rejected", reason: "invalid_request", note })

// maxLength ของ OpenAPI v3 (นับเป็น code point แบบ JSON schema)
const NAME_PART_MAX = 50
const HOLDER_NAME_MAX = 255
const codePoints = (value: string) => Array.from(value).length
// Intl.Segmenter มีใน Node 22 แต่ lib ของ tsconfig (ES2021) ยังไม่มี type — ประกาศเฉพาะส่วนที่ใช้
type GraphemeSegmenter = { segment(input: string): Iterable<{ segment: string }> }
const { Segmenter } = Intl as unknown as {
  Segmenter: new (locale: string, options: { granularity: "grapheme" }) => GraphemeSegmenter
}
const graphemes = new Segmenter("th", { granularity: "grapheme" })

/** ตัดให้ ≤ max code point ที่ขอบ grapheme — สระ/วรรณยุกต์ไทยไม่หลุดจากพยัญชนะ */
const truncate = (value: string, max: number) => {
  let out = ""
  for (const { segment } of graphemes.segment(value)) {
    if (codePoints(out) + codePoints(segment) > max) break
    out += segment
  }
  return out.trimEnd()
}

/** บาท → สตางค์ด้วย MathBN; ต้องเป็นจำนวนเต็มบวก (กฎ 11) ไม่งั้น throw ก่อนเรียก Xendit */
const toMinorUnits = (amount: BigNumberInput): number => {
  const minor = MathBN.mult(amount, 100)
  if (!minor.isInteger() || !MathBN.gt(minor, 0) || !minor.isFinite()) {
    throw invalid("net_amount must be a positive amount in whole satang")
  }
  return minor.toNumber()
}

/**
 * account_number + routing ของปลายทาง — บัญชีธนาคารเท่านั้น (กฎ 41b); ชนิดอื่น (snapshot PromptPay เดิม — กฎ 41g) → invalid_request
 * export ให้ validateApprovableWithdrawal ตรวจ bank_code ของ snapshot ใต้ lock ก่อน mark processing (review #917)
 */
export const routingOf = (destination: XenditPayoutDestination) => {
  if (destination.account_type !== "BANK_ACCOUNT") {
    throw invalid("unsupported account_type")
  }
  const bank = findXenditThBank(destination.bank_code)
  if (!bank) {
    throw invalid("bank_code is not a supported Thai bank")
  }
  return { account_number: destination.account_number, routing_type_1: "SWIFT" as const, routing_value_1: bank.swift }
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "")

/**
 * spec 13 กฎ 10: recipient ของ Xendit จาก snapshot — คำนำหน้า "แขวง"/"เขต" เมื่อจังหวัด = กรุงเทพมหานคร ไม่งั้น "ตำบล"/"อำเภอ" (ต่อกันไม่มีช่องว่าง)
 * ไม่มี recipient / ชนิดอื่น / city หรือ street_line_1 ว่าง → invalid_request (ข้อความไม่มีค่าของผู้รับ — กฎ 17)
 * export ให้ validateApprovableWithdrawal ตรวจ snapshot ใต้ lock ก่อน mark processing ด้วยกฎเดียวกัน (review #915 — บทเรียน #813)
 *
 * **invariant**: การเติมคำนำหน้า/trim/ตัดชื่อที่นี่เป็นส่วนของ body ที่ส่งด้วย idempotency-key = payout.id — ห้ามเปลี่ยนผลของ snapshot เดิม
 * payout ที่ค้าง `processing` (ส่งซ้ำ/resend — spec 12 กฎ 11, 16b) จะได้ body ต่างจากครั้งแรก → Xendit ตอบ 409 (idempotency key ซ้ำแต่ body ต่าง —
 * กฎ 24a หยุดส่งซ้ำ + alert) ถ้าจำเป็นต้องเปลี่ยน ให้ทำผ่าน ADR พร้อมแผนจัดการ payout ที่ค้างก่อน
 * ข้อยกเว้นที่ตั้งใจ (KYC-N1, spec 13 กฎ 27b): ที่อยู่ manual ที่ขึ้นต้นด้วยคำนำหน้าเต็มแล้ว (เช่น "เขตบางรัก") หรือจังหวัดชื่อย่อ (กทม./กรุงเทพฯ)
 * ได้ผลต่างจากก่อน KYC-N1 (ไม่ซ้อนคำนำหน้า) — ยังไม่มีข้อมูลจริงตอนเปลี่ยน; ที่อยู่จาก dataset ได้ผลเดิมทุกตัวอักษร (test invariant ทุกแถว
 * ใน client.unit.spec ครอบ)
 */
export const recipientOf = (destination: XenditPayoutDestination) => {
  const recipient = destination.recipient as Partial<XenditPayoutRecipient> | undefined
  if (!recipient || recipient.type !== "INDIVIDUAL") {
    throw invalid("recipient is required")
  }
  const address = (recipient.address ?? {}) as Partial<XenditPayoutRecipient["address"]>
  const street = text(address.street_line_1)
  const district = text(address.city)
  if (!street || !district) {
    throw invalid("recipient address city and street_line_1 are required")
  }
  // given_name/surname บังคับเมื่อ INDIVIDUAL และ ≤ 50 (profile จำกัดตอนบันทึกแล้ว — ตัดเผื่อแถวที่แก้ DB ตรง)
  const givenName = truncate(text(recipient.given_name), NAME_PART_MAX)
  const surname = truncate(text(recipient.surname), NAME_PART_MAX)
  if (!givenName || !surname) {
    throw invalid("recipient given_name and surname are required")
  }
  const province = text(address.province_state)
  // spec 13 กฎ 27b (KYC-N1): กรุงเทพฯ ตัดสินด้วยชุดชื่อเดียวกับตอนบันทึก; ค่าที่มีคำนำหน้าเต็มแล้ว (ข้อมูลก่อน KYC-N1) ไม่เติมซ้อน
  // — ที่อยู่จาก dataset ไม่มีชื่อใดขึ้นต้นด้วยคำนำหน้าเต็ม/จังหวัดชื่อย่อ จึงได้ body เดิมทุกตัวอักษร (พิสูจน์ใน client.unit.spec ทุกแถว)
  const bangkok = isBangkokName(province)
  const withPrefix = (level: "subdistrict" | "district", value: string) =>
    hasFullAreaPrefix(level, value)
      ? value
      : `${level === "subdistrict" ? (bangkok ? "แขวง" : "ตำบล") : bangkok ? "เขต" : "อำเภอ"}${value}`
  const subdistrict = text(address.street_line_2)
  return {
    type: "INDIVIDUAL" as const,
    given_name: givenName,
    surname,
    address: {
      street_line_1: street,
      ...(subdistrict ? { street_line_2: withPrefix("subdistrict", subdistrict) } : {}),
      city: withPrefix("district", district),
      province_state: province,
      postal_code: text(address.postal_code),
      country: "TH" as const,
    },
  }
}

export function toXenditPayoutRequest(payout: XenditPayoutSource): XenditCreatePayoutRequest {
  if (payout.currency_code?.toLowerCase() !== "thb") {
    throw invalid("currency must be thb")
  }
  const destination_amount = toMinorUnits(payout.net_amount)
  const routing = routingOf(payout.destination)
  const accountName = payout.destination.account_name?.trim() ?? ""
  if (!accountName || !payout.destination.account_number) {
    throw invalid("account_name and account_number are required")
  }
  // account_holder_name = ชื่อเต็มตามที่บันทึก (ห้ามตัด/แก้ — ธนาคารใช้ตรวจชื่อ กัน ACCOUNT_NAME_MISMATCH) ยาวเกิน schema = ถาวร
  if (codePoints(accountName) > HOLDER_NAME_MAX) {
    throw invalid("account_name exceeds 255 characters")
  }
  const { type, given_name, surname, address } = recipientOf(payout.destination)
  return {
    reference_id: payout.id,
    recipient: {
      type,
      given_name,
      surname,
      relationship: "BUSINESS_PARTNER",
      address,
      account_details: {
        currency: "THB",
        account_country: "TH",
        account_holder_name: accountName,
        ...routing,
      },
    },
    // ระบุ destination_amount (ไม่ใช่ source_amount) — กฎ 13b เทียบ `destination_amount` จาก GET
    payout_details: { source_currency: "THB", destination_currency: "THB", destination_amount },
    source_of_fund: "BUSINESS_REVENUE",
    purpose_code: "OTHER",
  }
}
