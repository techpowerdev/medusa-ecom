import { describe, expect, it } from "vitest"

import { GENERIC_ERROR_MESSAGE } from "@lib/util/error-message"
import { typeMismatchMessage } from "@lib/util/field-validation"
import {
  LINE_EMAIL_ERROR_FIELD,
  LINE_EMAIL_ERROR_MESSAGES,
  LINE_LOGIN_MESSAGES,
  readLineLoginError,
} from "@lib/util/line-login-messages"
import { LINE_ERROR_CODES, MedusaApiError, isUncodedMedusaError, lineErrorCode } from "@lib/util/medusa-api-error"

// LINE-6b (spec 11 กฎ 14, 16; ADR-028): แปลง error ของการสมัครด้วย LINE เป็นข้อความไทย

const apiError = (over: Partial<{ status: number; type: string | null; code: string | null; message: string }> = {}) =>
  new MedusaApiError({ status: 400, type: "invalid_data", code: null, message: "x", ...over })

describe("UNCODED_MEDUSA_ERRORS ของ LINE", () => {
  it("CUSTOMER_EMAIL_HAS_ACCOUNT = duplicate_error ของ validateCustomerAccountCreation (422)", () => {
    const dup = apiError({ status: 422, type: "duplicate_error", message: "Customer with this email already has an account" })
    expect(isUncodedMedusaError(dup, "CUSTOMER_EMAIL_HAS_ACCOUNT")).toBe(true)
    // guest ที่อีเมลซ้ำ (ไม่มี auth identity) ไม่ใช่เคสนี้
    expect(
      isUncodedMedusaError(
        apiError({ status: 422, type: "duplicate_error", message: "Guest customer with this email already exists" }),
        "CUSTOMER_EMAIL_HAS_ACCOUNT"
      )
    ).toBe(false)
    expect(isUncodedMedusaError({ ...dup, status: 400 }, "CUSTOMER_EMAIL_HAS_ACCOUNT")).toBe(false)
  })

  it("LINE_AUTH_BUSY = 401 ของ POST /auth/customer/line เมื่อ provider ถือ lock ไม่ได้", () => {
    const busy = apiError({ status: 401, type: "unauthorized", message: "LINE authentication is busy, please try again" })
    expect(isUncodedMedusaError(busy, "LINE_AUTH_BUSY")).toBe(true)
    expect(
      isUncodedMedusaError(apiError({ status: 401, type: "unauthorized", message: "Authentication failed" }), "LINE_AUTH_BUSY")
    ).toBe(false)
  })
})

describe("lineErrorCode", () => {
  it.each(LINE_ERROR_CODES)("400 invalid_data + %s → code", (code) => {
    expect(lineErrorCode(apiError({ code }))).toBe(code)
  })

  it("code ที่ไม่รู้จัก / status ต่าง / ไม่ใช่ MedusaApiError → null", () => {
    expect(lineErrorCode(apiError({ code: "OTHER" }))).toBeNull()
    expect(lineErrorCode(apiError({ code: "LINE_LINK_BUSY", status: 500 }))).toBeNull()
    expect(lineErrorCode({ status: 400, type: "invalid_data", code: "LINE_LINK_BUSY" })).toBeNull()
    expect(lineErrorCode(new TypeError("fetch failed"))).toBeNull()
  })
})

describe("ข้อความของฟอร์ม line/complete (กฎ 16)", () => {
  it("ทุก code มีข้อความไทยที่ไม่ใช่ fallback และไม่ซ้ำกัน", () => {
    const messages = LINE_ERROR_CODES.map((code) => LINE_EMAIL_ERROR_MESSAGES[code])
    for (const message of messages) {
      expect(message).toMatch(/[฀-๿]/)
      expect(message).not.toBe(GENERIC_ERROR_MESSAGE)
    }
    expect(new Set(messages).size).toBe(messages.length)
  })

  it("ช่องที่แสดง: LIMIT/INVALID(อีเมล) ที่ช่องอีเมล; INVALID/EXPIRED/LOCKED ที่ช่องรหัส; อื่นๆ ระดับฟอร์ม", () => {
    expect(LINE_EMAIL_ERROR_FIELD).toEqual({
      LINE_EMAIL_INVALID: "email",
      LINE_EMAIL_VERIFICATION_LIMIT: "email",
      LINE_EMAIL_VERIFICATION_INVALID: "code",
      LINE_EMAIL_VERIFICATION_EXPIRED: "code",
      LINE_EMAIL_VERIFICATION_LOCKED: "code",
      LINE_EMAIL_NOT_ALLOWED: null,
      LINE_EMAIL_NOT_VERIFIED: null,
      LINE_LINK_BUSY: null,
    })
    expect(LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_INVALID).toBe(typeMismatchMessage("อีเมล"))
  })

  it("LOCKED บอกให้ขอรหัสใหม่", () => {
    expect(LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_VERIFICATION_LOCKED).toContain("ขอรหัสใหม่")
  })
})

describe("readLineLoginError (หน้า login — กฎ 14)", () => {
  it.each(["email_exists", "failed", "expired"] as const)("%s → แสดง", (value) => {
    expect(readLineLoginError(value)).toBe(value)
    expect(LINE_LOGIN_MESSAGES[value]).toMatch(/[฀-๿]/)
  })

  it.each([null, "", "cancelled", "busy", "no_account", "<script>", "EMAIL_EXISTS"])("%j → ไม่แสดง", (value) => {
    expect(readLineLoginError(value)).toBeNull()
  })

  it("email_exists = ข้อความตามกฎ 14", () => {
    expect(LINE_LOGIN_MESSAGES.email_exists).toBe(
      "อีเมลนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน แล้วเชื่อม LINE ที่หน้าบัญชี"
    )
  })
})
