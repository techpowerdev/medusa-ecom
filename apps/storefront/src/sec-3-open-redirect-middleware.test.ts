import { NextRequest } from "next/server"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

import { CURRENT_PATH_HEADER } from "@lib/util/login-return"

// SEC-3 (spec 07 กฎข้อ 31, AC-311): segment แรกที่ encode `\` หรือ `/` (มี `.`) ต้องไม่ข้าม middleware ไปถึง `app/[countryCode]`
// — ไม่งั้น ``redirect(`/${countryCode}/...`)`` ได้ `/\evil.com/...` ที่ browser อ่านเป็น `//evil.com` (open redirect)
const ORIGIN = "http://shop.test"

let middleware: (req: NextRequest) => Promise<Response>

beforeAll(async () => {
  vi.stubEnv("NEXT_PUBLIC_MEDUSA_BACKEND_URL", "http://backend")
  vi.stubEnv("NEXT_PUBLIC_DEFAULT_REGION", "th")
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ regions: [{ id: "reg_th", countries: [{ iso_2: "th" }] }] })))
  )
  middleware = (await import("./middleware")).middleware
})

afterAll(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const request = (path: string, cookie?: string) =>
  new NextRequest(`${ORIGIN}${path}`, cookie ? { headers: { cookie } } : undefined)

const forwarded = (res: Response) => res.headers.get(`x-middleware-request-${CURRENT_PATH_HEADER}`)

describe("middleware open redirect (SEC-3, AC-311)", () => {
  it.each([
    "/%5Cevil.com/affiliate",
    "/%2F%2Fevil.com/account/orders?page=99",
    "/%5C%5Cevil.com/affiliate",
    "/%5Cevil.com",
  ])("(1) %s → 307 ภายใน origin ไปที่ /th/...", async (path) => {
    const res = await middleware(request(path))
    expect(res.status).toBe(307)
    const location = res.headers.get("location")
    expect(location).not.toBeNull()
    const url = new URL(location!)
    expect(url.origin).toBe(ORIGIN)
    expect(url.pathname.startsWith("/th/")).toBe(true)
  })

  it.each(["/robots.txt", "/sitemap.xml", "/llms.txt"])("(2) ไฟล์ root %s → next และ forward path", async (path) => {
    const res = await middleware(request(path))
    expect(res.headers.get("location")).toBeNull()
    expect(res.headers.get("x-middleware-next")).toBe("1")
    expect(forwarded(res)).toBe(path)
  })

  it("(3) /th/products/a.b → next และ forward path", async () => {
    const res = await middleware(request("/th/products/a.b"))
    expect(res.headers.get("location")).toBeNull()
    expect(res.headers.get("x-middleware-next")).toBe("1")
    expect(forwarded(res)).toBe("/th/products/a.b")
  })

  it("(3) /foo.bar/baz → 307 ไป /th/foo.bar/baz", async () => {
    const res = await middleware(request("/foo.bar/baz"))
    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe(`${ORIGIN}/th/foo.bar/baz`)
  })

  it("(4) /th/products/a.b มี cookie cart ไม่มี jwt → ลบ _medusa_cart_id", async () => {
    const res = await middleware(request("/th/products/a.b", "_medusa_cart_id=cart_1"))
    const setCookie = res.headers.get("set-cookie") ?? ""
    expect(setCookie).toMatch(/_medusa_cart_id=;/)
    expect(setCookie).toMatch(/Max-Age=0/i)
  })
})
