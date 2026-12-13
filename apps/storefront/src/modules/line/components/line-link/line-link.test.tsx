// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  LINE_LINK_MESSAGES,
  LINE_LINK_SCOPE_NOTES,
  LINE_LINK_SUCCESS_MESSAGE,
  LINE_UNLINK_SUCCESS_MESSAGE,
} from "@lib/util/line-link"

// LINE-7 (spec 11 กฎ 18): ส่วน LINE ในโปรไฟล์ — render component จริง (AlertDialog ของ shadcn จริง) mock เฉพาะ server action + router
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const unlinkLineAccount = vi.fn()
const refresh = vi.fn()
const replace = vi.fn()
let pathname = "/th/account/profile"
vi.mock("@lib/data/line-link", () => ({ unlinkLineAccount: (...a: unknown[]) => unlinkLineAccount(...a) }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, replace }),
  usePathname: () => pathname,
}))

import LineLink from "./index"

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  unlinkLineAccount.mockReset()
  refresh.mockReset()
  replace.mockReset()
  pathname = "/th/account/profile"
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

// AlertDialog render ผ่าน portal ที่ document.body
const byTestId = (id: string) => document.body.querySelector(`[data-testid="${id}"]`) as HTMLElement | null
const text = (id: string) => byTestId(id)?.textContent?.trim()

type Props = Parameters<typeof LineLink>[0]
const render = (props: Partial<Props> = {}) =>
  act(async () =>
    root.render(<LineLink countryCode="th" status={{ linked: false, passwordLogin: true }} flash={null} {...props} />)
  )

const click = (id: string) => act(async () => byTestId(id)!.dispatchEvent(new MouseEvent("click", { bubbles: true })))

describe("ยังไม่เชื่อม", () => {
  it("สถานะยังไม่เชื่อม + line-link-button ไปหน้า LINE intent=link + scope note; ไม่มีปุ่มยกเลิก", async () => {
    await render()
    expect(byTestId("line-link-section")).not.toBeNull()
    expect(byTestId("line-link-status")!.getAttribute("data-linked")).toBe("false")
    expect(byTestId("line-link-button")!.getAttribute("href")).toBe("/th/line?intent=link")
    expect(byTestId("line-link-scope-note")!.textContent).toMatch(/[฀-๿]/)
    expect(byTestId("line-unlink-button")).toBeNull()
    expect(byTestId("line-unlink-blocked")).toBeNull()
  })
})

describe("เชื่อมแล้ว + มีรหัสผ่าน", () => {
  it("กดยกเลิก → AlertDialog ยืนยัน → DELETE ครั้งเดียว (กดซ้ำระหว่างส่งไม่ยิงซ้ำ) → ข้อความสำเร็จ + refresh", async () => {
    let resolve: (v: unknown) => void = () => {}
    unlinkLineAccount.mockImplementation(() => new Promise((r) => (resolve = r)))
    await render({ status: { linked: true, passwordLogin: true } })
    expect(byTestId("line-link-status")!.getAttribute("data-linked")).toBe("true")
    expect(byTestId("line-link-button")).toBeNull()

    await click("line-unlink-button")
    expect(byTestId("line-unlink-dialog")).not.toBeNull()
    await click("line-unlink-confirm")
    await click("line-unlink-confirm")
    expect(unlinkLineAccount).toHaveBeenCalledTimes(1)
    expect((byTestId("line-unlink-confirm") as HTMLButtonElement).disabled).toBe(true)
    expect((byTestId("line-unlink-cancel") as HTMLButtonElement).disabled).toBe(true)

    await act(async () => resolve({ state: "success" }))
    expect(byTestId("line-unlink-dialog")).toBeNull()
    expect(text("line-link-success")).toBe(LINE_UNLINK_SUCCESS_MESSAGE)
    expect(refresh).toHaveBeenCalled()
  })

  it("ยกเลิกล้มด้วย LINE_UNLINK_LAST_METHOD → ข้อความไทยของ code นั้นใน dialog", async () => {
    unlinkLineAccount.mockResolvedValue({ state: "error", reason: "LINE_UNLINK_LAST_METHOD" })
    await render({ status: { linked: true, passwordLogin: true } })
    await click("line-unlink-button")
    await click("line-unlink-confirm")
    expect(text("line-unlink-error")).toBe(LINE_LINK_MESSAGES.LINE_UNLINK_LAST_METHOD)
    expect(refresh).not.toHaveBeenCalled()
  })
})

describe("เชื่อมแล้ว ไม่มีรหัสผ่าน (LINE อย่างเดียว)", () => {
  it("line-unlink-blocked และไม่มีปุ่มยกเลิก", async () => {
    await render({ status: { linked: true, passwordLogin: false } })
    expect(byTestId("line-unlink-blocked")!.textContent).toMatch(/[฀-๿]/)
    expect(byTestId("line-unlink-button")).toBeNull()
  })
})

