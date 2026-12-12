import * as z from "zod/mini"

import { tooShortMessage, typeMismatchMessage, valueMissingMessage } from "@lib/util/field-validation"
import { trimInvisible } from "@lib/util/trim-invisible"

// SFUI-26b (spec 09 กฎ 94, 96, 97; ADR-043): schema ของฟอร์ม login / สมัครสมาชิก — ใช้ทั้ง zodResolver ฝั่ง client และ safeParse ใน server action
// กฎ = attribute เดิมของช่อง (required, type="email" + title) ; label = ข้อความ label ใน UI (ไม่มี *) — component ใช้ค่าชุดนี้

export const AUTH_LABELS = {
  first_name: "ชื่อ",
  last_name: "นามสกุล",
  email: "อีเมล",
  phone: "เบอร์โทรศัพท์",
  password: "รหัสผ่าน",
} as const

/** title ของช่องอีเมลในฟอร์ม login (ฟอร์มสมัครไม่มี title — ใช้ข้อความค่าเริ่มต้นของ typeMismatch) */
export const LOGIN_EMAIL_TITLE = "กรุณากรอกอีเมลให้ถูกต้อง"

/** `required` ของ browser: ค่าว่าง/ไม่มี key */
const present = (label: string) =>
  z.string({ error: valueMissingMessage(label) }).check(z.minLength(1, valueMissingMessage(label)))

/** ช่องข้อความบังคับ: ตัดช่องว่าง/zero-width ด้วย trimInvisible ก่อนตรวจ (กฎ 96c) */
const requiredText = (label: string) =>
  z.string({ error: valueMissingMessage(label) }).check(z.refine((v) => trimInvisible(v) !== "", valueMissingMessage(label)))

/** SFUI-29 (กฎ 113): รหัสผ่านสมาชิกยาวอย่างน้อย 8 หน่วย (String.length ของค่าดิบ = `minlength` ของ browser) — สมัคร + เปลี่ยนรหัส */
export const PASSWORD_MIN_LENGTH = 8

/** ความยาวขั้นต่ำของค่าดิบ; ค่าที่กฎ "กรุณากรอก…" ของช่องนั้นจับแล้ว (`isMissing`) ไม่ตรวจซ้ำ — ไม่ซ้อนสองข้อความ (กฎ 113a) */
export const minPasswordLength = (label: string, isMissing: (v: string) => boolean) =>
  z.refine<string>(
    (v) => isMissing(v) || v.length >= PASSWORD_MIN_LENGTH,
    tooShortMessage(label, PASSWORD_MIN_LENGTH)
  )

/** type="email": browser ตัดช่องว่างหัว/ท้ายของค่า (value sanitization) แล้วตรวจรูปแบบ html5Email — schema ทำแบบเดียวกัน
 * (FormData ที่ไม่ผ่าน browser เช่น test/ไม่มี JS ก็ได้ผลเท่ากัน; action normalize อีเมลเองอีกชั้น)
 * ใช้ String#trim (ไม่ใช่ trimInvisible) — zero-width ไม่ถูกตัดจึงล้มรูปแบบเหมือน browser ไม่หลุดไป Medusa
 * LINE-6b: ใช้ร่วมกับขั้นอีเมลของ `line/complete` (`lib/forms/line.ts`) */
export const emailField = (title?: string) =>
  z.pipe(
    z.string({ error: valueMissingMessage(AUTH_LABELS.email) }).check(z.trim(), z.minLength(1, valueMissingMessage(AUTH_LABELS.email))),
    z.email({ pattern: z.regexes.html5Email, error: typeMismatchMessage(AUTH_LABELS.email, title) })
  )

export const loginSchema = z.object({
  email: emailField(LOGIN_EMAIL_TITLE),
  // ตรวจแค่ว่าง ไม่ตัดช่องว่าง — รหัสผ่านของบัญชีเดิมอาจมีช่องว่าง
  password: present(AUTH_LABELS.password),
})

export const signupSchema = z.object({
  first_name: requiredText(AUTH_LABELS.first_name),
  last_name: requiredText(AUTH_LABELS.last_name),
  email: emailField(),
  phone: z.optional(z.string()),
  password: requiredText(AUTH_LABELS.password).check(
    minPasswordLength(AUTH_LABELS.password, (v) => trimInvisible(v) === "")
  ),
})

export type LoginValues = z.input<typeof loginSchema>
export type SignupValues = z.input<typeof signupSchema>
