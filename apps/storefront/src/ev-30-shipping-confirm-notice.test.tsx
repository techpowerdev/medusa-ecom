// @vitest-environment jsdom
import { renderToString } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import Addresses from "@modules/checkout/components/addresses"

// EV-30 (spec 02 กฎข้อ 46d, AC-310): ขั้น address ของ cart ผสมที่ marker billing_copy = true → notice เหนือฟอร์ม (render ฝั่ง server — ไม่ต้องมี JS)
let step = "address"
vi.mock("next/navigation", () => ({
  useSearchParams: () => ({ get: (k: string) => (k === "step" ? step : null) }),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/th/checkout",
  useParams: () => ({ countryCode: "th" }),
}))
vi.mock("@lib/data/cart", () => ({ setAddresses: vi.fn() }))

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
const cartWith = (requires: boolean[], billing_copy?: boolean) =>
  ({
    id: "cart_1",
    email: "a@example.com",
    region,
    items: requires.map((r, i) => ({ id: `item_${i}`, requires_shipping: r })),
    shipping_address: { ...A, metadata: billing_copy === undefined ? null : { billing_copy } },
    billing_address: { ...A },
  }) as never

const html = (cart: unknown, s = "address") => {
  step = s
  const div = document.createElement("div")
  div.innerHTML = renderToString(<Addresses cart={cart as never} customer={null} />)
  return div
}
const NOTICE = '[data-testid="shipping-address-confirm-notice"]'

describe("Addresses: notice ยืนยันที่อยู่จัดส่ง (กฎข้อ 46d)", () => {
  it("cart ผสม + marker true + step=address → notice ไทยอยู่ก่อนช่อง shipping", () => {
    const root = html(cartWith([false, true], true))
    const notice = root.querySelector(NOTICE)
    expect(notice?.textContent).toBe("ตะกร้ามีสินค้าที่ต้องจัดส่ง กรุณาตรวจสอบและยืนยันที่อยู่จัดส่ง")
    const first = root.querySelector<HTMLInputElement>('[data-testid="shipping-first-name-input"]')
    expect(first?.value).toBe(A.first_name)
    expect(notice!.compareDocumentPosition(first!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it.each([
    ["marker false", cartWith([false, true], false), "address"],
    ["ไม่มี marker", cartWith([false, true]), "address"],
    ["digital-only + marker true", cartWith([false], true), "address"],
    ["ฟอร์มปิด (step=delivery)", cartWith([false, true], true), "delivery"],
  ])("%s → ไม่มี notice", (_name, cart, s) => {
    expect(html(cart, s).querySelector(NOTICE)).toBeNull()
  })
})
