import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import { storeHeadersFor } from "../helpers/customer"
import { AFFILIATE_TERMS_VERSION } from "../../src/modules/affiliate/utils/payee-profile"
import { XENDIT_TH_BANK_CODES } from "../../src/modules/xendit-payout/banks"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(120 * 1000)

// KYC-6b0 (spec 13 AC-442, กฎ 16; API "store สาธารณะ"): route อ่านอย่างเดียว ไม่มี auth ของ customer/affiliate
// แต่ต้องมี publishable key ตาม `/store/*` ของ Medusa

type HttpError = { response?: { status: number; data?: unknown } }
// ห่อ error ของ axios (circular) เป็นค่าธรรมดา — CLAUDE.md บทเรียน
const outcome = (request: Promise<{ status: number; data: any }>) =>
  request.then(
    (r) => ({ status: r.status, data: r.data }),
    (e: HttpError) => ({ status: e.response?.status, data: e.response?.data as any })
  )

const PATHS = ["/store/affiliate/terms-version", "/store/affiliate/banks"] as const

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let publishableKey: string

    beforeEach(async () => {
      const [key] = await getContainer()
        .resolve(Modules.API_KEY)
        .createApiKeys([{ title: "kyc-6b0", type: "publishable", created_by: "kyc-6b0" }])
      publishableKey = key.token
    })

    it("(1) GET terms-version returns the current terms version", async () => {
      const res = await outcome(api.get("/store/affiliate/terms-version", storeHeadersFor(publishableKey)))

      expect(res.status).toBe(200)
      expect(res.data).toEqual({ terms_version: AFFILIATE_TERMS_VERSION })
    })

    it("(2) GET banks returns code + name_th in the constant order", async () => {
      const res = await outcome(api.get("/store/affiliate/banks", storeHeadersFor(publishableKey)))

      expect(res.status).toBe(200)
      expect(res.data.banks).toEqual(XENDIT_TH_BANK_CODES.map(({ code, name_th }) => ({ code, name_th })))
      for (const bank of res.data.banks) {
        expect(Object.keys(bank).sort()).toEqual(["code", "name_th"])
      }
    })

    // review #919 nit (KYC-6b): ตรึงเป็น 400 not_allowed ของ `ensurePublishableApiKeyMiddleware` (Medusa 2.23.1) แทนช่วง 4xx
    it("(3) both paths without a publishable key return 400 not_allowed without data", async () => {
      for (const path of PATHS) {
        const res = await outcome(api.get(path))

        expect(res.status).toBe(400)
        expect(res.data?.type).toBe("not_allowed")
        expect(res.data ?? {}).not.toHaveProperty("terms_version")
        expect(res.data ?? {}).not.toHaveProperty("banks")
      }
    })

    it("(4) POST to both paths is not 2xx", async () => {
      for (const path of PATHS) {
        const res = await outcome(api.post(path, {}, storeHeadersFor(publishableKey)))

        expect(res.status === undefined || res.status < 200 || res.status >= 300).toBe(true)
      }
    })
  },
})
