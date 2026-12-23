// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { FAKE_TAX_ID, registerFormData, VALID_REGISTER_FIELDS } from "@lib/forms/affiliate-register.fixtures"
import { affiliateRegisterFormSchema, affiliateRegisterSchema } from "@lib/forms/affiliate"
import { formDataToObject, toFieldErrors } from "@lib/forms/form-data"
import { PAYEE_DOCUMENT_MAX_BYTES } from "@lib/forms/payee-profile"

// KYC-6b (spec 13 AC-422, กฎ 2, 3, 5, 6, 16, 18): ฟอร์มสมัคร affiliate แบบใหม่ — schema zod/mini ตัวเดียว client/server (ADR-043)
// + render ของจริง (RHF, Field, Checkbox/RadioGroup/Select ของ shadcn) mock เฉพาะ server action และ loader ข้อมูลที่อยู่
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
  affiliateRegister: (...a: unknown[]) => h.action(...a),
  uploadAffiliatePayeeDocument: (...a: unknown[]) => h.upload(...a),
  finishAffiliateRegistration: (...a: unknown[]) => h.finish(...a),
}))
vi.mock("@lib/thai-address", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@lib/thai-address")>()
  return { ...actual, preloadThaiAddress: () => h.preload() }
})

import AffiliateRegisterForm from "./index"

const THAI = /[฀-๿]/
const BANKS = [
  { code: "TH_BBL", name_th: "กรุงเทพ" },
  { code: "TH_KKB", name_th: "กสิกรไทย" },
]

const errorsOf = (overrides: Record<string, string | null>) => {
  const r = affiliateRegisterSchema.safeParse(formDataToObject(registerFormData(overrides)))
  return r.success ? {} : toFieldErrors(r.error)
}
const parsed = (overrides: Record<string, string | null> = {}) =>
  affiliateRegisterSchema.parse(formDataToObject(registerFormData(overrides)))

