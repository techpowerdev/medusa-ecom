import { z } from "zod"
import { isWhtExportRangeAllowed } from "../../modules/affiliate/utils/wht-export-range"
import { t } from "../i18n/t"
import { defaultPayoutPeriod } from "./affiliate-payout"
import { fieldErrorMap } from "./form-validation"

// spec 12 กฎ 44 (XP-N21): ฟอร์มเลือกช่วง paid_at ของ Export WHT — [paid_from, paid_to) ตามเวลาเครื่องของแอดมิน (เครื่องตั้งเวลาไทย — spec 08 กฎ 5)

/** ค่าเริ่มต้น = เดือนก่อนหน้า (แบบฟอร์มสร้าง payout) */
export const defaultWhtExportRange = (now: Date) => {
  const { period_from, period_to } = defaultPayoutPeriod(now)
  return { paid_from: period_from, paid_to: period_to }
}

// spec 10 กฎ 4d (AI18N-4): ข้อความเป็น function — แปลตอน parse ตามภาษาปัจจุบัน
const invalidDate = () => t("ecom-affiliate", "whtExport.errors.invalidDate")

export const whtExportFormSchema = z.object({
  paid_from: z.date().nullable(),
  paid_to: z.date().nullable(),
})
export type WhtExportForm = z.input<typeof whtExportFormSchema>

export const WHT_EXPORT_PARSE_OPTIONS = {
  error: fieldErrorMap({ paid_from: invalidDate, paid_to: invalidDate }),
}

export type WhtExportQuery = { paid_from: string; paid_to: string }

/** ISO แบบ `Z` (validator รับเฉพาะ ISO มี offset — AF-N7 กฎ 60); ช่วงตรวจซ้ำที่ backend (≤ 366 วัน — กฎ 44) */
export const toWhtExportQuery = (
  form: WhtExportForm,
): { query: WhtExportQuery } | { error: string; field: keyof WhtExportForm } => {
  const { paid_from, paid_to } = form
  if (!paid_from) {
    return { error: t("ecom-affiliate", "whtExport.errors.fromRequired"), field: "paid_from" }
  }
  if (!paid_to) {
    return { error: t("ecom-affiliate", "whtExport.errors.toRequired"), field: "paid_to" }
  }
  if (paid_to.getTime() <= paid_from.getTime()) {
    return { error: t("ecom-affiliate", "whtExport.errors.toAfterFrom"), field: "paid_to" }
  }
  if (!isWhtExportRangeAllowed(paid_from, paid_to)) {
    return { error: t("ecom-affiliate", "whtExport.errors.tooLong"), field: "paid_to" }
  }
  return { query: { paid_from: paid_from.toISOString(), paid_to: paid_to.toISOString() } }
}

const FALLBACK_FILENAME = "affiliate-wht.csv"

/** ชื่อไฟล์จาก `Content-Disposition` ของ backend — อ่านไม่ได้ (เช่น ข้าม origin โดยไม่ expose header) ใช้ชื่อกลาง */
export const filenameFromDisposition = (header: string | null) =>
  header?.match(/filename="([^"]+)"/)?.[1] ?? FALLBACK_FILENAME
