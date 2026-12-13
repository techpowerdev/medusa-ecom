import { beforeEach, describe, expect, it, vi } from "vitest"

import { LINE_EMAIL_ERROR_MESSAGES, LINE_SIGNUP_RETRY_MESSAGE } from "@lib/util/line-login-messages"
import { lineFormErrorOf } from "@lib/util/line-form-error"
import { MedusaApiError } from "@lib/util/medusa-api-error"

// LINE-N8 (spec 11 กฎ 24, AC-366 (1)–(5); Q-R61-5 = ก): ยืนยัน OTP สำเร็จแล้วแต่สร้าง customer ล้ม → กดยืนยันซ้ำได้
// `LINE_EMAIL_VERIFICATION_INVALID` (OTP ใช้แล้ว — กฎ 7c; ของจริง) หรือ `LINE_EMAIL_NOT_ALLOWED` (กฎ 7a) → refresh pending token แล้วกู้ต่อ; `signUpWithLine` ของจริง (เห็น `POST /store/customers`) — mock แค่ fetch/cookie/session/redirect
const medusaFetch = vi.fn()
const establishCustomerSession = vi.fn()
const getLinePendingToken = vi.fn()
const removeLinePendingToken = vi.fn()
const redirect = vi.fn((url: string) => {
  throw Object.assign(new Error("NEXT_REDIRECT"), { url })
})

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }))
vi.mock("@lib/config", () => ({ sdk: {} }))
vi.mock("@lib/data/cookies", () => ({
  setLinePendingToken: vi.fn(),
  getLinePendingToken: (...a: unknown[]) => getLinePendingToken(...a),
  removeLinePendingToken: (...a: unknown[]) => removeLinePendingToken(...a),
}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/data/customer-session", () => ({
  establishCustomerSession: (...a: unknown[]) => establishCustomerSession(...a),
  currentSessionCustomerId: vi.fn(),
  clearCustomerSession: vi.fn(),
}))

const jwt = (payload: Record<string, unknown>) => `h.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.s`

const EMAIL = "n8-fixture@example.com"
const pending = jwt({ actor_id: "", user_metadata: { name: "ลูกค้า LINE" } })
const freshLinked = jwt({ actor_id: "cus_1", user_metadata: { email: EMAIL, name: "ลูกค้า LINE" } })
const freshWithEmail = jwt({ actor_id: "", user_metadata: { email: EMAIL, name: "ลูกค้า LINE" } })
const freshNoEmail = jwt({ actor_id: "", user_metadata: { name: "ลูกค้า LINE" } })
const sessionToken = "session-token-n8"

const codeError = (code: string) => new MedusaApiError({ status: 400, type: "invalid_data", code, message: code })
const TRIGGERS = ["LINE_EMAIL_VERIFICATION_INVALID", "LINE_EMAIL_NOT_ALLOWED"] as const
type Trigger = (typeof TRIGGERS)[number]

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [k, v] of Object.entries(fields)) data.set(k, v)
  return data
}

const confirm = async () => {
  const { confirmLineEmailCode } = await import("@lib/data/line-auth")
  return confirmLineEmailCode(null, form({ country_code: "th", code: "123456", return_to: "/th/store" }))
}

const redirectedTo = async (promise: Promise<unknown>) => {
  try {
    await promise
  } catch (error) {
    return (error as { url?: string }).url
  }
  throw new Error("expected redirect")
}

/** route → ผล (ค่า = response, Error = throw) */
const routes = (table: Record<string, unknown>) =>
  medusaFetch.mockImplementation(async (path: string) => {
    if (!(path in table)) throw new Error(`unexpected ${path}`)
    const value = table[path]
    if (value instanceof Error) throw value
    return value
  })

const callsTo = (path: string) => medusaFetch.mock.calls.filter(([p]) => p === path)

/** ผลเดิม (ก่อน LINE-N8) ของ confirm ที่ได้ code นั้น — `lineFormErrorOf` → state ของฟอร์ม */
const formerState = (code: string) => {
  const expected = lineFormErrorOf(codeError(code), "test")
  return "fieldErrors" in expected
    ? { state: "invalid", fieldErrors: expected.fieldErrors }
    : { state: "error", error: (expected as { error: string }).error }
}

