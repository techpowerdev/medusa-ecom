import { describe, expect, it } from "vitest"

import { patternMismatchMessage, typeMismatchMessage, valueMissingMessage } from "@lib/util/field-validation"

import { toFieldErrors } from "./form-data"
import { LINE_CODE_PATTERN, LINE_CODE_TITLE, LINE_COMPLETE_LABELS, lineCodeSchema, lineEmailSchema } from "./line"

// LINE-6b (spec 11 กฎ 16; ADR-043): schema ของฟอร์ม `account/line/complete` — ใช้ทั้ง zodResolver (client) และ safeParse ใน server action
const errorsOf = (schema: typeof lineEmailSchema | typeof lineCodeSchema, value: unknown) => {
  const result = schema.safeParse(value)
  return result.success ? {} : toFieldErrors(result.error)
}

describe("lineEmailSchema (ขั้นอีเมล)", () => {
  it("ว่าง/ไม่มี key → กรุณากรอกอีเมล", () => {
    expect(errorsOf(lineEmailSchema, { email: "" })).toEqual({ email: valueMissingMessage(LINE_COMPLETE_LABELS.email) })
    expect(errorsOf(lineEmailSchema, {})).toEqual({ email: valueMissingMessage(LINE_COMPLETE_LABELS.email) })
  })

  it("ผิดรูปแบบ → ข้อความ typeMismatch ไทย", () => {
    expect(errorsOf(lineEmailSchema, { email: "not-an-email" })).toEqual({
      email: typeMismatchMessage(LINE_COMPLETE_LABELS.email),
    })
  })

  it("ช่องว่างหัวท้ายถูกตัดแบบ browser แล้วผ่าน", () => {
    const parsed = lineEmailSchema.safeParse({ email: "  Typed@Example.com " })
    expect(parsed.success && parsed.data.email).toBe("Typed@Example.com")
  })
})

describe("lineCodeSchema (ขั้นรหัส — OTP 6 หลัก)", () => {
  it("ว่าง → กรุณากรอกรหัสยืนยัน", () => {
    expect(errorsOf(lineCodeSchema, { code: "" })).toEqual({ code: valueMissingMessage(LINE_COMPLETE_LABELS.code) })
    expect(errorsOf(lineCodeSchema, { code: "   " })).toEqual({ code: valueMissingMessage(LINE_COMPLETE_LABELS.code) })
  })

  it.each(["12345", "1234567", "12a456", "１２３４５６"])("%j ไม่ใช่เลข 6 หลัก → ข้อความรูปแบบ", (code) => {
    expect(errorsOf(lineCodeSchema, { code })).toEqual({
      code: patternMismatchMessage(LINE_COMPLETE_LABELS.code, LINE_CODE_TITLE),
    })
  })

  it("ตัดช่องว่างแล้วเป็นเลข 6 หลัก → ผ่าน (ค่าที่ส่ง backend ไม่มีช่องว่าง)", () => {
    const parsed = lineCodeSchema.safeParse({ code: " 012 345 " })
    expect(parsed.success && parsed.data.code).toBe("012345")
  })

  it("pattern ของ input ตรงกับกฎ 16", () => {
    expect(LINE_CODE_PATTERN).toBe("[0-9]{6}")
  })
})
