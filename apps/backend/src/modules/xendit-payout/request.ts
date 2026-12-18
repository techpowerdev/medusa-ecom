import type { BigNumberInput } from "@medusajs/framework/types"
import { MathBN, MedusaError } from "@medusajs/framework/utils"
import { findXenditThBank } from "./banks"

// spec 12 กฎ 11 (ADR-050 D6): การแปลง payout → body ของ `POST /v3/payouts` อยู่ฟังก์ชันนี้ที่เดียว
// field บังคับตาม OpenAPI ของ docs (CreatePayoutRequest, Recipient, RecipientAccountDetails — 2026-12-19);
// routing ของไทย, รูปแบบเบอร์ PromptPay, address, purpose_code ยังยืนยันไม่ได้ → ตรวจกับ test mode จริงใน XP-11 แล้วแก้ที่นี่ + banks.ts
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
    surname?: string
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

const PROMPTPAY_ROUTING_VALUE = "TH_PROMPTPAY"

// ข้อความ error ไม่มีค่าใดของปลายทาง (กฎ 17)
const invalid = (message: string) => new MedusaError(MedusaError.Types.INVALID_DATA, `Cannot build Xendit payout request: ${message}`)

/** บาท → สตางค์ด้วย MathBN; ต้องเป็นจำนวนเต็มบวก (กฎ 11) ไม่งั้น throw ก่อนเรียก Xendit */
const toMinorUnits = (amount: BigNumberInput): number => {
  const minor = MathBN.mult(amount, 100)
  if (!minor.isInteger() || !MathBN.gt(minor, 0) || !minor.isFinite()) {
    throw invalid("net_amount must be a positive amount in whole satang")
  }
  return minor.toNumber()
}

const routingOf = (destination: XenditPayoutDestination) => {
  switch (destination.account_type) {
    case "BANK_ACCOUNT": {
      const bank = findXenditThBank(destination.bank_code)
      if (!bank) {
        throw invalid("bank_code is not a supported Thai bank")
      }
      return { routing_type_1: "SWIFT" as const, routing_value_1: bank.swift }
    }
    case "MOBILE_NO":
    case "NATIONAL_ID":
      return { routing_type_1: destination.account_type, routing_value_1: PROMPTPAY_ROUTING_VALUE }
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
  const [givenName, ...rest] = accountName.split(/\s+/)
  return {
    reference_id: payout.id,
    recipient: {
      type: "INDIVIDUAL",
      given_name: givenName,
      ...(rest.length ? { surname: rest.join(" ") } : {}),
      relationship: "BUSINESS_PARTNER",
      address: { country: "TH" },
      account_details: {
        currency: "THB",
        account_country: "TH",
        account_holder_name: accountName,
        account_number: payout.destination.account_number,
        ...routing,
      },
    },
    // ระบุ destination_amount (ไม่ใช่ source_amount) — กฎ 13b เทียบ `destination_amount` จาก GET
    payout_details: { source_currency: "THB", destination_currency: "THB", destination_amount },
    source_of_fund: "BUSINESS_REVENUE",
    purpose_code: "OTHER",
  }
}
