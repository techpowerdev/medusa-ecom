// @vitest-environment jsdom
import { FetchError } from "@medusajs/js-sdk"
import type { HttpTypes } from "@medusajs/types"
import { revalidateTag } from "next/cache"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { SIGN_IN_AGAIN_MESSAGE } from "@lib/util/error-message"
import EditAddress from "@modules/account/components/address-card/edit-address-modal"

// SFUI-N10 (spec 09 กฎ 124, AC-540): ลบที่อยู่ล้มแล้วปุ่มไม่ค้าง + ข้อความใต้ปุ่ม; action คืน `ActionResult` (เดิม void — กลืน error เงียบ)
// (1) action จริงจาก `@lib/data/customer` (ผ่าน `vi.importActual` — dependency ของมันยังผ่าน mock ข้างล่าง)
// (2) component `EditAddress` ของจริง กับ `deleteCustomerAddress` ที่ mock
const deleteAddress = vi.fn()
const deleteCustomerAddress = vi.hoisted(() => vi.fn())

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  MEDUSA_PUBLISHABLE_KEY: "pk_test",
  sdk: {
    client: { fetch: vi.fn() },
    store: { customer: { deleteAddress: (...a: unknown[]) => deleteAddress(...a) } },
  },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: vi.fn(async () => ({ authorization: "Bearer t" })),
  getCacheOptions: vi.fn(async () => ({})),
  getCacheTag: vi.fn(async (tag: string) => `${tag}-cache`),
  getCartId: vi.fn(async () => undefined),
  removeCartId: vi.fn(),
  setCartId: vi.fn(),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn() }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn(async () => null) }))
vi.mock("@lib/data/affiliate", () => ({ syncCartAffiliateToken: vi.fn() }))
vi.mock("@lib/util/server-cart", () => ({}))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }))
vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`)
  },
  notFound: () => {
    throw new Error("NOT_FOUND")
  },
  unstable_rethrow: vi.fn(),
}))
vi.mock("@lib/data/customer", () => ({ deleteCustomerAddress, updateCustomerAddress: vi.fn() }))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const FALLBACK = "ลบที่อยู่ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"

const realDelete = async (id: string) =>
  (await vi.importActual<typeof import("@lib/data/customer")>("@lib/data/customer")).deleteCustomerAddress(id)

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("AC-540 (1) (SFUI-N10, กฎ 124a): deleteCustomerAddress คืน ActionResult", () => {
  it("SDK reject FetchError 500 → { error: 'failed' } และไม่ revalidate", async () => {
    deleteAddress.mockRejectedValueOnce(new FetchError("boom", "Internal Server Error", 500))
    expect(await realDelete("addr_1")).toEqual({ error: "failed" })
    expect(revalidateTag).not.toHaveBeenCalled()
  })

  it("SDK reject FetchError 401 → { error: 'unauthorized' } และไม่ revalidate", async () => {
    deleteAddress.mockRejectedValueOnce(new FetchError("Unauthorized", "Unauthorized", 401))
    expect(await realDelete("addr_1")).toEqual({ error: "unauthorized" })
    expect(revalidateTag).not.toHaveBeenCalled()
  })

  it("สำเร็จ → { ok: true } + revalidateTag ของ customers", async () => {
    deleteAddress.mockResolvedValueOnce({ id: "addr_1", deleted: true })
    expect(await realDelete("addr_1")).toEqual({ ok: true })
    expect(deleteAddress).toHaveBeenCalledWith("addr_1", { authorization: "Bearer t" })
    expect(revalidateTag).toHaveBeenCalledWith("customers-cache", { expire: 0 })
  })
})

const ADDRESS = {
  id: "addr_1",
  first_name: "สมหญิง",
  last_name: "รักไทย",
  address_1: "99/1 หมู่ 2",
  address_2: "คลองเตยเหนือ",
  city: "วัฒนา",
  province: "กรุงเทพมหานคร",
  postal_code: "10110",
  country_code: "th",
  phone: "0812345678",
} as unknown as HttpTypes.StoreCustomerAddress

describe("AC-540 (2) (SFUI-N10, กฎ 124b): EditAddress — ลบล้มแล้วปุ่มไม่ค้าง + address-delete-error", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => root.render(<EditAddress address={ADDRESS} />))
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  const button = () => container.querySelector<HTMLButtonElement>('[data-testid="address-delete-button"]')!
  const error = () => container.querySelector<HTMLElement>('[data-testid="address-delete-error"]')
  // SFUI-N17 (กฎ 131d): กดลบ → ยืนยันใน AlertDialog; ลบเริ่มใน onCloseAutoFocus (FocusScope ของ Radix — setTimeout 0)
  const settle = () => act(async () => {
    for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0))
  })
  const click = async () => {
    await act(async () => button().click())
    await act(async () => document.querySelector<HTMLButtonElement>('[data-testid="address-delete-confirm"]')!.click())
    await settle()
  }

  const expectSettledWith = (message: string) => {
    expect(button().hasAttribute("aria-busy")).toBe(false)
    expect(button().disabled).toBe(false)
    expect(error()).not.toBeNull()
    expect(error()!.textContent).toBe(message)
    expect(error()!.getAttribute("role")).toBe("alert")
  }

  it("action reject (request ของ action ล้ม) → ปุ่มไม่มี aria-busy, กดได้ และข้อความ fallback", async () => {
    deleteCustomerAddress.mockRejectedValueOnce(new Error("An unexpected response was received from the server."))
    await click()
    expectSettledWith(FALLBACK)
  })

  it("action คืน { error: 'failed' } (backend 4xx/5xx) → แบบเดียวกัน", async () => {
    deleteCustomerAddress.mockResolvedValueOnce({ error: "failed" })
    await click()
    expectSettledWith(FALLBACK)
  })

  it("action คืน { error: 'unauthorized' } → ข้อความ = SIGN_IN_AGAIN_MESSAGE ไม่ใช่ fallback", async () => {
    deleteCustomerAddress.mockResolvedValueOnce({ error: "unauthorized" })
    await click()
    expectSettledWith(SIGN_IN_AGAIN_MESSAGE)
    expect(SIGN_IN_AGAIN_MESSAGE).not.toBe(FALLBACK)
  })

  it("action คืน { ok: true } → ไม่มี address-delete-error", async () => {
    deleteCustomerAddress.mockResolvedValueOnce({ ok: true })
    await click()
    expect(deleteCustomerAddress).toHaveBeenCalledWith("addr_1")
    expect(error()).toBeNull()
  })

  it("กดลบอีกครั้งหลัง error — ระหว่าง pending ข้อความหาย และปุ่ม aria-busy=true", async () => {
    deleteCustomerAddress.mockResolvedValueOnce({ error: "failed" })
    await click()
    expect(error()).not.toBeNull()
    deleteCustomerAddress.mockImplementationOnce(() => new Promise(() => {}))
    await click()
    expect(error()).toBeNull()
    expect(button().getAttribute("aria-busy")).toBe("true")
    expect(button().disabled).toBe(true)
  })
})
