// CORE-N31 (spec 01 กฎข้อ 212d, AC-644): ค่า storefront_url ของ GET /admin/storefront-url — อ่าน STOREFRONT_URL ตอน runtime
import { storefrontUrlOf } from "../route"

describe("storefrontUrlOf (กฎ 212d)", () => {
  it("URL http(s) → ตัด / ท้าย", () => {
    expect(storefrontUrlOf("http://localhost:8000")).toBe("http://localhost:8000")
    expect(storefrontUrlOf("http://localhost:8000/")).toBe("http://localhost:8000")
    expect(storefrontUrlOf("https://shop.example//")).toBe("https://shop.example")
    expect(storefrontUrlOf("https://shop.example/base/")).toBe("https://shop.example/base")
  })

  it("ไม่ใช่ URL http(s) หรือไม่ได้ตั้ง → null", () => {
    expect(storefrontUrlOf(undefined)).toBeNull()
    expect(storefrontUrlOf("")).toBeNull()
    expect(storefrontUrlOf("build-only.invalid")).toBeNull()
    expect(storefrontUrlOf("ftp://shop.example")).toBeNull()
    expect(storefrontUrlOf("javascript:alert(1)")).toBeNull()
  })
})
