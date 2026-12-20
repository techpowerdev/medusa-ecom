import { MedusaError } from "@medusajs/framework/utils"
import { AFFILIATE_PAYEE_INVALID, AFFILIATE_PAYEE_TERMS_REQUIRED } from "../../errors"
import { AFFILIATE_TERMS_VERSION, normalizePayeeTerms } from "../payee-profile"

// spec 13 AC-419 (KYC-3, กฎ 16): ยอมรับข้อตกลง — version ปัจจุบันเท่านั้น, ip ตรวจด้วย net.isIP, user agent ≤ 512; ค่าปลอมทั้งหมด

const codeOf = (fn: () => unknown) => {
  try {
    fn()
  } catch (e) {
    expect(e).toBeInstanceOf(MedusaError)
    return (e as MedusaError).code
  }
  throw new Error("expected throw")
}

describe("normalizePayeeTerms (กฎ 16)", () => {
  it("version ปัจจุบัน + ip/UA → ค่าที่เก็บ", () => {
    expect(
      normalizePayeeTerms(
        { accept_terms_version: AFFILIATE_TERMS_VERSION, terms_ip: "203.0.113.7", terms_user_agent: "TestAgent/1.0" },
        { requireAll: true }
      )
    ).toEqual({ terms_version: AFFILIATE_TERMS_VERSION, terms_ip: "203.0.113.7", terms_user_agent: "TestAgent/1.0" })
  })

  it("ไม่ส่ง ip/UA → null (ไม่มี header CF-Connecting-IP)", () => {
    expect(normalizePayeeTerms({ accept_terms_version: AFFILIATE_TERMS_VERSION }, { requireAll: false })).toEqual({
      terms_version: AFFILIATE_TERMS_VERSION,
      terms_ip: null,
      terms_user_agent: null,
    })
  })

  it("IPv6 ผ่าน", () => {
    expect(
      normalizePayeeTerms({ accept_terms_version: AFFILIATE_TERMS_VERSION, terms_ip: "2001:db8::1" }, { requireAll: true })
        ?.terms_ip
    ).toBe("2001:db8::1")
  })

  it("ไม่ส่ง accept_terms_version ตอนแก้ภายหลัง → null (คงค่าเดิม)", () => {
    expect(normalizePayeeTerms({}, { requireAll: false })).toBeNull()
  })

  it("ไม่ส่ง accept_terms_version ตอนสร้างแถว → AFFILIATE_PAYEE_TERMS_REQUIRED", () => {
    expect(codeOf(() => normalizePayeeTerms({}, { requireAll: true }))).toBe(AFFILIATE_PAYEE_TERMS_REQUIRED)
  })

  it.each([["2000-01-01"], [""], [null], [1]])("version %p ไม่ใช่ปัจจุบัน → AFFILIATE_PAYEE_TERMS_REQUIRED", (version) => {
    expect(codeOf(() => normalizePayeeTerms({ accept_terms_version: version }, { requireAll: false }))).toBe(
      AFFILIATE_PAYEE_TERMS_REQUIRED
    )
  })

  it.each([[{ terms_ip: "203.0.113.7" }], [{ terms_user_agent: "TestAgent/1.0" }]])(
    "ส่ง %p โดยไม่มี accept_terms_version → AFFILIATE_PAYEE_TERMS_REQUIRED",
    (body) => {
      expect(codeOf(() => normalizePayeeTerms(body, { requireAll: false }))).toBe(AFFILIATE_PAYEE_TERMS_REQUIRED)
    }
  )

  it.each([["x"], ["999.1.1.1"], [""], [null], [42]])("terms_ip %p → AFFILIATE_PAYEE_INVALID", (ip) => {
    expect(
      codeOf(() => normalizePayeeTerms({ accept_terms_version: AFFILIATE_TERMS_VERSION, terms_ip: ip }, { requireAll: true }))
    ).toBe(AFFILIATE_PAYEE_INVALID)
  })

  it("user agent 512 ผ่าน, 513 → AFFILIATE_PAYEE_INVALID, ว่าง/null → AFFILIATE_PAYEE_INVALID", () => {
    const base = { accept_terms_version: AFFILIATE_TERMS_VERSION }
    expect(normalizePayeeTerms({ ...base, terms_user_agent: "a".repeat(512) }, { requireAll: true })?.terms_user_agent).toHaveLength(512)
    for (const ua of ["a".repeat(513), "", null]) {
      expect(codeOf(() => normalizePayeeTerms({ ...base, terms_user_agent: ua }, { requireAll: true }))).toBe(
        AFFILIATE_PAYEE_INVALID
      )
    }
  })

  it("error message ไม่มีค่าของผู้ใช้ (กฎ 13)", () => {
    try {
      normalizePayeeTerms({ accept_terms_version: AFFILIATE_TERMS_VERSION, terms_ip: "secret-ip-value" }, { requireAll: true })
    } catch (e) {
      expect((e as Error).message).not.toContain("secret-ip-value")
      return
    }
    throw new Error("expected throw")
  })
})
