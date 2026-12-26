// @vitest-environment jsdom
import { FetchError } from "@medusajs/js-sdk"
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { NextRequest } from "next/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { GENERIC_ERROR_MESSAGE, SIGN_IN_AGAIN_MESSAGE } from "@lib/util/error-message"
import { MedusaApiError } from "@lib/util/medusa-api-error"
import {
  LOGIN_NOTICE_PARAM,
  PAYMENT_RECEIVED,
  SESSION_EXPIRED,
  SESSION_EXPIRED_NOTICE,
  isSessionExpiredError,
  loginNoticeRedirect,
  readLoginNotice,
  ACCOUNT_CUSTOMER_FIELDS,
  SESSION_CHECK_COOKIE,
  safeLoginQuery,
  sessionExpiredLoginPath,
  sessionExpiredRoutePath,
  withSessionExpiredNotice,
} from "@lib/util/login-notice"

// CORE-102 (spec 01 กฎข้อ 164, AC-207): `_medusa_jwt` ยังอยู่แต่ backend ตอบ 401 (หมดอายุ/เปลี่ยน secret/ถูกเพิกถอน)
// → ล้าง cookie แล้วไปหน้า login พร้อม notice `session_expired` — ไม่เงียบ ไม่แสดงสถานะล็อกอินจาก cache
const search = vi.hoisted(() => ({ current: new URLSearchParams() }))
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT ${url}`)
})
const cookieJar = vi.hoisted(() => ({ jwt: "Bearer stale" as string | null, checked: false }))
const removeAuthToken = vi.fn(async () => {
  cookieJar.jwt = null
})
const revalidateTag = vi.fn()
const sdkFetch = vi.fn()
const cartCreate = vi.fn()
const createLineItem = vi.fn()
const retrieveCart = vi.hoisted(() => ({ cart: null as null | { id: string; region_id: string } }))

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => search.current,
  redirect: (url: string) => redirect(url),
  unstable_rethrow: (error: unknown) => {
    if (error instanceof Error && error.message.startsWith("REDIRECT ")) throw error
  },
}))
vi.mock("next/cache", () => ({ revalidateTag: (...a: unknown[]) => revalidateTag(...a) }))
// CORE-103: redirectIfStaleSession อ่าน path ปัจจุบันจาก header ของ middleware — ชุดนี้ไม่มี (path ใส่ return_to ทดสอบใน core-103)
vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  MEDUSA_PUBLISHABLE_KEY: "pk_test",
  sdk: {
    client: { fetch: (...a: unknown[]) => sdkFetch(...a) },
    auth: { login: vi.fn() },
    store: {
      cart: {
        create: (...a: unknown[]) => cartCreate(...a),
        createLineItem: (...a: unknown[]) => createLineItem(...a),
        update: vi.fn(),
      },
    },
  },
}))
vi.mock("@lib/data/cookies", () => ({
  // CORE-N34: cookie โค้ดที่รอใช้ (`_pending_promo`)
  getPendingPromoCookie: vi.fn().mockResolvedValue(undefined),
  removePendingPromoCookie: vi.fn(),
  getAuthHeaders: async () => (cookieJar.jwt ? { authorization: cookieJar.jwt } : {}),
  hasSessionCheckMarker: async () => cookieJar.checked,
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn(async (tag: string) => `${tag}-cache`),
  getCartId: vi.fn(async () => (retrieveCart.cart ? retrieveCart.cart.id : undefined)),
  removeAuthToken: () => removeAuthToken(),
  removeCartId: vi.fn(),
  setAuthToken: vi.fn(),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn(async () => ({ id: "reg_th" })) }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn(async () => null) }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("@lib/data/active-cart", () => ({ setCartCookie: vi.fn(), restoreActiveCart: vi.fn() }))
vi.mock("@lib/data/payment", () => ({ createPaymentSession: vi.fn() }))
vi.mock("@lib/util/server-cart", () => ({ activateCart: vi.fn(), buyFromPermalink: vi.fn() }))
vi.mock("@lib/util/site", () => ({ getRequestOrigin: () => "http://localhost:8000" }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const unauthorized = () => new FetchError("Unauthorized", "Unauthorized", 401)
const ADD_LOGIN_PATH = "/th/account?add_variant=variant_1&notice=session_expired"

beforeEach(() => {
  vi.clearAllMocks()
  cookieJar.jwt = "Bearer stale"
  cookieJar.checked = false
  retrieveCart.cart = null
  search.current = new URLSearchParams()
  vi.spyOn(console, "error").mockImplementation(() => {})
  // retrieveCart (GET /store/carts/:id) ใช้ sdk.client.fetch เดียวกัน — ไม่มี cart id จึงไม่ถูกเรียก
  sdkFetch.mockRejectedValue(unauthorized())
})

describe("helper (login-notice)", () => {
  it("ข้อความเป็นไทย ไม่ซ้ำกับข้อความ fallback เดิม", () => {
    expect(SESSION_EXPIRED_NOTICE).toBe("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่")
    expect(SESSION_EXPIRED_NOTICE).not.toBe(SIGN_IN_AGAIN_MESSAGE)
    expect(SESSION_EXPIRED_NOTICE).not.toBe(GENERIC_ERROR_MESSAGE)
  })

  it("withSessionExpiredNotice ต่อ notice ท้าย path ทั้งแบบมี/ไม่มี query", () => {
    expect(withSessionExpiredNotice("/th/account")).toBe("/th/account?notice=session_expired")
    expect(withSessionExpiredNotice("/th/account?add_variant=variant_1")).toBe(ADD_LOGIN_PATH)
  })

  it("sessionExpiredRoutePath ส่งรหัสประเทศเป็น query", () => {
    expect(sessionExpiredRoutePath("th")).toBe("/api/session-expired?country_code=th")
  })

  it("isSessionExpiredError: 401 ของ SDK และ medusaFetch เท่านั้น", () => {
    expect(isSessionExpiredError(unauthorized())).toBe(true)
    expect(isSessionExpiredError(new MedusaApiError({ status: 401, message: "Unauthorized" }))).toBe(true)
    expect(isSessionExpiredError(new FetchError("Forbidden", "Forbidden", 403))).toBe(false)
    expect(isSessionExpiredError(new FetchError("x", "Server Error", 500))).toBe(false)
    expect(isSessionExpiredError(null)).toBe(false)
  })

  it("notice session_expired อยู่ใน allow-list แต่ไม่ทำให้ login ไปหน้า orders (เฉพาะ payment_received)", () => {
    expect(readLoginNotice(SESSION_EXPIRED)).toBe(SESSION_EXPIRED)
    const form = new FormData()
    form.set(LOGIN_NOTICE_PARAM, SESSION_EXPIRED)
    form.set("country_code", "th")
    expect(loginNoticeRedirect(form)).toBeNull()
    form.set(LOGIN_NOTICE_PARAM, PAYMENT_RECEIVED)
    expect(loginNoticeRedirect(form)).toBe("/th/account/orders")
  })
})

describe("addToCart (PDP — server action)", () => {
  const add = async () =>
    (await import("@lib/data/cart")).addToCart({ variantId: "variant_1", quantity: 1, countryCode: "th" })

  it("สร้าง cart ได้ 401 → ล้าง JWT + revalidate customers แล้ว redirect หน้า login พร้อม variant และ notice", async () => {
    cartCreate.mockRejectedValue(unauthorized())
    await expect(add()).rejects.toThrow(`REDIRECT ${ADD_LOGIN_PATH}`)
    expect(removeAuthToken).toHaveBeenCalledTimes(1)
    expect(revalidateTag).toHaveBeenCalledWith("customers-cache", { expire: 0 })
  })

  it("เพิ่ม line ได้ 401 (cart เดิมจาก cache) → ทางเดียวกัน", async () => {
    retrieveCart.cart = { id: "cart_1", region_id: "reg_th" }
    sdkFetch.mockResolvedValue({ cart: retrieveCart.cart })
    createLineItem.mockRejectedValue(unauthorized())
    await expect(add()).rejects.toThrow(`REDIRECT ${ADD_LOGIN_PATH}`)
    expect(removeAuthToken).toHaveBeenCalledTimes(1)
  })

  it("error อื่น (500) → ไม่ล้าง JWT ไม่ redirect (คงพฤติกรรมเดิม)", async () => {
    cartCreate.mockRejectedValue(new FetchError("boom", "Server Error", 500))
    // PAY-36 (spec 06 กฎข้อ 36a): addToCart คืนผลแทน throw
    await expect(add()).resolves.toEqual({ error: "failed" })
    expect(redirect).not.toHaveBeenCalled()
    expect(removeAuthToken).not.toHaveBeenCalled()
  })
})

// CORE-104 (spec 01 กฎข้อ 165a แก้ใหม่): ปุ่มเพิ่มลงตะกร้า (JS) ส่ง path + query ของหน้าที่กดเป็น returnTo → หน้า login พก return_to
describe("addToCart พก return_to ของหน้าที่กด (CORE-104)", () => {
  const PDP = "/th/products/t-shirt?v_id=variant_1"
  const add = async (returnTo: string) =>
    (await import("@lib/data/cart")).addToCart({ variantId: "variant_1", quantity: 1, countryCode: "th", returnTo })

  it("ยังไม่ login → หน้า login พร้อม add_variant + return_to", async () => {
    cookieJar.jwt = null
    await expect(add(PDP)).rejects.toThrow(
      `REDIRECT /th/account?${new URLSearchParams({ add_variant: "variant_1", return_to: PDP })}`
    )
  })

  it("JWT ใช้ไม่ได้ (401) → หน้า login พร้อม return_to + notice=session_expired", async () => {
    cartCreate.mockRejectedValue(unauthorized())
    await expect(add(PDP)).rejects.toThrow(
      `REDIRECT /th/account?${new URLSearchParams({ add_variant: "variant_1", return_to: PDP })}&notice=session_expired`
    )
  })

  it("returnTo ไม่ปลอดภัย → ไม่พก return_to", async () => {
    cookieJar.jwt = null
    await expect(add("//evil.example/th")).rejects.toThrow(/^REDIRECT \/th\/account\?add_variant=variant_1$/)
  })
})

describe("POST /[countryCode]/cart/add (no-JS)", () => {
  const post = async () => {
    const { POST } = await import("./app/[countryCode]/(main)/cart/add/route")
    const form = new FormData()
    form.set("variant_id", "variant_1")
    const request = new NextRequest("http://localhost:8000/th/cart/add", { method: "POST", body: form })
    return POST(request, { params: Promise.resolve({ countryCode: "th" }) })
  }

  it("401 → ล้าง JWT แล้ว 303 ไปหน้า login พร้อม variant และ notice", async () => {
    cartCreate.mockRejectedValue(unauthorized())
    const res = await post()
    expect(res.status).toBe(303)
    expect(res.headers.get("location")).toBe(`http://localhost:8000${ADD_LOGIN_PATH}`)
    expect(removeAuthToken).toHaveBeenCalledTimes(1)
  })
})

