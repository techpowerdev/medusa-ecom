// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ADDRESS_COUNTRY_CODE } from "@lib/util/address-required"
import Addresses from "@modules/checkout/components/addresses"

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({ get: (k: string) => (k === "step" ? "address" : null) }),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/th/checkout",
  useParams: () => ({ countryCode: "th" }),
}))
const setAddresses = vi.fn()
vi.mock("@lib/data/cart", () => ({ setAddresses: (...a: unknown[]) => setAddresses(...a) }))

// CORE-52 (spec 01 กฎข้อ 110d–e, AC-147): ฟอร์มที่อยู่ sync จาก cart เมื่อที่อยู่ที่บันทึกเปลี่ยน และค่าคงเดิมหลัง action คืน error
// SFUI-26f (spec 09 กฎ 100e, 103, 106; AC-266 (4)): กลไกเดิม (onClick + defaultChecked กัน form.reset()) → react-hook-form ไม่ reset ฟอร์ม
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
// Checkbox ของ shadcn (Radix วัดขนาดด้วย ResizeObserver ที่ jsdom ไม่มี)
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const region = {
  id: "reg_1",
  countries: [
    { iso_2: "sg", display_name: "Singapore" },
    { iso_2: "th", display_name: "Thailand" },
  ],
}
const ADDRESS = {
  first_name: "สมชาย",
  last_name: "ใจดี",
  address_1: "1",
  address_2: "คลองเตยเหนือ",
  city: "วัฒนา",
  province: "กรุงเทพมหานคร",
  postal_code: "10110",
  country_code: "th",
  phone: "0812345678", // SFUI-30 (spec 09 กฎ 114b): เบอร์ของที่อยู่จัดส่งบังคับ
}
const cartWith = (shipping: Record<string, string>, email = "a@example.com") =>
  ({
    id: "cart_1",
    email,
    region,
    items: [{ id: "item_1", requires_shipping: true }],
    shipping_address: shipping,
    billing_address: shipping,
  }) as never

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.clearAllMocks()
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const render = async (cart: unknown, customer: unknown = null) => {
  await act(async () => root.render(createElement(Addresses, { cart, customer } as never)))
}
const input = (testId: string) => container.querySelector<HTMLInputElement>(`[data-testid="${testId}"]`)!
const formData = () => new FormData(container.querySelector("form")!)
const type = async (testId: string, value: string) => {
  const el = input(testId)
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
  await act(async () => {
    setter.call(el, value)
    el.dispatchEvent(new Event("input", { bubbles: true }))
  })
}
const submit = async () => {
  await act(async () => container.querySelector("form")!.requestSubmit())
  await act(async () => new Promise((r) => setTimeout(r, 0)))
}
const checked = () => input("billing-address-checkbox").getAttribute("aria-checked")

describe("ฟอร์มที่อยู่ sync จากที่อยู่ใน cart (กฎข้อ 110e, 73b)", () => {
  it("ที่อยู่ที่บันทึกเปลี่ยน → ฟอร์มแสดงค่าใหม่; ประเทศ hidden = th", async () => {
    await render(cartWith(ADDRESS))
    expect(input("shipping-city-input").value).toBe("วัฒนา")

    await render(cartWith({ ...ADDRESS, city: "บางรัก" }))
    expect(input("shipping-city-input").value).toBe("บางรัก")
    expect(formData().get("shipping_address.country_code")).toBe("th")
  })

  it("SFUI-20b (กฎ 70): ที่อยู่ใน cart เป็นประเทศอื่น → hidden ยังเป็น ADDRESS_COUNTRY_CODE และไม่มีช่องประเทศ", async () => {
    await render(cartWith({ ...ADDRESS, country_code: "sg" }))
    expect(formData().get("shipping_address.country_code")).toBe(ADDRESS_COUNTRY_CODE)
    expect(container.querySelector('[data-testid="shipping-country-select"]')).toBeNull()
  })

  it("cart ไม่มีอีเมล → ใช้อีเมลของลูกค้า", async () => {
    await render(cartWith(ADDRESS, ""), { email: "c@example.com", addresses: [] })
    expect(input("shipping-email-input").value).toBe("c@example.com")
  })
})

describe("SFUI-26f: error ใต้ช่องและค่าคงเดิมหลัง error (กฎ 100, 102, 103)", () => {
  it("ช่องบังคับเป็นช่องว่างล้วน → ไม่เรียก action, error ใต้ช่อง, focus ช่องนั้น", async () => {
    await render(cartWith(ADDRESS))
    await type("shipping-address-2-input", "  ")
    await submit()
    expect(setAddresses).not.toHaveBeenCalled()
    expect(input("shipping-address-2-input-error").textContent).toBe("กรุณากรอกตำบล/แขวง")
    expect(input("shipping-address-2-input").getAttribute("aria-invalid")).toBe("true")
    expect(document.activeElement).toBe(input("shipping-address-2-input"))
  })

  it("ติ๊กใช้ที่อยู่เดียวกัน → API error: ยังติ๊กอยู่ ค่าที่กรอกคงเดิม และ error ระดับฟอร์ม", async () => {
    setAddresses.mockResolvedValue({ error: "บันทึกที่อยู่ไม่สำเร็จ" })
    await render(cartWith(ADDRESS))
    await type("shipping-first-name-input", "สมหญิง")
    await submit()
    expect(setAddresses).toHaveBeenCalledTimes(1)
    expect((setAddresses.mock.calls[0][1] as FormData).get("same_as_billing")).toBe("on")
    expect(input("address-error-message").textContent).toContain("บันทึกที่อยู่ไม่สำเร็จ")
    expect(checked()).toBe("true")
    expect(input("shipping-first-name-input").value).toBe("สมหญิง")
    expect(input("shipping-email-input").value).toBe("a@example.com")
  })

  it("ไม่ติ๊ก → ที่อยู่ใบเสร็จว่างได้ error ใต้ช่อง billing; fieldErrors จาก server แสดงใต้ช่อง และ checkbox ไม่กลับเป็นติ๊ก", async () => {
    await render(cartWith(ADDRESS, "a@example.com"))
    await act(async () => input("billing-address-checkbox").click())
    expect(checked()).toBe("false")
    await type("billing-city-input", "")
    await submit()
    expect(setAddresses).not.toHaveBeenCalled()
    expect(input("billing-city-input-error").textContent).toBe("กรุณากรอกเขต/อำเภอ")

    setAddresses.mockResolvedValue({ error: null, fieldErrors: { "billing_address.city": "จากเซิร์ฟเวอร์" } })
    await type("billing-city-input", "บางรัก")
    await submit()
    expect(setAddresses).toHaveBeenCalledTimes(1)
    expect((setAddresses.mock.calls[0][1] as FormData).get("same_as_billing")).toBeNull()
    expect(input("billing-city-input-error").textContent).toBe("จากเซิร์ฟเวอร์")
    expect(input("address-error-message")).toBeNull()
    expect(checked()).toBe("false")
    expect(input("billing-city-input").value).toBe("บางรัก")
    expect(formData().get("billing_address.country_code")).toBe("th")
  })
})
