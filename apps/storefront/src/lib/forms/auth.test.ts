import { describe, expect, it } from "vitest"

import { fieldErrorMessage } from "@lib/util/field-validation"

import { toFieldErrors } from "./form-data"
import { AUTH_LABELS, LOGIN_EMAIL_TITLE, loginSchema, signupSchema } from "./auth"

// SFUI-26b (spec 09 กฎ 94, 96, 97): schema ของฟอร์ม login/สมัคร — ข้อความเท่ากับ fieldErrorMessage ของกิ่งเดียวกัน (กฎ 32b)
const MISSING = { valid: false, valueMissing: true, typeMismatch: false, patternMismatch: false }
const TYPE_MISMATCH = { valid: false, valueMissing: false, typeMismatch: true, patternMismatch: false }
const THAI = /[฀-๿]/

const errorsOf = (schema: typeof loginSchema | typeof signupSchema, value: unknown) => {
  const result = schema.safeParse(value)
  return result.success ? {} : toFieldErrors(result.error)
}

const VALID_SIGNUP = {
  first_name: "สมชาย",
  last_name: "ใจดี",
  email: "somchai@example.com",
  phone: "",
  password: "secret-1",
}

describe("loginSchema (กฎ 94 แถว login)", () => {
  it("ช่องว่าง → กรุณากรอก<label> ของ email และ password", () => {
    const errors = errorsOf(loginSchema, { email: "", password: "" })
    expect(errors).toEqual({
      email: fieldErrorMessage(MISSING, { label: AUTH_LABELS.email }),
      password: fieldErrorMessage(MISSING, { label: AUTH_LABELS.password }),
    })
    expect(errors.email).toBe("กรุณากรอกอีเมล")
  })

  it("ไม่มี key ใน FormData → ข้อความเดียวกับช่องว่าง", () => {
    expect(errorsOf(loginSchema, {})).toEqual({ email: "กรุณากรอกอีเมล", password: "กรุณากรอกรหัสผ่าน" })
  })

  it("อีเมลผิดรูปแบบ → title ของช่อง (typeMismatch)", () => {
    expect(errorsOf(loginSchema, { email: "abc", password: "x" })).toEqual({
      email: fieldErrorMessage(TYPE_MISMATCH, { label: AUTH_LABELS.email, title: LOGIN_EMAIL_TITLE }),
    })
  })

  it("รหัสผ่านที่มีแต่ช่องว่างไม่ถูกตัด (login ตรวจแค่ว่าง — บัญชีเดิมอาจตั้งไว้)", () => {
    expect(loginSchema.safeParse({ email: "a@example.com", password: "   " }).success).toBe(true)
  })

  it("อีเมลตัวพิมพ์ใหญ่/มีช่องว่างหัวท้ายผ่าน (browser ตัดช่องว่างของ type=email; action normalize เอง)", () => {
    expect(loginSchema.safeParse({ email: "  A@Example.COM ", password: "x" }).success).toBe(true)
    expect(errorsOf(loginSchema, { email: "   ", password: "x" })).toEqual({ email: "กรุณากรอกอีเมล" })
  })
})

describe("อีเมลที่มี zero-width (review #743)", () => {
  // browser ไม่ตัด zero-width ของ type=email → typeMismatch; schema ตรวจรูปแบบหลัง String#trim (ไม่ใช่ trimInvisible) จึงปฏิเสธเหมือนกัน
  it.each(["a@example.com\u200B", "\u200Ba@example.com", "a\u200B@example.com"])("%j → typeMismatch ทั้ง login และสมัคร", (value) => {
    expect(errorsOf(loginSchema, { email: value, password: "x" })).toEqual({
      email: fieldErrorMessage(TYPE_MISMATCH, { label: AUTH_LABELS.email, title: LOGIN_EMAIL_TITLE }),
    })
    expect(errorsOf(signupSchema, { ...VALID_SIGNUP, email: value })).toEqual({
      email: fieldErrorMessage(TYPE_MISMATCH, { label: AUTH_LABELS.email }),
    })
  })
})

describe("signupSchema (กฎ 94 แถว register)", () => {
  it("ข้อมูลครบผ่าน; เบอร์โทรไม่บังคับ", () => {
    expect(signupSchema.safeParse(VALID_SIGNUP).success).toBe(true)
    const { phone: _phone, ...noPhone } = VALID_SIGNUP
    expect(signupSchema.safeParse(noPhone).success).toBe(true)
  })

  it.each(["first_name", "last_name", "password"] as const)("%s ที่มีแต่ช่องว่าง/zero-width → กรุณากรอก<label>", (name) => {
    expect(errorsOf(signupSchema, { ...VALID_SIGNUP, [name]: "  \u200B " })).toEqual({
      [name]: fieldErrorMessage(MISSING, { label: AUTH_LABELS[name] }),
    })
  })

  it("first_name ช่องว่างล้วน → กรุณากรอกชื่อ (AC-264 (1))", () => {
    expect(errorsOf(signupSchema, { ...VALID_SIGNUP, first_name: "   " })).toEqual({ first_name: "กรุณากรอกชื่อ" })
  })

  it("อีเมลผิดรูปแบบ (ช่องไม่มี title) → ข้อความ typeMismatch ค่าเริ่มต้น", () => {
    expect(errorsOf(signupSchema, { ...VALID_SIGNUP, email: "abc" })).toEqual({
      email: fieldErrorMessage(TYPE_MISMATCH, { label: AUTH_LABELS.email }),
    })
  })

  it("ทุกข้อความเป็นไทยและไม่มี *", () => {
    const errors = errorsOf(signupSchema, {})
    expect(Object.keys(errors).sort()).toEqual(["email", "first_name", "last_name", "password"])
    for (const message of Object.values(errors)) {
      expect(message).toMatch(THAI)
      expect(message).not.toContain("*")
    }
  })
})