describe("retrieveAccountCustomer (gate ของ layout /account)", () => {
  const retrieve = async () => (await import("@lib/data/customer")).retrieveAccountCustomer()

  it("อ่านสด (no-store) — 401 → null (slot login จัดการ redirect พร้อม query) ไม่ redirect ใน layout", async () => {
    await expect(retrieve()).resolves.toBeNull()
    expect(redirect).not.toHaveBeenCalled()
    expect(sdkFetch).toHaveBeenCalledWith(
      "/store/customers/me",
      expect.objectContaining({ cache: "no-store", headers: { authorization: "Bearer stale" } })
    )
  })

  it("review #691 B1: อ่านเฉพาะ field ที่ layout ใช้ — ไม่ join `*orders` (ทุก request ของ /account/** แบบ no-store)", async () => {
    sdkFetch.mockResolvedValueOnce({ customer: { id: "cus_1" } })
    await expect(retrieve()).resolves.toEqual({ id: "cus_1" })
    const fields = String(sdkFetch.mock.calls[0][1].query.fields)
    expect(fields).toBe(ACCOUNT_CUSTOMER_FIELDS)
    expect(fields).not.toContain("orders")
  })

  it("ไม่มี JWT → null ไม่ยิง backend", async () => {
    cookieJar.jwt = null
    await expect(retrieve()).resolves.toBeNull()
    expect(sdkFetch).not.toHaveBeenCalled()
  })
})

