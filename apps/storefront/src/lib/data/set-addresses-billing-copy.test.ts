import { beforeEach, describe, expect, it, vi } from "vitest"

// EV-30 (spec 02 กฎข้อ 46a/b, AC-310 (1)): marker `shipping_address.metadata.billing_copy` ตั้งโดย setAddresses ฝั่ง server เท่านั้น
// และ retrieveCart ขอ `*shipping_address` (ไม่ใช่ `+shipping_address.metadata` ที่ allow-list ของ /store/carts ตัดทิ้งเงียบๆ)
const retrieve = vi.fn()
const update = vi.fn()
const fetchCart = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  sdk: {
    client: { fetch: (...a: unknown[]) => fetchCart(...a) },
    store: { cart: { retrieve: (...a: unknown[]) => retrieve(...a) } },
  },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: vi.fn().mockResolvedValue({ authorization: "Bearer t" }),
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn().mockResolvedValue("carts-t"),
  getCartId: vi.fn().mockResolvedValue("cart_1"),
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
const OTHER = { ...ADDRESS, first_name: "สมหญิง", address_1: "1 ถนนสีลม" }

const form = (
  entries: [prefix: "shipping_address" | "billing_address", address: Record<string, string>][],
  extra: Record<string, string> = {}
) => {
  const f = new FormData()
  f.set("checkout_country_code", "th")
  f.set("email", "a@example.com")
  for (const [prefix, address] of entries) for (const [k, v] of Object.entries(address)) f.set(`${prefix}.${k}`, v)
  for (const [k, v] of Object.entries(extra)) f.set(k, v)
  return f
}
const submit = async (f: FormData) => {
  const { setAddresses } = await import("@lib/data/cart")
  const result = await setAddresses(null, f).catch((e: Error) => e.message)
  expect(result).toMatch(/^REDIRECT /)
  return update.mock.calls[0][1] as {
    shipping_address: Record<string, unknown>
    billing_address: Record<string, unknown>
  }
}
const serverCart = (...requires: boolean[]) =>
  retrieve.mockResolvedValue({ cart: { id: "cart_1", items: requires.map((r) => ({ requires_shipping: r })) } })

// FormData ที่ client แนบ marker มาเอง — ต้องไม่มีผล (กฎข้อ 46a: ไม่มี field/hidden input จาก client กำหนด marker)
const FORGED = {
  "shipping_address.metadata.billing_copy": "false",
  "billing_address.metadata.billing_copy": "true",
  billing_copy: "false",
  "metadata.billing_copy": "false",
}

beforeEach(() => {
  vi.clearAllMocks()
  update.mockResolvedValue({ cart: { id: "cart_1" } })
})

describe("setAddresses: marker billing_copy (กฎข้อ 46a)", () => {
  it("digital-only → shipping_address.metadata.billing_copy = true, billing_address ไม่มี metadata", async () => {
    serverCart(false)
    const body = await submit(form([["billing_address", ADDRESS]]))
    expect(body.shipping_address.metadata).toEqual({ billing_copy: true })
    expect(body.billing_address).not.toHaveProperty("metadata")
    expect(body.shipping_address).toMatchObject(ADDRESS)
  })

  it("cart ผสม + ติ๊ก same_as_billing → shipping marker = false, billing ไม่มี metadata", async () => {
    serverCart(false, true)
    const body = await submit(form([["shipping_address", ADDRESS]], { same_as_billing: "on" }))
    expect(body.shipping_address.metadata).toEqual({ billing_copy: false })
    expect(body.billing_address).not.toHaveProperty("metadata")
    expect(body.billing_address).toMatchObject(ADDRESS)
  })

  it("cart ผสม + ไม่ติ๊ก same_as_billing → shipping marker = false", async () => {
    serverCart(false, true)
    const body = await submit(form([["shipping_address", ADDRESS], ["billing_address", OTHER]]))
    expect(body.shipping_address.metadata).toEqual({ billing_copy: false })
    expect(body.billing_address).not.toHaveProperty("metadata")
    expect(body.billing_address).toMatchObject(OTHER)
  })

  it("digital-only + FormData แนบ marker มาเอง (นอก shipping_address.*) → ไม่มีผล (ยัง true)", async () => {
    serverCart(false)
    const { "shipping_address.metadata.billing_copy": _shipping, ...forged } = FORGED
    const body = await submit(form([["billing_address", ADDRESS]], forged))
    expect(body.shipping_address.metadata).toEqual({ billing_copy: true })
    expect(body.billing_address).not.toHaveProperty("metadata")
  })

  it("digital-only + FormData แนบ shipping_address.metadata.billing_copy → schema ตรวจช่อง shipping ไม่บันทึกอะไร", async () => {
    serverCart(false)
    const { setAddresses } = await import("@lib/data/cart")
    const result = await setAddresses(null, form([["billing_address", ADDRESS]], FORGED))
    expect(result).toMatchObject({ error: null, fieldErrors: expect.any(Object) })
    expect(update).not.toHaveBeenCalled()
  })

  it("cart ผสม + FormData แนบ marker มาเอง → ไม่มีผล (ยัง false)", async () => {
    serverCart(true)
    const body = await submit(
      form([["shipping_address", ADDRESS]], { same_as_billing: "on", ...FORGED, "shipping_address.metadata.billing_copy": "true" })
    )
    expect(body.shipping_address.metadata).toEqual({ billing_copy: false })
    expect(body.billing_address).not.toHaveProperty("metadata")
  })
})

describe("retrieveCart: default fields อ่าน marker ได้ (กฎข้อ 46b)", () => {
  it("ขอ *shipping_address และไม่ใช้ +shipping_address.metadata", async () => {
    fetchCart.mockResolvedValue({ cart: { id: "cart_1" } })
    const { retrieveCart } = await import("@lib/data/cart")
    await retrieveCart("cart_1")
    const fields = String(fetchCart.mock.calls[0][1].query.fields)
      .split(",")
      .map((f) => f.trim())
    expect(fields).toContain("*shipping_address")
    expect(fields).not.toContain("+shipping_address.metadata")
  })

  it("ผู้เรียกที่ระบุ fields เอง → ไม่เติม *shipping_address", async () => {
    fetchCart.mockResolvedValue({ cart: { id: "cart_1" } })
    const { retrieveCart } = await import("@lib/data/cart")
    await retrieveCart("cart_1", "id")
    expect(String(fetchCart.mock.calls[0][1].query.fields)).not.toContain("shipping_address")
  })
})
