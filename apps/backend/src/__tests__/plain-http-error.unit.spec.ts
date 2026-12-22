import fs from "fs"
import path from "path"
import { installPlainHttpErrors, toPlainHttpError } from "../../integration-tests/helpers/http-error"

// XP-N28 (spec 12 AC-457): error ของ axios มี circular reference → jest worker serialize ไม่ได้ (crash)
// helper แปลงเป็น Error ธรรมดาที่มีแค่ status/body และติดตั้งเป็น response interceptor ของ `api`

const axiosLikeError = () => {
  const request: Record<string, unknown> = {}
  request.res = { req: request }
  const config = { url: "/admin/affiliate/programs", headers: { authorization: "Bearer secret-token" } }
  const e = new Error("Request failed with status code 409") as Error & Record<string, unknown>
  e.isAxiosError = true
  e.config = config
  e.request = request
  e.response = { status: 409, data: { code: "X" }, headers: { "x-test": "1" }, config, request }
  return e
}

describe("toPlainHttpError (AC-457)", () => {
  it("แปลง error แบบ axios ที่มี circular reference เป็น Error ที่มีแค่ status/body", () => {
    const source = axiosLikeError()
    expect(() => JSON.stringify(source)).toThrow()

    const plain = toPlainHttpError(source)

    expect(plain).toBeInstanceOf(Error)
    expect(plain.message).toBe('409 {"code":"X"}')
    expect(plain.response).toEqual({ status: 409, data: { code: "X" } })
    expect(Object.keys(plain.response!).sort()).toEqual(["data", "status"])
    expect(() => JSON.stringify(plain)).not.toThrow()
    expect(JSON.stringify(plain)).not.toContain("secret-token")
  })

  it("error ที่ไม่มี response (network) → message มี e.message และ response = undefined", () => {
    const source = new Error("connect ECONNREFUSED 127.0.0.1:9000") as Error & Record<string, unknown>
    const request: Record<string, unknown> = {}
    request.res = { req: request }
    source.request = request

    const plain = toPlainHttpError(source)

    expect(plain).toBeInstanceOf(Error)
    expect(plain.message).toContain("connect ECONNREFUSED 127.0.0.1:9000")
    expect(plain.response).toBeUndefined()
    expect(() => JSON.stringify(plain)).not.toThrow()
  })
})

describe("installPlainHttpErrors (AC-457)", () => {
  const fakeApi = () => {
    const handlers: Array<{ onFulfilled?: (r: unknown) => unknown; onRejected?: (e: unknown) => unknown }> = []
    return {
      handlers,
      api: {
        interceptors: {
          response: {
            use: (onFulfilled?: (r: unknown) => unknown, onRejected?: (e: unknown) => unknown) => {
              handlers.push({ onFulfilled, onRejected })
              return handlers.length - 1
            },
          },
        },
      },
    }
  }

  it("ติดตั้ง response interceptor หนึ่งตัว: ผ่านค่าที่สำเร็จ และ reject ด้วย Error ธรรมดา", async () => {
    const { api, handlers } = fakeApi()
    installPlainHttpErrors(api)

    expect(handlers).toHaveLength(1)
    const ok = { status: 200, data: {} }
    const passThrough = handlers[0].onFulfilled ?? ((r: unknown) => r)
    expect(passThrough(ok)).toBe(ok)

    const rejected = await Promise.resolve(handlers[0].onRejected!(axiosLikeError())).then(
      () => {
        throw new Error("ต้อง reject")
      },
      (e: unknown) => e
    )
    // `.catch((e) => e.response)` เดิมของ suite ยังได้ status/data
    expect(rejected).toBeInstanceOf(Error)
    expect((rejected as { response: unknown }).response).toEqual({ status: 409, data: { code: "X" } })
    expect(() => JSON.stringify(rejected)).not.toThrow()
  })
})

// XP-N32a (spec 12 AC-463): static ของ AC-457 ตรวจทุก `integration-tests/http/*.spec.ts` ที่ import helper
// (หาไฟล์จาก directory ไม่ใช่รายชื่อเขียนมือ — PR ที่ติดตั้ง helper เพิ่มไม่ต้องแก้ไฟล์นี้)
const HTTP_DIR = path.join(__dirname, "../../integration-tests/http")
const specFiles = fs
  .readdirSync(HTTP_DIR)
  .filter((name) => name.endsWith(".spec.ts"))
  .sort()
  .map((name) => ({ name, src: fs.readFileSync(path.join(HTTP_DIR, name), "utf8") }))
const filesUsingHelper = specFiles.filter(({ src }) => /\binstallPlainHttpErrors\b/.test(src))

