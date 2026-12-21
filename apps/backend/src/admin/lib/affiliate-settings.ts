import { z } from "zod"
import { t } from "../i18n/t"
import type { AffiliateSettings } from "./affiliate"

// XP-8a (spec 12 กฎ 22): ตรวจค่าธรรมเนียมถอนก่อนส่ง — string ทศนิยม ≤ 2 ตำแหน่ง ใน [0, 500) แบบเดียวกับ validator ของ API (XP-3b)
// XP-N20 (กฎ 43a): อัตราหักภาษี ณ ที่จ่าย string ทศนิยม ≤ 2 ตำแหน่ง ใน [0, 35] แบบเดียวกับ validator ของ API (XP-N19)
// ไม่ import `utils/{withdrawal-fee,withholding}.ts` ของ backend เพราะใช้ MathBN จาก @medusajs/framework (ไม่เข้า admin bundle);
// เทียบช่วงจากส่วนจำนวนเต็มของ string (ไม่แปลงเป็น float)
// XP-N6 (spec 12 กฎ 27a): รูปแบบรับเครื่องหมายลบ (CurrencyInput พิมพ์ "-" ได้) เพื่อให้ค่าติดลบได้ข้อความช่วง ไม่ใช่ข้อความรูปแบบ
const DECIMAL_2 = /^-?\d+(\.\d{1,2})?$/
// D2 (qa #870): ว่าง = ต้องกรอก, ไม่ใช่ตัวเลข (เช่น "-", "1.") = รูปแบบตัวเลข, ทศนิยมเกิน 2 ตำแหน่ง = ข้อความทศนิยม
const NUMBER_PATTERN = /^-?\d+(\.\d+)?$/
const WITHDRAWAL_FEE_MAX = 500
const WHT_RATE_MAX = 35

type SettingKey = keyof AffiliateSettings

const integerPart = (value: string) => Number(value.split(".")[0])
const isZeroFraction = (value: string) => /^0*$/.test(value.split(".")[1] ?? "")

/** ข้อความของแต่ละช่อง (แปลตอนเรียก — key เป็น literal ตาม spec 10 กฎ 4a) + ช่วงที่รับ (ค่าผ่านรูปแบบ DECIMAL_2 แล้ว) */
const FIELDS: Record<
  SettingKey,
  { errors: Record<"required" | "number" | "format" | "range", () => string>; inRange: (value: string) => boolean }
> = {
  withdrawal_fee: {
    errors: {
      required: () => t("ecom-affiliate", "withdrawalFee.errors.required"),
      number: () => t("ecom-affiliate", "withdrawalFee.errors.number"),
      format: () => t("ecom-affiliate", "withdrawalFee.errors.format"),
      range: () => t("ecom-affiliate", "withdrawalFee.errors.range"),
    },
    inRange: (value) => !value.startsWith("-") && integerPart(value) < WITHDRAWAL_FEE_MAX,
  },
  withdrawal_wht_rate: {
    errors: {
      required: () => t("ecom-affiliate", "withdrawalFee.errors.whtRequired"),
      number: () => t("ecom-affiliate", "withdrawalFee.errors.whtNumber"),
      format: () => t("ecom-affiliate", "withdrawalFee.errors.whtFormat"),
      range: () => t("ecom-affiliate", "withdrawalFee.errors.whtRange"),
    },
    inRange: (value) =>
      !value.startsWith("-") &&
      (integerPart(value) < WHT_RATE_MAX || (integerPart(value) === WHT_RATE_MAX && isZeroFraction(value))),
  },
}
const KEYS = Object.keys(FIELDS) as SettingKey[]

const formatError = (key: SettingKey, value: string) => {
  const { errors, inRange } = FIELDS[key]
  const error = !NUMBER_PATTERN.test(value)
    ? errors.number
    : !DECIMAL_2.test(value)
      ? errors.format
      : !inRange(value)
        ? errors.range
        : undefined
  return error?.()
}

/**
 * กฎ 43a: สองช่องไม่บังคับ (API แก้เฉพาะ key ที่ส่ง) — ช่องที่ยังไม่ตั้งเว้นว่างได้; ช่องที่ตั้งแล้วล้างไม่ได้ (API ไม่รับ null)
 * และต้องกรอกอย่างน้อยหนึ่งช่อง; ข้อความแปลตอน parse ตามภาษาปัจจุบัน (spec 10 กฎ 4d)
 */
export const withdrawalSettingsSchema = (current: AffiliateSettings) =>
  z
    .object({
      withdrawal_fee: z.string().trim(),
      withdrawal_wht_rate: z.string().trim(),
    })
    .superRefine((values, ctx) => {
      const bothEmpty = KEYS.every((key) => !values[key])
      for (const key of KEYS) {
        const value = values[key]
        const message = value
          ? formatError(key, value)
          : bothEmpty || current[key] !== null
            ? FIELDS[key].errors.required()
            : undefined
        if (message) {
          ctx.addIssue({ code: "custom", path: [key], message })
        }
      }
    })
export type WithdrawalSettingsForm = z.input<ReturnType<typeof withdrawalSettingsSchema>>

/** body ของ POST /admin/affiliate/settings — เฉพาะช่องที่กรอกและต่างจากค่าปัจจุบัน; null = ไม่มีอะไรเปลี่ยน (ไม่ส่ง request) */
export const settingsBody = (values: WithdrawalSettingsForm, current: AffiliateSettings): Partial<Record<SettingKey, string>> | null => {
  const body = Object.fromEntries(KEYS.filter((key) => values[key] && values[key] !== current[key]).map((key) => [key, values[key]]))
  return Object.keys(body).length ? body : null
}
