import { FetchError } from "@medusajs/js-sdk"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { LINE_EMAIL_ERROR_MESSAGES, LINE_SIGNUP_RETRY_MESSAGE } from "@lib/util/line-login-messages"
import { MedusaApiError } from "@lib/util/medusa-api-error"

// LINE-6a (spec 11 กฎ 12c, 12g, 13b; review #809 nit 1): ผลของ loginWithLine ตามคำตอบของ backend
// 401 จาก /store/customers/me (token ยังไม่ผูก customer) = ทางสมัคร (LINE-6b กฎ 13c); 5xx/network = failed
// LINE-6c (กฎ 13a, 15): เครื่องใช้ร่วม — session เดิมไม่ตรงกับ LINE → ล้างก่อน; friend_flag ส่งเฉพาะ boolean
const medusaFetch = vi.fn()
const customerRetrieve = vi.fn()
const establishCustomerSession = vi.fn()
const currentSessionCustomerId = vi.fn()
const clearCustomerSession = vi.fn()
const signUpWithLine = vi.fn()
const setLinePendingToken = vi.fn()
const getLinePendingToken = vi.fn()
const removeLinePendingToken = vi.fn()
const redirect = vi.fn((url: string) => {
  throw Object.assign(new Error("NEXT_REDIRECT"), { url })
})

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }))
vi.mock("@lib/data/cookies", () => ({
  setLinePendingToken: (...a: unknown[]) => setLinePendingToken(...a),
  getLinePendingToken: (...a: unknown[]) => getLinePendingToken(...a),
  removeLinePendingToken: (...a: unknown[]) => removeLinePendingToken(...a),
}))
vi.mock("@lib/data/line-signup", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@lib/data/line-signup")>()),
  signUpWithLine: (...a: unknown[]) => signUpWithLine(...a),
}))
vi.mock("@lib/config", () => ({
  sdk: { store: { customer: { retrieve: (...a: unknown[]) => customerRetrieve(...a) } } },
}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/data/customer-session", () => ({
  establishCustomerSession: (...a: unknown[]) => establishCustomerSession(...a),
  currentSessionCustomerId: (...a: unknown[]) => currentSessionCustomerId(...a),
  clearCustomerSession: (...a: unknown[]) => clearCustomerSession(...a),
}))

const jwt = (payload: Record<string, unknown>) => `h.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.s`

const input = { idToken: "mock.token", countryCode: "th", path: [], returnTo: "/th/store" }

const run = async (extra: Record<string, unknown> = {}) => {
  const { loginWithLine } = await import("@lib/data/line-auth")
  return loginWithLine({ ...input, ...extra } as Parameters<typeof loginWithLine>[0])
}

