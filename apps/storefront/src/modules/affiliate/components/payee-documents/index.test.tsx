// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { PAYEE_DOCUMENT_MAX_BYTES } from "@lib/forms/payee-profile"

// KYC-6c1 (spec 13 กฎ 6, 13; AC-428): ส่วนเอกสารของหน้าโปรไฟล์ — ฟอร์มละไฟล์ `<form action>` + `<input type="file" name="file">` + hidden kind
// (progressive — ทำงานได้แม้ไม่มี JS; e2e ตรวจแบบปิด JS) · สถานะ = วันที่อัปโหลด ไม่มีรูป/ลิงก์ (portal ไม่มี route ดาวน์โหลด — กฎ 14)
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const h = vi.hoisted(() => ({ upload: vi.fn() }))
vi.mock("@lib/data/affiliate-portal", () => ({ uploadAffiliatePayeeDocument: (...a: unknown[]) => h.upload(...a) }))

import PayeeDocuments from "./index"

const THAI = /[฀-๿]/

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  h.upload.mockReset().mockResolvedValue(null)
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const byTestId = (id: string) => document.body.querySelector(`[data-testid="${id}"]`) as HTMLElement | null
const DOCS = { id_card: { mime: "image/png", uploaded_at: "2026-12-20T03:00:00.000Z" }, bank_book: null }

const render = (enabled = true) => act(() => root.render(<PayeeDocuments documents={DOCS} enabled={enabled} />))

const setFile = async (id: string, file: File) => {
  const input = byTestId(id) as HTMLInputElement
  await act(async () => {
    Object.defineProperty(input, "files", { configurable: true, value: [file] })
    input.dispatchEvent(new Event("change", { bubbles: true }))
  })
}
const submit = async (id: string) => {
  await act(async () => {
    byTestId(id)!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
  })
  await act(async () => {})
}

describe("PayeeDocuments (หน้าโปรไฟล์)", () => {
  it("ฟอร์มละไฟล์: input type=file name=file + hidden kind + ปุ่มอัปโหลด; คำแนะนำบัตร (PDPA)", () => {
    render()
    for (const [kind, prefix] of [
      ["id_card", "affiliate-payee-id-card"],
      ["bank_book", "affiliate-payee-bank-book"],
    ]) {
      const form = byTestId(`${prefix}-upload-form`) as HTMLFormElement
      expect(form?.tagName).toBe("FORM")
      const input = byTestId(`${prefix}-file`) as HTMLInputElement
      expect(form.contains(input)).toBe(true)
      expect(input.type).toBe("file")
      expect(input.name).toBe("file")
      expect(input.accept).toBe("image/jpeg,image/png,application/pdf")
      expect((form.querySelector('input[type="hidden"][name="kind"]') as HTMLInputElement).value).toBe(kind)
      expect(byTestId(`${prefix}-upload`)?.textContent).toMatch(THAI)
    }
    expect(byTestId("affiliate-payee-id-card-hint")?.textContent).toContain("ปิดทับช่องศาสนา")
  })

  it("สถานะ: อัปแล้ว = วันที่ (ไม่มีรูป/ลิงก์ในหน้า), ยังไม่อัป = ข้อความไทย", () => {
    render()
    expect(byTestId("affiliate-payee-id-card-status")?.textContent).toMatch(/\d/)
    expect(byTestId("affiliate-payee-bank-book-status")?.textContent).toContain("ยังไม่ได้อัปโหลด")
    const section = byTestId("affiliate-payee-documents")!
    expect(section.querySelector("img, a, iframe, object, embed")).toBeNull()
  })

  it("ไฟล์ > 10 MB → error ไทยใต้ช่อง ไม่เรียก server action; GIF → error ไทย", async () => {
    render()
    await setFile("affiliate-payee-id-card-file", new File([new Uint8Array(PAYEE_DOCUMENT_MAX_BYTES + 1)], "a.png", { type: "image/png" }))
    await submit("affiliate-payee-id-card-upload-form")
    expect(h.upload).not.toHaveBeenCalled()
    expect(byTestId("affiliate-payee-id-card-file-error")?.textContent).toContain("10 MB")

    await setFile("affiliate-payee-bank-book-file", new File(["x"], "a.gif", { type: "image/gif" }))
    await submit("affiliate-payee-bank-book-upload-form")
    expect(h.upload).not.toHaveBeenCalled()
    expect(byTestId("affiliate-payee-bank-book-file-error")?.textContent).toMatch(/JPG, PNG หรือ PDF/)
  })

  it("PNG ที่ถูกต้อง → server action ครั้งเดียวด้วย FormData kind + file", async () => {
    render()
    await setFile("affiliate-payee-bank-book-file", new File(["x"], "b.png", { type: "image/png" }))
    await submit("affiliate-payee-bank-book-upload-form")
    expect(h.upload).toHaveBeenCalledTimes(1)
    const fd = h.upload.mock.calls[0][1] as FormData
    expect(fd.get("kind")).toBe("bank_book")
    expect(fd.get("file")).toBeInstanceOf(File)
  })

  it("ยังไม่มี profile (enabled=false) → ช่อง/ปุ่ม disabled + ข้อความให้บันทึกข้อมูลก่อน", () => {
    render(false)
    expect((byTestId("affiliate-payee-id-card-file") as HTMLInputElement).matches(":disabled")).toBe(true)
    expect((byTestId("affiliate-payee-bank-book-upload") as HTMLButtonElement).matches(":disabled")).toBe(true)
    expect(byTestId("affiliate-payee-documents-locked")?.textContent).toMatch(THAI)
  })
})
