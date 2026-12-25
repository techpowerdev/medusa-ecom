import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminUser } from "../helpers/admin"

jest.setTimeout(180 * 1000)

// CORE-N31 (spec 01 กฎข้อ 212d, AC-644): GET /admin/storefront-url อ่าน STOREFRONT_URL ตอน runtime (ไม่ใช่ตอน build ของ admin bundle)

type Res = { status: number; data: any }
// error ของ axios มี req/res วนกัน — jest worker serialize ไม่ได้ ห่อเหลือ status/body
const settle = (p: Promise<{ status: number; data: unknown }>): Promise<Res> =>
  p.then(
    (r) => ({ status: r.status, data: r.data }),
    (e) => {
      if (!e?.response) {
        throw new Error(`request failed without response: ${e?.message}`)
      }
      return { status: e.response.status, data: e.response.data }
    }
  )

const ORIGINAL = process.env.STOREFRONT_URL

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let headers: { headers: Record<string, string> }

    // runner reset DB ก่อนทุก test — สร้าง admin ในแต่ละ test
    beforeEach(async () => {
      const admin = await createAdminUser(getContainer(), `coren31-${Date.now()}@example.com`)
      headers = { headers: admin.headers }
    })

    afterEach(() => {
      if (ORIGINAL === undefined) {
        delete process.env.STOREFRONT_URL
      } else {
        process.env.STOREFRONT_URL = ORIGINAL
      }
    })

    describe("GET /admin/storefront-url (AC-644)", () => {
      it("ไม่มี token admin → 401", async () => {
        process.env.STOREFRONT_URL = "http://localhost:8000"
        const res = await settle(api.get("/admin/storefront-url"))
        expect(res.status).toBe(401)
      })

      it("มี token → storefront_url = ค่า env ตัด / ท้าย (อ่านตอน runtime)", async () => {
        process.env.STOREFRONT_URL = "http://localhost:8000/"
        const first = await settle(api.get("/admin/storefront-url", headers))
        expect(first).toEqual({ status: 200, data: { storefront_url: "http://localhost:8000" } })

        process.env.STOREFRONT_URL = "https://shop.example"
        const second = await settle(api.get("/admin/storefront-url", headers))
        expect(second).toEqual({ status: 200, data: { storefront_url: "https://shop.example" } })
      })

      it("env ไม่ใช่ URL http(s) หรือไม่ได้ตั้ง → null", async () => {
        process.env.STOREFRONT_URL = "build-only.invalid"
        const invalid = await settle(api.get("/admin/storefront-url", headers))
        expect(invalid).toEqual({ status: 200, data: { storefront_url: null } })

        delete process.env.STOREFRONT_URL
        const unset = await settle(api.get("/admin/storefront-url", headers))
        expect(unset).toEqual({ status: 200, data: { storefront_url: null } })
      })
    })
  },
})
