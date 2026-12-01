import { describe, expect, it } from "vitest"

import {
  AUTH_RETURN_EXCLUDED,
  RETURN_TO_MAX_LENGTH,
  RETURN_TO_PARAM,
  accountHrefFor,
  checkoutReviewPath,
  isBuyReturnPath,
  loginPathForReturn,
  readReturnTo,
  safeReturnTo,
} from "./login-return"

// CORE-14 (spec 01 AC-41, กฎ 25): /buy/[items] ต้องล็อกอินก่อน → หน้า login พร้อม return URL กลับ /buy/...
const form = (entries: Record<string, string>) => {
  const data = new FormData()
  Object.entries(entries).forEach(([k, v]) => data.set(k, v))
  return data
}

describe("loginPathForReturn", () => {
  it("points to the account (login) page of the country with an encoded return path", () => {
    expect(loginPathForReturn("th", "/buy/variant_01:2?x=1")).toBe(
      `/th/account?${RETURN_TO_PARAM}=%2Fbuy%2Fvariant_01%3A2%3Fx%3D1`
    )
  })
})

describe("readReturnTo", () => {
  it("returns a /buy/ path from the login form", () => {
    expect(readReturnTo(form({ [RETURN_TO_PARAM]: "/buy/variant_01:2" }))).toBe(
      "/buy/variant_01:2"
    )
    expect(
      readReturnTo(form({ [RETURN_TO_PARAM]: "/buy/v1:1?context/address_country=th" }))
    ).toBe("/buy/v1:1?context/address_country=th")
  })

  it("returns null when missing or not a same-origin /buy/ path (no open redirect)", () => {
    for (const value of [
      "",
      "/th/account",
      "//evil.example/buy/x",
      "https://evil.example/buy/x",
      "/buy/../th/account",
      "/buy\\x",
      "/buy/",
    ]) {
      expect(readReturnTo(form({ [RETURN_TO_PARAM]: value })), value).toBeNull()
    }
    expect(readReturnTo(form({}))).toBeNull()
  })
})

// CORE-30 (spec 01 กฎข้อ 87, AC-123): ไม่ login กด join/สร้างทีม → login แล้วกลับหน้ากลุ่ม/หน้าแรก (path ภายในเท่านั้น)
describe("readReturnTo — group page and home (CORE-30)", () => {
  it("returns the group page path and the country home path", () => {
    for (const value of ["/th/g/abc_D-1", "/th", "/buy/variant_01:2"]) {
      expect(readReturnTo(form({ [RETURN_TO_PARAM]: value })), value).toBe(value)
    }
  })

  it("returns null for unsafe or malformed values (no open redirect)", () => {
    for (const value of [
      "https://evil.example/th",
      "//evil.example",
      "/th/g/../account",
      "/th/g/a/b",
      "/th/account",
      "\\evil",
      "/th/g/",
      "/th/g/abc%2F..",
      "/TH/g/abc",
      "/th/",
    ]) {
      expect(readReturnTo(form({ [RETURN_TO_PARAM]: value })), value).toBeNull()
    }
  })
})

// CORE-39 (spec 01 กฎข้อ 97, AC-133): เคสที่ qa #258 ลองมือ + จำกัดความยาว token ของหน้ากลุ่ม (join_token จริงยาว 12 ตัว)
describe("readReturnTo — hardening (CORE-39)", () => {
  it("returns null for backslash, encoded slashes, trailing newline and a 65-char token", () => {
    for (const value of ["/\\evil", "/%2F%2Fevil", "/th/g/abc\n", `/th/g/${"a".repeat(65)}`]) {
      expect(readReturnTo(form({ [RETURN_TO_PARAM]: value })), JSON.stringify(value)).toBeNull()
    }
  })

  it("returns a group page path with a 64-char token unchanged", () => {
    const value = `/th/g/${"A".repeat(63)}1`
    expect(readReturnTo(form({ [RETURN_TO_PARAM]: value }))).toBe(value)
  })
})

describe("isBuyReturnPath", () => {
  it("is true only for /buy/ return paths", () => {
    expect(isBuyReturnPath("/buy/v1:1?x=1")).toBe(true)
    expect(isBuyReturnPath("/th/g/abc")).toBe(false)
    expect(isBuyReturnPath("/th")).toBe(false)
  })
})

// PAY-12 (review/qa #481 D-1): session หมดอายุระหว่าง 3DS → login แล้วกลับขั้น review ของ checkout (ไม่ส่ง client_secret)
describe("readReturnTo — ขั้น review ของ checkout (PAY-12)", () => {
  it("รับเฉพาะ /<cc>/checkout?step=review และแบบมี cart_id ของ Medusa (qa #481 D-2)", () => {
    for (const value of ["/th/checkout?step=review", "/th/checkout?step=review&cart_id=cart_01KABCDEF123"]) {
      expect(readReturnTo(form({ [RETURN_TO_PARAM]: value })), value).toBe(value)
    }
  })

  it("checkoutReviewPath: มี cart_id เมื่อ id เป็นรูปแบบ cart ของ Medusa เท่านั้น", () => {
    expect(checkoutReviewPath("/th", "cart_01KABC")).toBe("/th/checkout?step=review&cart_id=cart_01KABC")
    expect(checkoutReviewPath("", "cart_01KABC")).toBe("/checkout?step=review&cart_id=cart_01KABC")
    expect(checkoutReviewPath("/th", "../x")).toBe("/th/checkout?step=review")
  })

  it("ค่าที่ไม่ปลอดภัยของ checkout → null (CORE-103: path อื่นของ checkout รับได้ — กฎข้อ 165)", () => {
    for (const value of [
      "/th/checkout?step=review&payment_intent_client_secret=sec_1",
      "/th/checkout?step=review#x",
      "//evil.example/th/checkout?step=review",
      "/TH/checkout?step=review",
    ]) {
      expect(readReturnTo(form({ [RETURN_TO_PARAM]: value })), value).toBeNull()
    }
  })
})

