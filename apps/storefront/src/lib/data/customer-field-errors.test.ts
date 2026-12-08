import { beforeEach, describe, expect, it, vi } from "vitest"

// SFUI-26d (spec 09 กฎ 94, 96, 98, 102a, AC-265): action ของฟอร์มที่อยู่ในบัญชีตรวจ schema ก่อนเรียก Medusa
// ช่องบังคับเป็นช่องว่างล้วน → `fieldErrors` ราย name ของช่อง ไม่มี error ระดับฟอร์ม และไม่เรียก sdk.store.customer.*
// อักขระมองไม่เห็นเขียนเป็น escape `\uXXXX` (บทเรียน CORE-58)
const createAddress = vi.fn()
const updateAddress = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  sdk: {
    store: {
      customer: {
        createAddress: (...a: unknown[]) => createAddress(...a),
        updateAddress: (...a: unknown[]) => updateAddress(...a),
      },
    },
  },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: vi.fn().mockResolvedValue({ authorization: "Bearer t" }),
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn().mockResolvedValue("t"),
  getCartId: vi.fn().mockResolvedValue("cart_1"),
  removeCartId: vi.fn(),
  setCartId: vi.fn(),
}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: vi.fn() }))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn() }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn().mockResolvedValue(null) }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("@lib/util/server-cart", () => ({}))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`)
  },
  notFound: () => {
    throw new Error("NOT_FOUND")
  },
  unstable_rethrow: vi.fn(),
}))

const addressForm = (overrides: Record<string, string> = {}) => {
  const form = new FormData()
  const values: Record<string, string> = {
    first_name: "สมชาย",
    last_name: "ใจดี",
    company: "",
    address_1: "99 ถนนสุขุมวิท",
    address_2: "คลองเตยเหนือ",
    city: "วัฒนา",
    province: "กรุงเทพมหานคร",
    postal_code: "10110",
    country_code: "th",
    phone: "0812345678",
    ...overrides,
  }
  for (const [key, value] of Object.entries(values)) form.set(key, value)
  return form
}

beforeEach(() => {
  vi.clearAllMocks()
  createAddress.mockResolvedValue({ customer: {} })
  updateAddress.mockResolvedValue({ customer: {} })
})

describe("addCustomerAddress (AC-265)", () => {
  const add = async (form: FormData) => (await import("@lib/data/customer")).addCustomerAddress({}, form)

  it("address_2 = ช่องว่างล้วน → fieldErrors ของ address_2 ไม่เรียก createAddress", async () => {
    expect(await add(addressForm({ address_2: "  " }))).toEqual({
      success: false,
      error: null,
      fieldErrors: { address_2: "กรุณากรอกตำบล/แขวง" },
    })
    expect(createAddress).not.toHaveBeenCalled()
  })

  it("หลายช่องว่าง (รวม zero-width) → error ทุกช่องตาม name", async () => {
    const result = await add(addressForm({ first_name: "\u200B", province: " \u2060 " }))
    expect(result).toEqual({
      success: false,
      error: null,
      fieldErrors: { first_name: "กรุณากรอกชื่อ", province: "กรุณากรอกจังหวัด" },
    })
    expect(createAddress).not.toHaveBeenCalled()
  })

  it("ค่าครบ → createAddress และไม่มี fieldErrors", async () => {
    expect(await add(addressForm())).toEqual({ success: true, error: null })
    expect(createAddress).toHaveBeenCalledTimes(1)
  })

  // SFUI-30 (กฎ 114a, AC-301 (3)): ทุกที่อยู่ในบัญชีต้องมีเบอร์
  it("phone = ช่องว่างล้วน → fieldErrors.phone ไม่เรียก createAddress", async () => {
    expect(await add(addressForm({ phone: "  " }))).toEqual({
      success: false,
      error: null,
      fieldErrors: { phone: "กรุณากรอกเบอร์โทรศัพท์" },
    })
    expect(createAddress).not.toHaveBeenCalled()
  })
})

describe("updateCustomerAddress (AC-265)", () => {
  const edit = async (form: FormData) =>
    (await import("@lib/data/customer")).updateCustomerAddress({}, (form.set("addressId", "addr_1"), form))

  it("postal_code = ช่องว่างล้วน → fieldErrors ของ postal_code ไม่เรียก updateAddress", async () => {
    expect(await edit(addressForm({ postal_code: " \uFEFF " }))).toEqual({
      success: false,
      error: null,
      fieldErrors: { postal_code: "กรุณากรอกรหัสไปรษณีย์" },
    })
    expect(updateAddress).not.toHaveBeenCalled()
  })

  it("ค่าครบ → updateAddress(addr_1)", async () => {
    expect(await edit(addressForm())).toEqual({ success: true, error: null })
    expect(updateAddress.mock.calls[0][0]).toBe("addr_1")
  })

  // SFUI-30 (กฎ 114d, AC-301 (3)): ลบเบอร์ออกจากที่อยู่ไม่ได้ (เดิม "ว่าง = คงเบอร์เดิม") และส่ง phone ที่ตัดแล้วทุกครั้ง
  it("phone = ช่องว่างล้วน → fieldErrors.phone ไม่เรียก updateAddress", async () => {
    expect(await edit(addressForm({ phone: "  " }))).toEqual({
      success: false,
      error: null,
      fieldErrors: { phone: "กรุณากรอกเบอร์โทรศัพท์" },
    })
    expect(updateAddress).not.toHaveBeenCalled()
  })

  it('phone = " 0812345678 " → payload phone = "0812345678"', async () => {
    expect(await edit(addressForm({ phone: " 0812345678 " }))).toEqual({ success: true, error: null })
    expect(updateAddress.mock.calls[0][1]).toMatchObject({ phone: "0812345678" })
  })
})
