import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CORE-19d (spec 01 กฎข้อ 68, AC-104): Next ใน production ซ่อน error ที่ throw จาก server action
// → `deleteLineItem` ต้องคืนผลแบบมีโครงสร้างแทนการ throw เพื่อให้ client แยก 401/403 ได้
// PAY-30 (spec 06 กฎข้อ 32a): ยิงผ่าน medusaFetch แบบ DELETE (fetch ตรง) แทน SDK — mock ที่ fetch ระดับ global
const fetchMock = vi.fn()
const getCartId = vi.fn()
const revalidateTag = vi.fn()
const getAuthHeaders = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  MEDUSA_PUBLISHABLE_KEY: "pk_test",
  sdk: { store: { cart: {} } },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: () => getAuthHeaders(),
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn().mockResolvedValue("carts-t"),
  getCartId: () => getCartId(),
  removeCartId: vi.fn(),
  setCartId: vi.fn(),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn() }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn() }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("next/cache", () => ({ revalidateTag: (...a: unknown[]) => revalidateTag(...a) }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))

const respond = (status: number, body: unknown = {}) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }))

const run = async (lineId = "line_1") => {
  const { deleteLineItem } = await import("@lib/data/cart")
  return deleteLineItem(lineId)
}

describe("deleteLineItem คืนผลแบบมีโครงสร้าง (CORE-19d, AC-104)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getCartId.mockResolvedValue("cart_1")
    getAuthHeaders.mockResolvedValue({ authorization: "Bearer t" })
    fetchMock.mockReset()
    vi.stubGlobal("fetch", fetchMock)
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  afterEach(() => vi.unstubAllGlobals())

  it("สำเร็จ → { ok: true } และ revalidate cache ของ cart", async () => {
    respond(200, { id: "line_1", object: "line-item", deleted: true })
    await expect(run()).resolves.toEqual({ ok: true })
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toBe("http://backend/store/carts/cart_1/line-items/line_1")
    expect(init.method).toBe("DELETE")
    expect(init.headers.authorization).toBe("Bearer t")
    expect(revalidateTag).toHaveBeenCalled()
  })

  it.each([401, 403])("Store API %i → { error: \"unauthorized\" } ไม่ throw", async (status) => {
    respond(status, { type: "unauthorized", message: "Unauthorized" })
    await expect(run()).resolves.toEqual({ error: "unauthorized" })
  })

  it.each([
    ["500", () => respond(500, { type: "unknown_error", message: "An unknown error occurred." })],
    ["network", () => fetchMock.mockRejectedValue(new TypeError("fetch failed"))],
  ])("Store API %s → { error: \"failed\" } ไม่ throw", async (_label, arrange) => {
    arrange()
    await expect(run()).resolves.toEqual({ error: "failed" })
  })

  it("ไม่มี cart id หรือ line id → { error: \"failed\" } ไม่ throw และไม่เรียก SDK", async () => {
    getCartId.mockResolvedValue(undefined)
    await expect(run()).resolves.toEqual({ error: "failed" })
    getCartId.mockResolvedValue("cart_1")
    await expect(run("")).resolves.toEqual({ error: "failed" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  // qa #160 D-1: JWT หมดอายุ/ถูกลบ → middleware (clearStaleCartCookie) ล้าง `_medusa_cart_id` ใน request ของ action ด้วย
  // ต้องตอบ unauthorized ไม่ใช่ failed จากการไม่มี cart id
  it("ไม่มี JWT (และ cookie cart ถูกล้างแล้ว) → { error: \"unauthorized\" } ไม่เรียก SDK", async () => {
    getAuthHeaders.mockResolvedValue({})
    getCartId.mockResolvedValue(undefined)
    await expect(run()).resolves.toEqual({ error: "unauthorized" })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
