import { z } from "zod"
import { t } from "../i18n/t"
import { normalizeAccountNumber } from "../../modules/affiliate/utils/account-number"
import {
  accountNameLength,
  isAccountNumberOfType,
  PAYOUT_ACCOUNT_NAME_MAX,
  PAYOUT_ACCOUNT_TYPES,
} from "../../modules/affiliate/utils/payout-info"
import { findXenditThBank } from "../../modules/xendit-payout/banks"
import type { Affiliate } from "./affiliate"

// AF-12b (spec 05 กฎ 37b): action สถานะเดียวต่อแถวตามสถานะ affiliate — suspend ต้องยืนยันด้วย usePrompt
// ADM-8b: อยู่ใน ActionMenu ของแถว (menuitem หาด้วย label — spec 08 กฎ 10)
// spec 10 กฎ 4d (AI18N-4): label แปลตอนเรียก affiliateAction (ห้ามเรียก t ตอนโหลด module)
export type AffiliateAction = {
  label: string
  status: Affiliate["status"]
  confirm: boolean
}

const ACTIONS: Record<Affiliate["status"], Omit<AffiliateAction, "label"> & { label: () => string }> = {
  pending: { label: () => t("ecom-affiliate", "affiliates.actions.approve"), status: "active", confirm: false },
  active: { label: () => t("ecom-affiliate", "affiliates.actions.suspend"), status: "suspended", confirm: true },
  suspended: { label: () => t("ecom-affiliate", "affiliates.actions.reactivate"), status: "active", confirm: false },
}

export const affiliateAction = (status: Affiliate["status"]): AffiliateAction => {
  const { label, ...rest } = ACTIONS[status]
  return { label: label(), ...rest }
}

// owner Q18: ช่องข้อความของข้อมูลรับเงิน (label = `payoutInfo.fields.<key>`)
// XP-8a (spec 12 กฎ 7, Q-XP-5 = ก): + account type และ bank code (Select) — ตัวเลือกจากค่าคงที่ของ backend ตัวเดียวกับ validator ของ API
export const PAYOUT_INFO_FIELDS = ["bank_name", "account_name", "account_number"] as const
export type PayoutAccountType = (typeof PAYOUT_ACCOUNT_TYPES)[number]
export type PayoutInfoFormValues = Record<(typeof PAYOUT_INFO_FIELDS)[number], string> & {
  account_type: PayoutAccountType
  /** "" = ยังไม่เลือก (ไม่พร้อมโอนผ่าน Xendit แต่ทาง manual ใช้ได้ — กฎ 7) */
  bank_code: string
}
/** body ที่ส่ง API: ส่ง account_type เสมอ และส่ง bank_code เฉพาะบัญชีธนาคารที่เลือกแล้ว — API แทนที่ payout_info ทั้งก้อน
 * (spec 12 กฎ 23, XP-N1) จึงไม่มีค่าเดิมค้าง */
export type PayoutInfo = Record<(typeof PAYOUT_INFO_FIELDS)[number], string> & {
  account_type: PayoutAccountType
  bank_code?: string
}

const isAccountType = (value: unknown): value is PayoutAccountType =>
  (PAYOUT_ACCOUNT_TYPES as readonly unknown[]).includes(value)

/** ค่าเริ่มต้นของฟอร์มจาก payout_info ที่เก็บไว้ (key อื่น/ค่าที่ไม่ใช่ string ถูกละ; ไม่มี type = บัญชีธนาคาร) */
export const payoutInfoForm = (stored: Record<string, unknown> | null | undefined): PayoutInfoFormValues => {
  const value = (key: string) => (typeof stored?.[key] === "string" ? (stored[key] as string) : "")
  return {
    account_type: isAccountType(stored?.account_type) ? stored.account_type : "BANK_ACCOUNT",
    bank_code: value("bank_code"),
    bank_name: value("bank_name"),
    account_name: value("account_name"),
    account_number: value("account_number"),
  }
}

const required = z
  .string()
  .trim()
  .min(1, { error: () => t("ecom-affiliate", "payoutInfo.errors.required") })

// key เป็น literal ต่อ type (spec 10 กฎ 4a — unit ตรวจว่ามี key จริง)
const accountNumberError = (type: PayoutAccountType) => {
  switch (type) {
    case "MOBILE_NO":
      return t("ecom-affiliate", "payoutInfo.errors.mobile")
    case "NATIONAL_ID":
      return t("ecom-affiliate", "payoutInfo.errors.nationalId")
    default:
      return t("ecom-affiliate", "payoutInfo.errors.accountNumber")
  }
}

/** validator ฝั่ง admin: trim ทุกช่อง และ 3 ช่องข้อความต้องไม่ว่าง; account_number ตัด `-`/ช่องว่างแล้วต้องตรงรูปแบบของ type
 * (บัญชีธนาคาร 10–12 หลัก — AF-15 กฎ 39a, PromptPay ตามกฎ 7 ของ spec 12) — ตรงกับ validator ของ API */
export const payoutInfoSchema = z
  .object({
    account_type: z.enum(PAYOUT_ACCOUNT_TYPES).default("BANK_ACCOUNT"),
    bank_code: z
      .string()
      .default("")
      .refine((code) => code === "" || !!findXenditThBank(code), {
        error: () => t("ecom-affiliate", "payoutInfo.errors.bankCode"),
      }),
    bank_name: required,
    // XP-N6 (กฎ 27b): ≤ 255 code point เท่า validator ของ API — เกินแล้วไม่มี request
    account_name: required.refine((value) => accountNameLength(value) <= PAYOUT_ACCOUNT_NAME_MAX, {
      error: () => t("ecom-affiliate", "payoutInfo.errors.accountNameLength"),
    }),
    account_number: required.transform(normalizeAccountNumber),
  })
  .superRefine((info, ctx) => {
    if (info.account_number && !isAccountNumberOfType(info.account_type, info.account_number)) {
      ctx.addIssue({
        code: "custom",
        path: ["account_number"],
        message: accountNumberError(info.account_type),
      })
    }
  })
  .transform(({ account_type, bank_code, ...text }): PayoutInfo =>
    account_type === "BANK_ACCOUNT" && bank_code ? { ...text, account_type, bank_code } : { ...text, account_type },
  )

/** XP-N6 (กฎ 27b): มีช่องข้อความบังคับว่าง (หลัง trim) — drawer toast `payoutInfo.fillAll` เฉพาะกรณีนี้ (ผิดรูปแบบอย่างเดียว = error ใต้ช่องพอ) */
export const hasEmptyPayoutField = (values: PayoutInfoFormValues) =>
  PAYOUT_INFO_FIELDS.some((key) => !values[key]?.trim())
