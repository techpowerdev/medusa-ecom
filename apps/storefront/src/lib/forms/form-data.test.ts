import { zodResolver } from "@hookform/resolvers/zod"
import { describe, expect, it } from "vitest"
import * as z from "zod/mini"

import {
  fieldErrorMessage,
  patternMismatchMessage,
  typeMismatchMessage,
  valueMissingMessage,
  type FieldValidity,
} from "@lib/util/field-validation"
import { trimInvisible } from "@lib/util/trim-invisible"

import { formDataToObject, toFieldErrors, toRhfErrors } from "./form-data"

// SFUI-26a (spec 09 กฎ 96–98, AC-261; ADR-043 D3): แปลง FormData ↔ object ของ schema และ error ของ zod ↔ fieldErrors ↔ errors ของ RHF
const THAI = /[฀-๿]/
const ok: FieldValidity = { valid: true, valueMissing: false, typeMismatch: false, patternMismatch: false }
const bad = (key: keyof Omit<FieldValidity, "valid">): FieldValidity => ({ ...ok, valid: false, [key]: true })

const EMAIL_TITLE = "กรุณากรอกอีเมลให้ถูกต้อง"
const CODE_TITLE = "ใช้ตัวอักษร a-z ตัวเลข และขีด ยาว 3-32 ตัว"

// schema ตัวอย่างตามกฎ 96c: ช่องบังคับตัดด้วย trimInvisible ก่อนตรวจ, อีเมล/pattern ใช้ title ของช่อง, ช่องไม่บังคับไม่มีกฎ
const required = (label: string, control?: "input" | "select") =>
  z.string({ error: valueMissingMessage(label, control) }).check(z.refine((v) => trimInvisible(v) !== "", valueMissingMessage(label, control)))

const schema = z.object({
  shipping_address: z.object({
    first_name: required("ชื่อ"),
    country_code: required("ประเทศ", "select"),
    company: z.optional(z.string()),
  }),
  email: z.pipe(required("อีเมล"), z.email(typeMismatchMessage("อีเมล", EMAIL_TITLE))),
  code: z.pipe(required("รหัสแนะนำ"), z.string().check(z.regex(/^[a-z0-9-]{3,32}$/, patternMismatchMessage("รหัสแนะนำ", CODE_TITLE)))),
})

const valid = {
  shipping_address: { first_name: "สมชาย", country_code: "th" },
  email: "a@example.com",
  code: "abc-1",
}

const fieldErrorsOf = (input: unknown) => {
  const result = schema.safeParse(input)
  if (result.success) throw new Error("schema ควรล้ม")
  return toFieldErrors(result.error)
}

describe("formDataToObject (กฎ 96)", () => {
  it("key ที่มี . เป็น object ซ้อน, key อื่นตรงตัว (AC-261)", () => {
    const fd = new FormData()
    fd.append("shipping_address.first_name", "ก")
    fd.append("same_as_billing", "on")
    fd.append("quantity:item_1", "2")
    expect(formDataToObject(fd)).toEqual({
      shipping_address: { first_name: "ก" },
      same_as_billing: "on",
      "quantity:item_1": "2",
    })
  })

  it("หลายช่องใต้ prefix เดียวกันรวมใน object เดียว", () => {
    const fd = new FormData()
    fd.append("shipping_address.first_name", "ก")
    fd.append("shipping_address.city", "ข")
    fd.append("billing_address.first_name", "ค")
    expect(formDataToObject(fd)).toEqual({
      shipping_address: { first_name: "ก", city: "ข" },
      billing_address: { first_name: "ค" },
    })
  })
})

