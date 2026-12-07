// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import Addresses from "@modules/checkout/components/addresses"

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({ get: (k: string) => (k === "step" ? "address" : null) }),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/th/checkout",
  useParams: () => ({ countryCode: "th" }),
}))
vi.mock("@lib/data/cart", () => ({ setAddresses: vi.fn() }))

// SFUI-28 (spec 09 กฎ 112, AC-295): ช่อง billing ตาม cart.billing_address ที่บันทึกล่าสุด เมื่อ cart เปลี่ยนขณะ Addresses ยัง mount อยู่
// (rerender แทน router.push/back ที่ไม่ mount ใหม่ — review #766 2026-12-07; e2e สองแท็บใน sfui-26f คือตัวพิสูจน์บน browser)
// render Addresses + Checkbox ของ shadcn ของจริง (ไม่ mock UI)
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
// Checkbox ของ shadcn (Radix วัดขนาดด้วย ResizeObserver ที่ jsdom ไม่มี)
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
const cartWith = (address: Record<string, string>) =>
  ({
    id: "cart_1",
    email: "a@example.com",
    region,
    items: [{ id: "item_1", requires_shipping: true }],
    shipping_address: { ...address },
    billing_address: { ...address },
  }) as never

let container: HTMLDivElement
let root: Root

beforeEach(() => {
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
const toggle = async () => act(async () => input("billing-address-checkbox").click())
const checked = () => input("billing-address-checkbox").getAttribute("aria-checked")
const billing = () => ({
  first_name: input("billing-first-name-input").value,
  last_name: input("billing-last-name-input").value,
  address_1: input("billing-address-input").value,
  address_2: input("billing-address-2-input").value,
  city: input("billing-city-input").value,
  postal_code: input("billing-postal-input").value,
  phone: input("billing-phone-input").value,
})

describe("SFUI-28: ช่อง billing ตาม cart.billing_address ที่บันทึก (กฎ 112)", () => {
  it("mount ด้วย A (ติ๊ก) → cart บันทึก B → เลิกติ๊ก → ช่อง billing = B", async () => {
    await render(cartWith(A))
    expect(checked()).toBe("true")
    await render(cartWith(B))
    await toggle()
    expect(checked()).toBe("false")
    expect(billing()).toEqual({
      first_name: B.first_name,
      last_name: B.last_name,
      address_1: B.address_1,
      address_2: B.address_2,
      city: B.city,
      postal_code: B.postal_code,
      phone: B.phone,
    })
  })

  it("พิมพ์ billing ค้าง → cart refresh (object ใหม่ ค่าเดิม) → ค่าที่พิมพ์คงอยู่", async () => {
    await render(cartWith(A))
    await toggle()
    await type("billing-first-name-input", "พิมพ์ค้าง")
    await render(cartWith(A))
    expect(input("billing-first-name-input").value).toBe("พิมพ์ค้าง")
  })

  it("ยอมรับ (กฎ 112): พิมพ์ค้าง → ติ๊ก → cart refresh ที่ billing เดิม → เลิกติ๊ก → ค่าที่พิมพ์ยังอยู่", async () => {
    await render(cartWith(A))
    await toggle()
    await type("billing-city-input", "บางกะปิ")
    await toggle()
    await render(cartWith(A))
    await toggle()
    expect(input("billing-city-input").value).toBe("บางกะปิ")
  })
})
