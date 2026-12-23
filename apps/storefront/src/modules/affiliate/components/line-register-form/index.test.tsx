// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { FAKE_TAX_ID } from "@lib/forms/affiliate-register.fixtures"
import { formDataToObject } from "@lib/forms/form-data"

// KYC-6b1 (spec 13 AC-444, กฎ 2–5, 16, 18b; spec 11 กฎ 16 + หมายเหตุ AC-340): ฟอร์มสมัคร affiliate ด้วย LINE ใช้ช่องผู้รับเงินชุดเดียวกับหน้าสมัคร
// ไม่มีอีเมล/รหัสผ่านบัญชี (identity มีอีเมลแล้ว), ชื่อ/นามสกุลว่างเริ่มต้น (ไม่ prefill ชื่อ LINE — ต้องเป็นชื่อตามบัตร)
// render ของจริง (RHF, Field, Checkbox/RadioGroup/Select ของ shadcn) mock เฉพาะ server action และ loader ข้อมูลที่อยู่
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Element.prototype.scrollIntoView ??= () => {}
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.releasePointerCapture ??= () => {}

const h = vi.hoisted(() => ({ action: vi.fn(), preload: vi.fn(), upload: vi.fn(), finish: vi.fn() }))
vi.mock("@lib/data/affiliate-portal", () => ({
  registerAffiliateWithLine: (...a: unknown[]) => h.action(...a),
  uploadAffiliatePayeeDocument: (...a: unknown[]) => h.upload(...a),
  finishAffiliateRegistration: (...a: unknown[]) => h.finish(...a),
}))
vi.mock("@lib/thai-address", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@lib/thai-address")>()
  return { ...actual, preloadThaiAddress: () => h.preload() }
})

import AffiliateLineRegisterForm from "./index"

