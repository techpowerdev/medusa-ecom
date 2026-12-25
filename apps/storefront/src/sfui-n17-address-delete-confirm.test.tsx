// @vitest-environment jsdom
import type { HttpTypes } from "@medusajs/types"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { addressLines } from "@lib/util/address-lines"
import EditAddress from "@modules/account/components/address-card/edit-address-modal"

// SFUI-N17 (spec 09 กฎ 131, AC-576): ลบที่อยู่ต้องยืนยันใน AlertDialog ก่อน — render `EditAddress` ของจริง, mock เฉพาะ server action
const deleteCustomerAddress = vi.hoisted(() => vi.fn())

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}))
vi.mock("@lib/data/customer", () => ({ deleteCustomerAddress, updateCustomerAddress: vi.fn() }))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const FALLBACK = "ลบที่อยู่ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"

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

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.clearAllMocks()
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => root.render(<EditAddress address={ADDRESS} />))
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const q = <T extends HTMLElement>(id: string) => document.querySelector<T>(`[data-testid="${id}"]`)
const button = () => q<HTMLButtonElement>("address-delete-button")!
// FocusScope ของ Radix คืน focus (onCloseAutoFocus) ใน setTimeout 0 หลัง dialog ปิด
const settle = () => act(async () => {
  for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0))
})
const openDialog = async () => {
  await act(async () => button().click())
  await settle()
}

describe("AC-576 (SFUI-N17, กฎ 131): address-delete-button เปิด AlertDialog ก่อนลบ", () => {
  it("คลิกปุ่มลบ → address-delete-dialog (role alertdialog) พร้อมบรรทัดที่อยู่ และยังไม่เรียก action", async () => {
    await openDialog()
    const dialog = q("address-delete-dialog")
    expect(dialog).not.toBeNull()
    expect(dialog!.getAttribute("role")).toBe("alertdialog")
    expect(dialog!.textContent).toContain("ลบที่อยู่นี้?")
    expect(dialog!.textContent).toContain(addressLines(ADDRESS)[0])
    expect(dialog!.textContent).toContain("ลบแล้วกู้คืนไม่ได้")
    expect(q("address-delete-cancel")!.textContent).toBe("ยกเลิก")
    expect(q("address-delete-confirm")!.textContent).toBe("ลบ")
    expect(deleteCustomerAddress).not.toHaveBeenCalled()
    expect(button().textContent).toBe("ลบ")
  })

  it("address-delete-cancel → dialog ปิด ไม่เรียก action", async () => {
    await openDialog()
    await act(async () => q<HTMLButtonElement>("address-delete-cancel")!.click())
    await settle()
    expect(q("address-delete-dialog")).toBeNull()
    expect(deleteCustomerAddress).not.toHaveBeenCalled()
  })

  it("Esc → dialog ปิด ไม่เรียก action", async () => {
    await openDialog()
    await act(async () => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    })
    await settle()
    expect(q("address-delete-dialog")).toBeNull()
    expect(deleteCustomerAddress).not.toHaveBeenCalled()
  })

  it("address-delete-confirm → dialog ปิด, เรียก action 1 ครั้งด้วย id และปุ่มการ์ด aria-busy=true ระหว่างรอ (กดซ้ำเร็วๆ ก็ครั้งเดียว)", async () => {
    deleteCustomerAddress.mockImplementation(() => new Promise(() => {}))
    await openDialog()
    const confirm = q<HTMLButtonElement>("address-delete-confirm")!
    await act(async () => {
      confirm.click()
      confirm.click()
    })
    await settle()
    expect(q("address-delete-dialog")).toBeNull()
    expect(deleteCustomerAddress).toHaveBeenCalledTimes(1)
    expect(deleteCustomerAddress).toHaveBeenCalledWith("addr_1")
    expect(button().getAttribute("aria-busy")).toBe("true")
    expect(button().disabled).toBe(true)
  })

  it("action คืน { error: 'failed' } → address-delete-error ใต้ปุ่ม (กฎ 124b) ปุ่มกดได้", async () => {
    deleteCustomerAddress.mockResolvedValueOnce({ error: "failed" })
    await openDialog()
    await act(async () => q<HTMLButtonElement>("address-delete-confirm")!.click())
    await settle()
    const error = q("address-delete-error")
    expect(error).not.toBeNull()
    expect(error!.textContent).toBe(FALLBACK)
    expect(button().hasAttribute("aria-busy")).toBe(false)
    expect(button().disabled).toBe(false)
  })
})