describe("loginWithLine", () => {
  beforeEach(() => {
    for (const fn of [
      medusaFetch,
      customerRetrieve,
      establishCustomerSession,
      currentSessionCustomerId,
      clearCustomerSession,
      signUpWithLine,
      setLinePendingToken,
      getLinePendingToken,
      removeLinePendingToken,
    ]) {
      fn.mockReset()
    }
    medusaFetch.mockResolvedValue({ token: "tok" })
    currentSessionCustomerId.mockResolvedValue(undefined)
    vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  it("customer ที่ผูกแล้ว → ตั้ง session แล้วคืนปลายทาง return_to", async () => {
    customerRetrieve.mockResolvedValue({ customer: { id: "cus_1", metadata: { active_cart_id: "cart_1" } } })
    await expect(run()).resolves.toEqual({ state: "success", redirectTo: "/th/store" })
    expect(medusaFetch).toHaveBeenCalledWith("/auth/customer/line", { id_token: "mock.token" }, {})
    expect(establishCustomerSession).toHaveBeenCalledWith("tok", { active_cart_id: "cart_1" })
  })

  describe("LINE-6b กฎ 13c: LINE ยังไม่มี customer → สมัคร", () => {
    beforeEach(() => {
      customerRetrieve.mockRejectedValue(new FetchError("Unauthorized", "Unauthorized", 401))
    })

    it("identity ไม่มีอีเมล → เก็บ token ใน _line_pending แล้วไป line/complete (พร้อม return_to) ไม่ตั้ง session", async () => {
      medusaFetch.mockResolvedValue({ token: jwt({ user_metadata: { name: "LINE ใหม่" } }) })
      await expect(run()).resolves.toEqual({
        state: "redirect",
        redirectTo: "/th/account/line/complete?return_to=%2Fth%2Fstore",
      })
      expect(setLinePendingToken).toHaveBeenCalledWith(jwt({ user_metadata: { name: "LINE ใหม่" } }))
      expect(establishCustomerSession).not.toHaveBeenCalled()
      expect(signUpWithLine).not.toHaveBeenCalled()
    })

    it("ปลายทางเป็นหน้าบัญชี (ค่าเริ่มต้น) → line/complete ไม่มี return_to", async () => {
      medusaFetch.mockResolvedValue({ token: jwt({ user_metadata: {} }) })
      await expect(run({ returnTo: null })).resolves.toEqual({ state: "redirect", redirectTo: "/th/account/line/complete" })
    })

    it("identity มีอีเมล → สร้าง customer ทันที (ไม่ตั้ง _line_pending) แล้วคืนผลของ signUpWithLine", async () => {
      const token = jwt({ user_metadata: { email: "a@example.com", name: "ลูกค้า" } })
      medusaFetch.mockResolvedValue({ token })
      signUpWithLine.mockResolvedValue({ state: "success", redirectTo: "/th/store" })
      await expect(run()).resolves.toEqual({ state: "success", redirectTo: "/th/store" })
      expect(signUpWithLine).toHaveBeenCalledWith({
        token,
        email: "a@example.com",
        name: "ลูกค้า",
        countryCode: "th",
        destination: "/th/store",
      })
      expect(setLinePendingToken).not.toHaveBeenCalled()
    })

    it("สร้างทันทีแล้วอีเมลซ้ำ → redirect ไปหน้า login ตามผลของ signUpWithLine", async () => {
      medusaFetch.mockResolvedValue({ token: jwt({ user_metadata: { email: "a@example.com" } }) })
      signUpWithLine.mockResolvedValue({ state: "redirect", redirectTo: "/th/account?line_error=email_exists" })
      await expect(run()).resolves.toEqual({ state: "redirect", redirectTo: "/th/account?line_error=email_exists" })
    })

    it("สร้างทันทีล้ม (ลองใหม่ได้) → failed", async () => {
      medusaFetch.mockResolvedValue({ token: jwt({ user_metadata: { email: "a@example.com" } }) })
      signUpWithLine.mockResolvedValue({ state: "error" })
      await expect(run()).resolves.toEqual({ state: "error", reason: "failed" })
    })

    it("review #812 nit: ไม่มี cookie token แต่อาจมี cookie cart ค้าง → ล้างเสมอ", async () => {
      medusaFetch.mockResolvedValue({ token: jwt({ user_metadata: {} }) })
      currentSessionCustomerId.mockResolvedValue(undefined)
      await run()
      expect(clearCustomerSession).toHaveBeenCalledTimes(1)
    })
  })

  it("POST /auth/customer/line ตอบ LINE_AUTH_BUSY → busy (ลองใหม่) ไม่ใช่ failed", async () => {
    medusaFetch.mockRejectedValue(
      new MedusaApiError({ status: 401, type: "unauthorized", message: "LINE authentication is busy, please try again" })
    )
    await expect(run()).resolves.toEqual({ state: "error", reason: "busy" })
    expect(customerRetrieve).not.toHaveBeenCalled()
  })

  it.each([
    ["5xx", new FetchError("boom", "Internal Server Error", 500)],
    ["network", new TypeError("fetch failed")],
  ])("/store/customers/me ล้มแบบ %s → failed (ไม่ใช่ทางสมัคร)", async (_name, error) => {
    customerRetrieve.mockRejectedValue(error)
    await expect(run()).resolves.toEqual({ state: "error", reason: "failed" })
    expect(establishCustomerSession).not.toHaveBeenCalled()
  })

  it("แลก id_token ไม่สำเร็จ → failed ไม่ถาม customer; log ไม่มี id_token", async () => {
    medusaFetch.mockRejectedValue(new TypeError("fetch failed"))
    await expect(run()).resolves.toEqual({ state: "error", reason: "failed" })
    expect(customerRetrieve).not.toHaveBeenCalled()
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain("mock.token")
  })

  describe("กฎ 15: friend_flag", () => {
    beforeEach(() => customerRetrieve.mockResolvedValue({ customer: { id: "cus_1", metadata: null } }))

    it.each([true, false])("friendFlag = %s → ส่ง friend_flag ไปพร้อม id_token", async (flag) => {
      await run({ friendFlag: flag })
      expect(medusaFetch).toHaveBeenCalledWith("/auth/customer/line", { id_token: "mock.token", friend_flag: flag }, {})
    })

    it.each([undefined, "true", 1, null])("friendFlag = %j (ไม่ใช่ boolean) → ไม่มี friend_flag ใน body", async (flag) => {
      await run({ friendFlag: flag })
      expect(medusaFetch).toHaveBeenCalledWith("/auth/customer/line", { id_token: "mock.token" }, {})
    })
  })

  describe("กฎ 13a: เครื่องใช้ร่วม", () => {
    const order: string[] = []
    beforeEach(() => {
      order.length = 0
      customerRetrieve.mockResolvedValue({ customer: { id: "cus_B", metadata: null } })
      clearCustomerSession.mockImplementation(async () => void order.push("clear"))
      establishCustomerSession.mockImplementation(async () => void order.push("establish"))
    })

    it("session เดิมเป็น customer เดียวกับ LINE → คง session (ไม่ล้าง)", async () => {
      currentSessionCustomerId.mockResolvedValue("cus_B")
      await expect(run()).resolves.toMatchObject({ state: "success" })
      expect(clearCustomerSession).not.toHaveBeenCalled()
      expect(order).toEqual(["establish"])
    })

    it("session เดิมเป็น customer อื่น → ล้าง token + cookie cart ก่อนตั้ง session ใหม่", async () => {
      currentSessionCustomerId.mockResolvedValue("cus_A")
      await expect(run()).resolves.toMatchObject({ state: "success" })
      expect(order).toEqual(["clear", "establish"])
    })

    it("cookie token เดิมใช้ไม่ได้ (null) → ล้างก่อน", async () => {
      currentSessionCustomerId.mockResolvedValue(null)
      await run()
      expect(order).toEqual(["clear", "establish"])
    })

    it("ไม่มี session เดิม → ไม่ล้าง", async () => {
      await run()
      expect(order).toEqual(["establish"])
    })

    it("LINE ยังไม่มี customer + มี session เดิม → ล้าง session เดิม แล้วไปทางสมัคร (AC-352)", async () => {
      customerRetrieve.mockRejectedValue(new FetchError("Unauthorized", "Unauthorized", 401))
      medusaFetch.mockResolvedValue({ token: jwt({ user_metadata: {} }) })
      currentSessionCustomerId.mockResolvedValue("cus_A")
      await expect(run()).resolves.toMatchObject({ state: "redirect" })
      expect(order).toEqual(["clear"])
    })

    it("แลก id_token ล้ม → ไม่แตะ session เดิม", async () => {
      medusaFetch.mockRejectedValue(new TypeError("fetch failed"))
      currentSessionCustomerId.mockResolvedValue("cus_A")
      await expect(run()).resolves.toEqual({ state: "error", reason: "failed" })
      expect(clearCustomerSession).not.toHaveBeenCalled()
    })
  })
})

// LINE-6b (spec 11 กฎ 7, 13c, 14, 16): server action ของฟอร์ม `account/line/complete` — token จาก cookie `_line_pending` เท่านั้น
describe("ฟอร์ม line/complete", () => {
  const form = (fields: Record<string, string>) => {
    const fd = new FormData()
    for (const [k, v] of Object.entries(fields)) fd.set(k, v)
    return fd
  }
  const pending = jwt({ user_metadata: { name: "ลูกค้า LINE" } })
  const codeError = (code: string) => new MedusaApiError({ status: 400, type: "invalid_data", code, message: "x" })
  const redirectedTo = async (promise: Promise<unknown>) => {
    const error = await promise.then(
      () => null,
      (e: { url?: string }) => e
    )
    return error?.url
  }

  beforeEach(() => {
    for (const fn of [medusaFetch, signUpWithLine, getLinePendingToken, removeLinePendingToken, redirect]) fn.mockClear()
    medusaFetch.mockReset()
    signUpWithLine.mockReset()
    getLinePendingToken.mockResolvedValue(pending)
    vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  describe("requestLineEmailCode", () => {
    const request = async (fields: Record<string, string>) => {
      const { requestLineEmailCode } = await import("@lib/data/line-auth")
      return requestLineEmailCode(null, form({ country_code: "th", ...fields }))
    }

    it("อีเมลผิดรูปแบบ → error ราย field ไม่เรียก backend", async () => {
      await expect(request({ email: "nope" })).resolves.toMatchObject({
        state: "invalid",
        fieldErrors: { email: "กรุณากรอกอีเมลให้ถูกต้อง" },
      })
      expect(medusaFetch).not.toHaveBeenCalled()
    })

    it("สำเร็จ → ส่งอีเมลที่ normalize แล้วด้วย token ของ _line_pending → code_sent", async () => {
      medusaFetch.mockResolvedValue({ requested: true })
      await expect(request({ email: " Typed@Example.com " })).resolves.toEqual({ state: "code_sent", email: "typed@example.com" })
      expect(medusaFetch).toHaveBeenCalledWith(
        "/store/customers/line-email/request",
        { email: "typed@example.com" },
        { authorization: `Bearer ${pending}` }
      )
    })

    it.each([
      ["LINE_EMAIL_VERIFICATION_LIMIT", "email"],
      ["LINE_EMAIL_INVALID", "email"],
    ])("%s → error ที่ช่อง %s", async (code, field) => {
      medusaFetch.mockRejectedValue(codeError(code))
      const state = await request({ email: "a@example.com" })
      expect(state).toMatchObject({ state: "invalid", email: "a@example.com" })
      expect(Object.keys((state as { fieldErrors: object }).fieldErrors)).toEqual([field])
    })

    // review #817: ข้อความ LINE_EMAIL_INVALID ซ้ำกับ zod ฝั่ง client — ยืนยันการ map ของ backend ผ่าน action ทั้งก้อนที่นี่
    it.each(["LINE_EMAIL_INVALID", "LINE_EMAIL_VERIFICATION_LIMIT"] as const)(
      "%s จาก backend (อีเมลผ่าน schema แล้ว) → fieldErrors.email = ข้อความของ code นั้น",
      async (code) => {
        medusaFetch.mockRejectedValue(codeError(code))
        await expect(request({ email: "a@example.com" })).resolves.toEqual({
          state: "invalid",
          fieldErrors: { email: LINE_EMAIL_ERROR_MESSAGES[code] },
          email: "a@example.com",
        })
        expect(medusaFetch).toHaveBeenCalledTimes(1)
      }
    )

    it.each(["LINE_LINK_BUSY", "LINE_EMAIL_NOT_ALLOWED"])("%s → error ระดับฟอร์ม", async (code) => {
      medusaFetch.mockRejectedValue(codeError(code))
      const state = await request({ email: "a@example.com" })
      expect(state).toMatchObject({ state: "error" })
      expect((state as { error: string }).error).toMatch(/[฀-๿]/)
    })

    it("ไม่มี _line_pending → หน้า login line_error=expired", async () => {
      getLinePendingToken.mockResolvedValue(undefined)
      expect(await redirectedTo(request({ email: "a@example.com" }))).toBe("/th/account?line_error=expired")
    })

    it("token ใน _line_pending หมดอายุ (401) → ลบ pending แล้ว line_error=expired", async () => {
      medusaFetch.mockRejectedValue(new MedusaApiError({ status: 401, type: "unauthorized", message: "Unauthorized" }))
      expect(await redirectedTo(request({ email: "a@example.com" }))).toBe("/th/account?line_error=expired")
      expect(removeLinePendingToken).toHaveBeenCalled()
    })
  })

  describe("confirmLineEmailCode", () => {
    const confirm = async (fields: Record<string, string>) => {
      const { confirmLineEmailCode } = await import("@lib/data/line-auth")
      return confirmLineEmailCode(null, form({ country_code: "th", ...fields }))
    }

    it("รหัสไม่ใช่เลข 6 หลัก → error ราย field ไม่เรียก backend", async () => {
      await expect(confirm({ code: "12" })).resolves.toMatchObject({ state: "invalid", fieldErrors: { code: expect.any(String) } })
      expect(medusaFetch).not.toHaveBeenCalled()
    })

    it.each(["LINE_EMAIL_VERIFICATION_INVALID", "LINE_EMAIL_VERIFICATION_EXPIRED", "LINE_EMAIL_VERIFICATION_LOCKED"])(
      "%s → error ที่ช่องรหัส",
      async (code) => {
        medusaFetch.mockRejectedValue(codeError(code))
        const state = await confirm({ code: "123456" })
        expect(Object.keys((state as { fieldErrors: object }).fieldErrors)).toEqual(["code"])
        expect(signUpWithLine).not.toHaveBeenCalled()
      }
    )

    it("ยืนยันแล้ว → สร้าง customer ด้วยอีเมลที่ยืนยัน + ชื่อ LINE → ลบ _line_pending → ไปปลายทาง", async () => {
      medusaFetch.mockResolvedValue({ email: "typed@example.com" })
      signUpWithLine.mockResolvedValue({ state: "success", redirectTo: "/th/store" })
      expect(await redirectedTo(confirm({ code: " 123 456 ", return_to: "/th/store" }))).toBe("/th/store")
      expect(medusaFetch).toHaveBeenCalledWith(
        "/store/customers/line-email/confirm",
        { code: "123456" },
        { authorization: `Bearer ${pending}` }
      )
      expect(signUpWithLine).toHaveBeenCalledWith({
        token: pending,
        email: "typed@example.com",
        name: "ลูกค้า LINE",
        countryCode: "th",
        destination: "/th/store",
      })
      expect(removeLinePendingToken).toHaveBeenCalled()
    })

    it("return_to ไม่ปลอดภัย → ปลายทาง /th/account", async () => {
      medusaFetch.mockResolvedValue({ email: "typed@example.com" })
      signUpWithLine.mockImplementation(async ({ destination }: { destination: string }) => ({ state: "success", redirectTo: destination }))
      expect(await redirectedTo(confirm({ code: "123456", return_to: "//evil.example" }))).toBe("/th/account")
    })

    it("อีเมลซ้ำ → ลบ _line_pending แล้วไปหน้า login email_exists", async () => {
      medusaFetch.mockResolvedValue({ email: "typed@example.com" })
      signUpWithLine.mockResolvedValue({ state: "redirect", redirectTo: "/th/account?line_error=email_exists" })
      expect(await redirectedTo(confirm({ code: "123456" }))).toBe("/th/account?line_error=email_exists")
      expect(removeLinePendingToken).toHaveBeenCalled()
    })

    it("สร้างล้ม (ลองใหม่ได้) → error ระดับฟอร์ม คง _line_pending", async () => {
      medusaFetch.mockResolvedValue({ email: "typed@example.com" })
      signUpWithLine.mockResolvedValue({ state: "error" })
      // review #817: OTP ใช้ไปแล้ว (กดยืนยันซ้ำได้ LINE_EMAIL_VERIFICATION_INVALID — กฎ 7c; LINE-N8 กู้ต่อให้) → บอกให้ล็อกอินด้วย LINE ใหม่ ไม่ใช่ข้อความ generic
      await expect(confirm({ code: "123456" })).resolves.toEqual({ state: "error", error: LINE_SIGNUP_RETRY_MESSAGE })
      expect(LINE_SIGNUP_RETRY_MESSAGE).toContain("LINE")
      expect(removeLinePendingToken).not.toHaveBeenCalled()
    })
  })
})
