import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { lineRegisterFormData } from "@lib/forms/affiliate-register.fixtures"
import { AFFILIATE_EMAIL_EXISTS_MESSAGE, AFFILIATE_RESERVED_CODE_MESSAGE } from "@lib/util/affiliate-register-error"
import { LINE_EMAIL_ERROR_MESSAGES } from "@lib/util/line-login-messages"
import { MedusaApiError } from "@lib/util/medusa-api-error"

// LINE-N10 (spec 11 กฎ 25, AC-368): portal `affiliate/line/complete` — ยืนยัน OTP/สมัคร affiliate สำเร็จฝั่ง backend แต่ response หาย
// → กดซ้ำได้ error → refresh pending token ครั้งเดียว แล้วตัดสินจาก `GET /affiliate/me` (25c ข้อ 1) / อีเมลใน token ใหม่ (ข้อ 2) / refresh 401 (ข้อ 3)
// mock แบบ `affiliate-line.test.ts`: `medusaFetch`, `sdk.client.fetch` (`/affiliate/me`), cookies, `redirect`
const medusaFetch = vi.fn()
const clientFetch = vi.fn()
const cookieSet = vi.fn()
const cookieDelete = vi.fn()
const setPending = vi.fn()
const getPending = vi.fn()
const removePending = vi.fn()
const redirectTo = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => clientFetch(...a) } } }))
vi.mock("next/headers", () => ({
  cookies: async () => ({ set: cookieSet, get: () => undefined, delete: cookieDelete }),
  headers: async () => ({ get: () => null }),
}))
vi.mock("@lib/data/cookies", () => ({
  setLinePendingToken: (...a: unknown[]) => setPending(...a),
  getLinePendingToken: (...a: unknown[]) => getPending(...a),
  removeLinePendingToken: (...a: unknown[]) => removePending(...a),
}))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    redirectTo(url)
    throw Object.assign(new Error("NEXT_REDIRECT"), { url })
  },
}))

const jwt = (payload: Record<string, unknown>) => `h.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.s`

const EMAIL = "n10-fixture@example.com"
const PENDING = jwt({ actor_id: "", user_metadata: { name: "แอฟ LINE" } })
const FRESH_AFFILIATE = jwt({ actor_id: "aff_n10", user_metadata: { email: EMAIL, name: "แอฟ LINE" } })
const FRESH_WITH_EMAIL = jwt({ actor_id: "", user_metadata: { email: EMAIL, name: "แอฟ LINE" } })
const FRESH_NO_EMAIL = jwt({ actor_id: "", user_metadata: { name: "แอฟ LINE" } })
const SECRETS = [EMAIL, PENDING, FRESH_AFFILIATE, FRESH_WITH_EMAIL, FRESH_NO_EMAIL, "123456"]

const apiError = (over: Partial<{ status: number; type: string | null; code: string | null; message: string }> = {}) =>
  new MedusaApiError({ status: 400, type: "invalid_data", code: null, message: "x", ...over })
const codeError = (code: string) => apiError({ code, message: code })
const unauthorized = () => apiError({ status: 401, type: "unauthorized", message: "Unauthorized" })
const meUnauthorized = () => Object.assign(new Error("Unauthorized"), { status: 401 })
const meBoom = () => Object.assign(new Error("boom"), { status: 500 })

const form = (values: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries({ country_code: "th", ...values })) f.set(k, v)
  return f
}

const redirected = async (promise: Promise<unknown>) => {
  await expect(promise).rejects.toThrow("NEXT_REDIRECT")
  return redirectTo.mock.calls.at(-1)?.[0]
}

const sessionSetTo = (token: string) =>
  cookieSet.mock.calls.some(([name, value]) => name === "_affiliate_jwt" && value === token)
