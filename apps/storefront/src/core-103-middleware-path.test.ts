import { NextRequest } from "next/server"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

import { CURRENT_PATH_HEADER } from "@lib/util/login-return"

// CORE-103 (spec 01 กฎข้อ 165a — review #692 nit 1): middleware เขียนทับ `x-storefront-path` ด้วย path + query จริงทุกสาขาที่ส่ง request ต่อ
// (ค่าที่ client ส่งมาเองไม่ถึง server component) — Next ส่ง request header ที่ override ผ่าน `x-middleware-request-<name>`
const forwarded = (res: Response) => res.headers.get(`x-middleware-request-${CURRENT_PATH_HEADER}`)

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

const request = (path: string) =>
  new NextRequest(`http://shop.test${path}`, { headers: { [CURRENT_PATH_HEADER]: "/th/evil-from-client" } })

describe("middleware x-storefront-path (CORE-103)", () => {
  it("หน้าที่มี country → path + query จริง ไม่รวม _rsc", async () => {
    expect(forwarded(await middleware(request("/th/account/orders?page=2&_rsc=abc")))).toBe("/th/account/orders?page=2")
  })

  it("path ที่มี '.' และ rewrite '/' → เขียนทับด้วย path จริง (ไม่ใช้ค่าของ client)", async () => {
    expect(forwarded(await middleware(request("/th/account/orders/details/x.y")))).toBe("/th/account/orders/details/x.y")
    expect(forwarded(await middleware(request("/")))).toBe("/")
  })
})