describe("redirectIfStaleSession (หน้า login ของ /account, /cart, /checkout)", () => {
  const gate = async (query?: URLSearchParams) =>
    (await import("@lib/data/session")).redirectIfStaleSession("th", query)

  it("401 → redirect route พร้อม country_code + query ที่ส่งมา (no-store, field ชุดเดียวกับ gate)", async () => {
    await expect(gate(new URLSearchParams({ return_to: "/th/g/abc" }))).rejects.toThrow(
      "REDIRECT /api/session-expired?country_code=th&return_to=%2Fth%2Fg%2Fabc"
    )
    expect(sdkFetch).toHaveBeenCalledWith(
      "/store/customers/me",
      expect.objectContaining({ cache: "no-store", query: { fields: ACCOUNT_CUSTOMER_FIELDS } })
    )
  })

  it("review #691 nit 2: มี marker (route เพิ่งตรวจแล้วไม่ใช่ 401) → ไม่ยิง backend ไม่ redirect ซ้ำ (กันวน)", async () => {
    cookieJar.checked = true
    await expect(gate()).resolves.toBeUndefined()
    expect(sdkFetch).not.toHaveBeenCalled()
    expect(redirect).not.toHaveBeenCalled()
  })

  it("token ใช้ได้ / 5xx / ไม่มี JWT → ไม่ redirect", async () => {
    sdkFetch.mockResolvedValueOnce({ customer: { id: "cus_1" } })
    await expect(gate()).resolves.toBeUndefined()
    sdkFetch.mockRejectedValueOnce(new FetchError("x", "Server Error", 500))
    await expect(gate()).resolves.toBeUndefined()
    cookieJar.jwt = null
    sdkFetch.mockClear()
    await expect(gate()).resolves.toBeUndefined()
    expect(sdkFetch).not.toHaveBeenCalled()
    expect(redirect).not.toHaveBeenCalled()
  })
})