const sessionSet = () => cookieSet.mock.calls.some(([name]) => name === "_affiliate_jwt")
// ขั้นอัปเอกสารหลังสมัคร (KYC-6c1) — ตั้งหลัง setSession (setSession ลบ cookie นี้)
const documentsPendingSet = () => cookieSet.mock.calls.some(([name, value]) => name === "_affiliate_documents_pending" && value === "1")
const calls = (path: string) => medusaFetch.mock.calls.filter(([p]) => p === path)

const confirm = async (extra: Record<string, string> = {}) => {
  const { confirmAffiliateLineEmailCode } = await import("@lib/data/affiliate-portal")
  return confirmAffiliateLineEmailCode(null, form({ code: "123456", ...extra }))
}

const register = async (extra: Record<string, string> = {}) => {
  const { registerAffiliateWithLine } = await import("@lib/data/affiliate-portal")
  // KYC-6b1 (spec 13 AC-444): ฟอร์มสมัครด้วย LINE ส่งช่องผู้รับเงินชุดใหม่ (ไม่มี `name`)
  return registerAffiliateWithLine(null, lineRegisterFormData({ code: "ann-line", ...extra }))
}

const warn = vi.fn()

beforeEach(() => {
  for (const fn of [medusaFetch, clientFetch, cookieSet, cookieDelete, setPending, getPending, removePending, redirectTo, warn]) {
    fn.mockReset()
  }
  getPending.mockResolvedValue(PENDING)
  vi.spyOn(console, "warn").mockImplementation((...a: unknown[]) => warn(...a))
})

// (6) log มีแค่ประเภทเหตุ — ไม่มีอีเมล/token/OTP ของ fixture (กฎ 6, 25d)
afterEach(() => {
  const logged = JSON.stringify(warn.mock.calls)
  for (const secret of SECRETS) expect(logged.includes(secret)).toBe(false)
})

const TRIGGERS = ["LINE_EMAIL_VERIFICATION_INVALID", "LINE_EMAIL_NOT_ALLOWED"] as const
const developResult = (code: (typeof TRIGGERS)[number]) =>
  code === "LINE_EMAIL_VERIFICATION_INVALID"
    ? { state: "invalid", fieldErrors: { code: LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_VERIFICATION_INVALID } }
    : { state: "error", error: LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_NOT_ALLOWED }

