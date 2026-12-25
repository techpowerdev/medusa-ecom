import { FetchError } from "@medusajs/js-sdk"
import { beforeEach, describe, expect, it, vi } from "vitest"

// CORE-4i-b (spec 01 กฎข้อ 72, AC-110, Q-C2 = (ก)): action ชำระเงินคืน `{ ok: true } | { error }` ผ่าน helper กลางแทนการ throw
// — 401 → "unauthorized", 409 PAYMENT_ALREADY_COMPLETED → code นั้น, non-2xx อื่น/network → "failed" (spec 06 กฎข้อ 9 d/d2)
const fetchSdk = vi.fn()
const complete = vi.fn()
const getCartId = vi.fn()
const revalidateTag = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  MEDUSA_PUBLISHABLE_KEY: "pk_test",
  sdk: {
    client: { fetch: (...a: unknown[]) => fetchSdk(...a) },
    store: {
      cart: {
        complete: (...a: unknown[]) => complete(...a),
      },
    },
  },
}))
vi.mock("@lib/data/cookies", () => ({
  // CORE-N34: cookie โค้ดที่รอใช้ (`_pending_promo`)
  getPendingPromoCookie: vi.fn().mockResolvedValue(undefined),
  removePendingPromoCookie: vi.fn(),
  getAuthHeaders: vi.fn().mockResolvedValue({ authorization: "Bearer t" }),
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn().mockResolvedValue("carts-t"),
  getCartId: () => getCartId(),
  removeCartId: vi.fn(),
  setCartId: vi.fn(),
  removeAuthToken: vi.fn(),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn() }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn() }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("next/cache", () => ({ revalidateTag: (...a: unknown[]) => revalidateTag(...a) }))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`)
  },
}))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))

const PROMPTPAY = "pp_stripe-promptpay_stripe"
const CARD = "pp_stripe_stripe"
const cartWithCollection = { id: "cart_1", payment_collection: { id: "pay_col_1" } } as never
const cartWithoutCollection = { id: "cart_1" } as never

const respond = (status: number, body: unknown = {}) =>
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })))

// ผลของ POST /store/payment-collections/:id/payment-sessions → ผลที่ผู้เรียกใน UI ได้
const sessionCases: [string, () => void, unknown][] = [
  ["200", () => respond(200, { payment_collection: {} }), { ok: true }],
  ["401", () => respond(401, { type: "unauthorized", message: "Unauthorized" }), { error: "unauthorized" }],
  [
    "409 PAYMENT_ALREADY_COMPLETED",
    () => respond(409, { type: "conflict", code: "PAYMENT_ALREADY_COMPLETED", message: "x" }),
    { error: "PAYMENT_ALREADY_COMPLETED" },
  ],
  ["409 invalid_state_error (ไม่มี code ของเรา)", () => respond(409, { type: "invalid_state_error" }), { error: "failed" }],
  ["403 (ไม่ใช่ทาง login — กฎข้อ 9 d2)", () => respond(403, {}), { error: "failed" }],
  ["400", () => respond(400, { type: "invalid_data" }), { error: "failed" }],
  ["500", () => respond(500, { type: "unknown_error" }), { error: "failed" }],
  ["network", () => vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed"))), { error: "failed" }],
]

beforeEach(() => {
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  getCartId.mockResolvedValue("cart_1")
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("startPaymentSession (หน้า /account/orders/:id/pay) ผ่าน helper กลาง", () => {
  it.each(sessionCases)("%s", async (_label, arrange, expected) => {
    arrange()
    const { startPaymentSession } = await import("@lib/data/payment")
    await expect(startPaymentSession("pay_col_1", CARD)).resolves.toEqual(expected)
  })
})

describe("initiatePaymentSession (checkout) ผ่าน helper กลาง — ผลรูปแบบเดียวกับหน้า pay", () => {
  it.each(sessionCases)("%s", async (_label, arrange, expected) => {
    arrange()
    const { initiatePaymentSession } = await import("@lib/data/cart")
    await expect(initiatePaymentSession(cartWithCollection, { provider_id: CARD })).resolves.toEqual(expected)
  })

  it("สำเร็จ → revalidate cart และส่ง data ของกฎข้อ 5 (บัตร = card)", async () => {
    respond(200)
    const { initiatePaymentSession } = await import("@lib/data/cart")
    await initiatePaymentSession(cartWithCollection, { provider_id: CARD })
    const [url, init] = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(url).toBe("http://backend/store/payment-collections/pay_col_1/payment-sessions")
    expect(JSON.parse(init.body)).toEqual({
      provider_id: CARD,
      data: { payment_method_types: ["card"] },
    })
    expect(revalidateTag).toHaveBeenCalledWith("carts-t", { expire: 0 })
    // no-store ใน action ทำให้ cart หลัง action ค้างค่าเดิม (ดูหมายเหตุใน createPaymentSession)
    expect(init.cache).toBeUndefined()
  })

  it("ล้ม → ไม่ revalidate", async () => {
    respond(500)
    const { initiatePaymentSession } = await import("@lib/data/cart")
    await initiatePaymentSession(cartWithCollection, { provider_id: CARD })
    expect(revalidateTag).not.toHaveBeenCalled()
  })

  it("cart ยังไม่มี payment collection → สร้างด้วย SDK ก่อน แล้วสร้าง session ใน collection นั้น", async () => {
    fetchSdk.mockResolvedValueOnce({ payment_collection: { id: "pay_col_new" } })
    respond(200)
    const { initiatePaymentSession } = await import("@lib/data/cart")
    await expect(initiatePaymentSession(cartWithoutCollection, { provider_id: PROMPTPAY })).resolves.toEqual({ ok: true })
    expect(fetchSdk).toHaveBeenCalledWith(
      "/store/payment-collections",
      expect.objectContaining({ method: "POST", body: { cart_id: "cart_1" } })
    )
    expect((fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("/pay_col_new/payment-sessions")
  })

  it.each([
    ["FetchError 401", new FetchError("Unauthorized", "Unauthorized", 401), "unauthorized"],
    ["FetchError 500", new FetchError("x", "Internal Server Error", 500), "failed"],
    ["network", new TypeError("fetch failed"), "failed"],
  ])("สร้าง collection ล้ม (%s) → { error: %s } ไม่ throw", async (_label, error, expected) => {
    fetchSdk.mockRejectedValueOnce(error)
    vi.stubGlobal("fetch", vi.fn())
    const { initiatePaymentSession } = await import("@lib/data/cart")
    await expect(initiatePaymentSession(cartWithoutCollection, { provider_id: CARD })).resolves.toEqual({ error: expected })
    expect(fetch).not.toHaveBeenCalled()
  })
})

// PAY-9 (spec 06 กฎข้อ 11, AC-22, ADR-025): collection เดิมถูกคืนเงินครบแล้ว backend ถอด link → สร้าง collection ใหม่แล้วลองซ้ำ 1 ครั้ง
describe("initiatePaymentSession — 409 PAYMENT_COLLECTION_RESET", () => {
  const reset = () => new Response(JSON.stringify({ type: "conflict", code: "PAYMENT_COLLECTION_RESET", message: "x" }), { status: 409 })
  const ok = () => new Response(JSON.stringify({ payment_collection: {} }), { status: 200 })
  const calls = () => (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.map(([url]) => url)

  it("creates a new collection for the cart (Medusa route) and retries once → ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(reset()).mockResolvedValueOnce(ok()))
    fetchSdk.mockResolvedValueOnce({ payment_collection: { id: "pay_col_new" } })
    const { initiatePaymentSession } = await import("@lib/data/cart")

    await expect(initiatePaymentSession(cartWithCollection, { provider_id: CARD })).resolves.toEqual({ ok: true })

    expect(fetchSdk).toHaveBeenCalledTimes(1)
    expect(fetchSdk).toHaveBeenCalledWith(
      "/store/payment-collections",
      expect.objectContaining({ method: "POST", body: { cart_id: "cart_1" } })
    )
    expect(calls()).toEqual([
      "http://backend/store/payment-collections/pay_col_1/payment-sessions",
      "http://backend/store/payment-collections/pay_col_new/payment-sessions",
    ])
    expect(revalidateTag).toHaveBeenCalledWith("carts-t", { expire: 0 })
  })

  it("the retry gets PAYMENT_COLLECTION_RESET again → { error: failed } without a third attempt", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(reset()).mockResolvedValueOnce(reset()))
    fetchSdk.mockResolvedValueOnce({ payment_collection: { id: "pay_col_new" } })
    const { initiatePaymentSession } = await import("@lib/data/cart")

    await expect(initiatePaymentSession(cartWithCollection, { provider_id: CARD })).resolves.toEqual({ error: "failed" })
    expect(fetchSdk).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledTimes(2)
    // review #445: cart ใน cache ยังชี้ collection เดิม (ถอดแล้ว → 404) — revalidate ทันทีแม้ลองซ้ำไม่สำเร็จ
    expect(revalidateTag).toHaveBeenCalledWith("carts-t", { expire: 0 })
  })

  it("creating the new collection fails → error from the shared helper", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(reset()))
    fetchSdk.mockRejectedValueOnce(new FetchError("Unauthorized", "Unauthorized", 401))
    const { initiatePaymentSession } = await import("@lib/data/cart")

    await expect(initiatePaymentSession(cartWithCollection, { provider_id: CARD })).resolves.toEqual({ error: "unauthorized" })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(revalidateTag).toHaveBeenCalledWith("carts-t", { expire: 0 })
  })

  it("renewPromptPaySession does not retry (QR renewal keeps its collection) → { error: failed }", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(reset()))
    const { renewPromptPaySession } = await import("@lib/data/cart")

    await expect(renewPromptPaySession(cartWithCollection, PROMPTPAY)).resolves.toEqual({ error: "failed" })
    expect(fetchSdk).not.toHaveBeenCalled()
    expect(revalidateTag).toHaveBeenCalledWith("carts-t", { expire: 0 })
  })
})

// PAY-14 (spec 06 กฎข้อ 16 a2, AC-27 d): สร้าง session ระหว่าง compensation ถือ lock cart_id → guard ได้ 404 (session ชั่วคราวถูกลบ)
// → อ่าน collection ปัจจุบันของ cart แล้วลองซ้ำ 1 ครั้ง; การลองซ้ำได้ PAYMENT_COLLECTION_RESET → ลองซ้ำตามกฎข้อ 11 อีก 1 ครั้ง
describe("initiatePaymentSession — 404 ระหว่าง compensation (PAY-14)", () => {
  const status = (code: number, body: unknown = {}) => new Response(JSON.stringify(body), { status: code })
  const reset = () => status(409, { type: "conflict", code: "PAYMENT_COLLECTION_RESET", message: "x" })
  const calls = () => (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.map(([url]) => url)

  it("404 → reads the cart's current collection and retries once → ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(status(404, { type: "not_found" })).mockResolvedValueOnce(status(200)))
    fetchSdk.mockResolvedValueOnce({ payment_collection: { id: "pay_col_1" } })
    const { initiatePaymentSession } = await import("@lib/data/cart")

    await expect(initiatePaymentSession(cartWithCollection, { provider_id: CARD })).resolves.toEqual({ ok: true })
    expect(fetchSdk).toHaveBeenCalledWith("/store/payment-collections", expect.objectContaining({ body: { cart_id: "cart_1" } }))
    expect(calls()).toEqual([
      "http://backend/store/payment-collections/pay_col_1/payment-sessions",
      "http://backend/store/payment-collections/pay_col_1/payment-sessions",
    ])
  })

  it("404 then PAYMENT_COLLECTION_RESET → new collection → ok (3 requests)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(status(404)).mockResolvedValueOnce(reset()).mockResolvedValueOnce(status(200))
    )
    fetchSdk
      .mockResolvedValueOnce({ payment_collection: { id: "pay_col_1" } })
      .mockResolvedValueOnce({ payment_collection: { id: "pay_col_new" } })
    const { initiatePaymentSession } = await import("@lib/data/cart")

    await expect(initiatePaymentSession(cartWithCollection, { provider_id: CARD })).resolves.toEqual({ ok: true })
    expect(calls()).toEqual([
      "http://backend/store/payment-collections/pay_col_1/payment-sessions",
      "http://backend/store/payment-collections/pay_col_1/payment-sessions",
      "http://backend/store/payment-collections/pay_col_new/payment-sessions",
    ])
  })

  it("404 twice → { error: failed } without a third attempt", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(status(404)))
    fetchSdk.mockResolvedValue({ payment_collection: { id: "pay_col_1" } })
    const { initiatePaymentSession } = await import("@lib/data/cart")

    await expect(initiatePaymentSession(cartWithCollection, { provider_id: CARD })).resolves.toEqual({ error: "failed" })
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it("renewPromptPaySession does not retry a 404 → { error: failed }", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(status(404)))
    const { renewPromptPaySession } = await import("@lib/data/cart")

    await expect(renewPromptPaySession(cartWithCollection, PROMPTPAY)).resolves.toEqual({ error: "failed" })
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})

describe("renewPromptPaySession ผ่าน helper กลาง", () => {
  it.each(sessionCases)("%s", async (_label, arrange, expected) => {
    arrange()
    const { renewPromptPaySession } = await import("@lib/data/cart")
    await expect(renewPromptPaySession(cartWithCollection, PROMPTPAY)).resolves.toEqual(expected)
  })

  it("ไม่มี payment collection → { error: \"failed\" } ไม่ยิง request", async () => {
    vi.stubGlobal("fetch", vi.fn())
    const { renewPromptPaySession } = await import("@lib/data/cart")
    await expect(renewPromptPaySession(cartWithoutCollection, PROMPTPAY)).resolves.toEqual({ error: "failed" })
    expect(fetch).not.toHaveBeenCalled()
  })
})

// CORE-76 (กฎข้อ 134 a2): placeOrder คืน `{ kind }` จาก placeOrderOutcome (allow-list)
describe("placeOrder คืน { kind } แทนการ throw", () => {
  const place = async () => (await import("@lib/data/cart")).placeOrder("cart_1")

  // CORE-82 (กฎข้อ 140, ADR-028): complete ผ่าน medusaFetch — ตัดสินจาก code ใน body ของ Store API ไม่ใช่ข้อความ
  it.each([
    ["409 FLASH_SOLD_OUT", () => respond(409, { type: "conflict", code: "FLASH_SOLD_OUT", message: "x" }), { kind: "refunded", code: "FLASH_SOLD_OUT" }],
    [
      "409 PROMOTION_NOT_COMBINABLE",
      () => respond(409, { type: "conflict", code: "PROMOTION_NOT_COMBINABLE", message: "x" }),
      { kind: "refunded", code: "PROMOTION_NOT_COMBINABLE" },
    ],
    [
      "409 CART_COMPLETION_IN_PROGRESS",
      () => respond(409, { type: "conflict", code: "CART_COMPLETION_IN_PROGRESS", message: "x" }),
      { kind: "processing" },
    ],
    [
      "409 ข้อความ FLASH_SOLD_OUT ของ backend แต่ไม่มี code (ไม่เทียบข้อความแล้ว)",
      () => respond(409, { type: "conflict", message: "This flash sale is sold out" }),
      { kind: "failed" },
    ],
    // PAY-29 (spec 06 กฎข้อ 31a): 401 ล้าง JWT แล้วบอกผู้เรียกว่า expired
    ["401", () => respond(401, { type: "unauthorized", message: "Unauthorized" }), { kind: "unauthorized", expired: true }],
    ["403", () => respond(403, { type: "not_allowed", message: "Forbidden" }), { kind: "unauthorized" }],
    ["400 อื่น", () => respond(400, { type: "invalid_data", message: "Payment sessions are required" }), { kind: "failed" }],
    ["network", () => vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed"))), { kind: "failed" }],
  ])("%s → %o", async (_label, arrange, expected) => {
    arrange()
    await expect(place()).resolves.toEqual(expected)
    expect((fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBe("http://backend/store/carts/cart_1/complete")
    expect(complete).not.toHaveBeenCalled()
  })

  it("Medusa คืน type cart (ชำระไม่ผ่าน ไม่ได้ order) → { kind: \"failed\" }", async () => {
    respond(200, { type: "cart", cart: { id: "cart_1" }, error: { message: "x" } })
    await expect(place()).resolves.toEqual({ kind: "failed" })
  })

  it("ไม่มี cart id → { kind: \"failed\" } ไม่ throw", async () => {
    getCartId.mockResolvedValueOnce(undefined)
    const { placeOrder } = await import("@lib/data/cart")
    await expect(placeOrder()).resolves.toEqual({ kind: "failed" })
  })

  it("ได้ order → redirect ของ Next ยัง throw ได้", async () => {
    respond(200, { type: "order", order: { id: "order_1", shipping_address: { country_code: "TH" } } })
    const { placeOrder } = await import("@lib/data/cart")
    await expect(placeOrder("cart_1", undefined, "th")).rejects.toThrow("REDIRECT /th/order/order_1/confirmed")
  })
})

// PAY-30 (spec 06 กฎข้อ 32a): setShippingMethod ยิงผ่าน medusaFetch (fetch ตรง) แทน SDK — 409 PAYMENT_ALREADY_COMPLETED → code นั้น
describe("setShippingMethod คืนผลแทนการ throw", () => {
  const choose = async () =>
    (await import("@lib/data/cart")).setShippingMethod({ cartId: "cart_1", shippingMethodId: "so_1" })

  it("สำเร็จ → { ok: true } และ revalidate", async () => {
    respond(200, { cart: {} })
    await expect(choose()).resolves.toEqual({ ok: true })
    expect(revalidateTag).toHaveBeenCalledWith("carts-t", { expire: 0 })
  })

  it.each([
    ["401", () => respond(401, { type: "unauthorized", message: "Unauthorized" }), "unauthorized"],
    ["500", () => respond(500, { type: "unknown_error" }), "failed"],
    ["409 PAYMENT_ALREADY_COMPLETED", () => respond(409, { type: "conflict", code: "PAYMENT_ALREADY_COMPLETED" }), "PAYMENT_ALREADY_COMPLETED"],
    ["network", () => vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed"))), "failed"],
  ])("%s → { error: %s }", async (_label, arrange, expected) => {
    arrange()
    await expect(choose()).resolves.toEqual({ error: expected })
  })
})