describe("safeLoginQuery (qa #691 O2 — allow-list เดิม)", () => {
  const safe = (q: Record<string, string>) => safeLoginQuery(new URLSearchParams(q)).toString()

  it("คง return_to ที่ผ่าน readReturnTo, add_variant (+ quantity ที่ clamp), notice=payment_received", () => {
    expect(safe({ return_to: "/th/g/abc_D-1" })).toBe("return_to=%2Fth%2Fg%2Fabc_D-1")
    expect(safe({ add_variant: "variant_1", add_quantity: "500" })).toBe("add_variant=variant_1&add_quantity=100")
    expect(safe({ notice: "payment_received" })).toBe("notice=payment_received")
  })

  it("ทิ้ง open redirect, notice อื่น (รวม session_expired), key อื่น, add_variant ยาวผิดปกติ", () => {
    for (const return_to of ["https://evil.example", "//evil.example", "/th/account", "\\evil"]) {
      expect(safe({ return_to })).toBe("")
    }
    expect(safe({ notice: "session_expired" })).toBe("")
    expect(safe({ notice: "<script>" })).toBe("")
    expect(safe({ foo: "bar", country_code: "th" })).toBe("")
    expect(safe({ add_variant: "v".repeat(101) })).toBe("")
  })

  it("sessionExpiredLoginPath: เติม session_expired เว้นมี payment_received (กฎข้อ 151c)", () => {
    expect(sessionExpiredLoginPath("/th/account", new URLSearchParams())).toBe("/th/account?notice=session_expired")
    expect(sessionExpiredLoginPath("/th/account", new URLSearchParams({ return_to: "/th" }))).toBe(
      "/th/account?return_to=%2Fth&notice=session_expired"
    )
    expect(sessionExpiredLoginPath("/th/account", new URLSearchParams({ notice: "payment_received" }))).toBe(
      "/th/account?notice=payment_received"
    )
  })
})