describe.each(TRIGGERS)("confirmAffiliateLineEmailCode กู้ต่อเมื่อ confirm ได้ %s (กฎ 25a, 25c)", (trigger) => {
  it("(1) refresh → token ใหม่ + /affiliate/me 200 → `_affiliate_jwt` = token ใหม่, ลบ pending, ไป portal; ไม่สมัครซ้ำ", async () => {
    medusaFetch.mockRejectedValueOnce(codeError(trigger)).mockResolvedValueOnce({ token: FRESH_AFFILIATE })
    clientFetch.mockResolvedValue({ affiliate: { id: "aff_n10" } })
    expect(await redirected(confirm())).toBe("/th/affiliate")
    expect(calls("/auth/token/refresh")).toEqual([["/auth/token/refresh", undefined, { authorization: `Bearer ${PENDING}` }]])
    expect(clientFetch.mock.calls[0][0]).toBe("/affiliate/me")
    expect(clientFetch.mock.calls[0][1].headers).toEqual({ authorization: `Bearer ${FRESH_AFFILIATE}` })
    expect(sessionSetTo(FRESH_AFFILIATE)).toBe(true)
    expect(removePending).toHaveBeenCalledWith("affiliate")
    expect(calls("/affiliate/register")).toHaveLength(0)
    expect(setPending).not.toHaveBeenCalled()
  })

  it("(1) return_to ที่ปลอดภัย → ปลายทางนั้น; ไม่ปลอดภัย → /th/affiliate", async () => {
    clientFetch.mockResolvedValue({ affiliate: { id: "aff_n10" } })
    medusaFetch.mockRejectedValueOnce(codeError(trigger)).mockResolvedValueOnce({ token: FRESH_AFFILIATE })
    expect(await redirected(confirm({ return_to: "/th/affiliate/payouts" }))).toBe("/th/affiliate/payouts")
    medusaFetch.mockRejectedValueOnce(codeError(trigger)).mockResolvedValueOnce({ token: FRESH_AFFILIATE })
    expect(await redirected(confirm({ return_to: "//evil.example" }))).toBe("/th/affiliate")
  })

  it("(2) token ใหม่มีอีเมล + /affiliate/me 401 → pending ใหม่ → ขั้นชื่อ + รหัสแนะนำ (คง return_to); ไม่ตั้ง session ไม่ลบ pending", async () => {
    medusaFetch.mockRejectedValueOnce(codeError(trigger)).mockResolvedValueOnce({ token: FRESH_WITH_EMAIL })
    clientFetch.mockRejectedValue(meUnauthorized())
    expect(await redirected(confirm())).toBe("/th/affiliate/line/complete")
    expect(setPending).toHaveBeenCalledWith(FRESH_WITH_EMAIL, "affiliate")
    expect(sessionSet()).toBe(false)
    expect(removePending).not.toHaveBeenCalled()

    medusaFetch.mockRejectedValueOnce(codeError(trigger)).mockResolvedValueOnce({ token: FRESH_WITH_EMAIL })
    expect(await redirected(confirm({ return_to: "/th/affiliate/payouts" }))).toBe(
      "/th/affiliate/line/complete?return_to=%2Fth%2Faffiliate%2Fpayouts"
    )
  })

  it("(3) refresh 401 → หน้า login ของ portal line_error=expired + ลบ pending", async () => {
    medusaFetch.mockRejectedValueOnce(codeError(trigger)).mockRejectedValueOnce(unauthorized())
    expect(await redirected(confirm())).toBe("/th/affiliate/login?line_error=expired")
    expect(removePending).toHaveBeenCalledWith("affiliate")
    expect(sessionSet()).toBe(false)
  })

  const fallbacks: [string, () => void][] = [
    ["refresh 500", () => medusaFetch.mockRejectedValueOnce(apiError({ status: 500, type: "unknown_error" }))],
    ["refresh network", () => medusaFetch.mockRejectedValueOnce(new TypeError("fetch failed"))],
    ["refresh resolve undefined", () => medusaFetch.mockResolvedValueOnce(undefined)],
    ["refresh token ว่าง", () => medusaFetch.mockResolvedValueOnce({ token: "" })],
    [
      "token ใหม่ไม่มีอีเมล + /affiliate/me 401",
      () => {
        medusaFetch.mockResolvedValueOnce({ token: FRESH_NO_EMAIL })
        clientFetch.mockRejectedValue(meUnauthorized())
      },
    ],
    [
      "/affiliate/me 500",
      () => {
        medusaFetch.mockResolvedValueOnce({ token: FRESH_WITH_EMAIL })
        clientFetch.mockRejectedValue(meBoom())
      },
    ],
  ]

  it.each(fallbacks)("(3) %s → ผลเดิมของ code นั้น, refresh 1 ครั้ง, ไม่ตั้ง session/pending", async (_name, arrange) => {
    medusaFetch.mockRejectedValueOnce(codeError(trigger))
    arrange()
    expect(await confirm()).toEqual(developResult(trigger))
    expect(calls("/auth/token/refresh")).toHaveLength(1)
    expect(sessionSet()).toBe(false)
    expect(setPending).not.toHaveBeenCalled()
    expect(redirectTo).not.toHaveBeenCalled()
  })
})

describe("confirmAffiliateLineEmailCode code อื่นไม่กู้ (กฎ 25d)", () => {
  it.each(["LINE_EMAIL_VERIFICATION_EXPIRED", "LINE_EMAIL_VERIFICATION_LOCKED", "LINE_LINK_BUSY"])(
    "(4) %s → ไม่ refresh ผลเท่า develop",
    async (code) => {
      const { lineFormErrorOf } = await import("@lib/util/line-form-error")
      const expected = lineFormErrorOf(codeError(code), "x")
      medusaFetch.mockRejectedValueOnce(codeError(code))
      const result = await confirm()
      expect(result).toEqual(
        "fieldErrors" in expected
          ? { state: "invalid", fieldErrors: expected.fieldErrors }
          : { state: "error", error: (expected as { error: string }).error }
      )
      expect(calls("/auth/token/refresh")).toHaveLength(0)
      expect(clientFetch).not.toHaveBeenCalled()
    }
  )
})

