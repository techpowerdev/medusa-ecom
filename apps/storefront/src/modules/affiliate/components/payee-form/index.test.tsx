// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { PortalPayeeResponse } from "@lib/util/affiliate-payee"

// KYC-6c2 (คำตัดสิน owner 2026-12-20 เรื่องเบอร์โทร; qa #928 D1): หน้าโปรไฟล์แสดงเบอร์ที่บันทึก (`+66…` E.164) เป็น `0…`
// ในช่องเดียวไม่มี prefix +66 — render ของจริง mock เฉพาะ server action และ loader ข้อมูลที่อยู่
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.mock("@lib/data/affiliate-portal", () => ({ saveAffiliatePayee: vi.fn() }))
vi.mock("@lib/thai-address", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@lib/thai-address")>()
  return { ...actual, preloadThaiAddress: () => Promise.resolve() }
})

import PayeeForm from "./index"

const RESPONSE: PortalPayeeResponse = {
  payee: {
    account_type: "individual",
    first_name: "แอน",
    last_name: "ใจดี",
    tax_id_last4: "1234",
    phone: "+66812345678",
    contact_email: "ann.contact@example.com",
    address: {
      address_line: "99/1",
      subdistrict: "พระบรมมหาราชวัง",
      district: "พระนคร",
      province: "กรุงเทพมหานคร",
      postal_code: "10200",
      manual: false,
    },
    documents: { id_card: null, bank_book: null },
    bank: { bank_code: "TH_KKB", bank_label: "กสิกรไทย", account_name: "แอน ใจดี", account_last4: "7890" },
    terms_accepted_at: "2026-12-20T00:00:00.000Z",
    terms_version: "2026-12-20",
    verification: { status: "pending_review", rejection_reason: null },
  },
  terms_current_version: "2026-12-20",
  missing: ["id_card_document", "bank_book_document", "verification"],
  ready_for_withdrawal: false,
}

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const phoneInput = () => document.body.querySelector('[data-testid="affiliate-payee-phone"]') as HTMLInputElement

describe("PayeeForm — เบอร์โทร (KYC-6c2)", () => {
  it.each([
    ["+66812345678", "0812345678"],
    ["+6621234567", "021234567"],
  ])("เบอร์ที่บันทึก %s → ช่องแสดง %s ไม่มี +66 ทั้งในค่าและ prefix", (stored, shown) => {
    act(() =>
      root.render(
        <PayeeForm
          countryCode="th"
          banks={[{ code: "TH_KKB", name_th: "กสิกรไทย" }]}
          response={{ ...RESPONSE, payee: { ...RESPONSE.payee!, phone: stored } }}
        />
      )
    )
    const input = phoneInput()
    expect(input.value).toBe(shown)
    expect((input.closest('[data-slot="field"]') as HTMLElement).textContent).not.toContain("+66")
  })

  it("ยังไม่มี profile → ช่องเบอร์ว่าง", () => {
    act(() => root.render(<PayeeForm countryCode="th" banks={[]} response={{ ...RESPONSE, payee: null }} />))
    expect(phoneInput().value).toBe("")
  })
})
