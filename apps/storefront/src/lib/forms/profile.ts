import * as z from "zod/mini"

import { valueMissingMessage } from "@lib/util/field-validation"
import { trimInvisible } from "@lib/util/trim-invisible"

// SFUI-26c (spec 09 กฎ 94, 96–97; ADR-043): schema ของฟอร์มหน้าโปรไฟล์ — ตัวเดียวกันใช้ทั้ง zodResolver ฝั่ง client และ safeParse ใน server action
// กฎ = attribute เดิมของช่อง: ช่องบังคับ (`required`) ตัดด้วย trimInvisible ก่อนตรวจ, ช่องไม่บังคับไม่มีกฎ

/** ช่องข้อความบังคับ: ว่างหลังตัด white space/zero-width → `กรุณากรอก<label>` (กฎ 97) */
const requiredText = (label: string) =>
  z.string({ error: valueMissingMessage(label) }).check(z.refine((v) => trimInvisible(v) !== "", valueMissingMessage(label)))

/** รหัสผ่าน: `required` ของ browser เท่านั้น (ช่องว่างเป็นอักขระของรหัสผ่านได้ — ไม่ตัด) */
const requiredPassword = (label: string) =>
  z.string({ error: valueMissingMessage(label) }).check(z.minLength(1, valueMissingMessage(label)))

export const profileNameSchema = z.object({
  first_name: requiredText("ชื่อ"),
  last_name: requiredText("นามสกุล"),
})

// ช่องไม่บังคับ — ไม่มีกฎ; ตัดช่องว่างหัวท้ายใน schema ให้ client/server ใช้ logic เดียวกัน (ค่าว่าง = ลบเบอร์ — CORE-23 กฎข้อ 49)
export const profilePhoneSchema = z.object({
  phone: z.pipe(
    z.optional(z.string()),
    z.transform((v: string | undefined) => (v ?? "").trim())
  ),
})

// profile-password ไม่มี server action (TODO ของ starter) — ตรวจฝั่ง client เท่านั้น (กฎ 94)
export const profilePasswordSchema = z.object({
  old_password: requiredPassword("รหัสผ่านเดิม"),
  new_password: requiredPassword("รหัสผ่านใหม่"),
  confirm_password: requiredPassword("ยืนยันรหัสผ่าน"),
})