describe("toFieldErrors (กฎ 98)", () => {
  it("key แบบจุดตาม name ของ control และข้อความแรกต่อช่อง (AC-261)", () => {
    const errors = fieldErrorsOf({ ...valid, shipping_address: { first_name: "  \u200B ", country_code: "" } })
    expect(errors).toEqual({
      "shipping_address.first_name": "กรุณากรอกชื่อ",
      "shipping_address.country_code": "กรุณาเลือกประเทศ",
    })
  })

  it("ช่องที่ไม่มีใน FormData = ว่าง → ข้อความไทยเดียวกัน (ไม่ใช่ข้อความอังกฤษของ zod)", () => {
    expect(fieldErrorsOf({ ...valid, email: undefined })).toEqual({ email: "กรุณากรอกอีเมล" })
  })

  it("ช่องว่างที่มีกฎรูปแบบด้วย → ข้อความเดียวคือ valueMissing", () => {
    expect(fieldErrorsOf({ ...valid, email: " " })).toEqual({ email: "กรุณากรอกอีเมล" })
  })

  it.each([
    ["valueMissing input", { ...valid, shipping_address: { ...valid.shipping_address, first_name: "  \u200B " } }, "shipping_address.first_name", fieldErrorMessage(bad("valueMissing"), { label: "ชื่อ" })],
    ["valueMissing select", { ...valid, shipping_address: { ...valid.shipping_address, country_code: "" } }, "shipping_address.country_code", fieldErrorMessage(bad("valueMissing"), { label: "ประเทศ", control: "select" })],
    ["typeMismatch มี title", { ...valid, email: "abc" }, "email", fieldErrorMessage(bad("typeMismatch"), { label: "อีเมล", title: EMAIL_TITLE })],
    ["patternMismatch มี title", { ...valid, code: "AB" }, "code", fieldErrorMessage(bad("patternMismatch"), { label: "รหัสแนะนำ", title: CODE_TITLE })],
  ])("ข้อความ %s เท่ากับ fieldErrorMessage กิ่งเดียวกัน เป็นไทย ไม่มี *", (_name, input, key, expected) => {
    const message = fieldErrorsOf(input)[key]
    expect(message).toBe(expected)
    expect(message).toMatch(THAI)
    expect(message).not.toContain("*")
  })

  it("ช่องไม่บังคับไม่มีกฎ — ค่าถูกต้องผ่าน", () => {
    expect(schema.safeParse({ ...valid, shipping_address: { ...valid.shipping_address, company: "   " } }).success).toBe(true)
  })
})

describe("toRhfErrors (กฎ 100c)", () => {
  it("แปลงเป็น object ซ้อนที่ RHF ใช้ (AC-261)", () => {
    const errors = toRhfErrors<{ shipping_address: { first_name: string }; email: string; "quantity:item_1": string }>({ "shipping_address.first_name": "กรุณากรอกชื่อ", email: "x", "quantity:item_1": "y" })
    expect(errors.shipping_address?.first_name?.message).toBe("กรุณากรอกชื่อ")
    expect(errors.email?.message).toBe("x")
    expect(errors["quantity:item_1"]?.message).toBe("y")
    expect(errors.email?.type).toBe("server")
  })
})

// SFUI-26m (spec 09 กฎ 108c–d, AC-282 (2)): schema จาก `zod/mini` ใช้กับ toFieldErrors และ zodResolver 6.0.0 ได้ตรง (ไม่มี adapter)
describe("schema ของ zod/mini (AC-282 (2))", () => {
  const mini = z.object({
    shipping_address: z.object({
      first_name: z.string({ error: "กรุณากรอกชื่อ" }).check(z.minLength(1, "กรุณากรอกชื่อ")),
    }),
  })
  const values = { shipping_address: { first_name: "" } }

  it("safeParse → toFieldErrors ได้ key แบบจุดและข้อความของ schema", () => {
    const result = mini.safeParse(values)
    expect(result.success).toBe(false)
    expect(toFieldErrors(result.error!)).toEqual({ "shipping_address.first_name": "กรุณากรอกชื่อ" })
  })

  it("zodResolver คืน errors ซ้อนของ RHF", async () => {
    const result = await zodResolver(mini)(values, undefined, { fields: {}, shouldUseNativeValidation: false })
    expect(result.errors.shipping_address?.first_name?.message).toBe("กรุณากรอกชื่อ")
  })
})
