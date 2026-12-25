import { FetchError } from "@medusajs/js-sdk"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// OPS-N5 (spec 07 กฎข้อ 36): `@lib/data/cart` จริงของ describe กฎข้อ 34a/b import ระดับ module (`vi.mock` ถูก hoist ก่อน) — เวลาโหลด
// อยู่ช่วง collect ไม่ใช่ใน timeout ของ test แรก; describe ของ page/layout ยัง `vi.resetModules` + `vi.doMock` แทน `@lib/data/cart` แยกต่อ describe
// แต่ทำครั้งเดียวใน `beforeAll` ของ describe (mock เดียวกันทุก test — ค่าที่ต่างต่อ test อยู่ใน mock ระดับ describe) ไม่ใช่ใน `it`
// (เดิม import หน้า /cart ใน `it` ใช้ ~1.6 วินาทีรันเดี่ยว / ~4.6 วินาทีตอนเครื่องมีโหลด)
import { addToCart, retrieveCart } from "@lib/data/cart"

// PAY-32 (spec 06 กฎข้อ 34a/b/d/e, AC-291; ADR-045 ทาง A): cart ที่มี `completed_at` (webhook สร้าง order แต่ placeOrder ของ browser
// ไม่จบ → cookie `_medusa_cart_id` ค้าง) ไม่ใช่ตะกร้าของลูกค้าอีกต่อไป — สร้าง cart ใหม่ได้เฉพาะเมื่อได้ `null` ที่ยืนยันแล้ว
const sdkFetch = vi.fn()
const cartCreate = vi.fn()
const createLineItem = vi.fn()
const cartUpdate = vi.fn()
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT ${url}`)
})
const jar = vi.hoisted(() => ({ cartId: "cart_done" as string | undefined, jwt: "Bearer t" as string | null }))
const setCartCookie = vi.fn(async (id: string) => {
  jar.cartId = id
})
const removeAuthToken = vi.fn(async () => {
  jar.jwt = null
})

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  redirect: (url: string) => redirect(url),
  notFound: () => {
    throw new Error("NOT_FOUND")
  },
}))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  MEDUSA_PUBLISHABLE_KEY: "pk_test",
  sdk: {
    client: { fetch: (...a: unknown[]) => sdkFetch(...a) },
    store: {
      cart: {
        create: (...a: unknown[]) => cartCreate(...a),
        createLineItem: (...a: unknown[]) => createLineItem(...a),
        update: (...a: unknown[]) => cartUpdate(...a),
      },
    },
  },
}))
vi.mock("@lib/data/cookies", () => ({
  // CORE-N34: cookie โค้ดที่รอใช้ (`_pending_promo`)
  getPendingPromoCookie: vi.fn().mockResolvedValue(undefined),
  removePendingPromoCookie: vi.fn(),
  getAuthHeaders: async () => (jar.jwt ? { authorization: jar.jwt } : {}),
  hasSessionCheckMarker: async () => false,
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn(async (tag: string) => `${tag}-cache`),
  getCartId: vi.fn(async () => jar.cartId),
  removeAuthToken: () => removeAuthToken(),
  removeCartId: vi.fn(),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn(async () => ({ id: "reg_th" })) }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn(async () => null) }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("@lib/data/active-cart", () => ({ setCartCookie: (id: string) => setCartCookie(id) }))
vi.mock("@lib/data/payment", () => ({ createPaymentSession: vi.fn() }))

const COMPLETED = { id: "cart_done", region_id: "reg_th", metadata: null, completed_at: "2026-12-07T10:00:00Z" }
const OPEN = { id: "cart_done", region_id: "reg_th", metadata: null, completed_at: null }
const serverError = () => new FetchError("boom", "Internal Server Error", 500)
const cartGets = () => sdkFetch.mock.calls.filter(([url]) => String(url).startsWith("/store/carts/"))

const add = () => addToCart({ variantId: "variant_1", quantity: 1, countryCode: "th" })

beforeEach(() => {
  vi.clearAllMocks()
  sdkFetch.mockReset()
  jar.cartId = "cart_done"
  jar.jwt = "Bearer t"
  cartCreate.mockResolvedValue({ cart: { id: "cart_new", region_id: "reg_th", metadata: null } })
  createLineItem.mockResolvedValue({ cart: { id: "cart_new" } })
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("retrieveCart: cart ที่ complete แล้ว = ไม่มี cart (กฎข้อ 34a)", () => {
  it("backend คืน completed_at → null (ทั้งแบบปกติและ distinguishUnreadable)", async () => {
    sdkFetch.mockResolvedValue({ cart: COMPLETED })
    expect(await retrieveCart()).toBeNull()
    expect(await retrieveCart(undefined, undefined, { fresh: true, distinguishUnreadable: true })).toBeNull()
  })

  it("includeCompleted → ได้ cart (หน้า cart/checkout)", async () => {
    sdkFetch.mockResolvedValue({ cart: COMPLETED })
    expect(await retrieveCart(undefined, undefined, { fresh: true, includeCompleted: true })).toEqual(COMPLETED)
  })

  it("cart ที่ยังไม่ complete → ได้ cart ตามเดิม", async () => {
    sdkFetch.mockResolvedValue({ cart: OPEN })
    expect(await retrieveCart()).toEqual(OPEN)
  })

  it("fields ที่ส่งมี `+completed_at` ทั้ง default และ \"id,region_id,metadata\"", async () => {
    sdkFetch.mockResolvedValue({ cart: OPEN })
    await retrieveCart()
    await retrieveCart(undefined, "id,region_id,metadata")
    const fields = sdkFetch.mock.calls.map(([, init]) => String(init.query.fields).split(",").map((f) => f.trim()))
    expect(fields[0]).toContain("+completed_at")
    expect(fields[0]).toContain("*items")
    expect(fields[1]).toEqual(["id", "region_id", "metadata", "+completed_at"])
  })
})

describe("addToCart / getOrSetCart (กฎข้อ 34b)", () => {
  it("cookie ชี้ cart ที่ complete แล้ว → cart.create 1 ครั้ง, เพิ่ม line ที่ id ใหม่, cookie = id ใหม่", async () => {
    sdkFetch.mockResolvedValue({ cart: COMPLETED })
    await add()
    expect(cartCreate).toHaveBeenCalledTimes(1)
    expect(createLineItem).toHaveBeenCalledTimes(1)
    expect(createLineItem.mock.calls[0][0]).toBe("cart_new")
    expect(setCartCookie).toHaveBeenCalledWith("cart_new")
    expect(jar.cartId).toBe("cart_new")
  })

  it("อ่าน cart สด (no-store) ไม่ใช่ data cache", async () => {
    sdkFetch.mockResolvedValue({ cart: OPEN })
    await add()
    expect(cartGets()).toHaveLength(1)
    expect(cartGets()[0][1]).toEqual(expect.objectContaining({ cache: "no-store" }))
    expect(cartCreate).not.toHaveBeenCalled()
    expect(createLineItem.mock.calls[0][0]).toBe("cart_done")
  })

  it("ไม่มี cookie → สร้าง cart ใหม่ (null ที่ยืนยันแล้ว)", async () => {
    jar.cartId = undefined
    await add()
    expect(cartCreate).toHaveBeenCalledTimes(1)
    expect(jar.cartId).toBe("cart_new")
  })

  it("404 → สร้าง cart ใหม่ (null ที่ยืนยันแล้ว)", async () => {
    sdkFetch.mockRejectedValue(new FetchError("Cart not found", "Not Found", 404))
    await add()
    expect(cartCreate).toHaveBeenCalledTimes(1)
    expect(jar.cartId).toBe("cart_new")
  })

  it.each([
    ["cache มี cart เดิม", { cart: OPEN }],
    ["cache ก็ล้ม", null],
  ])("อ่านสดล้ม 500 ทุกครั้ง (%s) → addToCart ล้ม, ไม่ cart.create, cookie ไม่เปลี่ยน", async (_label, cached) => {
    sdkFetch.mockImplementation(async (_url: string, init: { cache?: string }) => {
      if (init.cache === "no-store" || !cached) throw serverError()
      return cached
    })
    await expect(add()).resolves.toEqual({ error: "failed" }) // PAY-36 (spec 06 กฎข้อ 36a): คืนผลแทน throw
    expect(cartCreate).not.toHaveBeenCalled()
    expect(createLineItem).not.toHaveBeenCalled()
    expect(setCartCookie).not.toHaveBeenCalled()
    expect(jar.cartId).toBe("cart_done")
    expect(redirect).not.toHaveBeenCalled()
  })

  it("network ล้ม (ไม่มี status) → ล้ม ไม่ cart.create", async () => {
    sdkFetch.mockRejectedValue(new TypeError("fetch failed"))
    await expect(add()).resolves.toEqual({ error: "failed" }) // PAY-36 (spec 06 กฎข้อ 36a): คืนผลแทน throw
    expect(cartCreate).not.toHaveBeenCalled()
    expect(jar.cartId).toBe("cart_done")
  })

  it("อ่านสดได้ 401 → ล้าง JWT แล้วไปหน้า login เดิมพร้อม notice (AC-207) ไม่ cart.create", async () => {
    sdkFetch.mockRejectedValue(new FetchError("Unauthorized", "Unauthorized", 401))
    await expect(add()).rejects.toThrow("REDIRECT /th/account?add_variant=variant_1&notice=session_expired")
    expect(removeAuthToken).toHaveBeenCalledTimes(1)
    expect(cartCreate).not.toHaveBeenCalled()
    expect(jar.cartId).toBe("cart_done")
  })
})

describe("layout (main) อ่าน cart สด (กฎข้อ 34e)", () => {
  const retrieveCartMock = vi.fn()
  let PageLayout: (typeof import("./app/[countryCode]/(main)/layout"))["default"]

  beforeAll(async () => {
    vi.resetModules()
    vi.doMock("@lib/data/cart", () => ({
      retrieveCart: (...a: unknown[]) => retrieveCartMock(...a),
      listCartOptions: vi.fn(async () => ({ shipping_options: [] })),
    }))
    vi.doMock("@lib/data/customer", () => ({ retrieveCustomer: vi.fn(async () => ({ id: "cus_1" })) }))
    vi.doMock("@modules/layout/templates/nav", () => ({ default: () => null }))
    vi.doMock("@modules/layout/templates/footer", () => ({ default: () => null }))
    vi.doMock("@modules/layout/components/cart-added-notice", () => ({ default: () => null }))
    vi.doMock("@modules/layout/components/cart-mismatch-banner", () => ({
      default: () => createElement("i", { "data-testid": "mismatch-banner" }),
    }))
    vi.doMock("@modules/shipping/components/free-shipping-price-nudge", () => ({
      default: () => createElement("i", { "data-testid": "free-shipping-nudge" }),
    }))
    PageLayout = (await import("./app/[countryCode]/(main)/layout")).default
  })

  const render = async () => renderToStaticMarkup(await PageLayout({ children: null }))

  it("เรียก retrieveCart ด้วย { fresh: true } — cart ที่ complete (data cache ยังมี) ไม่ทำให้ nudge/banner render", async () => {
    // data cache ยังถือ cart ก่อน complete; อ่านสดเห็น completed_at → retrieveCart คืน null
    retrieveCartMock.mockImplementation(async (_id?: string, _fields?: string, opts?: { fresh?: boolean }) =>
      opts?.fresh ? null : { ...OPEN, items: [{ id: "i" }] }
    )
    const html = await render()
    expect(retrieveCartMock).toHaveBeenCalledWith(undefined, undefined, expect.objectContaining({ fresh: true }))
    expect(html).not.toContain("free-shipping-nudge")
    expect(html).not.toContain("mismatch-banner")
  })
})

describe("หน้า /checkout เมื่อ cart ของ cookie complete แล้ว (กฎข้อ 34d)", () => {
  const retrieveCartMock = vi.fn()
  const findOrder = vi.fn()
  let Checkout: (typeof import("./app/[countryCode]/(checkout)/checkout/page"))["default"]

  beforeAll(async () => {
    vi.resetModules()
    vi.doMock("@lib/data/cart", () => ({ retrieveCart: (...a: unknown[]) => retrieveCartMock(...a) }))
    vi.doMock("@lib/data/orders", () => ({ findOrderIdByCart: (...a: unknown[]) => findOrder(...a) }))
    vi.doMock("@lib/data/customer", () => ({ retrieveCustomer: vi.fn(async () => null) }))
    vi.doMock("@lib/data/session", () => ({ redirectIfStaleSession: vi.fn() }))
    vi.doMock("@modules/checkout/components/payment-wrapper", () => ({ default: () => null }))
    vi.doMock("@modules/checkout/templates/checkout-form", () => ({ default: () => null }))
    vi.doMock("@modules/checkout/templates/checkout-summary", () => ({ default: () => null }))
    Checkout = (await import("./app/[countryCode]/(checkout)/checkout/page")).default
  })

  const open = async (searchParams: Record<string, string>) => {
    // retrieveCart จริงคืน cart ที่ complete เฉพาะเมื่อขอ includeCompleted (กฎข้อ 34a)
    retrieveCartMock.mockImplementation(async (_id?: string, _fields?: string, opts?: { includeCompleted?: boolean }) =>
      opts?.includeCompleted ? { ...COMPLETED, items: [{ id: "i" }] } : null
    )
    return Checkout({ params: Promise.resolve({ countryCode: "th" }), searchParams: Promise.resolve(searchParams) })
  }

  beforeEach(() => {
    findOrder.mockReset()
    retrieveCartMock.mockReset()
  })

  it("ไม่มี cart_id ใน URL + พบ order → /th/order/<id>/confirmed", async () => {
    findOrder.mockResolvedValue("order_1")
    await expect(open({ step: "review" })).rejects.toThrow("REDIRECT /th/order/order_1/confirmed")
    expect(findOrder).toHaveBeenCalledWith("cart_done")
  })

  it("หา order ไม่พบ → /th/account/orders (ไม่ 404)", async () => {
    findOrder.mockResolvedValue(null)
    await expect(open({})).rejects.toThrow("REDIRECT /th/account/orders")
  })

  it("cart_id ใน URL ที่ถูกรูปแบบยังมาก่อน cart.id (กฎข้อ 14, 20b)", async () => {
    findOrder.mockResolvedValue("order_2")
    await expect(open({ step: "review", cart_id: "cart_other" })).rejects.toThrow("REDIRECT /th/order/order_2/confirmed")
    expect(findOrder).toHaveBeenCalledWith("cart_other")
  })
})

describe("หน้า /cart เมื่อ cart ของ cookie complete แล้ว (กฎข้อ 34c)", () => {
  const retrieveCartMock = vi.fn()
  const flashChecks = vi.fn()
  const staleSession = vi.fn()
  let Cart: (typeof import("./app/[countryCode]/(main)/cart/page"))["default"]
  // PAY-N5 (spec 06 กฎข้อ 43): มี `region` + `items` — CartTemplate render Summary (ปุ่มชำระเงิน) เฉพาะเมื่อ `cart.region` มีค่า
  // ถ้าไม่มี region ปุ่มก็ไม่ render อยู่แล้ว assert "ไม่มีปุ่มชำระเงิน" จะผ่านเสมอ
  const COMPLETED_CART = { ...COMPLETED, region: { id: "reg_th", currency_code: "thb" }, items: [{ id: "i", quantity: 1 }] }

  beforeAll(async () => {
    vi.resetModules()
    vi.doMock("@lib/data/cart", () => ({
      retrieveCart: (...a: unknown[]) => retrieveCartMock(...a),
      viewCompletedCartOrders: vi.fn(),
    }))
    vi.doMock("@lib/data/customer", () => ({ retrieveCustomer: vi.fn(async () => ({ id: "cus_1" })) }))
    vi.doMock("@lib/data/session", () => ({ redirectIfStaleSession: (...a: unknown[]) => staleSession(...a) }))
    vi.doMock("@lib/data/flash-sales", () => ({
      getCartFlashChecks: (...a: unknown[]) => flashChecks(...a),
      getCartFlashAllocations: (...a: unknown[]) => flashChecks(...a),
    }))
    // OPS-N5 (spec 07 กฎข้อ 36): ลด graph ที่ import ใหม่หลัง `vi.resetModules` — ส่วนที่ทำงานเฉพาะเมื่อมี cart (option จัดส่ง,
    // รายการสินค้า/สรุปยอด: ItemsTemplate, DiscountCode, CartTotals) → stub; Summary ยังมี testid ของปุ่มชำระเงิน ให้ assertion
    // "ไม่มีปุ่มชำระเงิน" ยังจับได้ถ้า cart ที่จบแล้วหลุดไป render แบบมี cart
    vi.doMock("@lib/data/shipping-pending-options", () => ({ pendingShippingOptions: vi.fn() }))
    vi.doMock("@modules/cart/templates/items", () => ({ default: () => null }))
    vi.doMock("@modules/cart/templates/summary", () => ({
      default: () => createElement("i", { "data-testid": "checkout-button" }),
    }))
    // PAY-N5 (spec 06 กฎข้อ 43): FlashCodeNotice เป็น async server component — `renderToStaticMarkup` render ไม่ได้ (suspend)
    vi.doMock("@modules/cart/components/flash-code-notice", () => ({ default: () => null }))
    Cart = (await import("./app/[countryCode]/(main)/cart/page")).default
  })

  const open = async (cart: unknown) => {
    // retrieveCart จริงคืน cart ที่ complete เฉพาะเมื่อขอ includeCompleted (กฎข้อ 34a)
    retrieveCartMock.mockImplementation(async (_id?: string, _fields?: string, opts?: { includeCompleted?: boolean }) =>
      (cart as { completed_at?: string } | null)?.completed_at && !opts?.includeCompleted ? null : cart
    )
    return renderToStaticMarkup(
      await Cart({ params: Promise.resolve({ countryCode: "th" }), searchParams: Promise.resolve({}) })
    )
  }

  beforeEach(() => {
    retrieveCartMock.mockReset()
    flashChecks.mockReset()
    staleSession.mockReset()
  })

  it("render แบบไม่มี cart + notice + ฟอร์มปุ่มคำสั่งซื้อ (PAY-33); ไม่มีปุ่มชำระเงิน ไม่ขอข้อมูล flash", async () => {
    const html = await open(COMPLETED_CART)
    expect(retrieveCartMock).toHaveBeenCalledWith(undefined, undefined, expect.objectContaining({ fresh: true, includeCompleted: true }))
    expect(html).toContain('data-testid="cart-completed-notice"')
    expect(html).toContain("ตะกร้าก่อนหน้าสั่งซื้อเรียบร้อยแล้ว ตรวจสอบได้ที่คำสั่งซื้อของคุณ")
    // PAY-33 (กฎข้อ 34g): ปุ่มคำสั่งซื้อ = ฟอร์ม server action ส่ง id ของ cart ที่จบแล้ว + country (ไม่ใช่ลิงก์ `<a>`)
    const form = html.match(/<form[^>]*>[\s\S]*?<\/form>/)?.[0] ?? ""
    expect(form).toMatch(/<input[^>]*type="hidden"[^>]*name="cart_id"[^>]*value="cart_done"/)
    expect(form).toMatch(/<input[^>]*type="hidden"[^>]*name="country_code"[^>]*value="th"/)
    expect(form).toMatch(/<button[^>]*type="submit"[^>]*data-testid="cart-completed-orders-link"/)
    expect(html).not.toMatch(/<a[^>]*data-testid="cart-completed-orders-link"/)
    expect(html).toContain('data-testid="empty-cart-message"')
    expect(html).not.toContain('data-testid="checkout-button"')
    expect(flashChecks).not.toHaveBeenCalled()
    expect(staleSession).not.toHaveBeenCalled()
  })

  // PAY-N5 (spec 06 กฎข้อ 43, AC-542): self-check — fixture เดียวกันที่ยังไม่ complete ต้องถึงจุด render ปุ่มชำระเงินจริง
  // (ไม่งั้น assert "ไม่มีปุ่มชำระเงิน" ของเคสข้างบนผ่านเสมอ)
  it("self-check: fixture เดียวกันแต่ cart ยังไม่ complete → มีปุ่มชำระเงิน ไม่มี notice", async () => {
    const html = await open({ ...COMPLETED_CART, completed_at: null })
    expect(html).toContain('data-testid="checkout-button"')
    expect(html).not.toContain("cart-completed-notice")
  })

  it("ไม่มี cart (ไม่ใช่ cart ที่จบแล้ว) → ไม่มี notice", async () => {
    jar.cartId = undefined
    const html = await open(null)
    expect(html).toContain('data-testid="empty-cart-message"')
    expect(html).not.toContain("cart-completed-notice")
  })
})