const ALREADY = "Request already authenticated as an affiliate."
const GENERIC = "สมัครไม่สำเร็จ รหัสแนะนำนี้อาจถูกใช้แล้ว กรุณาเลือกรหัสอื่น"

describe("registerAffiliateWithLine กู้ต่อเมื่อสมัครไปแล้วแต่ response หาย (กฎ 25b, 25c)", () => {
  // LINE-N12 (กฎ 27, AC-459 (1)): กู้สำเร็จไม่ redirect — ทำเหมือนสมัครสำเร็จรอบแรก ให้ `register-upload.tsx` อัปไฟล์ที่เลือกไว้ต่อ
  it("(5) 400 ไม่มี code 'already authenticated' → refresh → /affiliate/me 200 → `_affiliate_jwt`, ลบ pending, ขั้นอัปเอกสาร, คืน { registered: true } ไม่ redirect", async () => {
    medusaFetch.mockRejectedValueOnce(apiError({ message: ALREADY })).mockResolvedValueOnce({ token: FRESH_AFFILIATE })
    clientFetch.mockResolvedValue({ affiliate: { id: "aff_n10" } })
    expect(await register()).toEqual({ registered: true })
    expect(redirectTo).not.toHaveBeenCalled()
    expect(calls("/auth/token/refresh")).toEqual([["/auth/token/refresh", undefined, { authorization: `Bearer ${PENDING}` }]])
    expect(clientFetch.mock.calls[0][1].headers).toEqual({ authorization: `Bearer ${FRESH_AFFILIATE}` })
    expect(sessionSetTo(FRESH_AFFILIATE)).toBe(true)
    expect(removePending).toHaveBeenCalledWith("affiliate")
    expect(documentsPendingSet()).toBe(true)
    expect(calls("/affiliate/register")).toHaveLength(1)
    expect(warn).toHaveBeenCalledWith("LINE login", { reason: "affiliate_register_recovered" })
  })

  it("(5) return_to ที่ปลอดภัย → ไม่ redirect เอง (ปลายทางให้ finishAffiliateRegistration ตัดสินจาก return_to ของฟอร์ม)", async () => {
    medusaFetch.mockRejectedValueOnce(apiError({ message: ALREADY })).mockResolvedValueOnce({ token: FRESH_AFFILIATE })
    clientFetch.mockResolvedValue({ affiliate: { id: "aff_n10" } })
    expect(await register({ return_to: "/th/affiliate/payouts" })).toEqual({ registered: true })
    expect(redirectTo).not.toHaveBeenCalled()
  })

  it("(5) refresh 401 → expired + ลบ pending", async () => {
    medusaFetch.mockRejectedValueOnce(apiError({ message: ALREADY })).mockRejectedValueOnce(unauthorized())
    expect(await redirected(register())).toBe("/th/affiliate/login?line_error=expired")
    expect(removePending).toHaveBeenCalledWith("affiliate")
  })

  const fallbacks: [string, () => void][] = [
    [
      "/affiliate/me 401 (ไม่ใช้ข้อ 2 แม้มีอีเมล)",
      () => {
        medusaFetch.mockResolvedValueOnce({ token: FRESH_WITH_EMAIL })
        clientFetch.mockRejectedValue(meUnauthorized())
      },
    ],
    ["refresh 500", () => medusaFetch.mockRejectedValueOnce(apiError({ status: 500, type: "unknown_error" }))],
    ["refresh network", () => medusaFetch.mockRejectedValueOnce(new TypeError("fetch failed"))],
    ["refresh resolve undefined", () => medusaFetch.mockResolvedValueOnce(undefined)],
    [
      "/affiliate/me 500",
      () => {
        medusaFetch.mockResolvedValueOnce({ token: FRESH_AFFILIATE })
        clientFetch.mockRejectedValue(meBoom())
      },
    ],
  ]

  it.each(fallbacks)("(5) %s → ข้อความ generic เดิม (ฟอร์มต้องมี JS — ไม่คืน values), refresh 1 ครั้ง", async (_name, arrange) => {
    medusaFetch.mockRejectedValueOnce(apiError({ message: ALREADY }))
    arrange()
    expect(await register()).toEqual({ error: GENERIC })
    expect(calls("/auth/token/refresh")).toHaveLength(1)
    expect(sessionSet()).toBe(false)
    expect(documentsPendingSet()).toBe(false)
    expect(setPending).not.toHaveBeenCalled()
    expect(redirectTo).not.toHaveBeenCalled()
  })

  it("(5) รหัสซ้ำ 'Affiliate with code: …' + /affiliate/me 401 → ข้อความ generic เดิม", async () => {
    medusaFetch
      .mockRejectedValueOnce(apiError({ message: "Affiliate with code: ann-line, already exists." }))
      .mockResolvedValueOnce({ token: FRESH_WITH_EMAIL })
    clientFetch.mockRejectedValue(meUnauthorized())
    expect(await register()).toEqual({ error: GENERIC })
    expect(calls("/auth/token/refresh")).toHaveLength(1)
  })
})