describe("GET /api/session-expired", () => {
  const get = async (url = "http://localhost:8000/api/session-expired?country_code=th", headers: Record<string, string> = {}) => {
    const { GET } = await import("./app/api/session-expired/route")
    return GET(new NextRequest(url, { headers }))
  }

  const noStore = (res: Response) => {
    expect(res.headers.get("cache-control")).toBe("no-store")
    expect(res.headers.get("vary")).toBe("rsc")
  }

  it("request ของ client router (rsc: 1) → 200 text/html (ไม่ใช่ RSC และไม่ใช่ text/plain ที่ output export นับเป็น flight) ไม่ยิง backend ไม่ล้าง", async () => {
    const res = await get(undefined, { rsc: "1" })
    expect(res.status).toBe(200)
    expect(res.headers.get("content-type")).toBe("text/html")
    noStore(res)
    expect(sdkFetch).not.toHaveBeenCalled()
    expect(removeAuthToken).not.toHaveBeenCalled()
  })

  it("redirect ทุกแบบ no-store + Vary: rsc (proxy/CDN ไม่เอา 200 ว่างของ rsc ไปตอบ document)", async () => {
    noStore(await get())
    cookieJar.jwt = null
    noStore(await get())
  })

  it("review #691 nit 2: ตรวจซ้ำแล้วไม่ใช่ 401 → ตั้ง marker อายุสั้นให้ layout ไม่ redirect ซ้ำ; 401 → ไม่ตั้ง", async () => {
    const marker = (res: Response) => (res.headers.get("set-cookie") ?? "").includes(`${SESSION_CHECK_COOKIE}=1`)
    expect(marker(await get())).toBe(false)
    cookieJar.jwt = "Bearer stale" // removeAuthToken (mock) ล้างไปแล้วในรอบ 401
    sdkFetch.mockRejectedValueOnce(new FetchError("x", "Server Error", 500))
    expect(marker(await get())).toBe(true)
    sdkFetch.mockResolvedValueOnce({ customer: { id: "cus_1" } })
    expect(marker(await get())).toBe(true)
  })

  it("backend ยืนยัน 401 → ล้าง JWT + revalidate customers แล้ว 303 ไป /th/account?notice=session_expired", async () => {
    const res = await get()
    expect(res.status).toBe(303)
    expect(res.headers.get("location")).toBe("http://localhost:8000/th/account?notice=session_expired")
    expect(removeAuthToken).toHaveBeenCalledTimes(1)
    expect(revalidateTag).toHaveBeenCalledWith("customers-cache", { expire: 0 })
    expect(sdkFetch).toHaveBeenCalledWith("/store/customers/me", expect.objectContaining({ cache: "no-store" }))
  })

  it("token ยังใช้ได้ (ลิงก์ที่ถูกส่งมาเอง) หรือ 5xx → ไม่ล้าง ไม่มี notice; ไม่มี JWT → ไม่ยิง backend", async () => {
    sdkFetch.mockResolvedValueOnce({ customer: { id: "cus_1" } })
    expect((await get()).headers.get("location")).toBe("http://localhost:8000/th/account")
    sdkFetch.mockRejectedValueOnce(new FetchError("x", "Server Error", 500))
    expect((await get()).headers.get("location")).toBe("http://localhost:8000/th/account")
    expect(removeAuthToken).not.toHaveBeenCalled()
    cookieJar.jwt = null
    sdkFetch.mockClear()
    expect((await get()).headers.get("location")).toBe("http://localhost:8000/th/account")
    expect(sdkFetch).not.toHaveBeenCalled()
  })

  it("รหัสประเทศผิดรูป → path ไม่มีประเทศ (ให้ middleware เลือก — ไม่ redirect ออกนอกร้าน)", async () => {
    const res = await get("http://localhost:8000/api/session-expired?country_code=//evil.com")
    expect(res.headers.get("location")).toBe("http://localhost:8000/account?notice=session_expired")
  })
})

describe("GET /api/session-expired — คง query ที่ปลอดภัย (qa #691 O2)", () => {
  const get = async (q: string) => {
    const { GET } = await import("./app/api/session-expired/route")
    return GET(new NextRequest(`http://localhost:8000/api/session-expired?country_code=th&${q}`))
  }

  it("401 + return_to หน้ากลุ่ม → login พร้อม return_to + session_expired", async () => {
    expect((await get("return_to=%2Fth%2Fg%2Fabc")).headers.get("location")).toBe(
      "http://localhost:8000/th/account?return_to=%2Fth%2Fg%2Fabc&notice=session_expired"
    )
  })

  it("401 + notice=payment_received → คง payment_received (ไม่เติม session_expired)", async () => {
    expect((await get("notice=payment_received")).headers.get("location")).toBe(
      "http://localhost:8000/th/account?notice=payment_received"
    )
  })

  it("return_to ภายนอก/notice ปลอม ถูกทิ้ง; token ใช้ได้ → คง query ที่ปลอดภัย ไม่มี session_expired", async () => {
    expect((await get("return_to=https%3A%2F%2Fevil.example&notice=x")).headers.get("location")).toBe(
      "http://localhost:8000/th/account?notice=session_expired"
    )
    cookieJar.jwt = "Bearer stale"
    sdkFetch.mockResolvedValueOnce({ customer: { id: "cus_1" } })
    expect((await get("add_variant=variant_1&foo=1")).headers.get("location")).toBe(
      "http://localhost:8000/th/account?add_variant=variant_1"
    )
  })
})

describe("LoginTemplate", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  it("notice=session_expired → แสดง SESSION_EXPIRED_NOTICE และฟอร์ม login ไม่ส่ง notice ต่อ (ไม่ไปหน้า orders)", async () => {
    search.current = new URLSearchParams({ [LOGIN_NOTICE_PARAM]: SESSION_EXPIRED })
    const { default: LoginTemplate } = await import("@modules/account/templates/login-template")
    await act(async () => root.render(createElement(LoginTemplate)))
    expect(container.querySelector('[data-testid="login-session-expired-notice"]')?.textContent).toBe(
      SESSION_EXPIRED_NOTICE
    )
    expect(container.querySelector('[data-testid="login-payment-received-notice"]')).toBeNull()
    expect(container.querySelector(`input[name="${LOGIN_NOTICE_PARAM}"]`)).toBeNull()
  })
})
