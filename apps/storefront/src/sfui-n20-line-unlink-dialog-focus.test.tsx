// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// SFUI-N20 (spec 09 กฎ 133, AC-688): focus ของ AlertDialog ยกเลิกการเชื่อม LINE — render component จริง (AlertDialog ของ shadcn จริง
// ไม่ mock — บทเรียน PAY-16) mock เฉพาะ server action + router; ทั้ง actor customer และ affiliate (testid prefix `affiliate-`)
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const unlinkLineAccount = vi.fn()
vi.mock("@lib/data/line-link", () => ({ unlinkLineAccount: (...a: unknown[]) => unlinkLineAccount(...a) }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/th/account/profile",
}))

import LineLink from "@modules/line/components/line-link"

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  unlinkLineAccount.mockReset()
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const q = <T extends HTMLElement>(id: string) => document.body.querySelector<T>(`[data-testid="${id}"]`)
// FocusScope ของ Radix ย้าย/คืน focus ใน setTimeout 0
const settle = () =>
  act(async () => {
    for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0))
  })

describe.each([
  { actor: "customer" as const, p: "" },
  { actor: "affiliate" as const, p: "affiliate-" },
])("AC-688 (SFUI-N20, กฎ 133): actor $actor", ({ actor, p }) => {
  const trigger = () => q<HTMLButtonElement>(`${p}line-unlink-button`)!
  const open = async () => {
    await act(async () =>
      root.render(<LineLink countryCode="th" status={{ linked: true, passwordLogin: true }} flash={null} actor={actor} />)
    )
    trigger().focus()
    await act(async () => trigger().click())
    await settle()
  }

  it("เปิด dialog → focus อยู่ที่ปุ่ม line-unlink-cancel ใน dialog (ค่าเริ่มที่ปลอดภัยของ alertdialog)", async () => {
    await open()
    const dialog = q(`${p}line-unlink-dialog`)
    expect(dialog?.getAttribute("role")).toBe("alertdialog")
    expect(document.activeElement).toBe(q(`${p}line-unlink-cancel`))
    expect(dialog!.contains(document.activeElement)).toBe(true)
  })

  it("line-unlink-cancel → dialog ปิด ไม่เรียก action และ focus กลับ line-unlink-button", async () => {
    await open()
    await act(async () => q<HTMLButtonElement>(`${p}line-unlink-cancel`)!.click())
    await settle()
    expect(q(`${p}line-unlink-dialog`)).toBeNull()
    expect(unlinkLineAccount).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(trigger())
  })

  it("Esc → dialog ปิด ไม่เรียก action และ focus กลับ line-unlink-button", async () => {
    await open()
    await act(async () => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    })
    await settle()
    expect(q(`${p}line-unlink-dialog`)).toBeNull()
    expect(unlinkLineAccount).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(trigger())
  })

  it("ยืนยันแล้วล้ม → dialog คงเปิด error ใน dialog และ focus ยังอยู่ใน dialog (ปุ่ม line-unlink-cancel กดได้)", async () => {
    unlinkLineAccount.mockResolvedValue({ state: "error", reason: "failed" })
    await open()
    await act(async () => q<HTMLButtonElement>(`${p}line-unlink-confirm`)!.click())
    await settle()
    const dialog = q(`${p}line-unlink-dialog`)
    expect(q(`${p}line-unlink-error`)).not.toBeNull()
    expect(q<HTMLButtonElement>(`${p}line-unlink-cancel`)!.disabled).toBe(false)
    expect(dialog!.contains(document.activeElement)).toBe(true)
  })

  // SFUI-N21 (กฎ 135a, AC-730): ยืนยันสำเร็จ → ปุ่มเปิดจะหายหลัง router.refresh → focus ไปที่ข้อความสำเร็จ (ไม่ตก body) และคงอยู่หลัง refresh
  it("SFUI-N21: ยืนยันสำเร็จ → dialog ปิด focus อยู่ที่ line-link-success และยังอยู่หลังหน้า refresh เป็นยังไม่เชื่อม", async () => {
    unlinkLineAccount.mockResolvedValue({ state: "success" })
    await open()
    await act(async () => q<HTMLButtonElement>(`${p}line-unlink-confirm`)!.click())
    await settle()
    expect(q(`${p}line-unlink-dialog`)).toBeNull()
    const success = q(`${p}line-link-success`)
    expect(success).not.toBeNull()
    expect(document.activeElement).toBe(success)

    // router.refresh → server ส่ง status ใหม่: ไม่เชื่อมแล้ว (ปุ่ม line-unlink-button หาย, line-link-button ขึ้น)
    await act(async () =>
      root.render(<LineLink countryCode="th" status={{ linked: false, passwordLogin: true }} flash={null} actor={actor} />)
    )
    await settle()
    expect(trigger()).toBeNull()
    expect(q(`${p}line-link-button`)).not.toBeNull()
    expect(document.activeElement).toBe(q(`${p}line-link-success`))
    expect(document.activeElement).not.toBe(document.body)
  })
})
