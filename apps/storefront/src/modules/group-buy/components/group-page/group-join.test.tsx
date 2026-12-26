// @vitest-environment jsdom
import type { HttpTypes } from "@medusajs/types"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { groupJoinActionMessage } from "@lib/util/group-join-error"

import GroupJoin from "./group-join"

// SFUI-26l (spec 09 กฎ 107, AC-279 (1)): ชุดช่องเข้าร่วมกลุ่ม = <form> + useForm + zodResolver + Controller + Field
// render ของจริง (RHF, Select ของ Radix, Field ของ shadcn) — mock แค่ server action และ router
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
// jsdom ไม่มี API ที่ Radix Select ใช้ (ADR-033 ผลที่ตามมา)
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.releasePointerCapture ??= () => {}
Element.prototype.scrollIntoView ??= () => {}

const { prepareGroupCart, joinGroupBuy, setShippingMethod, syncCartAffiliate, router } = vi.hoisted(() => ({
  prepareGroupCart: vi.fn(),
  joinGroupBuy: vi.fn(),
  setShippingMethod: vi.fn(),
  syncCartAffiliate: vi.fn(),
  router: { push: vi.fn(), refresh: vi.fn(), replace: vi.fn() },
}))

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th/g/tok",
}))
vi.mock("@lib/data/group-join", () => ({ prepareGroupCart, joinGroupBuy }))
vi.mock("@lib/data/cart", () => ({ setShippingMethod, syncCartAffiliate }))

const product = {
  id: "prod_1",
  title: "เสื้อ",
  options: [{ id: "opt_size", title: "Size", values: [{ value: "S" }, { value: "M" }] }],
  variants: [
    { id: "variant_s", title: "S", options: [{ option_id: "opt_size", value: "S" }] },
    { id: "variant_m", title: "M", options: [{ option_id: "opt_size", value: "M" }] },
  ],
} as unknown as HttpTypes.StoreProduct

const addresses = [
  { id: "addr_1", first_name: "สมชาย", last_name: "ใจดี", address_1: "1 ถนนสุขุมวิท", city: "กรุงเทพ", postal_code: "10110" },
] as unknown as HttpTypes.StoreCustomerAddress[]

const prepared = {
  ok: true,
  cart: { id: "cart_new", metadata: null },
  currency_code: "thb",
  shipping_options: [
    { id: "so_standard", name: "Standard", amount: 50 },
    { id: "so_express", name: "Express", amount: 100 },
  ],
}

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
  prepareGroupCart.mockReset().mockResolvedValue(prepared)
  joinGroupBuy.mockReset().mockResolvedValue({ ok: true })
  setShippingMethod.mockReset().mockResolvedValue({ ok: true })
  syncCartAffiliate.mockReset().mockResolvedValue(undefined)
  router.push.mockReset()
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const render = (max: number | null = 5) =>
  act(() =>
    root.render(<GroupJoin token="tok" product={product} addresses={addresses} maxUnitsPerPerson={max} joinable />)
  )

/** รอ promise ของ action/validation (async) ให้ settle ใน act */
const flush = () => act(async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0))
})

