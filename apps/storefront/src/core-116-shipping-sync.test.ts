// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import Addresses from "@modules/checkout/components/addresses"

// step ใน URL เปลี่ยนได้ระหว่าง test (แทน router.push/back ที่ไม่ mount Addresses ใหม่)
let step = "address"
vi.mock("next/navigation", () => ({
  useSearchParams: () => ({ get: (k: string) => (k === "step" ? step : null) }),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/th/checkout",
  useParams: () => ({ countryCode: "th" }),
}))
vi.mock("@lib/data/cart", () => ({ setAddresses: vi.fn() }))

// CORE-116 (spec 01 กฎข้อ 177, AC-298): ช่อง shipping_address.* และ email ตาม cart ที่บันทึกล่าสุด เมื่อ cart เปลี่ยนขณะ Addresses
// ยัง mount อยู่แต่ฟอร์มปิด (ShippingAddress ไม่ mount) — e2e สองแท็บใน sfui-26f คือตัวพิสูจน์บน browser
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const region = { id: "reg_1", countries: [{ iso_2: "th", display_name: "Thailand" }] }
const A = {
  first_name: "สมชาย",
  last_name: "ใจดี",
  address_1: "1",
  address_2: "คลองเตยเหนือ",
  city: "วัฒนา",
  province: "กรุงเทพมหานคร",
  postal_code: "10110",
  phone: "0811111111",
  country_code: "th",
}
const B = {
  first_name: "สมหญิง",
  last_name: "รักดี",
  address_1: "99/9",
  address_2: "สีลม",
  city: "บางรัก",
  province: "กรุงเทพมหานคร",
  postal_code: "10500",
  phone: "0822222222",
  country_code: "th",
}
// cart object ใหม่ทุกครั้ง (แบบ cart refresh จาก server)
const cartWith = (address: Record<string, string>, email: string, requiresShipping = true) =>
  ({
    id: "cart_1",
    email,
    region,
    items: [{ id: "item_1", requires_shipping: requiresShipping }],
    shipping_address: { ...address },
    billing_address: { ...address },
  }) as never

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  step = "address"
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const render = async (cart: unknown) => {
  await act(async () => root.render(createElement(Addresses, { cart, customer: null } as never)))
}
const input = (testId: string) => container.querySelector<HTMLInputElement>(`[data-testid="${testId}"]`)!
const type = async (testId: string, value: string) => {
  const el = input(testId)
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
  await act(async () => {
    setter.call(el, value)
    el.dispatchEvent(new Event("input", { bubbles: true }))
  })
}
const shipping = () => ({
  first_name: input("shipping-first-name-input").value,
  last_name: input("shipping-last-name-input").value,
  address_1: input("shipping-address-input").value,
  address_2: input("shipping-address-2-input").value,
  city: input("shipping-city-input").value,
  province: input("shipping-province-input").value,
  postal_code: input("shipping-postal-code-input").value,
  phone: input("shipping-phone-input").value,
})
const { country_code: _a, ...expectedB } = B

describe("CORE-116: ช่อง shipping/อีเมลตาม cart ที่บันทึกล่าสุด (กฎข้อ 177)", () => {
  it("ฟอร์มปิด (step=delivery) ด้วย A → cart บันทึก B + อีเมลใหม่ → เปิดแก้ไข → ช่อง shipping/อีเมล = B", async () => {
    step = "delivery"
    await render(cartWith(A, "a@example.com"))
    expect(input("shipping-first-name-input")).toBeNull()
    await render(cartWith(B, "b@example.com"))
    step = "address"
    await render(cartWith(B, "b@example.com"))
    expect(shipping()).toEqual(expectedB)
    expect(input("shipping-email-input").value).toBe("b@example.com")
  })

  it("กฎ 110e: พิมพ์ค้าง → cart refresh (object ใหม่ ค่าเดิม) → ค่าที่พิมพ์คงอยู่", async () => {
    await render(cartWith(A, "a@example.com"))
    await type("shipping-city-input", "บางกะปิ")
    await type("shipping-email-input", "typing@example.com")
    await render(cartWith(A, "a@example.com"))
    expect(input("shipping-city-input").value).toBe("บางกะปิ")
    expect(input("shipping-email-input").value).toBe("typing@example.com")
  })

  it("digital-only: ฟอร์มปิด → cart บันทึกอีเมลใหม่ → เปิดแก้ไข → billing-email-input = อีเมลใหม่ ไม่มีช่อง shipping", async () => {
    step = "payment"
    await render(cartWith(A, "a@example.com", false))
    await render(cartWith(A, "new@example.com", false))
    step = "address"
    await render(cartWith(A, "new@example.com", false))
    expect(input("billing-email-input").value).toBe("new@example.com")
    expect(input("shipping-first-name-input")).toBeNull()
  })
})