// CORE-103 (spec 01 กฎข้อ 165, AC-208): ทุกหน้าในร้าน `/<cc>/…` (+ query) ยกเว้นหน้า auth; ค่าไม่ปลอดภัย → null
describe("safeReturnTo (CORE-103)", () => {
  it("รับหน้าในร้านพร้อม query เดิม", () => {
    for (const value of [
      "/th/products/t-shirt?ref=core103",
      "/th/collections/featured?sortBy=price_asc",
      "/th/cart",
      "/th/checkout",
      "/th/checkout?step=delivery",
      "/th/account/orders?page=2",
      "/th/account/orders/details/order_01",
      "/th/g/abc?x=1",
      "/th?x=1",
      "/th/search?q=%E0%B9%80%E0%B8%AA%E0%B8%B7%E0%B9%89%E0%B8%AD",
      "/th/store?sortBy=created_at&page=2",
    ]) {
      expect(safeReturnTo(value), value).toBe(value)
    }
  })

  it("หน้า auth ทุกตัวใน AUTH_RETURN_EXCLUDED (+ หน้าย่อย/query) → null", () => {
    for (const rest of AUTH_RETURN_EXCLUDED) {
      expect(safeReturnTo(`/th${rest}`), rest).toBeNull()
      expect(safeReturnTo(`/th${rest}?x=1`), `${rest}?x=1`).toBeNull()
      if (rest !== "/account") expect(safeReturnTo(`/th${rest}/x`), `${rest}/x`).toBeNull()
    }
    for (const value of [
      "/th/account?add_variant=variant_1",
      "/th/account?return_to=%2Fth",
      "/th/account/register",
      "/th/account/reset-password?token=abc",
      "/th/verify-account?token=abc",
      "/th/affiliate/login",
      "/th/affiliate",
      "/api/session-expired?country_code=th",
      "/api/payment-return?cart_id=cart_1",
    ]) {
      expect(safeReturnTo(value), value).toBeNull()
    }
  })

  it("ค่าที่ไม่ปลอดภัย → null", () => {
    for (const value of [
      null,
      undefined,
      "",
      "th/cart",
      "//evil.example",
      "//evil.example/th",
      "/th//evil.example",
      "/th/cart?u=//evil.example",
      "https://evil.example/th",
      "javascript:alert(1)",
      "/\\evil.example",
      "/th\\evil",
      "/th/%2F%2Fevil",
      "/th/%5Cevil",
      "/th/%2e%2e/account",
      "/th/./cart",
      "/th/products/../account",
      "/th/cart#x",
      "/th/cart\n",
      "/th/ca rt",
      "/th/cart\u0000",
      "/TH/cart",
      "/thx/cart",
      "/th/",
      "/th/checkout?client_secret=x",
      "/th/cart?password=x",
      `/th/products/${"a".repeat(RETURN_TO_MAX_LENGTH)}`,
    ]) {
      expect(safeReturnTo(value), JSON.stringify(value)).toBeNull()
    }
  })

  it("/buy/… ตรวจ query ด้วยกฎเดียวกัน (review #692 nit 4)", () => {
    expect(safeReturnTo("/buy/v1:1?context/address_country=th")).toBe("/buy/v1:1?context/address_country=th")
    for (const value of ["/buy/a?client_secret=s", "/buy/a?password=x", "/buy/a?x=1#y", "/buy/a?x=a b", "/buy/a?x=\\y", "/buy/a?x=1\n"]) {
      expect(safeReturnTo(value), JSON.stringify(value)).toBeNull()
    }
  })

  it("จำกัดความยาว RETURN_TO_MAX_LENGTH ตัวอักษร", () => {
    const at = `/th/products/${"a".repeat(RETURN_TO_MAX_LENGTH - "/th/products/".length)}`
    expect(safeReturnTo(at)).toBe(at)
    expect(safeReturnTo(`${at}a`)).toBeNull()
  })

  it("readReturnTo ใช้กฎเดียวกัน", () => {
    expect(readReturnTo(form({ [RETURN_TO_PARAM]: "/th/cart?x=1" }))).toBe("/th/cart?x=1")
    expect(readReturnTo(form({ [RETURN_TO_PARAM]: "/th/account/register" }))).toBeNull()
  })
})

describe("accountHrefFor (CORE-103)", () => {
  it("หน้าในร้าน → /account?return_to=<path+query>", () => {
    expect(accountHrefFor("/th/products/t-shirt", "ref=1")).toBe("/account?return_to=%2Fth%2Fproducts%2Ft-shirt%3Fref%3D1")
    expect(accountHrefFor("/th", "")).toBe("/account?return_to=%2Fth")
  })

  it("หน้า auth/ค่าไม่ปลอดภัย → /account เฉยๆ", () => {
    expect(accountHrefFor("/th/account", "")).toBe("/account")
    expect(accountHrefFor("/th/account", "return_to=%2Fth")).toBe("/account")
    expect(accountHrefFor("/th/verify-account", "token=x")).toBe("/account")
    expect(accountHrefFor("/th/affiliate/login", "")).toBe("/account")
  })
})
