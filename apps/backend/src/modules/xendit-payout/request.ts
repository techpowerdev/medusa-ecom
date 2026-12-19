import type { BigNumberInput } from "@medusajs/framework/types"
import { MathBN } from "@medusajs/framework/utils"
import { findXenditThBank } from "./banks"
import { XenditPayoutError } from "./errors"

// spec 12 กฎ 11 (ADR-050 D6): การแปลง payout → body ของ `POST /v3/payouts` อยู่ฟังก์ชันนี้ที่เดียว
// field บังคับตาม OpenAPI ของ docs (CreatePayoutRequest, Recipient, RecipientAccountDetails — 2026-12-19);
// ยืนยันกับ test mode จริงแล้ว (XP-11 probe 2026-12-20, api-version 2025-09-01 — กฎ 39, XP-N16): ธนาคาร `SWIFT` + รหัส SWIFT ใช้ได้;
// PromptPay (`MOBILE_NO`/`NATIONAL_ID`) routing_value_1 = เลขปลายทางตัวเลขล้วน และต้องเท่ากับ account_number (ค่าคงที่ "TH_PROMPTPAY" → 400
// "MOBILE_NO routing value must contain only digits"; ค่าต่างกัน → 400 "…account_number must match …routing_value_1 for proxy routing types…")
// ยังไม่ยืนยัน/ยังไม่ทำ: `recipient.address` ต้องมี city + street_line_1 (รอ spec 13 KYC — ห้ามเติมที่อยู่ปลอม), purpose_code → XP-11
// XP-11 ต้องยืนยันเรื่องชื่อด้วย: ชื่อคำเดียวส่ง surname = given_name ได้ไหม, ชื่ออักษรไทยควรอยู่ที่ given_name/surname หรือ
// given_name_non_roman/surname_non_roman, และคำนำหน้า (นาย/นางสาว) ในชื่อบัญชี (ตอนนี้ถูกนับเป็นคำแรก = given_name)
export type XenditAccountType = "BANK_ACCOUNT" | "MOBILE_NO" | "NATIONAL_ID"

/** snapshot ปลายทางของ payout (`affiliate_payout.destination` — กฎ 8) */
export type XenditPayoutDestination = {
  account_type: XenditAccountType
  bank_code?: string | null
  account_number: string
  account_name: string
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
    address: { country: "TH" }
    account_details: {
      currency: "THB"
      account_country: "TH"
      account_holder_name: string
      account_number: string
      routing_type_1: "SWIFT" | "MOBILE_NO" | "NATIONAL_ID"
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

/** account_number + routing ของปลายทาง — PromptPay ใช้เลขที่ตัด `-`/ช่องว่างแล้ว (แบบ `normalizeAccountNumber`) ทั้งสอง field (กฎ 39) */
const routingOf = (destination: XenditPayoutDestination) => {
  switch (destination.account_type) {
    case "BANK_ACCOUNT": {
      const bank = findXenditThBank(destination.bank_code)
      if (!bank) {
        throw invalid("bank_code is not a supported Thai bank")
      }
      return { account_number: destination.account_number, routing_type_1: "SWIFT" as const, routing_value_1: bank.swift }
    }
    case "MOBILE_NO":
    case "NATIONAL_ID": {
      const digits = destination.account_number?.replace(/[-\s]/g, "") ?? ""
      if (!/^\d+$/.test(digits)) {
        throw invalid("PromptPay account_number must contain only digits")
      }
      return { account_number: digits, routing_type_1: destination.account_type, routing_value_1: digits }
    }
    default:
      throw invalid("unsupported account_type")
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
  // given_name/surname บังคับเมื่อ INDIVIDUAL และ ≤ 50 — ข้อมูลประกอบตัวตน ไม่ใช่ค่าที่ใช้จับคู่บัญชี จึงตัดได้
  const [first, ...rest] = accountName.split(/\s+/)
  const givenName = truncate(first, NAME_PART_MAX)
  const surname = rest.length ? truncate(rest.join(" "), NAME_PART_MAX) : givenName
  return {
    reference_id: payout.id,
    recipient: {
      type: "INDIVIDUAL",
      given_name: givenName,
      surname,
      relationship: "BUSINESS_PARTNER",
      address: { country: "TH" },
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
