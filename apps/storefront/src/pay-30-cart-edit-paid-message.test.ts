// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { CART_EDIT_PAID_MESSAGE } from "@lib/util/checkout-error"
import { SIGN_IN_AGAIN_MESSAGE } from "@lib/util/error-message"

// PAY-30 (spec 06 กฎข้อ 32, AC-232): 409 `PAYMENT_ALREADY_COMPLETED` (guard PAY-28) ของทุก action แก้ตะกร้า
// → ข้อความ `CART_EDIT_PAID_MESSAGE` ของกฎข้อ 30d (ไม่ใช่ fallback) — ใช้ action จริงของ `lib/data/cart.ts` + SDK จริง
// โดย stub `fetch` ระดับ global (ทั้ง SDK และ `medusaFetch` ยิงผ่านตัวนี้) แล้ว render component ของจริง
const getCartId = vi.fn()
const getAuthHeaders = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: () => getAuthHeaders(),
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn().mockResolvedValue("carts-t"),
  getCartId: () => getCartId(),
  removeCartId: vi.fn(),
  setCartId: vi.fn(),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn() }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn().mockResolvedValue(null) }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("@lib/data/fulfillment", () => ({ calculatePriceForShippingOption: vi.fn().mockResolvedValue(null) }))
vi.mock("@lib/util/cart-events", () => ({ notifyCartUpdated: vi.fn() }))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`)
  },
  useSearchParams: () => ({ get: (k: string) => (k === "step" ? "delivery" : null) }),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/th/checkout",
}))
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const THAI = /[฀-๿]/
const UPDATE_FAILED = "แก้ไขจำนวนสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
const REMOVE_FAILED = "ลบสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
const SHIPPING_FAILED = "เลือกวิธีจัดส่งไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
const ADDRESS_FAILED = "บันทึกที่อยู่ไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง"

const fetchMock = vi.fn()
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })
const PAID = () => json(409, { type: "conflict", code: "PAYMENT_ALREADY_COMPLETED", message: "x" })

/** mutation (ไม่ใช่ GET) ตอบตาม `mutation`; GET cart (setAddresses อ่าน requires_shipping) → cart ที่ต้องจัดส่ง */
const respond = (mutation: () => Response) =>
  fetchMock.mockImplementation(async (_url: unknown, init?: RequestInit) =>
    (init?.method ?? "GET") === "GET"
      ? json(200, { cart: { id: "cart_1", items: [{ id: "item_1", requires_shipping: true }] } })
      : mutation()
  )

const failures: [string, () => Response, "unauthorized" | "failed"][] = [
  ["401", () => json(401, { type: "unauthorized", message: "Unauthorized" }), "unauthorized"],
  ["403", () => json(403, { type: "not_allowed", message: "Forbidden" }), "unauthorized"],
  ["500", () => json(500, { type: "unknown_error", message: "An unknown error occurred." }), "failed"],
]

/** [method, path] ของ mutation ที่ยิงจริง */
const mutations = () =>
  fetchMock.mock.calls
    .map(([url, init]) => [(init as RequestInit | undefined)?.method ?? "GET", new URL(String(url)).pathname] as const)
    .filter(([method]) => method !== "GET")

const cart = () => import("@lib/data/cart")

beforeEach(() => {
  vi.clearAllMocks()
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
  getCartId.mockResolvedValue("cart_1")
  getAuthHeaders.mockResolvedValue({ authorization: "Bearer t" })
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => vi.unstubAllGlobals())

describe("action แก้ตะกร้าคืน code PAYMENT_ALREADY_COMPLETED (กฎข้อ 32a)", () => {
  const actions = {
    updateLineItem: async () => (await cart()).updateLineItem({ lineId: "line_1", quantity: 3 }),
    deleteLineItem: async () => (await cart()).deleteLineItem("line_1"),
    setShippingMethod: async () => (await cart()).setShippingMethod({ cartId: "cart_1", shippingMethodId: "so_1" }),
  }
  const expectedRequest: Record<keyof typeof actions, [string, string]> = {
    updateLineItem: ["POST", "/store/carts/cart_1/line-items/line_1"],
    deleteLineItem: ["DELETE", "/store/carts/cart_1/line-items/line_1"],
    setShippingMethod: ["POST", "/store/carts/cart_1/shipping-methods"],
  }

  it.each(Object.keys(actions) as (keyof typeof actions)[])(
    "%s: 409 PAYMENT_ALREADY_COMPLETED → { error: PAYMENT_ALREADY_COMPLETED } (request เดียว method/path เดิม)",
    async (name) => {
      respond(PAID)
      await expect(actions[name]()).resolves.toEqual({ error: "PAYMENT_ALREADY_COMPLETED" })
      expect(mutations()).toEqual([expectedRequest[name]])
    }
  )

  it.each(
    (Object.keys(actions) as (keyof typeof actions)[]).flatMap((name) =>
      failures.map(([label, res, expected]) => [name, label, res, expected] as const)
    )
  )("%s: %s → { error: %s } เดิม", async (name, _label, res, expected) => {
    respond(res)
    await expect(actions[name]()).resolves.toEqual({ error: expected })
  })

  it("409 code อื่นที่ไม่อยู่ใน allow-list → failed เดิม", async () => {
    respond(() => json(409, { type: "conflict", code: "SOMETHING_ELSE", message: "x" }))
    for (const run of Object.values(actions)) {
      await expect(run()).resolves.toEqual({ error: "failed" })
    }
  })

  it("setShippingMethod ส่ง option_id + header ของลูกค้า; deleteLineItem ไม่ส่ง body", async () => {
    respond(() => json(200, { cart: { id: "cart_1" } }))
    await expect(actions.setShippingMethod()).resolves.toEqual({ ok: true })
    const [, shipInit] = fetchMock.mock.calls.at(-1)!
    expect(JSON.parse(shipInit.body)).toEqual({ option_id: "so_1" })
    expect(new Headers(shipInit.headers).get("authorization")).toBe("Bearer t")
    respond(() => json(200, { id: "line_1", object: "line-item", deleted: true }))
    await expect(actions.deleteLineItem()).resolves.toEqual({ ok: true })
    const [, deleteInit] = fetchMock.mock.calls.at(-1)!
    expect(deleteInit.body).toBeUndefined()
    expect(new Headers(deleteInit.headers).get("authorization")).toBe("Bearer t")
  })
})

describe("setAddresses: ข้อความของกฎข้อ 30d เฉพาะ code นี้ (กฎข้อ 32a)", () => {
  const form = () => {
    const f = new FormData()
    f.set("checkout_country_code", "th")
    f.set("email", "a@example.com")
    f.set("same_as_billing", "on")
    const values: Record<string, string> = {
      first_name: "สมชาย",
      last_name: "ใจดี",
      address_1: "99 ถนนสุขุมวิท",
      address_2: "คลองเตยเหนือ",
      postal_code: "10110",
      city: "วัฒนา",
      province: "กรุงเทพมหานคร",
      country_code: "th",
      phone: "0812345678", // SFUI-30 (spec 09 กฎ 114b): เบอร์ของที่อยู่จัดส่งบังคับ
    }
    for (const [k, v] of Object.entries(values)) f.set(`shipping_address.${k}`, v)
    return f
  }
  // SFUI-26f (spec 09 กฎ 98): setAddresses คืน { error, fieldErrors? }
  const submit = async () =>
    (await cart()).setAddresses(null, form()).then((r) => r.error, (e: Error) => e.message)

  it("409 PAYMENT_ALREADY_COMPLETED → CART_EDIT_PAID_MESSAGE (≠ fallback, อักษรไทย) และไม่ redirect", async () => {
    respond(PAID)
    const message = await submit()
    expect(message).toBe(CART_EDIT_PAID_MESSAGE)
    expect(message).not.toBe(ADDRESS_FAILED)
    expect(message).toMatch(THAI)
    expect(mutations()).toEqual([["POST", "/store/carts/cart_1"]])
  })

  it("401/403 → SIGN_IN_AGAIN_MESSAGE; 500 และ 409 code อื่น → fallback เดิม", async () => {
    for (const [, res, expected] of failures) {
      respond(res)
      await expect(submit()).resolves.toBe(expected === "unauthorized" ? SIGN_IN_AGAIN_MESSAGE : ADDRESS_FAILED)
    }
    respond(() => json(409, { type: "conflict", code: "SOMETHING_ELSE", message: "x" }))
    await expect(submit()).resolves.toBe(ADDRESS_FAILED)
  })

  it("สำเร็จ → redirect ขั้น delivery เดิม", async () => {
    respond(() => json(200, { cart: { id: "cart_1" } }))
    await expect(submit()).resolves.toBe("REDIRECT /th/checkout?step=delivery")
  })
})

describe("ข้อความที่ UI แสดง = CART_EDIT_PAID_MESSAGE (กฎข้อ 32b)", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  it("changeLineQuantity: 409 → CART_EDIT_PAID_MESSAGE ≠ UPDATE_QUANTITY_FAILED; 401 → SIGN_IN_AGAIN; 500 → fallback", async () => {
    const { changeLineQuantity, UPDATE_QUANTITY_FAILED } = await import("@modules/cart/components/item")
    expect(UPDATE_QUANTITY_FAILED).toBe(UPDATE_FAILED)
    respond(PAID)
    const result = await changeLineQuantity("line_1", 3)
    expect(result).toEqual({ message: CART_EDIT_PAID_MESSAGE, signIn: false })
    expect(result?.message).not.toBe(UPDATE_QUANTITY_FAILED)
    respond(failures[0][1])
    await expect(changeLineQuantity("line_1", 3)).resolves.toEqual({ message: SIGN_IN_AGAIN_MESSAGE, signIn: true })
    respond(failures[2][1])
    await expect(changeLineQuantity("line_1", 3)).resolves.toEqual({ message: UPDATE_QUANTITY_FAILED, signIn: false })
  })

  const removeError = async (res: () => Response) => {
    respond(res)
    const { default: DeleteButton } = await import("@modules/common/components/delete-button")
    await act(async () => {
      root.render(createElement(DeleteButton, { id: "line_1", "data-testid": "product-delete-button" }, "ลบ"))
    })
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-testid="product-delete-button"]')!.click()
    })
    return container.querySelector('[data-testid="cart-item-remove-error"]')?.textContent
  }

  it("DeleteButton: 409 → cart-item-remove-error = CART_EDIT_PAID_MESSAGE ≠ fallback", async () => {
    const text = await removeError(PAID)
    expect(text).toBe(CART_EDIT_PAID_MESSAGE)
    expect(text).not.toBe(REMOVE_FAILED)
  })

  it.each([
    ["401", failures[0][1], SIGN_IN_AGAIN_MESSAGE],
    ["500", failures[2][1], REMOVE_FAILED],
  ])("DeleteButton: %s → ข้อความเดิม", async (_label, res, expected) => {
    await expect(removeError(res)).resolves.toBe(expected)
  })

  const deliveryError = async (res: () => Response) => {
    respond(res)
    const { default: Shipping } = await import("@modules/checkout/components/shipping")
    const standard = { id: "so_standard", name: "มาตรฐาน", price_type: "flat", amount: 50, type: { code: "standard" } }
    const express = { id: "so_1", name: "ด่วน", price_type: "flat", amount: 120, type: { code: "express" } }
    const shippingCart = {
      id: "cart_1",
      currency_code: "thb",
      items: [{ id: "item_1", requires_shipping: true }],
      shipping_methods: [{ id: "sm_1", shipping_option_id: standard.id, name: "มาตรฐาน", amount: 50 }],
      shipping_address: { address_1: "1" },
      billing_address: { address_1: "1" },
      email: "a@example.com",
    }
    await act(async () => {
      root.render(createElement(Shipping, { cart: shippingCart, availableShippingMethods: [standard, express] } as never))
    })
    await act(async () => {
      container
        .querySelector<HTMLButtonElement>(`[data-testid="delivery-option-radio"][data-option-id="${express.id}"]`)!
        .click()
    })
    return container.querySelector('[data-testid="delivery-option-error-message"]')?.textContent
  }

  it("ขั้น delivery: 409 → delivery-option-error-message = CART_EDIT_PAID_MESSAGE ≠ fallback", async () => {
    const text = await deliveryError(PAID)
    expect(text).toBe(CART_EDIT_PAID_MESSAGE)
    expect(text).not.toBe(SHIPPING_FAILED)
  })

  it.each([
    ["401", failures[0][1], SIGN_IN_AGAIN_MESSAGE],
    ["500", failures[2][1], SHIPPING_FAILED],
  ])("ขั้น delivery: %s → ข้อความเดิม", async (_label, res, expected) => {
    await expect(deliveryError(res)).resolves.toBe(expected)
  })
})
