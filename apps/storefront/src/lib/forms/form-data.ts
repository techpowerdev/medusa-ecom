import type { FieldErrors, FieldValues } from "react-hook-form"
import type * as z from "zod/mini"

// SFUI-26a (spec 09 กฎ 96–98; ADR-043 D3): ตัวแปลงที่ schema ของฟอร์มใช้ทั้งฝั่ง client และ server action (ไฟล์นี้ไม่ใช่ "use server")

/** key = `name` ของ control ใน FormData (เช่น `shipping_address.first_name`), ค่า = ข้อความแรกของช่องนั้น */
export type FieldErrorMap = Record<string, string>

type Nested = { [key: string]: unknown }

/** ตั้งค่าตาม key แบบจุด (`a.b` → `{ a: { b } }`) */
function setPath(target: Nested, key: string, value: unknown) {
  const path = key.split(".")
  const last = path.pop()!
  let node = target
  for (const part of path) node = (node[part] ??= {}) as Nested
  node[last] = value
}

/** FormData → object ของ schema: key ที่มี `.` เป็น object ซ้อน, key อื่น (เช่น `quantity:<item_id>`) ตรงตัว */
export function formDataToObject(formData: FormData): Record<string, unknown> {
  const result: Nested = {}
  for (const [key, value] of formData.entries()) {
    setPath(result, key, value)
  }
  return result
}

/** error ของ zod → fieldErrors (key แบบจุดตาม path, ข้อความแรกต่อช่องตามลำดับ issue) */
export function toFieldErrors(error: z.core.$ZodError): FieldErrorMap {
  const result: FieldErrorMap = {}
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".")
    result[key] ??= issue.message
  }
  return result
}

/** fieldErrors → errors ของ react-hook-form (object ซ้อนตาม `.`, type "server") สำหรับ `useForm({ errors })` */
export function toRhfErrors<T extends FieldValues = FieldValues>(fieldErrors: FieldErrorMap): FieldErrors<T> {
  const result: Nested = {}
  for (const [key, message] of Object.entries(fieldErrors)) {
    setPath(result, key, { type: "server", message })
  }
  return result as FieldErrors<T>
}
