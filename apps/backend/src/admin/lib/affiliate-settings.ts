import { z } from "zod"
import { t } from "../i18n/t"

// XP-8a (spec 12 กฎ 22): ตรวจค่าธรรมเนียมถอนก่อนส่ง — string ทศนิยม ≤ 2 ตำแหน่ง ใน [0, 500) แบบเดียวกับ validator ของ API (XP-3b)
// ไม่ import `utils/withdrawal-fee.ts` ของ backend เพราะใช้ MathBN จาก @medusajs/framework (ไม่เข้า admin bundle);
// เทียบช่วงจากส่วนจำนวนเต็มของ string (ไม่แปลงเป็น float) — `< 500` เท่ากับส่วนจำนวนเต็ม `< 500`
// XP-N6 (spec 12 กฎ 27a): รูปแบบรับเครื่องหมายลบ (CurrencyInput พิมพ์ "-" ได้) เพื่อให้ค่าติดลบได้ข้อความช่วง ไม่ใช่ข้อความรูปแบบ
const FEE_PATTERN = /^-?\d+(\.\d{1,2})?$/
// D2 (qa #870): ว่าง = ต้องกรอก, ไม่ใช่ตัวเลข (เช่น "-", "1.") = รูปแบบตัวเลข, ทศนิยมเกิน 2 ตำแหน่ง = ข้อความทศนิยม
const NUMBER_PATTERN = /^-?\d+(\.\d+)?$/
const WITHDRAWAL_FEE_MAX = 500

export const withdrawalFeeSchema = z.object({
  withdrawal_fee: z
    .string()
    .trim()
    .min(1, { error: () => t("ecom-affiliate", "withdrawalFee.errors.required"), abort: true })
    .refine((value) => NUMBER_PATTERN.test(value), {
      error: () => t("ecom-affiliate", "withdrawalFee.errors.number"),
      abort: true,
    })
    .refine((value) => FEE_PATTERN.test(value), {
      error: () => t("ecom-affiliate", "withdrawalFee.errors.format"),
      abort: true,
    })
    .refine((value) => !value.startsWith("-") && Number(value.split(".")[0]) < WITHDRAWAL_FEE_MAX, {
      error: () => t("ecom-affiliate", "withdrawalFee.errors.range"),
    }),
})
export type WithdrawalFeeForm = z.input<typeof withdrawalFeeSchema>