describe("registerAffiliateWithLine error อื่นไม่กู้ (กฎ 25d)", () => {
  it("(5) 401 → expired ไม่ refresh", async () => {
    medusaFetch.mockRejectedValueOnce(unauthorized())
    expect(await redirected(register())).toBe("/th/affiliate/login?line_error=expired")
    expect(calls("/auth/token/refresh")).toHaveLength(0)
  })

  it("(5) AFFILIATE_CODE_RESERVED → ใต้ช่อง code ไม่ refresh", async () => {
    medusaFetch.mockRejectedValueOnce(apiError({ code: "AFFILIATE_CODE_RESERVED" }))
    expect(await register()).toEqual({ fieldErrors: { code: AFFILIATE_RESERVED_CODE_MESSAGE } })
    expect(calls("/auth/token/refresh")).toHaveLength(0)
  })

  it.each([
    ["LINE_EMAIL_ACCOUNT_EXISTS", apiError({ code: "LINE_EMAIL_ACCOUNT_EXISTS" })],
    ["unique email ไม่มี code", apiError({ message: "Affiliate with email: someone@example.com, already exists." })],
  ])("(5) อีเมลซ้ำ %s → email_exists ไม่ refresh", async (_name, error) => {
    medusaFetch.mockRejectedValueOnce(error)
    expect(await redirected(register())).toBe("/th/affiliate/login?line_error=email_exists")
    expect(calls("/auth/token/refresh")).toHaveLength(0)
    expect(AFFILIATE_EMAIL_EXISTS_MESSAGE).toBeTruthy()
  })

  it("(5) LINE_EMAIL_NOT_VERIFIED → ข้อความไทยของ code ไม่ refresh", async () => {
    medusaFetch.mockRejectedValueOnce(codeError("LINE_EMAIL_NOT_VERIFIED"))
    expect(await register()).toEqual({ error: LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_NOT_VERIFIED })
    expect(calls("/auth/token/refresh")).toHaveLength(0)
  })

  it("status อื่นที่ไม่ใช่ 400 (500) → ข้อความ generic ไม่ refresh", async () => {
    medusaFetch.mockRejectedValueOnce(apiError({ status: 500, type: "unknown_error" }))
    expect(await register()).toEqual({ error: GENERIC })
    expect(calls("/auth/token/refresh")).toHaveLength(0)
  })
})