const THAI = /[฀-๿]/
const BANKS = [
  { code: "TH_BBL", name_th: "กรุงเทพ" },
  { code: "TH_KKB", name_th: "กสิกรไทย" },
]
const LINE_EMAIL = "line-user@example.com"

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  h.action.mockReset().mockResolvedValue(null)
  h.preload.mockReset().mockResolvedValue(undefined)
  h.upload.mockReset()
  h.finish.mockReset().mockResolvedValue(undefined)
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const byTestId = (id: string) => document.body.querySelector(`[data-testid="${id}"]`) as HTMLElement | null
const flush = () => act(async () => {})
const element = (
  <AffiliateLineRegisterForm
    countryCode="th"
    returnTo="/th/affiliate/payouts"
    email={LINE_EMAIL}
    banks={BANKS}
    termsVersion="2026-12-20"
  />
)
const render = () => act(() => root.render(element))
const submit = async () => {
  await act(async () => {
    byTestId("affiliate-line-register-form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
  })
  await flush()
}
const click = async (el: HTMLElement) => {
  await act(async () => {
    el.click()
  })
}
const type = async (id: string, value: string) => {
  const input = byTestId(id) as HTMLInputElement
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
}
const setFile = async (id: string) => {
  const input = byTestId(id) as HTMLInputElement
  await act(async () => {
    Object.defineProperty(input, "files", { configurable: true, value: [new File(["x"], "doc.png", { type: "image/png" })] })
    input.dispatchEvent(new Event("change", { bubbles: true }))
  })
}

/** กรอกครบทุกช่อง (ที่อยู่แบบกรอกเอง — jsdom ไม่โหลด dataset) ยกเว้น key ใน `skip` */
async function fillAll(skip: string[] = []) {
  const text: [string, string][] = [
    ["affiliate-line-complete-code", "ann-line"],
    ["affiliate-payee-first-name", "แอน"],
    ["affiliate-payee-last-name", "ใจดี"],
    ["affiliate-payee-tax-id", FAKE_TAX_ID],
    ["affiliate-payee-phone", "0812345678"],
    ["affiliate-payee-email", "ann.contact@example.com"],
    ["affiliate-payee-bank-account-name", "แอน ใจดี"],
    ["affiliate-payee-bank-account-number", "1234567890"],
  ]
  for (const [id, value] of text) if (!skip.includes(id)) await type(id, value)
  await click(byTestId("affiliate-payee-address-manual")!)
  await type("affiliate-payee-address-line", "99/1 ซอยทดสอบ")
  await type("affiliate-payee-subdistrict", "บ้านทดสอบ")
  await type("affiliate-payee-district", "เมืองทดสอบ")
  await type("affiliate-payee-province", "ตาก")
  await type("affiliate-payee-postal-code", "63000")
  if (!skip.includes("bank")) {
    await click(byTestId("affiliate-payee-bank-code")!)
    const option = [...document.body.querySelectorAll<HTMLElement>('[data-testid="affiliate-payee-bank-code-option"]')].find(
      (el) => el.dataset.value === "TH_KKB"
    )
    await click(option!)
  }
  for (const id of ["affiliate-payee-id-card-file", "affiliate-payee-bank-book-file"]) if (!skip.includes(id)) await setFile(id)
  if (!skip.includes("terms")) await click(byTestId("affiliate-payee-terms")!)
}

describe("AffiliateLineRegisterForm (render จริง — AC-444)", () => {
  it("ช่องชุดเดียวกับหน้าสมัคร (affiliate-payee-*) ไม่มีช่องอีเมล/รหัสผ่านบัญชี; ชื่อ/นามสกุลว่างเริ่มต้น; แสดงอีเมลของ identity", async () => {
    render()
    for (const id of [
      "affiliate-payee-account-type",
      "affiliate-payee-first-name",
      "affiliate-payee-last-name",
      "affiliate-payee-tax-id",
      "affiliate-payee-address-line",
      "affiliate-payee-address-search",
      "affiliate-payee-address-attribution",
      "affiliate-payee-phone",
      "affiliate-payee-email",
      "affiliate-payee-bank-account-name",
      "affiliate-payee-bank-code",
      "affiliate-payee-bank-account-number",
      "affiliate-payee-id-card-file",
      "affiliate-payee-id-card-hint",
      "affiliate-payee-bank-book-file",
      "affiliate-payee-terms",
      "affiliate-payee-terms-link",
      "affiliate-line-complete-code",
      "affiliate-line-complete-submit",
    ]) {
      expect(byTestId(id), id).not.toBeNull()
    }
    expect((byTestId("affiliate-payee-first-name") as HTMLInputElement).value).toBe("")
    expect((byTestId("affiliate-payee-last-name") as HTMLInputElement).value).toBe("")
    expect((byTestId("affiliate-payee-email") as HTMLInputElement).value).toBe("")
    expect(byTestId("affiliate-register-email")).toBeNull()
    expect(byTestId("affiliate-register-password")).toBeNull()
    expect(byTestId("affiliate-line-complete-name")).toBeNull()
    expect(document.body.querySelector('input[type="password"]')).toBeNull()
    expect(byTestId("affiliate-line-complete-email")?.textContent).toBe(LINE_EMAIL)
    expect(byTestId("affiliate-payee-terms-link")?.getAttribute("href")).toBe("/th/affiliate/terms")
  })

  it("ไม่มี <noscript> (ล็อกอินด้วย LINE ต้องมี JS อยู่แล้ว — spec 11 Out of scope)", () => {
    const html = renderToString(element)
    expect(html).not.toContain("<noscript")
    expect(html).not.toContain("affiliate-register-js-required")
  })

  it("ส่งฟอร์มว่าง → action ไม่ถูกเรียก, error ไทยใต้ทุกช่องบังคับ", async () => {
    render()
    await submit()
    expect(h.action).not.toHaveBeenCalled()
    for (const id of [
      "affiliate-line-complete-code-error",
      "affiliate-payee-first-name-error",
      "affiliate-payee-last-name-error",
      "affiliate-payee-tax-id-error",
      "affiliate-payee-phone-error",
      "affiliate-payee-email-error",
      "affiliate-payee-address-error",
      "affiliate-payee-bank-code-error",
      "affiliate-payee-id-card-file-error",
      "affiliate-payee-bank-book-file-error",
      "affiliate-payee-terms-error",
    ]) {
      expect(byTestId(id)?.textContent, id).toMatch(THAI)
    }
  })

  it.each([
    ["ไม่ติ๊กข้อตกลง", "terms", "affiliate-payee-terms-error"],
    ["เว้นนามสกุล", "affiliate-payee-last-name", "affiliate-payee-last-name-error"],
    ["ไม่เลือกธนาคาร", "bank", "affiliate-payee-bank-code-error"],
    ["ไม่เลือกรูปสมุดบัญชี", "affiliate-payee-bank-book-file", "affiliate-payee-bank-book-file-error"],
  ])("กรอกครบยกเว้น %s → action ไม่ถูกเรียก และ error ใต้ช่องนั้นเท่านั้น", async (_name, skip, errorId) => {
    render()
    await fillAll([skip])
    await submit()
    expect(h.action).not.toHaveBeenCalled()
    expect(byTestId(errorId)?.textContent).toMatch(THAI)
    expect(document.body.querySelectorAll('[data-slot="field-error"]')).toHaveLength(1)
  })

  it("กรอกครบ → action ถูกเรียกครั้งเดียวด้วย FormData ชุดใหม่ (ไม่มี name/email/password, มี hidden country_code + version ข้อตกลง, ไม่มีไฟล์)", async () => {
    render()
    await fillAll()
    await submit()
    expect(h.action).toHaveBeenCalledTimes(1)
    const formData = h.action.mock.calls[0][1] as FormData
    const values = formDataToObject(formData) as Record<string, unknown>
    expect(values).toMatchObject({
      country_code: "th",
      code: "ann-line",
      first_name: "แอน",
      last_name: "ใจดี",
      accept_terms_version: "2026-12-20",
      bank: { bank_code: "TH_KKB" },
      address: { manual: "true", province: "ตาก" },
    })
    for (const key of ["name", "email", "password"]) expect(values, key).not.toHaveProperty(key)
    expect([...formData.values()].some((v) => typeof v !== "string"), "ไม่มีไฟล์ใน FormData").toBe(false)
  })

  // KYC-6c1 (spec 13 กฎ 6 หน้าสมัคร): สมัครสำเร็จ → อัปเอกสารทีละไฟล์ผ่าน server action (ปุ่มแสดง "กำลังอัปโหลดเอกสาร…") → ปิดขั้นด้วย
  // finishAffiliateRegistration (สำเร็จทั้งสอง = portal; ใบใดล้ม = หน้าโปรไฟล์ + notice retry)
  it("สมัครสำเร็จ → อัปเอกสาร id_card แล้ว bank_book (FormData kind + file) ระหว่างนั้นปุ่มแสดงกำลังอัปโหลด → finish uploaded=true", async () => {
    h.action.mockResolvedValue({ registered: true })
    let release!: () => void
    h.upload.mockImplementationOnce(
      () => new Promise((resolve) => (release = () => resolve({ uploaded: { kind: "id_card", uploaded_at: "x" } })))
    )
    h.upload.mockResolvedValueOnce({ uploaded: { kind: "bank_book", uploaded_at: "x" } })
    render()
    await fillAll()
    await submit()
    expect(byTestId("affiliate-line-complete-submit")?.textContent).toContain("กำลังอัปโหลดเอกสาร…")
    // XP-N40 (spec 12 กฎ 46, AC-531 (2)): ระหว่างอัปโหลดปุ่มบอก assistive tech ว่ากำลังทำงาน
    expect(byTestId("affiliate-line-complete-submit")?.getAttribute("aria-busy")).toBe("true")
    expect((byTestId("affiliate-line-complete-submit") as HTMLButtonElement).disabled).toBe(true)
    await act(async () => release())
    await flush()
    expect(h.upload.mock.calls.map(([, fd]) => (fd as FormData).get("kind"))).toEqual(["id_card", "bank_book"])
    expect((h.upload.mock.calls[0][1] as FormData).get("file")).toBeInstanceOf(File)
    expect(h.finish).toHaveBeenCalledWith({ countryCode: "th", returnTo: "/th/affiliate/payouts", uploaded: true })
  })

  it.each([
    ["ใบแรกได้ error", () => h.upload.mockResolvedValue({ error: "x" })],
    ["ใบที่สอง throw (server action 500)", () => h.upload.mockResolvedValueOnce({ uploaded: {} }).mockRejectedValueOnce(new Error("500"))],
  ])("อัปเอกสารล้ม (%s) → finish uploaded=false (หน้าโปรไฟล์ + notice retry)", async (_n, arrange) => {
    h.action.mockResolvedValue({ registered: true })
    arrange()
    render()
    await fillAll()
    await submit()
    await flush()
    expect(h.finish).toHaveBeenCalledWith({ countryCode: "th", returnTo: "/th/affiliate/payouts", uploaded: false })
  })

  it("สมัครไม่สำเร็จ (error) → ไม่อัปโหลด ไม่ finish", async () => {
    h.action.mockResolvedValue({ error: "สมัครไม่สำเร็จ" })
    render()
    await fillAll()
    await submit()
    expect(h.upload).not.toHaveBeenCalled()
    expect(h.finish).not.toHaveBeenCalled()
  })
})
