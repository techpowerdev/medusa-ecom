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

describe("affiliate-admin.spec.ts ใช้ helper (AC-457 static)", () => {
  const src = fs.readFileSync(
    path.join(__dirname, "../../integration-tests/http/affiliate-admin.spec.ts"),
    "utf8"
  )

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
