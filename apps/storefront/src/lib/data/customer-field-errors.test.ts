import { FetchError } from "@medusajs/js-sdk"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { valueMissingMessage } from "@lib/util/field-validation"

// SFUI-26c (spec 09 กฎ 94, 96, 98, 102a; AC-265 ส่วน profile): server action ของฟอร์มชื่อ/เบอร์ในหน้าโปรไฟล์ตรวจ schema ก่อนเรียก Medusa
// ช่องบังคับที่มีแต่ช่องว่าง/zero-width → fieldErrors ใต้ช่อง (ไม่ใช่ข้อความรวม) และไม่เรียก sdk.store.customer.*
// อักขระมองไม่เห็นเขียนเป็น escape `\uXXXX` (บทเรียน CORE-58)
const ZW = "\u200B"

const update = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  sdk: { store: { customer: { update: (...a: unknown[]) => update(...a) } } },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: vi.fn().mockResolvedValue({ authorization: "Bearer t" }),
  getCacheTag: vi.fn().mockResolvedValue("t"),
}))
vi.mock("@lib/data/cart", () => ({ addToCart: vi.fn() }))
vi.mock("@lib/util/server-cart", () => ({}))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn(), unstable_rethrow: vi.fn() }))

const formData = (entries: Record<string, string>) => {
  const fd = new FormData()
  for (const [k, v] of Object.entries(entries)) fd.append(k, v)
  return fd
}

const initial = { success: false, error: null }

beforeEach(() => {
  update.mockReset()
})

describe("updateCustomerName (AC-265)", () => {
  it.each([
    ["first_name", "ชื่อ", { first_name: `  ${ZW} `, last_name: "ใจดี" }],
    ["last_name", "นามสกุล", { first_name: "สมชาย", last_name: "  " }],
  ])("%s ช่องว่างล้วน → fieldErrors.%s = กรุณากรอก<label> และไม่เรียก sdk", async (name, label, entries) => {
    const { updateCustomerName } = await import("@lib/data/customer")
    const result = await updateCustomerName(initial, formData(entries))
    expect(result).toMatchObject({ success: false, fieldErrors: { [name]: valueMissingMessage(label) } })
    expect(result.fieldErrors).toEqual({ [name]: `กรุณากรอก${label}` })
    expect(result.error ?? null).toBeNull()
    expect(update).not.toHaveBeenCalled()
  })

  it("ไม่มี key ใน FormData → fieldErrors ทั้งสองช่อง", async () => {
    const { updateCustomerName } = await import("@lib/data/customer")
    const result = await updateCustomerName(initial, formData({}))
    expect(result.fieldErrors).toEqual({ first_name: "กรุณากรอกชื่อ", last_name: "กรุณากรอกนามสกุล" })
    expect(update).not.toHaveBeenCalled()
  })

  it("ค่าถูกต้อง → เรียก sdk.store.customer.update ด้วยชื่อ/นามสกุล และคืน success", async () => {
    update.mockResolvedValue({ customer: {} })
    const { updateCustomerName } = await import("@lib/data/customer")
    const result = await updateCustomerName(initial, formData({ first_name: "สมชาย", last_name: "ใจดี" }))
    expect(result).toEqual({ success: true, error: null })
    expect(update).toHaveBeenCalledTimes(1)
    expect(update.mock.calls[0][0]).toEqual({ first_name: "สมชาย", last_name: "ใจดี" })
  })

  it("Medusa ล้ม → error ระดับฟอร์ม (ข้อความไทย) ไม่มี fieldErrors", async () => {
    update.mockRejectedValue(new FetchError("boom", "Internal Server Error", 500))
    const { updateCustomerName } = await import("@lib/data/customer")
    const result = await updateCustomerName(initial, formData({ first_name: "สมชาย", last_name: "ใจดี" }))
    expect(result.success).toBe(false)
    expect(result.error).toMatch(/[฀-๿]/)
    expect(result.fieldErrors).toBeUndefined()
  })
})

describe("updateCustomerPhone (กฎ 94 — ไม่บังคับ)", () => {
  it("ช่องว่าง = ลบเบอร์ (phone: null) — CORE-23 กฎข้อ 49", async () => {
    update.mockResolvedValue({ customer: {} })
    const { updateCustomerPhone } = await import("@lib/data/customer")
    const result = await updateCustomerPhone(initial, formData({ phone: "   " }))
    expect(result).toEqual({ success: true, error: null })
    expect(update.mock.calls[0][0]).toEqual({ phone: null })
  })

  it("ตัดช่องว่างหัวท้ายก่อนส่ง", async () => {
    update.mockResolvedValue({ customer: {} })
    const { updateCustomerPhone } = await import("@lib/data/customer")
    await updateCustomerPhone(initial, formData({ phone: " 0812345678 " }))
    expect(update.mock.calls[0][0]).toEqual({ phone: "0812345678" })
  })
})