describe("integration-tests/http ที่ใช้ helper (AC-457/AC-463 static)", () => {
  it("พบไฟล์ที่ติดตั้ง helper อย่างน้อย 24 ไฟล์ (affiliate-admin + กลุ่ม a 23 ไฟล์)", () => {
    expect(filesUsingHelper.map(({ name }) => name)).toContain("affiliate-admin.spec.ts")
    expect(filesUsingHelper.length).toBeGreaterThanOrEqual(24)
  })

  describe.each(filesUsingHelper)("$name", ({ src }) => {
    it("import helper และติดตั้งใน beforeAll ภายใน testSuite ครั้งเดียว", () => {
      expect(src).toMatch(/import \{[^}]*\binstallPlainHttpErrors\b[^}]*\} from "\.\.\/helpers\/http-error"/)
      const calls = src.match(/installPlainHttpErrors\(/g) ?? []
      expect(calls).toHaveLength(1)
      expect(src).toMatch(/beforeAll\(\(\) => \{\s*installPlainHttpErrors\(api\)/)

      const suiteStart = src.indexOf("testSuite:")
      expect(suiteStart).toBeGreaterThan(-1)
      expect(src.indexOf("installPlainHttpErrors(api)")).toBeGreaterThan(suiteStart)
    })

    it("ไม่อ่าน headers/config ของ response (interceptor ตัดทิ้ง)", () => {
      expect(src).not.toMatch(/\.response\??\.(headers|config|request)\b/)
      expect(src).not.toMatch(/\b(res|response|r)\.(config|request)\b/)
    })
  })
})

// XP-N32c (spec 12 AC-465): ความครบ — ทุกไฟล์ที่เรียก `api.<method>` (รวมแบบข้ามบรรทัด `api\n  .post(`) ต้องติดตั้ง helper
// ยกเว้นรายชื่อคงที่ข้างล่าง: ไฟล์เหล่านี้อ่าน `e.response.headers` จาก error ซึ่ง interceptor ตัดทิ้ง (เหลือแค่ status/data)
const NOT_INSTALLED: Record<string, string> = {
  "affiliate-payee-document.spec.ts":
    "wrapper คืน e.response.headers ให้ assert content-type/content-disposition/cache-control/nosniff ของการสตรีมเอกสาร",
  "affiliate-tracking.spec.ts": "wrapper คืน e.response.headers ให้ตรวจ set-cookie `aff` (รวมกรณีที่ต้องไม่ตั้ง cookie)",
  "affiliate-wht-export.spec.ts": "wrapper คืน e.response.headers ให้ assert content-type/content-disposition/cache-control ของ CSV",
  "evoucher-store.spec.ts": "wrapper คืน e.response.headers ให้ assert cache-control no-store ของ route store e-voucher",
  "group-buy-store-memberships.spec.ts": "wrapper คืน e.response.headers ให้ assert cache-control no-store/private ของ route memberships",
}
const API_CALL = /\bapi\s*\.(get|post|delete|put|patch)\b/
const filesCallingApi = specFiles.filter(({ src }) => API_CALL.test(src))

describe("integration-tests/http ความครบของ helper (AC-465 static)", () => {
  it("ทุกไฟล์ที่เรียก api ติดตั้ง helper ยกเว้นรายชื่อคงที่", () => {
    const missing = filesCallingApi
      .filter(({ name, src }) => !(name in NOT_INSTALLED) && !/\binstallPlainHttpErrors\b/.test(src))
      .map(({ name }) => name)
    expect(missing).toEqual([])
  })

  // ขั้นต่ำ (ณ XP-N32c: เรียก api 104 = ติดตั้ง 99 + ยกเว้น 5) กัน glob/regex พังเงียบจนเจอ 0 ไฟล์
  // ไม่ล็อกค่าตายตัว — PR ที่เพิ่มไฟล์ integration ใหม่ไม่ต้องแก้ไฟล์นี้ (AC-463); ตัวป้องกันหลักคือ test ความครบด้านบน
  it("พบไฟล์ที่เรียก api อย่างน้อย 104 ไฟล์ และติดตั้ง helper อย่างน้อย 99 ไฟล์ (ยกเว้น 5)", () => {
    expect(filesCallingApi.length).toBeGreaterThanOrEqual(104)
    expect(filesUsingHelper.length).toBeGreaterThanOrEqual(99)
    expect(Object.keys(NOT_INSTALLED)).toHaveLength(5)
  })

  it.each(Object.entries(NOT_INSTALLED))("%s อยู่ในรายชื่อยกเว้นเพราะยังอ่าน headers ของ response จาก error", (name, reason) => {
    expect(reason.length).toBeGreaterThan(0)
    const file = specFiles.find((f) => f.name === name)
    expect(file).toBeDefined()
    expect(API_CALL.test(file!.src)).toBe(true)
    expect(file!.src).not.toMatch(/\binstallPlainHttpErrors\b/)
    expect(file!.src).toMatch(/\.response\??\.headers\b/)
  })
})

// XP-N35 (spec 12 AC-476): affiliate-tracking ยังไม่ติดตั้ง helper (อยู่ใน NOT_INSTALLED) → ทุกการเรียก api ต้องผ่าน wrapper `raw(...)` ของไฟล์
// (error ของ axios ไม่หลุดออกจาก test) — นับแบบข้ามบรรทัด (`raw(\n  api.post(`)
describe("affiliate-tracking.spec.ts ห่อทุก api call ด้วย raw (AC-476 static)", () => {
  const tracking = specFiles.find(({ name }) => name === "affiliate-tracking.spec.ts")

  it("จำนวน api.<method>( = จำนวนที่อยู่ใน raw( และ ≥ 5", () => {
    expect(tracking).toBeDefined()
    const calls = tracking!.src.match(/\bapi\s*\.(get|post|put|patch|delete)\(/g) ?? []
    const wrapped = tracking!.src.match(/raw\(\s*api\.(get|post|put|patch|delete)\(/g) ?? []
    expect(calls.length).toBeGreaterThanOrEqual(5)
    expect(wrapped).toHaveLength(calls.length)
  })
})
