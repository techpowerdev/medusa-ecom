import { beforeEach, describe, expect, it, vi } from "vitest"

import { MedusaApiError } from "@lib/util/medusa-api-error"

// SFUI-26f (spec 09 กฎ 94, 96, 98, 102a; AC-266 (3)(4)): setAddresses ตรวจ schema ก่อนเรียก Medusa → `{ error: null, fieldErrors }`
// key = name ใน FormData (`shipping_address.<ช่อง>`, `billing_address.<ช่อง>`, `email`); error จาก API → `{ error }` ไม่มี fieldErrors
const retrieve = vi.fn()
const update = vi.fn()
const getCartId = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  sdk: { store: { cart: { retrieve: (...a: unknown[]) => retrieve(...a) } } },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: vi.fn().mockResolvedValue({ authorization: "Bearer t" }),
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn().mockResolvedValue("carts-t"),
  getCartId: () => getCartId(),
  removeCartId: vi.fn(),
  setCartId: vi.fn(),
}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => update(...a) }))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn() }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn().mockResolvedValue(null) }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`)
  },
}))

const ADDRESS = {
  first_name: "สมชาย",
  last_name: "ใจดี",
  address_1: "99 ถนนสุขุมวิท",
  address_2: "คลองเตยเหนือ",
  city: "วัฒนา",
  province: "กรุงเทพมหานคร",
  postal_code: "10110",
  country_code: "th",
  phone: "0812345678",
}
const REQUIRED = ["first_name", "last_name", "address_1", "address_2", "city", "province", "postal_code"] as const
const LABELS: Record<(typeof REQUIRED)[number], string> = {
  first_name: "ชื่อ",
  last_name: "นามสกุล",
  address_1: "บ้านเลขที่ หมู่ ซอย ถนน",
  address_2: "ตำบล/แขวง",
  city: "เขต/อำเภอ",
  province: "จังหวัด",
  postal_code: "รหัสไปรษณีย์",
}

const form = (prefixes: ("shipping_address" | "billing_address")[], extra: Record<string, string> = {}) => {
  const f = new FormData()
  f.set("checkout_country_code", "th")
  f.set("email", "a@example.com")
  for (const prefix of prefixes) for (const [k, v] of Object.entries(ADDRESS)) f.set(`${prefix}.${k}`, v)
  for (const [k, v] of Object.entries(extra)) f.set(k, v)
  return f
}
const submit = async (f: FormData) =>
  (await import("@lib/data/cart")).setAddresses(null, f).catch((e: Error) => e.message)
const serverCart = (requires_shipping: boolean) =>
  retrieve.mockResolvedValue({ cart: { id: "cart_1", items: [{ requires_shipping }] } })

beforeEach(() => {
  vi.clearAllMocks()
  getCartId.mockResolvedValue("cart_1")
  update.mockResolvedValue({ cart: { id: "cart_1" } })
  serverCart(true)
})

describe("setAddresses: fieldErrors ก่อนเรียก Medusa (กฎ 96b, 98)", () => {
  it('shipping_address.address_2 = " \u200b" → fieldErrors ของช่องนั้น ไม่เรียก Medusa', async () => {
    const result = await submit(form(["shipping_address"], { same_as_billing: "on", "shipping_address.address_2": " \u200b" }))
    expect(result).toEqual({ error: null, fieldErrors: { "shipping_address.address_2": "กรุณากรอกตำบล/แขวง" } })
    expect(update).not.toHaveBeenCalled()
    expect(retrieve).not.toHaveBeenCalled()
  })

  it.each([
    ["abc", "กรุณากรอกอีเมลให้ถูกต้อง"],
    [" \u200b ", "กรุณากรอกอีเมล"],
  ])("email = %j → fieldErrors.email = %s", async (email, message) => {
    const result = await submit(form(["shipping_address"], { same_as_billing: "on", email }))
    expect(result).toEqual({ error: null, fieldErrors: { email: message } })
    expect(update).not.toHaveBeenCalled()
  })

  it("ไม่ใช้ที่อยู่เดียวกัน + ไม่มีที่อยู่ใบเสร็จ → error ใต้ทุกช่องบังคับของ billing", async () => {
    const result = await submit(form(["shipping_address"]))
    expect(result).toEqual({
      error: null,
      fieldErrors: Object.fromEntries(REQUIRED.map((f) => [`billing_address.${f}`, `กรุณากรอก${LABELS[f]}`])),
    })
    expect(update).not.toHaveBeenCalled()
  })

  it("ใช้ที่อยู่เดียวกัน → ไม่ตรวจ billing และบันทึก", async () => {
    expect(await submit(form(["shipping_address"], { same_as_billing: "on" }))).toBe("REDIRECT /th/checkout?step=delivery")
    expect(update).toHaveBeenCalledTimes(1)
  })

  it("digital-only (ไม่มีช่อง shipping) billing_address.first_name ว่าง → fieldErrors ของ billing", async () => {
    serverCart(false)
    const result = await submit(form(["billing_address"], { "billing_address.first_name": "  " }))
    expect(result).toEqual({ error: null, fieldErrors: { "billing_address.first_name": "กรุณากรอกชื่อ" } })
    expect(update).not.toHaveBeenCalled()
  })
})

// SFUI-30 (spec 09 กฎ 114b, AC-301 (4)): เบอร์บังคับเฉพาะที่อยู่จัดส่ง; ที่อยู่ใบเสร็จของ cart เบอร์ไม่บังคับ
describe("setAddresses: เบอร์โทร (SFUI-30)", () => {
  it('shipping_address.phone = " " → fieldErrors ของช่องนั้น ไม่เรียก Medusa', async () => {
    const result = await submit(form(["shipping_address"], { same_as_billing: "on", "shipping_address.phone": " " }))
    expect(result).toEqual({ error: null, fieldErrors: { "shipping_address.phone": "กรุณากรอกเบอร์โทรศัพท์" } })
    expect(update).not.toHaveBeenCalled()
  })

  it("ไม่ติ๊ก + billing_address.phone ว่าง → ไม่มี error ของ billing และบันทึก", async () => {
    const result = await submit(form(["shipping_address", "billing_address"], { "billing_address.phone": "" }))
    expect(result).toBe("REDIRECT /th/checkout?step=delivery")
    expect(update).toHaveBeenCalledTimes(1)
  })
})

describe("setAddresses: error ที่ไม่ผูกช่อง → error ระดับฟอร์ม (กฎ 102b)", () => {
  it("Medusa ตอบ 500 → { error } ไทย ไม่มี fieldErrors", async () => {
    update.mockRejectedValue(new MedusaApiError({ status: 500, type: "unknown_error", message: "boom" }))
    const result = await submit(form(["shipping_address"], { same_as_billing: "on" }))
    expect(result).toEqual({ error: expect.stringMatching(/[฀-๿]/) })
    expect((result as { fieldErrors?: unknown }).fieldErrors).toBeUndefined()
  })

  it("ไม่มี cart → { error }", async () => {
    getCartId.mockResolvedValue(undefined)
    expect(await submit(form(["shipping_address"], { same_as_billing: "on" }))).toEqual({
      error: "ไม่พบตะกร้าสินค้า กรุณาเพิ่มสินค้าลงตะกร้าก่อน",
    })
  })
})