describe("affiliateRegisterSchema — ข้อมูลผู้รับเงิน (เหมือน AC-418 ของ backend)", () => {
  it("ครบ → ผ่าน และ output เป็นค่าที่ normalize แล้ว (ส่ง body ใหม่ตามกฎ 18)", () => {
    expect(errorsOf({})).toEqual({})
    const out = parsed()
    expect(out.phone).toBe("+66812345678")
    expect(out.tax_id).toBe(VALID_REGISTER_FIELDS.tax_id)
    expect(out.bank).toEqual({ bank_code: "TH_KKB", account_number: "1234567890", account_name: "แอน ใจดี" })
    expect(out.address.manual).toBe(false)
    expect(out.account_type).toBe("individual")
  })

  it.each([
    ["081-234-5678", "+66812345678"],
    ["812345678", "+66812345678"],
    ["+66812345678", "+66812345678"],
    ["02 123 4567", "+6621234567"],
  ])("เบอร์ %s → %s", (phone, expected) => {
    expect(parsed({ phone }).phone).toBe(expected)
  })

  it.each(["12345", "+66081234567", "abc"])("เบอร์ %s → error ใต้ช่องเบอร์", (phone) => {
    expect(errorsOf({ phone }).phone).toMatch(THAI)
  })

  it("ชื่อ/นามสกุล 51 code point หรือมีตัวเลข → error; 50 ผ่าน; ว่าง → กรุณากรอก", () => {
    expect(errorsOf({ first_name: "ก".repeat(51) }).first_name).toMatch(THAI)
    expect(errorsOf({ last_name: "ใจดี2" }).last_name).toMatch(THAI)
    expect(errorsOf({ first_name: "แอน๑" }).first_name).toMatch(THAI)
    expect(errorsOf({ first_name: "ก".repeat(50), last_name: "ข".repeat(50) })).toEqual({})
    expect(errorsOf({ first_name: "  " }).first_name).toBe("กรุณากรอกชื่อ")
    expect(errorsOf({ last_name: "" }).last_name).toBe("กรุณากรอกนามสกุล")
  })

  it("tax_id: check digit ผิด/12 หลัก → error; มีขีด/ช่องว่างตัดแล้วผ่าน", () => {
    const good = VALID_REGISTER_FIELDS.tax_id
    const wrong = `${good.slice(0, 12)}${(Number(good[12]) + 1) % 10}`
    expect(errorsOf({ tax_id: wrong }).tax_id).toMatch(THAI)
    expect(errorsOf({ tax_id: good.slice(0, 12) }).tax_id).toMatch(THAI)
    expect(parsed({ tax_id: `${good.slice(0, 1)}-${good.slice(1, 5)} ${good.slice(5)}` }).tax_id).toBe(good)
  })

  it("บัญชี: ไม่เลือกธนาคาร / เลข 9 หลัก / ชื่อบัญชีว่าง → error ใต้ช่องของก้อน bank", () => {
    expect(errorsOf({ "bank.bank_code": "" })["bank.bank_code"]).toBe("กรุณาเลือกธนาคาร")
    expect(errorsOf({ "bank.account_number": "123456789" })["bank.account_number"]).toMatch(THAI)
    expect(errorsOf({ "bank.account_number": "1234567890123" })["bank.account_number"]).toMatch(THAI)
    expect(errorsOf({ "bank.account_name": " " })["bank.account_name"]).toBe("กรุณากรอกชื่อบัญชี")
  })

  it("ไม่ติ๊กข้อตกลง → error ที่ terms; อีเมลติดต่อว่าง/ผิดรูปแบบ → error ที่ contact_email", () => {
    expect(errorsOf({ terms: null }).terms).toMatch(THAI)
    expect(errorsOf({ contact_email: "" }).contact_email).toBe("กรุณากรอกอีเมลติดต่อ")
    expect(errorsOf({ contact_email: "abc" }).contact_email).toMatch(THAI)
  })

  it("review #922 nit 1: อีเมลติดต่อตรวจแบบ isEmail ของ backend (โดเมนต้องมี TLD ≥ 2 ตัวอักษร) → error ใต้ช่อง ไม่ใช่ระดับฟอร์ม", () => {
    for (const contact_email of ["me@gmail", "me@gmail.c", "me@localhost"]) {
      expect(errorsOf({ contact_email }).contact_email, contact_email).toMatch(THAI)
    }
    expect(errorsOf({ contact_email: "me@gmail.co" })).toEqual({})
    expect(errorsOf({ contact_email: " Me.Contact@Example.CO.TH " })).toEqual({})
  })

  it("ประเภทบัญชีนิติบุคคล → error (v1 รับเฉพาะบุคคลธรรมดา — กฎ 1)", () => {
    expect(errorsOf({ account_type: "business" }).account_type).toMatch(THAI)
  })

  it("schema ของ client (เอกสาร): ไม่เลือกไฟล์ / ชนิดอื่น / ใหญ่เกิน 10 MB → error; JPG/PNG/PDF ≤ 10 MB ผ่าน", () => {
    const base = { ...formDataToObject(registerFormData()), terms: true }
    const file = (type: string, size = 10) => new File([new Uint8Array(size)], "doc", { type })
    const docErrors = (id_card: File | null, bank_book: File | null) => {
      const r = affiliateRegisterFormSchema.safeParse({ ...base, documents: { id_card, bank_book } })
      return r.success ? {} : toFieldErrors(r.error)
    }
    expect(docErrors(file("image/png"), file("application/pdf"))).toEqual({})
    expect(docErrors(file("image/jpeg", PAYEE_DOCUMENT_MAX_BYTES), file("image/png"))).toEqual({})
    expect(docErrors(null, file("image/png"))["documents.id_card"]).toMatch(THAI)
    expect(docErrors(file("image/gif"), file("image/png"))["documents.id_card"]).toMatch(THAI)
    expect(docErrors(file("image/png"), file("image/png", PAYEE_DOCUMENT_MAX_BYTES + 1))["documents.bank_book"]).toMatch(THAI)
    expect(docErrors(file("image/png"), file("image/png", 0))["documents.bank_book"]).toMatch(THAI)
  })

  it("review #922 nit 5: ไฟล์ 0 ไบต์ → ข้อความว่าไฟล์ว่าง (ไม่ใช่ \"ไม่เกิน 10 MB\"); ใหญ่เกิน → ข้อความขนาด", () => {
    const base = { ...formDataToObject(registerFormData()), terms: true }
    const file = (size: number) => new File([new Uint8Array(size)], "doc", { type: "image/png" })
    const bankBookError = (bank_book: File) => {
      const r = affiliateRegisterFormSchema.safeParse({ ...base, documents: { id_card: file(10), bank_book } })
      return r.success ? undefined : toFieldErrors(r.error)["documents.bank_book"]
    }
    expect(bankBookError(file(0))).toMatch(/ว่าง/)
    expect(bankBookError(file(0))).not.toMatch(/10 MB/)
    expect(bankBookError(file(PAYEE_DOCUMENT_MAX_BYTES + 1))).toMatch(/10 MB/)
  })
})

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  h.action.mockReset()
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
  vi.useRealTimers()
})

