import { describe, expect, it } from "vitest"

import { formDataToObject, toFieldErrors } from "@lib/forms/form-data"
import { fieldErrorMessage } from "@lib/util/field-validation"

import {
  AFFILIATE_CODE_LABEL,
  AFFILIATE_CODE_PATTERN,
  AFFILIATE_CODE_TITLE,
  affiliateLoginSchema,
  affiliateRegisterSchema,
} from "./affiliate"

// SFUI-26i (spec 09 กฎ 94, 96, 97; AC-268): schema ของฟอร์ม login/สมัครแอฟฟิลิเอต — ตัวเดียวกันใช้ทั้ง client (zodResolver) และ server action
const THAI = /[฀-๿]/
const missing = (label: string) => fieldErrorMessage({ valid: false, valueMissing: true, typeMismatch: false, patternMismatch: false }, { label })
const typeMismatch = (label: string) =>
  fieldErrorMessage({ valid: false, valueMissing: false, typeMismatch: true, patternMismatch: false }, { label })
const patternMismatch = (label: string, title: string) =>
  fieldErrorMessage({ valid: false, valueMissing: false, typeMismatch: false, patternMismatch: true }, { label, title })

const errorsOf = (schema: typeof affiliateLoginSchema | typeof affiliateRegisterSchema, values: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries(values)) f.set(k, v)
  const result = schema.safeParse(formDataToObject(f))
  return result.success ? {} : toFieldErrors(result.error)
}

const LOGIN = { countryCode: "th", email: "ann@example.com", password: "secret" }
const REGISTER = { countryCode: "th", name: "แอน", code: "ann-01", email: "ann@example.com", password: "secret" }

describe("affiliateLoginSchema (กฎ 94 แถว 26i login)", () => {
  it("ครบ → ผ่าน", () => {
    expect(errorsOf(affiliateLoginSchema, LOGIN)).toEqual({})
  })

  it("ว่าง → กรุณากรอก<label> ใต้สองช่อง ข้อความไทยไม่มี * เท่ากับ fieldErrorMessage", () => {
    const errors = errorsOf(affiliateLoginSchema, { ...LOGIN, email: "", password: "" })
    expect(errors).toEqual({ email: missing("อีเมล"), password: missing("รหัสผ่าน") })
    for (const message of Object.values(errors)) {
      expect(message).toMatch(THAI)
      expect(message).not.toContain("*")
    }
  })

  it("อีเมลช่องว่าง/zero-width ล้วน → กรุณากรอกอีเมล; รูปแบบผิด → typeMismatch", () => {
    expect(errorsOf(affiliateLoginSchema, { ...LOGIN, email: " \u200B " }).email).toBe(missing("อีเมล"))
    expect(errorsOf(affiliateLoginSchema, { ...LOGIN, email: "abc" }).email).toBe(typeMismatch("อีเมล"))
  })

  it("อีเมลที่มี zero-width (เช่น U+200B นำหน้า/ต่อท้าย) → typeMismatch แบบ browser เดิม (normalizeEmail ไม่ตัด zero-width)", () => {
    for (const email of ["\u200Bann@example.com", "ann@example.com\u200B", " \u2060ann@example.com"]) {
      expect(errorsOf(affiliateLoginSchema, { ...LOGIN, email }).email, JSON.stringify(email)).toBe(typeMismatch("อีเมล"))
      expect(errorsOf(affiliateRegisterSchema, { ...REGISTER, email }).email, JSON.stringify(email)).toBe(typeMismatch("อีเมล"))
    }
  })

  it("อีเมลแบบที่ browser ยอมรับ (ไม่มี TLD, ช่องว่างหัวท้ายจาก FormData ของ server) → ผ่าน", () => {
    expect(errorsOf(affiliateLoginSchema, { ...LOGIN, email: "a@b" })).toEqual({})
    expect(errorsOf(affiliateLoginSchema, { ...LOGIN, email: "  Ann@EXAMPLE.com " })).toEqual({})
  })
})

describe("affiliateRegisterSchema (กฎ 94 แถว 26i สมัคร)", () => {
  it("ครบ → ผ่าน", () => {
    expect(errorsOf(affiliateRegisterSchema, REGISTER)).toEqual({})
  })

  it("ชื่อช่องว่างล้วน → กรุณากรอกชื่อ (AC-268 (2))", () => {
    expect(errorsOf(affiliateRegisterSchema, { ...REGISTER, name: "   " })).toEqual({ name: missing("ชื่อ") })
  })

  it("ทุกช่องว่าง → error ทั้งสี่ช่องตาม label ของ UI", () => {
    expect(errorsOf(affiliateRegisterSchema, { countryCode: "th", name: "", code: "", email: "", password: "" })).toEqual({
      name: missing("ชื่อ"),
      code: missing(AFFILIATE_CODE_LABEL),
      email: missing("อีเมล"),
      password: missing("รหัสผ่าน"),
    })
  })

  it.each(["AB", "ab", "-abc", "abc-", "ก1234", "a".repeat(33)])("รหัส %s ไม่ตรง pattern → title ของช่อง", (code) => {
    expect(errorsOf(affiliateRegisterSchema, { ...REGISTER, code }).code).toBe(patternMismatch(AFFILIATE_CODE_LABEL, AFFILIATE_CODE_TITLE))
  })

  it.each(["abc", "a-1", "a".repeat(32)])("รหัส %s ตรง pattern → ผ่าน", (code) => {
    expect(errorsOf(affiliateRegisterSchema, { ...REGISTER, code })).toEqual({})
  })

  it("pattern ของ schema = attribute pattern เดิมของช่อง (HTML pattern จับทั้งค่า)", () => {
    expect(AFFILIATE_CODE_PATTERN).toBe("[a-z0-9][a-z0-9\\-]{1,30}[a-z0-9]")
  })
})