describe("ผลจากหน้า LINE (query line / line_error)", () => {
  it("linked + เชื่อมจริง → ข้อความสำเร็จ แล้วลบ query ออกจาก URL (reload ไม่แสดงซ้ำ)", async () => {
    await render({ status: { linked: true, passwordLogin: true }, flash: { state: "linked" } })
    expect(text("line-link-success")).toBe(LINE_LINK_SUCCESS_MESSAGE)
    expect(replace).toHaveBeenCalledWith("/th/account/profile", { scroll: false })
  })

  it("qa #818: line=linked แต่ยังไม่เชื่อมจริง → ไม่แสดงข้อความสำเร็จ (ปลอมผ่าน URL ไม่ได้)", async () => {
    await render({ status: { linked: false, passwordLogin: true }, flash: { state: "linked" } })
    expect(byTestId("line-link-success")).toBeNull()
  })

  it("ไม่มี query → ไม่เรียก router.replace", async () => {
    await render()
    expect(replace).not.toHaveBeenCalled()
  })

  it.each(["LINE_ALREADY_LINKED", "LINE_ID_TOKEN_INVALID", "LINE_LINK_BUSY", "failed"] as const)("%s → ข้อความไทยของ code", async (reason) => {
    await render({ flash: { state: "error", reason } })
    expect(text("line-link-error")).toBe(LINE_LINK_MESSAGES[reason])
    expect(replace).toHaveBeenCalledWith("/th/account/profile", { scroll: false })
  })
})

// LINE-8b (spec 11 กฎ 18, 20): Profile ของ portal ใช้ component เดียวกันด้วย actor `affiliate` — testid prefix `affiliate-`,
// ลิงก์ไปหน้า LINE ของ portal, scope note ของ portal และยกเลิกด้วย action ของ actor `affiliate`
describe("actor = affiliate", () => {
  beforeEach(() => {
    pathname = "/th/affiliate/profile"
  })

  it("ยังไม่เชื่อม: testid prefix affiliate- + ลิงก์ไปหน้า LINE ของ portal intent=link + scope note ของ portal; ไม่มี testid ของร้าน", async () => {
    await render({ actor: "affiliate" })
    expect(byTestId("affiliate-line-link-section")).not.toBeNull()
    expect(byTestId("line-link-section")).toBeNull()
    expect(byTestId("affiliate-line-link-status")!.getAttribute("data-linked")).toBe("false")
    expect(byTestId("affiliate-line-link-button")!.getAttribute("href")).toBe("/th/affiliate/line?intent=link")
    expect(text("affiliate-line-link-scope-note")).toBe(LINE_LINK_SCOPE_NOTES.affiliate)
    expect(byTestId("line-link-button")).toBeNull()
  })

  it("ร้าน: scope note ของร้านคงข้อความเดิม", async () => {
    pathname = "/th/account/profile"
    await render()
    expect(text("line-link-scope-note")).toBe(LINE_LINK_SCOPE_NOTES.customer)
  })

  it("เชื่อมแล้ว + มีรหัสผ่าน: ยืนยันใน AlertDialog → unlinkLineAccount('affiliate') ครั้งเดียว → ข้อความสำเร็จ", async () => {
    unlinkLineAccount.mockResolvedValue({ state: "success" })
    await render({ actor: "affiliate", status: { linked: true, passwordLogin: true } })
    await click("affiliate-line-unlink-button")
    expect(byTestId("affiliate-line-unlink-dialog")).not.toBeNull()
    await click("affiliate-line-unlink-confirm")
    expect(unlinkLineAccount).toHaveBeenCalledTimes(1)
    expect(unlinkLineAccount).toHaveBeenCalledWith("affiliate")
    expect(text("affiliate-line-link-success")).toBe(LINE_UNLINK_SUCCESS_MESSAGE)
    expect(refresh).toHaveBeenCalled()
  })

  it("ยกเลิกล้ม LINE_UNLINK_LAST_METHOD → ข้อความไทยใน dialog ของ portal", async () => {
    unlinkLineAccount.mockResolvedValue({ state: "error", reason: "LINE_UNLINK_LAST_METHOD" })
    await render({ actor: "affiliate", status: { linked: true, passwordLogin: true } })
    await click("affiliate-line-unlink-button")
    await click("affiliate-line-unlink-confirm")
    expect(text("affiliate-line-unlink-error")).toBe(LINE_LINK_MESSAGES.LINE_UNLINK_LAST_METHOD)
  })

  it("LINE อย่างเดียว → affiliate-line-unlink-blocked ไม่มีปุ่มยกเลิก", async () => {
    await render({ actor: "affiliate", status: { linked: true, passwordLogin: false } })
    expect(byTestId("affiliate-line-unlink-blocked")!.textContent).toMatch(/[฀-๿]/)
    expect(byTestId("affiliate-line-unlink-button")).toBeNull()
  })

  it("line=linked + เชื่อมจริง → ข้อความสำเร็จแล้วลบ query; ยังไม่เชื่อม → ไม่แสดง; line_error → ข้อความของ code", async () => {
    await render({ actor: "affiliate", status: { linked: true, passwordLogin: true }, flash: { state: "linked" } })
    expect(text("affiliate-line-link-success")).toBe(LINE_LINK_SUCCESS_MESSAGE)
    expect(replace).toHaveBeenCalledWith("/th/affiliate/profile", { scroll: false })
    act(() => root.unmount())
    root = createRoot(container)
    await render({ actor: "affiliate", status: { linked: false, passwordLogin: true }, flash: { state: "linked" } })
    expect(byTestId("affiliate-line-link-success")).toBeNull()
    act(() => root.unmount())
    root = createRoot(container)
    await render({ actor: "affiliate", flash: { state: "error", reason: "LINE_LINK_BUSY" } })
    expect(text("affiliate-line-link-error")).toBe(LINE_LINK_MESSAGES.LINE_LINK_BUSY)
  })
})