describe.each(TRIGGERS)("confirmLineEmailCode — LINE-N8 กู้ต่อหลัง %s (กฎ 24)", (trigger: Trigger) => {
  const notAllowed = () => codeError(trigger)

  beforeEach(() => {
    for (const fn of [medusaFetch, establishCustomerSession, getLinePendingToken, removeLinePendingToken, redirect]) fn.mockClear()
    medusaFetch.mockReset()
    establishCustomerSession.mockReset()
    getLinePendingToken.mockResolvedValue(pending)
    vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  it("(1) 24a token ใหม่มี actor_id → ตั้ง session ด้วย token นั้น ลบ pending ไปปลายทาง ไม่สร้าง customer", async () => {
    routes({ "/store/customers/line-email/confirm": notAllowed(), "/auth/token/refresh": { token: freshLinked } })
    expect(await redirectedTo(confirm())).toBe("/th/store")
    expect(medusaFetch).toHaveBeenCalledWith("/auth/token/refresh", undefined, { authorization: `Bearer ${pending}` })
    expect(establishCustomerSession).toHaveBeenCalledWith(freshLinked, null)
    expect(removeLinePendingToken).toHaveBeenCalled()
    expect(callsTo("/store/customers")).toHaveLength(0)
    expect(callsTo("/auth/token/refresh")).toHaveLength(1)
  })

  it("(2) 24b ไม่มี actor_id แต่มีอีเมล → POST /store/customers ด้วยอีเมลนั้น + token ใหม่ → ลบ pending ไปปลายทาง", async () => {
    let refreshes = 0
    medusaFetch.mockImplementation(async (path: string) => {
      if (path === "/store/customers/line-email/confirm") throw notAllowed()
      if (path === "/auth/token/refresh") return { token: refreshes++ === 0 ? freshWithEmail : sessionToken }
      if (path === "/store/customers") return { customer: { id: "cus_1" } }
      throw new Error(`unexpected ${path}`)
    })
    expect(await redirectedTo(confirm())).toBe("/th/store")
    expect(callsTo("/store/customers")).toEqual([
      ["/store/customers", { email: EMAIL, first_name: "ลูกค้า LINE" }, { authorization: `Bearer ${freshWithEmail}` }],
    ])
    expect(establishCustomerSession).toHaveBeenCalledWith(sessionToken, null)
    expect(removeLinePendingToken).toHaveBeenCalled()
  })

  it("(2) 24b POST /store/customers 500 → LINE_SIGNUP_RETRY_MESSAGE คง pending", async () => {
    routes({
      "/store/customers/line-email/confirm": notAllowed(),
      "/auth/token/refresh": { token: freshWithEmail },
      "/store/customers": new MedusaApiError({ status: 500, type: "unknown_error", message: "x" }),
    })
    await expect(confirm()).resolves.toEqual({ state: "error", error: LINE_SIGNUP_RETRY_MESSAGE })
    expect(removeLinePendingToken).not.toHaveBeenCalled()
    expect(establishCustomerSession).not.toHaveBeenCalled()
  })

  it("(3) 24c refresh 401 → line_error=expired", async () => {
    routes({
      "/store/customers/line-email/confirm": notAllowed(),
      "/auth/token/refresh": new MedusaApiError({ status: 401, type: "unauthorized", message: "Unauthorized" }),
    })
    expect(await redirectedTo(confirm())).toBe("/th/account?line_error=expired")
    expect(callsTo("/auth/token/refresh")).toHaveLength(1)
  })

  it.each([
    ["token ใหม่ไม่มีอีเมล", { token: freshNoEmail }],
    ["refresh 500", new MedusaApiError({ status: 500, type: "unknown_error", message: "x" })],
    ["refresh network", new TypeError("fetch failed")],
  ])("(3) 24c %s → ข้อความเดิมของ code นั้น refresh 1 ครั้ง", async (_n, refresh) => {
    routes({ "/store/customers/line-email/confirm": notAllowed(), "/auth/token/refresh": refresh })
    await expect(confirm()).resolves.toEqual(formerState(trigger))
    expect(callsTo("/auth/token/refresh")).toHaveLength(1)
    expect(callsTo("/store/customers")).toHaveLength(0)
    expect(removeLinePendingToken).not.toHaveBeenCalled()
  })


  it("(5) log มีแค่ประเภทเหตุ ไม่มีอีเมล/token ของ fixture", async () => {
    const run = async (table: Record<string, unknown>) => {
      routes(table)
      await confirm().catch(() => undefined)
    }
    await run({ "/store/customers/line-email/confirm": notAllowed(), "/auth/token/refresh": { token: freshLinked } })
    await run({ "/store/customers/line-email/confirm": notAllowed(), "/auth/token/refresh": { token: freshNoEmail } })
    await run({
      "/store/customers/line-email/confirm": notAllowed(),
      "/auth/token/refresh": { token: freshWithEmail },
      "/store/customers": new MedusaApiError({ status: 500, type: "unknown_error", message: "x" }),
    })
    const logged = JSON.stringify(vi.mocked(console.warn).mock.calls)
    expect(logged).toContain("otp_confirm_recovered")
    expect(logged).toContain("otp_confirm_recover_failed")
    for (const secret of [EMAIL, pending, freshLinked, freshWithEmail, freshNoEmail, "123456"]) {
      expect(logged).not.toContain(secret)
    }
  })
})

describe("confirmLineEmailCode — code อื่นไม่กู้ (กฎ 24d)", () => {
  beforeEach(() => {
    medusaFetch.mockReset()
    getLinePendingToken.mockResolvedValue(pending)
    vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  it("(4) INVALID จากรหัสผิดจริง (token ใหม่ไม่มีอีเมล/actor) → error ที่ช่องรหัสแบบเดิม refresh 1 ครั้ง", async () => {
    routes({ "/store/customers/line-email/confirm": codeError("LINE_EMAIL_VERIFICATION_INVALID"), "/auth/token/refresh": { token: freshNoEmail } })
    await expect(confirm()).resolves.toEqual({
      state: "invalid",
      fieldErrors: { code: LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_VERIFICATION_INVALID },
    })
    expect(callsTo("/auth/token/refresh")).toHaveLength(1)
  })

  it.each(["LINE_EMAIL_VERIFICATION_EXPIRED", "LINE_EMAIL_VERIFICATION_LOCKED", "LINE_LINK_BUSY"])(
    "(4) confirm ได้ %s → ไม่ refresh และได้ผลเท่ากับ lineFormErrorOf (พฤติกรรมเดิม)",
    async (code) => {
      routes({ "/store/customers/line-email/confirm": codeError(code) })
      await expect(confirm()).resolves.toEqual(formerState(code))
      expect(callsTo("/auth/token/refresh")).toHaveLength(0)
    }
  )
})
