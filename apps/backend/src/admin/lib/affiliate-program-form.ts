import { z } from "zod"
import { t } from "../i18n/t"
import type { Program, ProgramBody, ProgramStatus } from "./affiliate"
import { fieldErrorMap } from "./form-validation"

// AF-12a (spec 05 กฎ 37a): ค่าฟอร์มโปรแกรม ↔ body ของ POST /admin/affiliate/programs(/:id)
// pure — import แค่ type เพื่อให้ unit test ตรวจกับ validator ของ AF-5 ได้
// ADM-9 (spec 08 กฎ 5, 8): schema ตรวจรูปค่า (วันเวลาเป็น Date จาก DatePicker ตาม timezone ของเครื่องแอดมิน),
// กฎธุรกิจอยู่ใน toProgramBody — resolver ของฟอร์ม (program-form.tsx, ADM-44) map error เข้าแต่ละช่อง
export const programFormSchema = z.object({
  name: z.string(),
  starts_at: z.date().nullable(),
  ends_at: z.date().nullable(),
  commission_value: z.string(),
  attribution_window_days: z.string(),
  hold_days: z.string(),
  cap_per_order: z.string(),
  announce_text: z.string(),
  status: z.enum(["draft", "published", "ended"]),
  all: z.boolean(),
  collection_ids: z.array(z.string()),
  category_ids: z.array(z.string()),
  // AF-31 (spec 05 กฎ 55c): สินค้าที่เลือกใน picker — ค่าเริ่มต้น = scope.product_ids เดิม (ไม่ตัด id ที่สินค้าถูกลบ — กฎ 54c)
  product_ids: z.array(z.string()),
  // Q16: แก้ใน UI ไม่ได้ — เก็บค่าเดิมไว้ส่งกลับทั้งก้อน (update แทนที่ JSON scope ทั้งก้อน)
  variant_ids: z.array(z.string()),
})
export type ProgramForm = z.input<typeof programFormSchema>
export type ProgramFormField = keyof ProgramForm

// spec 10 กฎ 3 (AI18N-4): ข้อความประกอบจากชื่อช่อง — `{{label}}` ที่ label แปลเป็น key ของตัวเอง (en เท่าเดิมทุกตัวอักษร)
const dateError = (kind: "required" | "invalid", field: "starts_at" | "ends_at") => {
  const label =
    field === "starts_at" ? t("ecom-affiliate", "programForm.errors.start") : t("ecom-affiliate", "programForm.errors.end")
  return kind === "required"
    ? t("ecom-affiliate", "programForm.errors.required", { label })
    : t("ecom-affiliate", "programForm.errors.invalid", { label })
}

// z.date() กับ Invalid Date ให้ "Invalid input" — แทนด้วยข้อความของช่อง (ADM-3 fieldErrorMap; spec 10 กฎ 4d: function เรียกตอน parse)
export const PROGRAM_PARSE_OPTIONS = {
  error: fieldErrorMap({ starts_at: () => dateError("invalid", "starts_at"), ends_at: () => dateError("invalid", "ends_at") }),
}

export const emptyProgramForm = (): ProgramForm => ({
  name: "",
  starts_at: null,
  ends_at: null,
  commission_value: "",
  attribution_window_days: "7",
  hold_days: "14",
  cap_per_order: "",
  announce_text: "",
  status: "draft",
  all: true,
  collection_ids: [],
  category_ids: [],
  product_ids: [],
  variant_ids: [],
})

export const programToForm = (p: Program): ProgramForm => ({
  name: p.name,
  starts_at: new Date(p.starts_at),
  ends_at: new Date(p.ends_at),
  commission_value: String(p.commission_value),
  attribution_window_days: String(p.attribution_window_days),
  hold_days: String(p.hold_days),
  cap_per_order: p.cap_per_order == null ? "" : String(p.cap_per_order),
  announce_text: p.announce_text ?? "",
  status: p.status,
  all: !!p.scope?.all,
  collection_ids: p.scope?.collection_ids ?? [],
  category_ids: p.scope?.category_ids ?? [],
  product_ids: p.scope?.product_ids ?? [],
  variant_ids: p.scope?.variant_ids ?? [],
})

export type ProgramFieldError = { field: ProgramFormField; message: string }

// ADM-42 (spec 08 กฎ 46): ตรวจครบทุกช่องแล้วคืน error ทั้งหมด (ตามลำดับช่องในฟอร์ม) — ไม่หยุดที่ช่องแรก
// ให้ฟอร์ม setError ได้ทุกช่องในการกด Save ครั้งเดียว
const date = (errors: ProgramFieldError[], value: Date | null, field: "starts_at" | "ends_at"): Date | undefined => {
  if (!value) {
    errors.push({ field, message: dateError("required", field) })
    return undefined
  }
  if (Number.isNaN(value.getTime())) {
    errors.push({ field, message: dateError("invalid", field) })
    return undefined
  }
  return value
}

