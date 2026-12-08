import type { APIRequestContext } from "@playwright/test"

import { expect, test } from "./support/fixtures"
import { adminHeaders, createCustomer, publishableKey } from "./support/medusa"

// SEC-3: spec 07 AC-312 (กฎข้อ 31) — segment แรกที่ encode `\`/`/` ต้องไม่ทำให้ redirect ของหน้า `app/[countryCode]/...`
// พาออกนอก origin ของร้าน; ยิงที่ storefront ในเครื่อง (`baseURL`) เท่านั้น ไม่ตามเอง (`maxRedirects: 0`) และตรวจ origin ก่อนตามทุก hop
// → ไม่มี request ใดออกไป host สมมติ `evil.example` · title/ข้อความ expect ไม่มี token (กฎข้อ 30d4)

const PAYLOADS = ["%5Cevil.example", "%2F%2Fevil.example", "%5C%5Cevil.example"]
const MAX_HOPS = 5

async function expectStaysOnOrigin(
  request: APIRequestContext,
  baseURL: string,
  path: string,
  headers: Record<string, string> = {}
) {
  const origin = new URL(baseURL).origin
  let url = `${origin}${path}`
  for (let hop = 0; hop <= MAX_HOPS; hop++) {
    const res = await request.get(url, { headers, maxRedirects: 0 })
    const status = res.status()
    if (status < 300 || status >= 400) {
      expect(new URL(url).origin, "hop สุดท้ายอยู่ใน origin ของร้าน").toBe(origin)
      return
    }
    const location = res.headers()["location"]
    expect(location, `hop ${hop} เป็น 3xx ต้องมี location`).toBeTruthy()
    expect(location.startsWith("//"), `hop ${hop} location ไม่ขึ้นต้น //`).toBe(false)
    expect(location.startsWith("/\\"), `hop ${hop} location ไม่ขึ้นต้น /\\`).toBe(false)
    expect(location.startsWith("\\"), `hop ${hop} location ไม่ขึ้นต้น \\`).toBe(false)
    const next = new URL(location, url)
    expect(next.origin, `hop ${hop} redirect อยู่ใน origin ของร้าน`).toBe(origin)
    url = next.href
  }
  throw new Error(`redirect เกิน ${MAX_HOPS} hop`)
}

test("AC-312 (ก): /<payload>/affiliate (ยังไม่ login) → ทุก hop อยู่ใน origin", async ({ request, baseURL }) => {
  for (const payload of PAYLOADS) {
    await test.step(`/${payload}/affiliate`, async () => {
      await expectStaysOnOrigin(request, baseURL!, `/${payload}/affiliate`)
    })
  }
})

test("AC-312 (ข): /<payload>/account/{orders,vouchers}?page=99 (customer ใหม่) → ทุก hop อยู่ใน origin", async ({
  request,
  baseURL,
}) => {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  const headers = { cookie: `_medusa_jwt=${customer.token}` }
  for (const payload of PAYLOADS) {
    for (const page of ["orders", "vouchers"]) {
      await test.step(`/${payload}/account/${page}?page=99`, async () => {
        await expectStaysOnOrigin(request, baseURL!, `/${payload}/account/${page}?page=99`, headers)
      })
    }
  }
})

test("AC-312 (ค): /robots.txt และ /sitemap.xml → 200 ไม่ redirect", async ({ request, baseURL }) => {
  for (const path of ["/robots.txt", "/sitemap.xml"]) {
    await test.step(path, async () => {
      const res = await request.get(`${new URL(baseURL!).origin}${path}`, { maxRedirects: 0 })
      expect(res.status(), `${path} status`).toBe(200)
    })
  }
})
