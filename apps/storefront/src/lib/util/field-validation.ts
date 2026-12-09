// SFUI-11b (spec 09 กฎ 32b; ADR-032 D4): แปลผล validation native (required / type="email" / pattern) ของช่องเป็นข้อความไทย
// ไม่เพิ่ม/ลดกฎ — อ่านเฉพาะ ValidityState ที่ browser คำนวณ; `label` = ข้อความ label ของช่อง (ไม่มี *)

export type FieldValidity = Pick<ValidityState, "valid" | "valueMissing" | "typeMismatch" | "patternMismatch">

export type FieldErrorOptions = {
  label: string
  title?: string
  control?: "input" | "select"
}

// SFUI-26a (spec 09 กฎ 97; ADR-043 D3): ข้อความต่อกิ่ง — schema zod ของฟอร์ม (client + server action) ใช้ชุดเดียวกับ fieldErrorMessage
export const valueMissingMessage = (label: string, control: "input" | "select" = "input") =>
  control === "select" ? `กรุณาเลือก${label}` : `กรุณากรอก${label}`
export const typeMismatchMessage = (label: string, title?: string) => title || `กรุณากรอก${label}ให้ถูกต้อง`
// SFUI-29 (spec 09 กฎ 113): ความยาวขั้นต่ำ (`minlength`) — ใช้เฉพาะ schema ที่ตรวจความยาว (ค่าว่างใช้ valueMissingMessage)
export const tooShortMessage = (label: string, min: number) => `${label}ต้องมีอย่างน้อย ${min} ตัวอักษร`
export const patternMismatchMessage = (label: string, title?: string) => title || `รูปแบบ${label}ไม่ถูกต้อง`

export function fieldErrorMessage(
  validity: FieldValidity,
  { label, title, control = "input" }: FieldErrorOptions
): string | null {
  if (validity.valid) return null
  if (validity.valueMissing) return valueMissingMessage(label, control)
  if (validity.typeMismatch) return typeMismatchMessage(label, title)
  if (validity.patternMismatch) return patternMismatchMessage(label, title)
  return `${label}ไม่ถูกต้อง`
}
