import { describe, expect, it } from "vitest"

import { affiliateLineLoginHref, lineLoginDestination, lineLoginHref, lineRedirectUri } from "./line-login"

// LINE-6a (spec 11 กฎ 12e, 17): ปลายทางหลังล็อกอินด้วย LINE + ลิงก์ของปุ่ม + redirectUri ของ liff.login
describe("lineLoginDestination (กฎ 12e)", () => {
  it("path ไม่ว่าง → /<cc>/<path> (มาก่อน return_to)", () => {
    expect(lineLoginDestination("th", ["products", "t-shirt"], "/th/store")).toBe("/th/products/t-shirt")
  })

  it("ไม่มี path → return_to ที่ปลอดภัย", () => {
    expect(lineLoginDestination("th", [], "/th/store")).toBe("/th/store")
    expect(lineLoginDestination("th", undefined, "/th/store?q=a")).toBe("/th/store?q=a")
  })

  it("ค่าที่ไม่ผ่าน readReturnTo → /<cc>/account", () => {
    expect(lineLoginDestination("th", [], "//evil.example")).toBe("/th/account")
    expect(lineLoginDestination("th", [], "https://evil.example/th")).toBe("/th/account")
    expect(lineLoginDestination("th", ["", "evil.example"], null)).toBe("/th/account")
    expect(lineLoginDestination("th", ["..", "admin"], null)).toBe("/th/account")
    // หน้า auth ไม่ใช้เป็นปลายทาง (CORE-103)
    expect(lineLoginDestination("th", [], "/th/account")).toBe("/th/account")
    expect(lineLoginDestination("th", ["line"], null)).toBe("/th/account")
  })

  it("รหัสประเทศผิดรูป → /account (middleware เติมประเทศเอง)", () => {
    expect(lineLoginDestination("../x", [], "/th/store")).toBe("/account")
  })
})

describe("lineLoginDestination ของ portal (LINE-8a กฎ 12e)", () => {
  it("path → /<cc>/affiliate/<path>; ไม่มี → return_to; ไม่ผ่าน/หน้า LINE ของ portal → /<cc>/affiliate", () => {
    expect(lineLoginDestination("th", ["programs"], "/th/store", "affiliate")).toBe("/th/affiliate/programs")
    expect(lineLoginDestination("th", [], "/th/affiliate/payouts", "affiliate")).toBe("/th/affiliate/payouts")
    expect(lineLoginDestination("th", [], "//evil.example", "affiliate")).toBe("/th/affiliate")
    expect(lineLoginDestination("th", ["", "evil.example"], null, "affiliate")).toBe("/th/affiliate")
    expect(lineLoginDestination("th", ["line"], null, "affiliate")).toBe("/th/affiliate")
    expect(lineLoginDestination("th", [], "/th/affiliate/line/complete", "affiliate")).toBe("/th/affiliate")
    expect(lineLoginDestination("../x", [], null, "affiliate")).toBe("/affiliate")
    // หน้า login ของ portal ไม่เป็นปลายทาง; query ปกติผ่าน; path ร้าน/อักขระพิเศษไม่ผ่าน
    expect(lineLoginDestination("th", [], "/th/affiliate/login", "affiliate")).toBe("/th/affiliate")
    expect(lineLoginDestination("th", [], "/th/affiliate?tab=upcoming&page=2", "affiliate")).toBe("/th/affiliate?tab=upcoming&page=2")
    expect(lineLoginDestination("th", [], "/th/store", "affiliate")).toBe("/th/affiliate")
    expect(lineLoginDestination("th", ["%2F%2Fevil"], null, "affiliate")).toBe("/th/affiliate")
  })
})

describe("affiliateLineLoginHref (กฎ 17 — portal)", () => {
  it("ลิงก์ไปหน้า LINE ของ portal intent=login", () => {
    expect(affiliateLineLoginHref("th")).toBe("/th/affiliate/line?intent=login")
  })
})

describe("lineLoginHref (กฎ 17)", () => {
  it("ลิงก์ไปหน้า LINE intent=login พร้อม return_to เมื่อปลอดภัย", () => {
    expect(lineLoginHref("th", "/th/store")).toBe("/th/line?intent=login&return_to=%2Fth%2Fstore")
    expect(lineLoginHref("th", null)).toBe("/th/line?intent=login")
    expect(lineLoginHref("th", "//evil.example")).toBe("/th/line?intent=login")
  })
})

describe("lineRedirectUri (กฎ 12b)", () => {
  it("URL ปัจจุบันของหน้าโดยตัด query ที่ LINE/LIFF เติมตอนกลับจาก login", () => {
    expect(
      lineRedirectUri(
        "http://localhost:8000/th/line?intent=login&return_to=%2Fth%2Fstore&code=abc&state=s&liffClientId=1&liffRedirectUri=x&error=access_denied&error_description=d"
      )
    ).toBe("http://localhost:8000/th/line?intent=login&return_to=%2Fth%2Fstore")
    expect(lineRedirectUri("http://localhost:8000/th/line/products/a")).toBe("http://localhost:8000/th/line/products/a")
  })
})