const number = (
  errors: ProgramFieldError[],
  form: ProgramForm,
  field: "commission_value" | "attribution_window_days" | "hold_days" | "cap_per_order",
  message: string,
  ok: (n: number) => boolean,
): number => {
  const n = Number(form[field])
  if (!form[field].trim() || !Number.isFinite(n) || !ok(n)) {
    errors.push({ field, message })
  }
  return n
}

// variant_ids เดิมส่งกลับเสมอ รวมกรณี all (all คลุมทุกสินค้าอยู่แล้ว และกลับมาใช้ได้เมื่อปิด all)
// AF-31 (กฎ 55c): product_ids ส่งเฉพาะเมื่อปิด all (เหมือน collection/category — ค่ายังอยู่ในฟอร์ม)
const toScope = (form: ProgramForm) => {
  const variants = form.variant_ids.length ? { variant_ids: form.variant_ids } : {}
  return form.all
    ? { all: true, ...variants }
    : {
        all: false,
        collection_ids: form.collection_ids,
        category_ids: form.category_ids,
        product_ids: form.product_ids,
        ...variants,
      }
}

export const toProgramBody = (form: ProgramForm): { body: ProgramBody } | { errors: ProgramFieldError[] } => {
  const errors: ProgramFieldError[] = []
  const name = form.name.trim()
  if (!name) {
    errors.push({ field: "name", message: t("ecom-affiliate", "programForm.errors.name") })
  }
  const starts_at = date(errors, form.starts_at, "starts_at")
  const ends_at = date(errors, form.ends_at, "ends_at")
  if (starts_at && ends_at && ends_at.getTime() <= starts_at.getTime()) {
    errors.push({ field: "ends_at", message: t("ecom-affiliate", "programForm.errors.endAfterStart") })
  }
  const commission_value = number(
    errors,
    form,
    "commission_value",
    t("ecom-affiliate", "programForm.errors.commission"),
    (n) => n > 0 && n <= 100,
  )
  const attribution_window_days = number(
    errors,
    form,
    "attribution_window_days",
    t("ecom-affiliate", "programForm.errors.attributionWindow"),
    (n) => Number.isInteger(n) && n >= 1,
  )
  const hold_days = number(
    errors,
    form,
    "hold_days",
    t("ecom-affiliate", "programForm.errors.holdDays"),
    (n) => Number.isInteger(n) && n >= 0,
  )
  const cap_per_order = form.cap_per_order.trim()
    ? number(errors, form, "cap_per_order", t("ecom-affiliate", "programForm.errors.capPerOrder"), (n) => n > 0)
    : null
  const scopeIds = [form.collection_ids, form.category_ids, form.product_ids, form.variant_ids]
  if (!form.all && scopeIds.every((ids) => !ids.length)) {
    errors.push({ field: "collection_ids", message: t("ecom-affiliate", "programForm.errors.scope") })
  }
  if (errors.length || !starts_at || !ends_at) {
    return { errors }
  }
  return {
    body: {
      name,
      starts_at,
      ends_at,
      commission_value,
      attribution_window_days,
      hold_days,
      cap_per_order,
      announce_text: form.announce_text.trim() || null,
      status: form.status,
      scope: toScope(form),
    },
  }
}

/**
 * ADM-9 (nit #163/#176): DatePicker ละเอียดระดับนาที — วันเวลาที่แอดมินไม่ได้แก้ต้องไม่ถูกส่ง (วินาทีเดิมไม่ถูกปัดทุก Save)
 * form ถือ Date จาก `programToForm` ไว้ตรงๆ จึงเทียบ timestamp กับค่าที่เก็บได้เลย
 */
export const omitUnchangedDates = (
  body: ProgramBody,
  stored: Pick<Program, "starts_at" | "ends_at">,
): Partial<ProgramBody> => {
  const { starts_at, ends_at, ...rest } = body
  return {
    ...rest,
    ...(starts_at.getTime() === Date.parse(stored.starts_at) ? {} : { starts_at }),
    ...(ends_at.getTime() === Date.parse(stored.ends_at) ? {} : { ends_at }),
  }
}

// กฎ 20: draft < published < ended เปลี่ยนได้เฉพาะไปข้างหน้าหรือคงเดิม; ตอนสร้างได้แค่ draft/published
const ORDER: ProgramStatus[] = ["draft", "published", "ended"]
export const allowedProgramStatuses = (current?: ProgramStatus): ProgramStatus[] =>
  current ? ORDER.slice(ORDER.indexOf(current)) : ["draft", "published"]

// กฎ 20: ลบ (soft-delete) ได้เฉพาะ draft
export const canDeleteProgram = (p: Pick<Program, "status">) => p.status === "draft"