const byTestId = (id: string) => document.body.querySelector(`[data-testid="${id}"]`) as HTMLElement | null
const flush = () => act(async () => {})
const element = <AffiliateRegisterForm countryCode="th" banks={BANKS} termsVersion="2026-12-20" />
const render = () => act(() => root.render(element))
const submit = async () => {
  await act(async () => {
    byTestId("affiliate-register-form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
  })
  await flush()
}
const setFiles = async (id: string, files: File[]) => {
  const input = byTestId(id) as HTMLInputElement
  await act(async () => {
    Object.defineProperty(input, "files", { configurable: true, value: files })
    input.dispatchEvent(new Event("change", { bubbles: true }))
  })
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

/** กรอกครบทุกช่อง (ที่อยู่แบบกรอกเอง — jsdom ไม่โหลด dataset) */
async function fillAll() {
  const text: [string, string][] = [
    ["affiliate-register-email", "ann@example.com"],
    ["affiliate-register-password", "secret-pass-123"],
    ["affiliate-register-code", "ann-reg"],
    ["affiliate-payee-first-name", "แอน"],
    ["affiliate-payee-last-name", "ใจดี"],
    ["affiliate-payee-tax-id", FAKE_TAX_ID],
    ["affiliate-payee-phone", "0812345678"],
    ["affiliate-payee-email", "ann.contact@example.com"],
    ["affiliate-payee-bank-account-name", "แอน ใจดี"],
    ["affiliate-payee-bank-account-number", "1234567890"],
  ]
  for (const [id, value] of text) await type(id, value)
  await click(byTestId("affiliate-payee-address-manual")!)
  await type("affiliate-payee-address-line", "99/1 ซอยทดสอบ")
  await type("affiliate-payee-subdistrict", "บ้านทดสอบ")
  await type("affiliate-payee-district", "เมืองทดสอบ")
  await type("affiliate-payee-province", "ตาก")
  await type("affiliate-payee-postal-code", "63000")
  await click(byTestId("affiliate-payee-bank-code")!)
  const option = [...document.body.querySelectorAll<HTMLElement>('[data-testid="affiliate-payee-bank-code-option"]')].find(
    (el) => el.dataset.value === "TH_KKB"
  )
  await click(option!)
  for (const id of ["affiliate-payee-id-card-file", "affiliate-payee-bank-book-file"]) {
    await setFiles(id, [new File(["x"], "doc.png", { type: "image/png" })])
  }
  await click(byTestId("affiliate-payee-terms")!)
}

describe("AffiliateRegisterForm (render จริง)", () => {
  // XP-N40 (spec 12 กฎ 46, AC-531 (2)): สมัครผ่านแล้วอัปเอกสารค้าง (upload.uploading) → ปุ่มส่ง aria-busy + disabled + "กำลังอัปโหลดเอกสาร…"
  it("ระหว่างอัปโหลดเอกสารหลังสมัคร → ปุ่ม affiliate-register-submit aria-busy=\"true\" + disabled + ข้อความกำลังอัปโหลด", async () => {
    h.action.mockResolvedValue({ registered: true })
    let release!: () => void
    h.upload.mockImplementationOnce(
      () => new Promise((resolve) => (release = () => resolve({ uploaded: { kind: "id_card", uploaded_at: "x" } })))
    )
    h.upload.mockResolvedValueOnce({ uploaded: { kind: "bank_book", uploaded_at: "x" } })
    render()
    await fillAll()
    await submit()
    expect(h.action).toHaveBeenCalledTimes(1)
    const button = byTestId("affiliate-register-submit") as HTMLButtonElement
    expect(button.textContent).toContain("กำลังอัปโหลดเอกสาร…")
    expect(button.getAttribute("aria-busy")).toBe("true")
    expect(button.disabled).toBe(true)
    await act(async () => release())
    await flush()
    expect(h.finish).toHaveBeenCalledWith({ countryCode: "th", returnTo: null, uploaded: true })
  })

  it("ชื่อ/นามสกุลเป็นสองช่องมี label + เครื่องหมายบังคับ; อีเมลติดต่อว่างเริ่มต้น; ลิงก์ข้อตกลงไป /th/affiliate/terms แท็บใหม่", async () => {
    render()
    for (const id of ["affiliate-payee-first-name", "affiliate-payee-last-name"]) {
      const input = byTestId(id) as HTMLInputElement
      const label = document.body.querySelector(`label[for="${input.id}"]`)
      expect(label?.textContent, id).toMatch(THAI)
      expect(label?.querySelector('[aria-hidden="true"]')?.textContent, `${id} required mark`).toBe("*")
    }
    expect((byTestId("affiliate-payee-email") as HTMLInputElement).value).toBe("")
    const link = byTestId("affiliate-payee-terms-link") as HTMLAnchorElement
    expect(link.getAttribute("href")).toBe("/th/affiliate/terms")
    expect(link.target).toBe("_blank")
    expect(byTestId("affiliate-payee-address-attribution")?.textContent).toContain("GeoThai")
    expect(byTestId("affiliate-payee-id-card-hint")?.textContent).toContain("ปิดทับช่องศาสนา")
    expect((byTestId("affiliate-payee-id-card-file") as HTMLInputElement).accept).toBe("image/jpeg,image/png,application/pdf")
  })

  it("KYC-6c2 (คำตัดสิน owner 2026-12-20): ช่องเบอร์โทรไม่มี prefix +66 ใน UI — กรอกแบบ 0XXXXXXXXX ตรงในช่องเดียว", async () => {
    render()
    const phone = byTestId("affiliate-payee-phone") as HTMLInputElement
    const field = phone.closest('[data-slot="field"]') as HTMLElement
    expect(field.textContent).not.toContain("+66")
    expect(phone.closest('[data-slot="input-group"]')).toBeNull()
    expect(phone.value).toBe("")
  })

  it("ส่งฟอร์มว่าง → action ไม่ถูกเรียก, error ไทยใต้ช่อง (ชื่อ, นามสกุล, อีเมลติดต่อ, ข้อตกลง, เอกสาร)", async () => {
    render()
    await submit()
    expect(h.action).not.toHaveBeenCalled()
    for (const id of [
      "affiliate-payee-first-name-error",
      "affiliate-payee-last-name-error",
      "affiliate-payee-tax-id-error",
      "affiliate-payee-phone-error",
      "affiliate-payee-email-error",
      "affiliate-payee-terms-error",
      "affiliate-payee-id-card-file-error",
      "affiliate-payee-bank-book-file-error",
      "affiliate-payee-address-error",
      "affiliate-register-code-error",
    ]) {
      expect(byTestId(id)?.textContent, id).toMatch(THAI)
    }
  })

  it("ไฟล์ชนิดอื่น → error ใต้ช่องไฟล์; ไฟล์ที่ถูกต้อง → สถานะเลือกแล้ว และช่องไฟล์ไม่มี name (ไม่ส่งไฟล์ใน FormData ของการสมัคร — อัปทีละไฟล์หลังสมัคร KYC-6c1)", async () => {
    render()
    await setFiles("affiliate-payee-id-card-file", [new File(["x"], "a.gif", { type: "image/gif" })])
    await setFiles("affiliate-payee-bank-book-file", [new File(["x"], "b.png", { type: "image/png" })])
    await submit()
    expect(byTestId("affiliate-payee-id-card-file-error")?.textContent).toMatch(/JPG|PNG|PDF/)
    expect(byTestId("affiliate-payee-bank-book-file-error")).toBeNull()
    expect(byTestId("affiliate-payee-bank-book-status")?.textContent).toMatch(THAI)
    // KYC-6c1: มีขั้นอัปโหลดหลังสมัครแล้ว — สถานะบอกตามจริงว่าอัปโหลดหลังกดสมัคร (review #922 nit 5)
    expect(byTestId("affiliate-payee-bank-book-status")?.textContent).toContain("เลือกไฟล์แล้ว")
    expect(byTestId("affiliate-payee-bank-book-status")?.textContent).toMatch(/หลังกดสมัคร/)
    expect(byTestId("affiliate-payee-id-card-file")?.getAttribute("name")).toBeNull()
    expect(byTestId("affiliate-payee-bank-book-file")?.getAttribute("name")).toBeNull()
  })

  it("prefetch ข้อมูลที่อยู่ตอน idle หลัง mount (กฎ 15 การโหลด (1))", async () => {
    vi.useFakeTimers()
    const ric = window.requestIdleCallback
    // jsdom ไม่มี requestIdleCallback → ใช้ setTimeout 1 วิ
    ;(window as { requestIdleCallback?: unknown }).requestIdleCallback = undefined
    render()
    expect(h.preload).not.toHaveBeenCalled()
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(h.preload).toHaveBeenCalledTimes(1)
    ;(window as { requestIdleCallback?: unknown }).requestIdleCallback = ric
  })

  it("HTML จาก server: <noscript> affiliate-register-js-required อยู่ในฟอร์มก่อนช่องแรก และ <form method=\"post\">", () => {
    const html = renderToString(element)
    expect(html).toMatch(/<form[^>]*method="post"[^>]*data-testid="affiliate-register-form"|<form[^>]*data-testid="affiliate-register-form"[^>]*method="post"/)
    const noscript = html.indexOf('data-testid="affiliate-register-js-required"')
    expect(noscript).toBeGreaterThan(html.indexOf('data-testid="affiliate-register-form"'))
    expect(noscript).toBeLessThan(html.indexOf("<input"))
    const noscriptHtml = html.slice(html.indexOf("<noscript>"), html.indexOf("</noscript>"))
    expect(noscriptHtml.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim()).toBe("ต้องเปิด JavaScript เพื่อสมัคร")
  })
})
