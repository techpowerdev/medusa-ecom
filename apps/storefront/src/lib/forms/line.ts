import * as z from "zod/mini"

import { patternMismatchMessage, valueMissingMessage } from "@lib/util/field-validation"

import { emailField } from "./auth"

// LINE-6b (spec 11 กฎ 7, 16; ADR-043): schema ของฟอร์ม `account/line/complete` — ใช้ทั้ง zodResolver (client) และ `safeParse` ใน server action
// ขั้นอีเมล = กฎเดียวกับช่องอีเมลของฟอร์มสมัคร; ขั้นรหัส = OTP ตัวเลข 6 หลัก (ตัดช่องว่างก่อนตรวจ — วางรหัสแบบ "123 456" ได้)

export const LINE_COMPLETE_LABELS = { email: "อีเมล", code: "รหัสยืนยัน" } as const

export const LINE_CODE_LENGTH = 6
/** attribute `pattern` ของช่องรหัส (กฎ 16) */
export const LINE_CODE_PATTERN = "[0-9]{6}"
export const LINE_CODE_TITLE = "กรุณากรอกรหัสยืนยันเป็นตัวเลข 6 หลัก"

const CODE_REGEX = new RegExp(`^(?:${LINE_CODE_PATTERN})$`)

export const lineEmailSchema = z.object({ email: emailField() })

export const lineCodeSchema = z.object({
  code: z.pipe(
    z
      .string({ error: valueMissingMessage(LINE_COMPLETE_LABELS.code) })
      .check(z.overwrite((v) => v.replace(/\s/g, "")), z.minLength(1, valueMissingMessage(LINE_COMPLETE_LABELS.code))),
    z.string().check(z.regex(CODE_REGEX, patternMismatchMessage(LINE_COMPLETE_LABELS.code, LINE_CODE_TITLE)))
  ),
})

export type LineEmailValues = z.input<typeof lineEmailSchema>
export type LineCodeValues = z.input<typeof lineCodeSchema>
