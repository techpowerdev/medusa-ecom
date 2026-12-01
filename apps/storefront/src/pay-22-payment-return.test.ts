import { FetchError } from "@medusajs/js-sdk"
import { loginNoticeRedirect } from "@lib/util/login-notice"
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

// PAY-22 (spec 06 กฎข้อ 25, AC-35): `/api/payment-return` — ตัวพิมพ์ของ redirect_status, failed + 401/403 → login กลับขั้น payment,
// succeeded + 401/403 → notice payment_received (CORE-95), 401 ล้าง JWT ด้วย expireSession + notice session_expired (CORE-102 กฎข้อ 164a)
const fetch = vi.fn()
const placeOrder = vi.fn()
const setCartCookie = vi.fn()
const expireSession = vi.fn()
const getAuthHeaders = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => fetch(...a) } } }))
vi.mock("@lib/data/cart", () => ({ placeOrder: (...a: unknown[]) => placeOrder(...a) }))
vi.mock("@lib/data/active-cart", () => ({ setCartCookie: (...a: unknown[]) => setCartCookie(...a) }))
vi.mock("@lib/data/cookies", () => ({ getAuthHeaders: () => getAuthHeaders() }))
vi.mock("@lib/data/session", () => ({ expireSession: (...a: unknown[]) => expireSession(...a) }))
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }))

const ORIGIN = "http://shop.test"
const request = (status: string | null, country: string | null = "th") => {
  const params = new URLSearchParams({
    cart_id: "cart_pay",
    payment_intent: "pi_1",
    payment_intent_client_secret: "sec_1",
  })
  if (country) params.set("country_code", country)
  if (status !== null) params.set("redirect_status", status)
  return new NextRequest(`${ORIGIN}/api/payment-return?${params}`)
}
const locationOf = async (req: NextRequest) => {
  const { GET } = await import("./app/api/payment-return/route")
  return (await GET(req)).headers.get("location")
}

const PAYMENT_LOGIN = `${ORIGIN}/th/account?return_to=%2Fth%2Fcheckout%3Fstep%3Dpayment`
const REVIEW_LOGIN = `${ORIGIN}/th/account?return_to=%2Fth%2Fcheckout%3Fstep%3Dreview%26cart_id%3Dcart_pay`
const PAID_LOGIN = `${ORIGIN}/th/account?notice=payment_received`
const EXPIRED = "notice=session_expired"

beforeEach(() => {
  for (const fn of [fetch, placeOrder, setCartCookie, expireSession, getAuthHeaders]) fn.mockReset()
  getAuthHeaders.mockResolvedValue({ authorization: "Bearer tok" })
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("อ่าน cart ได้ 401/403 (กฎข้อ 25b–d)", () => {
  const expected = (status: number, redirect: string | null) => {
    if (redirect === "succeeded") return PAID_LOGIN // (c)/(d): คง payment_received ตัวเดียว (กฎข้อ 164g)
    const base = redirect?.toLowerCase() === "failed" ? PAYMENT_LOGIN : REVIEW_LOGIN
    return status === 401 ? `${base}&${EXPIRED}` : base
  }

  for (const status of [401, 403]) {
    for (const redirect of ["failed", "FAILED", "succeeded", null]) {
      it(`${status} × redirect_status=${redirect ?? "(ไม่มีค่า)"} → ${expected(status, redirect)}`, async () => {
        fetch.mockRejectedValue(new FetchError("x", "Unauthorized", status))
        const location = await locationOf(request(redirect))
        expect(location).toBe(expected(status, redirect))
        expect(location).not.toContain("sec_1")
        expect(setCartCookie).not.toHaveBeenCalled()
        expect(placeOrder).not.toHaveBeenCalled()
        // (d): 401 เท่านั้นที่ล้าง JWT — 403 (token ใช้ได้แต่ไม่มีสิทธิ์) คงไว้
        expect(expireSession).toHaveBeenCalledTimes(status === 401 ? 1 : 0)
      })
    }
  }

  it("succeeded + 401 → login แล้วไป /th/account/orders (helper ของ CORE-95)", async () => {
    fetch.mockRejectedValue(new FetchError("x", "Unauthorized", 401))
    const location = new URL((await locationOf(request("succeeded")))!)
    const form = new URLSearchParams(location.search)
    form.set("country_code", "th")
    expect(loginNoticeRedirect(form)).toBe("/th/account/orders")
  })

  // กฎข้อ 164: session_expired = มี `_medusa_jwt` แต่ใช้ไม่ได้ — ไม่มี JWT เลย (เช่น logout ระหว่าง 3DS) = หน้า login ตามเดิม (แบบ /api/session-expired)
  it("ไม่มี JWT + 401 → หน้า login ตามเดิม ไม่ล้าง/ไม่มี notice session_expired", async () => {
    getAuthHeaders.mockResolvedValue({})
    fetch.mockRejectedValue(new FetchError("x", "Unauthorized", 401))
    expect(await locationOf(request("failed"))).toBe(PAYMENT_LOGIN)
    expect(await locationOf(request(null))).toBe(REVIEW_LOGIN)
    expect(await locationOf(request("succeeded"))).toBe(PAID_LOGIN)
    expect(expireSession).not.toHaveBeenCalled()
  })

  it("ไม่มี country_code + 401 → /account (middleware เลือกประเทศ) พร้อม notice", async () => {
    fetch.mockRejectedValue(new FetchError("x", "Unauthorized", 401))
    expect(await locationOf(request(null, null))).toBe(`${ORIGIN}/account?${EXPIRED}`)
    expect(await locationOf(request("succeeded", null))).toBe(`${ORIGIN}/account?notice=payment_received`)
  })
})

describe("ตัวพิมพ์ของ redirect_status (กฎข้อ 25a)", () => {
  it("FAILED + อ่าน cart 5xx → step=payment (ไม่ใช่ review) และไม่ล้าง session", async () => {
    fetch.mockRejectedValue(new FetchError("x", "Internal Server Error", 500))
    expect(await locationOf(request("FAILED"))).toBe(`${ORIGIN}/th/checkout?step=payment`)
    expect(expireSession).not.toHaveBeenCalled()
    expect(setCartCookie).not.toHaveBeenCalled()
  })

  it("FAILED + session ตรง → ขั้น payment ไม่ complete cart", async () => {
    fetch.mockResolvedValue({
      cart: { payment_collection: { payment_sessions: [{ data: { id: "pi_1", client_secret: "sec_1" } }] } },
    })
    const location = await locationOf(request("FAILED"))
    expect(location).toMatch(new RegExp(`^${ORIGIN}/th/checkout\\?step=payment&`))
    expect(placeOrder).not.toHaveBeenCalled()
    expect(setCartCookie).toHaveBeenCalledWith("cart_pay")
  })
})
