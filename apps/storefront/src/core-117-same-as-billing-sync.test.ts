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

// CORE-117 (spec 01 กฎข้อ 178, AC-299): checkbox same_as_billing ตามสถานะที่บันทึกใน cart เมื่อสถานะนั้นเปลี่ยนขณะ Addresses ยัง mount อยู่
// สถานะที่บันทึก = มีทั้ง shipping/billing → compareAddresses (10 field รวม phone, null = "") ไม่มีอย่างใดอย่างหนึ่ง → true
// e2e สองแท็บใน sfui-26f คือตัวพิสูจน์บน browser
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const region = { id: "reg_1", countries: [{ iso_2: "th", display_name: "Thailand" }] }
const A: Record<string, string | null> = {
  first_name: "สมชาย",
  last_name: "ใจดี",
  company: "",
  address_1: "1",
  address_2: "คลองเตยเหนือ",
  city: "วัฒนา",
  province: "กรุงเทพมหานคร",
  postal_code: "10110",
  phone: "0811111111",
  country_code: "th",
}
const C: Record<string, string | null> = {
  ...A,
  first_name: "บริษัท ทดสอบ",
  last_name: "จำกัด",
  address_1: "7 ถนนสีลม",
  address_2: "สีลม",
  city: "บางรัก",
  postal_code: "10500",
}
// cart object ใหม่ทุกครั้ง (แบบ cart refresh จาก server)
const cartWith = (
  shipping: Record<string, string | null> | null,
  billing: Record<string, string | null> | null,
  requiresShipping = true
) =>
  ({
    id: "cart_1",
    email: "a@example.com",
    region,
    items: [{ id: "item_1", requires_shipping: requiresShipping }],
    shipping_address: shipping && { ...shipping },
    billing_address: billing && { ...billing },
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
const el = (testId: string) => container.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
const checked = () => el("billing-address-checkbox")!.getAttribute("aria-checked")
const toggle = async () => act(async () => el("billing-address-checkbox")!.click())

describe("CORE-117: สูตรสถานะที่บันทึก (ใช้ทั้ง defaultValues และการ sync)", () => {
  it("ไม่มี billing_address → ติ๊ก", async () => {
    await render(cartWith(A, null))
    expect(checked()).toBe("true")
  })

  it("ไม่มี shipping_address → ติ๊ก", async () => {
    await render(cartWith(null, C))
    expect(checked()).toBe("true")
  })

  it("ต่างกันแค่ phone → ไม่ติ๊ก", async () => {
    await render(cartWith(A, { ...A, phone: "0899999999" }))
    expect(checked()).toBe("false")
  })

  it('null = "" → ติ๊ก', async () => {
    await render(cartWith(A, { ...A, company: null }))
    expect(checked()).toBe("true")
  })
})

describe("CORE-117: checkbox ตามสถานะที่บันทึกเมื่อเปลี่ยนขณะ Addresses ยัง mount (กฎข้อ 178)", () => {
  it("(a) ฟอร์มปิดด้วยสถานะติ๊ก → cart บันทึก billing C แยก → เปิดแก้ไข → ไม่ติ๊ก ช่อง billing = C", async () => {
    step = "delivery"
    await render(cartWith(A, A))
    await render(cartWith(A, C))
    step = "address"
    await render(cartWith(A, C))
    expect(checked()).toBe("false")
    expect((el("billing-first-name-input") as HTMLInputElement).value).toBe(C.first_name)
  })

  it("(b) ฟอร์มปิดด้วย billing แยก → cart บันทึกแบบติ๊ก → เปิดแก้ไข → ติ๊ก ไม่มีช่อง billing", async () => {
    step = "delivery"
    await render(cartWith(A, C))
    await render(cartWith(A, A))
    step = "address"
    await render(cartWith(A, A))
    expect(checked()).toBe("true")
    expect(el("billing-first-name-input")).toBeNull()
  })

  it("(c) ฟอร์มปิด → สถานะพลิกเป็นไม่ติ๊ก → สรุปที่อยู่ใบเสร็จแสดงชื่อของ C", async () => {
    step = "delivery"
    await render(cartWith(A, A))
    await render(cartWith(A, C))
    expect(el("billing-address-summary")!.textContent).toContain(C.first_name)
  })

  it("(d) เลิกติ๊กค้าง → cart refresh สถานะเดิม → ยังไม่ติ๊ก; ติ๊กค้าง → refresh สถานะเดิม → ยังติ๊ก", async () => {
    await render(cartWith(A, A))
    await toggle()
    expect(checked()).toBe("false")
    await render(cartWith(A, A))
    expect(checked()).toBe("false")
    expect(el("billing-first-name-input")).not.toBeNull()

    await act(async () => root.unmount())
    root = createRoot(container)
    await render(cartWith(A, C))
    await toggle()
    expect(checked()).toBe("true")
    await render(cartWith(A, C))
    expect(checked()).toBe("true")
  })

  it("digital-only: cart เปลี่ยน billing → ไม่มี checkbox ไม่ error", async () => {
    step = "payment"
    await render(cartWith(null, A, false))
    await render(cartWith(null, C, false))
    step = "address"
    await render(cartWith(null, C, false))
    expect(el("billing-address-checkbox")).toBeNull()
    expect((el("billing-first-name-input") as HTMLInputElement).value).toBe(C.first_name)
  })
})
