import { beforeEach, describe, expect, it, vi } from "vitest"

import { AFFILIATE_RESERVED_CODE_MESSAGE } from "@lib/util/affiliate-register-error"
import { valueMissingMessage } from "@lib/util/field-validation"
import { MedusaApiError } from "@lib/util/medusa-api-error"

// SFUI-26i (spec 09 กฎ 94, 96, 98, 102; AC-268): server action ของ portal ตรวจ schema ก่อนเรียก Medusa แล้วคืน `fieldErrors`
// รหัสสงวน (`AFFILIATE_CODE_RESERVED`) → ใต้ช่อง `code`; error ที่ไม่รู้ช่อง → `error` ระดับฟอร์มเดิม
const medusaFetch = vi.fn()
const clientFetch = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => clientFetch(...a) } } }))
vi.mock("next/headers", () => ({ cookies: async () => ({ set: vi.fn(), get: () => undefined, delete: vi.fn() }) }))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url })
  },
}))

const form = (values: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries({ countryCode: "th", ...values })) f.set(k, v)
  return f
}

beforeEach(() => {
  medusaFetch.mockReset()
  clientFetch.mockReset()
})

describe("affiliateLogin (กฎ 94 แถว 26i login)", () => {
  it("ช่องว่าง → fieldErrors ใต้สองช่อง ไม่เรียก Medusa", async () => {
    const { affiliateLogin } = await import("@lib/data/affiliate-portal")
    expect(await affiliateLogin(null, form({ email: "", password: "" }))).toEqual({
      fieldErrors: { email: valueMissingMessage("อีเมล"), password: valueMissingMessage("รหัสผ่าน") },
    })
    expect(clientFetch).not.toHaveBeenCalled()
  })

  it("401 → error ระดับฟอร์มเดิม ไม่มี fieldErrors", async () => {
    clientFetch.mockRejectedValue(Object.assign(new Error("Unauthorized"), { status: 401 }))
    const { affiliateLogin } = await import("@lib/data/affiliate-portal")
    expect(await affiliateLogin(null, form({ email: "ann@example.com", password: "x" }))).toEqual({
      error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
    })
  })
})

describe("affiliateRegister (กฎ 94 แถว 26i สมัคร)", () => {
  const valid = { name: "แอน", code: "ann-01", email: "ann@example.com", password: "pw" }

  it("ชื่อช่องว่างล้วน → fieldErrors.name ไม่เรียก Medusa", async () => {
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    expect(await affiliateRegister(null, form({ ...valid, name: "   " }))).toEqual({
      fieldErrors: { name: valueMissingMessage("ชื่อ") },
    })
    expect(medusaFetch).not.toHaveBeenCalled()
    expect(clientFetch).not.toHaveBeenCalled()
  })

  it("400 AFFILIATE_CODE_RESERVED → fieldErrors.code = ข้อความคำสงวน ไม่มี error ระดับฟอร์ม", async () => {
    medusaFetch.mockImplementation(async (p: string) => {
      if (p.startsWith("/auth/")) return { token: "aff_tok" }
      throw new MedusaApiError({ status: 400, type: "invalid_data", code: "AFFILIATE_CODE_RESERVED", message: "changed" })
    })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    expect(await affiliateRegister(null, form({ ...valid, code: "admin" }))).toEqual({
      fieldErrors: { code: AFFILIATE_RESERVED_CODE_MESSAGE },
    })
  })

  it("409 อื่นของ /affiliate/register (ไม่รู้ว่าช่องไหน) → error ระดับฟอร์มเดิม", async () => {
    medusaFetch.mockImplementation(async (p: string) => {
      if (p.startsWith("/auth/")) return { token: "aff_tok" }
      throw new MedusaApiError({ status: 409, type: "duplicate_error", message: "exists" })
    })
    const { affiliateRegister } = await import("@lib/data/affiliate-portal")
    expect(await affiliateRegister(null, form(valid))).toEqual({
      error: "สมัครไม่สำเร็จ รหัสแนะนำนี้อาจถูกใช้แล้ว หรืออีเมลนี้สมัครแอฟฟิลิเอตไว้แล้ว",
    })
  })
})