const byTestId = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
const allByTestId = (id: string) => Array.from(container.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`))

const key = (el: Element, k: string) =>
  act(() => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }))
  })

/** คีย์บอร์ด: เปิดด้วย Enter บน trigger แล้วกด Enter บน item (แบบ select-field-error.test.tsx) */
function chooseByKeyboard(testId: string, value: string) {
  key(byTestId(testId)!, "Enter")
  const item = document.querySelector(`[data-testid="${testId}-options"] [data-testid="${testId}-option"][data-value="${value}"]`)!
  key(item, "Enter")
}

const click = (el: HTMLElement) => act(() => el.click())

/** พิมพ์ค่าในช่องตัวเลขแบบ controlled ของ React (setter ของ prototype + event input) */
function typeValue(input: HTMLInputElement, value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

async function addVariant(size: string) {
  const radio = container.querySelector<HTMLInputElement>(`input[type="radio"][value="${size}"]`)!
  click(radio)
  click(byTestId("group-add-variant")!)
}

async function loadShipping() {
  await addVariant("S")
  click(byTestId("group-shipping-load")!)
  await flush()
  expect(prepareGroupCart).toHaveBeenCalledTimes(1)
  expect(byTestId("group-shipping-option")).not.toBeNull()
}

async function join() {
  click(byTestId("group-join-button")!)
  await flush()
}

const invalidControls = () => Array.from(container.querySelectorAll("[aria-invalid]"))

describe("AC-279 (1) group-join: <form> + react-hook-form (กฎ 107)", () => {
  it("ชุดช่องอยู่ใน <form noValidate> และ group-units-limit ไม่แสดงตอนเริ่ม", () => {
    render()
    const form = byTestId("group-join")!.querySelector("form")!
    expect(form).not.toBeNull()
    expect(form.noValidate).toBe(true)
    for (const id of ["group-quantity", "group-address-select", "group-add-variant", "group-join-button"]) {
      expect(form.contains(byTestId(id)), id).toBe(true)
    }
    expect(byTestId("group-units-limit")).toBeNull()
  })

  it("AC-549 (2): <form> มี data-action-form — ช่องที่ผิดได้ scroll-margin-top ของกฎ 111 (SFUI-N14 กฎ 128)", () => {
    render()
    const form = byTestId("group-join")!.querySelector("form")!
    expect(form.hasAttribute("data-action-form")).toBe(true)
    expect(form.getAttribute("data-action-form")).toBe("")
  })

  it("join สำเร็จ: setShippingMethod → sync aff → joinGroupBuy ด้วย cart ใหม่ แล้วไปหน้าคำสั่งซื้อ", async () => {
    render()
    await loadShipping()
    expect(prepareGroupCart).toHaveBeenCalledWith({
      countryCode: "th",
      addressId: "addr_1",
      items: [{ variant_id: "variant_s", quantity: 1 }],
    })
    expect(byTestId("group-join-button")!.hasAttribute("disabled")).toBe(true)
    chooseByKeyboard("group-shipping-option", "so_standard")
    expect(byTestId("group-join-button")!.hasAttribute("disabled")).toBe(false)
    await join()
    expect(setShippingMethod).toHaveBeenCalledWith({ cartId: "cart_new", shippingMethodId: "so_standard" })
    expect(syncCartAffiliate).toHaveBeenCalledWith("cart_new", null)
    expect(syncCartAffiliate.mock.invocationCallOrder[0]).toBeLessThan(joinGroupBuy.mock.invocationCallOrder[0])
    expect(joinGroupBuy).toHaveBeenCalledWith("tok", "cart_new")
    expect(router.push).toHaveBeenCalledWith("/th/account/orders")
  })

  it("GB_ITEMS_NOT_ELIGIBLE → group-units-limit (FieldError ของ selection) และ group-join-error = 0", async () => {
    render()
    await loadShipping()
    chooseByKeyboard("group-shipping-option", "so_standard")
    joinGroupBuy.mockResolvedValueOnce({ error: "GB_ITEMS_NOT_ELIGIBLE" })
    await join()
    expect(byTestId("group-units-limit")!.textContent).toBe(groupJoinActionMessage("GB_ITEMS_NOT_ELIGIBLE"))
    expect(byTestId("group-units-limit")!.getAttribute("data-slot")).toBe("field-error")
    expect(byTestId("group-join-error")).toBeNull()
    // เปลี่ยนรายการ → error จาก server ของ selection หาย
    typeValue(byTestId("group-selection-quantity") as HTMLInputElement, "2")
    expect(byTestId("group-units-limit")).toBeNull()
  })

  it("GB_UNITS_LIMIT_EXCEEDED → group-units-limit = ข้อความของ code และ group-join-error = 0 (กฎ 107c)", async () => {
    render(3)
    await loadShipping()
    chooseByKeyboard("group-shipping-option", "so_standard")
    joinGroupBuy.mockResolvedValueOnce({ error: "GB_UNITS_LIMIT_EXCEEDED" })
    await join()
    expect(byTestId("group-units-limit")!.textContent).toBe(
      groupJoinActionMessage("GB_UNITS_LIMIT_EXCEEDED", { maxUnitsPerPerson: 3 })
    )
    expect(byTestId("group-join-error")).toBeNull()
    // focus ช่องจำนวนแถวแรก (error ของรายการ) — setFocus ของ RHF ใช้ setTimeout หลัง effect
    await flush()
    expect(document.activeElement).toBe(byTestId("group-selection-quantity"))
    // qa #741 N1: ช่องที่ได้ focus ผูกกับข้อความของรายการ
    const quantity = byTestId("group-selection-quantity")!
    expect(quantity.getAttribute("aria-invalid")).toBe("true")
    expect(quantity.getAttribute("aria-describedby")?.split(" ")).toContain(byTestId("group-units-limit")!.id)
  })

  it("GB_SHIPPING_PROFILE_NOT_COVERED → group-shipping-option-error ผูกกับช่อง; เลือกวิธีจัดส่งอื่น → error หาย", async () => {
    render()
    await loadShipping()
    chooseByKeyboard("group-shipping-option", "so_standard")
    joinGroupBuy.mockResolvedValueOnce({ error: "GB_SHIPPING_PROFILE_NOT_COVERED" })
    await join()
    const error = byTestId("group-shipping-option-error")!
    expect(error.textContent).toBe(groupJoinActionMessage("GB_SHIPPING_PROFILE_NOT_COVERED"))
    const trigger = byTestId("group-shipping-option")!
    expect(trigger.getAttribute("aria-invalid")).toBe("true")
    expect(trigger.getAttribute("aria-describedby")?.split(" ")).toContain(error.id)
    expect(document.activeElement).toBe(trigger)
    expect(byTestId("group-join-error")).toBeNull()

    chooseByKeyboard("group-shipping-option", "so_express")
    await flush() // revalidate (onChange) ของ resolver เป็น async
    expect(byTestId("group-shipping-option-error")).toBeNull()
    expect(trigger.hasAttribute("aria-invalid")).toBe(false)
  })

  it("GB_GROUP_FULL → group-join-error ข้อความเดิม และไม่มีช่องใด aria-invalid", async () => {
    render()
    await loadShipping()
    chooseByKeyboard("group-shipping-option", "so_standard")
    joinGroupBuy.mockResolvedValueOnce({ error: "GB_GROUP_FULL" })
    await join()
    expect(byTestId("group-join-error")!.textContent).toContain(groupJoinActionMessage("GB_GROUP_FULL"))
    expect(invalidControls()).toEqual([])
  })

  // GB-N29 (spec 04 กฎ 83, AC-677): หลัง 409 หน้า render ใหม่เป็น "เข้าร่วมไม่ได้" — ข้อความเดียว (error ของ join) ไม่ซ้อนกับ group-join-unavailable
  // GB-N40 (กฎ 93g, AC-728): ส่วนแรก render `GroupPage` ของจริง (หน้า + GroupJoin) — ข้อความซ้ำเกิดจากหน้า render notice เองข้าง GroupJoin
  // (render GroupJoin เดี่ยวผ่านบนโค้ดก่อน GB-N29 เพราะ prop `unavailableNotice` ถูกเมิน จึงจับบั๊กไม่ได้)
  it("GB-N29: 409 GB_GROUP_FULL แล้วหน้า render ใหม่เป็นกลุ่มเต็ม → group-join-error ที่เดียว; ไม่มี error → แสดง notice", async () => {
    const { default: GroupPage } = await import(".")
    const NOW = Date.parse("2026-12-26T00:00:00Z")
    const at = (hours: number) => new Date(NOW + hours * 3600_000).toISOString()
    const pageView = (progress_people: number) => ({
      group: {
        id: "g",
        name: null,
        join_token: "tok",
        status: "open" as const,
        kind: "pool" as const,
        starts_at: null,
        ends_at: at(10),
        progress_orders: 0,
        progress_units: 1,
        progress_people,
        closed_early: false,
      },
      campaign: {
        id: "gbc_1",
        name: "แคมเปญกลุ่ม",
        starts_at: null,
        ends_at: at(48),
        live: true,
        target_type: "units" as const,
        target_value: 5,
        group_mode: "pool" as const,
        max_people_per_group: 3,
        max_units_per_person: 5,
        team_duration_hours: null,
        pay_within_hours: 24,
        discount: { type: "percentage" as const, value: 10, currency_code: null },
        product_id: "prod_1",
        sold_out: false,
      },
    })
    const loaded = { ...product, handle: "shirt", thumbnail: null, images: [] } as unknown as HttpTypes.StoreProduct
    const renderPage = (progress_people: number) =>
      act(() =>
        root.render(
          <GroupPage
            view={pageView(progress_people)}
            product={{ product: loaded }}
            shareUrl="http://shop.test/g/tok"
            addresses={addresses}
            myGroup={null}
            now={NOW}
          />
        )
      )
    const fullText = groupJoinActionMessage("GB_GROUP_FULL")
    renderPage(1)
    await loadShipping()
    chooseByKeyboard("group-shipping-option", "so_standard")
    joinGroupBuy.mockResolvedValueOnce({ error: "GB_GROUP_FULL" })
    await join()
    // action สั่ง router.refresh → หน้าได้ข้อมูลใหม่: กลุ่มเต็ม (3/3 คน) — GroupJoin ตัวเดิมยังคง error
    renderPage(3)
    expect(byTestId("group-join-button")).toBeNull()
    expect(allByTestId("group-join-error")).toHaveLength(1)
    expect(byTestId("group-join-error")!.textContent).toContain(fullText)
    expect(byTestId("group-join-unavailable")).toBeNull()
    expect(container.textContent!.split(fullText).length - 1).toBe(1)

    const notice = (
      <p data-testid="group-join-unavailable" data-reason="full">
        {fullText}
      </p>
    )
    act(() => root.unmount())
    root = createRoot(container)
    act(() =>
      root.render(
        <GroupJoin token="tok" product={product} addresses={addresses} maxUnitsPerPerson={5} joinable={false} unavailableNotice={notice} />
      )
    )
    expect(byTestId("group-join-unavailable")?.getAttribute("data-reason")).toBe("full")
    expect(byTestId("group-join-error")?.textContent ?? "").toBe("")
    expect(byTestId("group-join")).toBeNull()
  })

  it("แก้ group-selection-quantity เป็น 0 → group-selection-quantity-error ไม่ว่าง ไม่เรียก prepare/join", async () => {
    render()
    await addVariant("S")
    const input = byTestId("group-selection-quantity") as HTMLInputElement
    typeValue(input, "0")
    expect(input.value).toBe("0")
    click(byTestId("group-shipping-load")!)
    await flush()
    const error = byTestId("group-selection-quantity-error")!
    expect(error.textContent).toBeTruthy()
    expect(input.getAttribute("aria-invalid")).toBe("true")
    expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(error.id)
    expect(document.activeElement).toBe(input)
    expect(prepareGroupCart).not.toHaveBeenCalled()
    expect(joinGroupBuy).not.toHaveBeenCalled()
    // แก้เป็นค่าที่ถูก → error หาย
    typeValue(input, "2")
    await flush()
    expect(byTestId("group-selection-quantity-error")).toBeNull()
  })

  it("group-selection-quantity มีชื่อที่เข้าถึงได้ (label sr-only จำนวน <ชื่อ>)", async () => {
    render()
    await addVariant("S")
    const input = byTestId("group-selection-quantity") as HTMLInputElement
    const label = container.querySelector(`label[for="${input.id}"]`)
    expect(label?.textContent).toBe("จำนวน S")
  })

  it("รายการรวมเกินเพดาน → group-units-limit ข้อความเดิม + ปุ่มเลือกวิธีจัดส่ง disabled; ลบแถว → หาย", async () => {
    render(3)
    await addVariant("S")
    typeValue(byTestId("group-selection-quantity") as HTMLInputElement, "4")
    expect(byTestId("group-units-limit")!.textContent).toBe("เลือกได้สูงสุด 3 ชิ้นต่อคน (เลือกแล้ว 4 ชิ้น)")
    expect(byTestId("group-shipping-load")!.hasAttribute("disabled")).toBe(true)
    click(byTestId("group-selection-remove")!)
    expect(byTestId("group-units-limit")).toBeNull()
  })

  it("dblclick group-join-button → joinGroupBuy 1 ครั้ง; dblclick group-shipping-load → prepare 1 ครั้ง", async () => {
    render()
    await addVariant("S")
    const load = byTestId("group-shipping-load")!
    act(() => {
      load.click()
      load.click()
    })
    await flush()
    expect(prepareGroupCart).toHaveBeenCalledTimes(1)
    chooseByKeyboard("group-shipping-option", "so_standard")
    const button = byTestId("group-join-button")!
    act(() => {
      button.click()
      button.click()
    })
    await flush()
    expect(joinGroupBuy).toHaveBeenCalledTimes(1)
  })

  it("ปุ่มที่ไม่ใช่การ join เป็น type=button (ไม่ submit ฟอร์ม)", async () => {
    render()
    await addVariant("S")
    for (const id of ["group-add-variant", "group-shipping-load", "group-selection-remove"]) {
      expect(byTestId(id)!.getAttribute("type"), id).toBe("button")
    }
    expect(byTestId("group-join-button")!.getAttribute("type")).toBe("submit")
    expect(allByTestId("group-selection-item")).toHaveLength(1)
  })

  it("ยังไม่ login: group-join-button ไปหน้า login โดยไม่เรียก action", async () => {
    act(() =>
      root.render(<GroupJoin token="tok" product={product} addresses={null} maxUnitsPerPerson={5} joinable />)
    )
    click(byTestId("group-join-button")!)
    await flush()
    expect(router.push).toHaveBeenCalledTimes(1)
    expect(String(router.push.mock.calls[0][0])).toContain("/th/account")
    expect(prepareGroupCart).not.toHaveBeenCalled()
    expect(joinGroupBuy).not.toHaveBeenCalled()
  })
})
