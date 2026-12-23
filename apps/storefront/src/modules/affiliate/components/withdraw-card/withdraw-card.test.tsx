// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { PortalPayout, PortalWithdrawable } from "@lib/data/affiliate-portal"

// XP-9 (spec 12 กฎ 3–6, 14; AC-387, AC-388): การ์ดถอนของ portal — render component จริง (Card/AlertDialog ของ shadcn จริง)
// mock เฉพาะ server action + router
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const requestAffiliateWithdrawal = vi.fn()
const refresh = vi.fn()
vi.mock("@lib/data/affiliate-portal", () => ({
  requestAffiliateWithdrawal: (...a: unknown[]) => requestAffiliateWithdrawal(...a),
}))
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }))
// nit #928 ข้อ 5: ลิงก์ไปหน้าโปรไฟล์ใช้ LocalizedClientLink (เติมรหัสประเทศจาก URL + client navigation) — mock ให้เห็นว่าใช้ตัวนี้
vi.mock("@modules/common/components/localized-client-link", () => ({
  default: ({ href, children, ...props }: { href: string; children?: React.ReactNode }) => (
    <a href={`/th${href}`} data-localized-link="" {...props}>
      {children}
    </a>
  ),
}))

import WithdrawCard from "./index"
import {
  decimalLessThan,
  destinationText,
  errorDuplicatesNotice,
  formatMoney,
  payoutFailureMessage,
  payoutStatusLabel,
  WITHDRAW_ERROR_MESSAGES,
  withdrawNoticeMessage,
  withdrawNoticeReason,
} from "./messages"

const THAI = /[฀-๿]/
// กฎ 34 (owner 2026-12-19): "••••" กับ 4 ตัวท้ายคั่นด้วย U+00A0 ไม่ตัดบรรทัดแยกกัน
const NBSP = String.fromCharCode(0xa0)

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  requestAffiliateWithdrawal.mockReset()
  refresh.mockReset()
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

const quote = (over: Partial<PortalWithdrawable> = {}): PortalWithdrawable => ({
  enabled: true,
  amount: "530",
  fee: "15",
  wht_rate: "0",
  wht_amount: "0",
  net_amount: "515",
  currency_code: "thb",
  minimum: "500",
  maximum_net: "2000000",
  payout_ready: true,
  destination_hint: { label: "กสิกรไทย", account_last4: "7890" },
  open_payout_id: null,
  ...over,
})

const render = (withdrawable: PortalWithdrawable) =>
  act(() => root.render(<WithdrawCard withdrawable={withdrawable} />))

const click = (id: string) => act(() => byTestId(id)!.dispatchEvent(new MouseEvent("click", { bubbles: true })))

describe("การ์ดถอน (กฎ 6)", () => {
  it("AC-388: ใช้ยอดจาก API ตรงตัว — amount 530 / fee 15 / net_amount 999 แสดง ฿999 (ไม่คำนวณเอง)", () => {
    render(quote({ net_amount: "999" }))
    expect(text("affiliate-withdraw-amount")).toBe("฿530")
    expect(text("affiliate-withdraw-fee")).toBe("฿15")
    expect(text("affiliate-withdraw-net")).toBe("฿999")
    expect(byTestId("affiliate-withdraw-card")?.textContent).toMatch(THAI)
  })

  it("AC-388: enabled=false → ไม่ render การ์ด", () => {
    render(quote({ enabled: false, fee: null, net_amount: null }))
    expect(byTestId("affiliate-withdraw-card")).toBeNull()
    expect(container.innerHTML).toBe("")
  })

  it("AC-388: ยอด ฿499.99 → notice ต่ำกว่าขั้นต่ำ ไม่มีปุ่ม", () => {
    render(quote({ amount: "499.99", net_amount: "484.99" }))
    expect(byTestId("affiliate-withdraw-button")).toBeNull()
    expect(byTestId("affiliate-withdraw-notice")?.dataset.reason).toBe("below_minimum")
    expect(text("affiliate-withdraw-notice")).toMatch(THAI)
    expect(text("affiliate-withdraw-notice")).toContain("฿500")
    expect(text("affiliate-withdraw-amount")).toBe("฿499.99")
  })

  it("ยอด 0 (ถอนไปแล้ว) → แสดงเฉพาะยอดถอนได้ ไม่แสดงยอดสุทธิติดลบจาก API", () => {
    render(quote({ amount: "0", net_amount: "-15" }))
    expect(text("affiliate-withdraw-amount")).toBe("฿0")
    expect(byTestId("affiliate-withdraw-fee")).toBeNull()
    expect(byTestId("affiliate-withdraw-net")).toBeNull()
  })

  it.each([
    ["affiliate ใหม่ ยอด 0 ไม่มีบัญชี", { amount: "0", net_amount: "-15", payout_ready: false, destination_hint: null }],
    ["ยอด 10 (ต่ำกว่าค่าธรรมเนียม) มีบัญชี", { amount: "10", net_amount: "-5" }],
    ["ยอด 600 ไม่มีบัญชี", { amount: "600", net_amount: "585", payout_ready: false, destination_hint: null }],
  ])("review #857: มี notice (%s) → แสดงเฉพาะยอดถอนได้ ไม่มีค่าธรรมเนียม/ยอดเข้าบัญชี", (_n, over) => {
    render(quote(over as Partial<PortalWithdrawable>))
    expect(byTestId("affiliate-withdraw-notice")).not.toBeNull()
    expect(byTestId("affiliate-withdraw-amount")).not.toBeNull()
    expect(byTestId("affiliate-withdraw-fee")).toBeNull()
    expect(byTestId("affiliate-withdraw-net")).toBeNull()
    expect(document.body.textContent).not.toMatch(/-฿|−฿|฿-/)
  })

  // KYC-6c1 (spec 13 UI "การ์ดถอน"): ข้อมูลผู้รับเงินไม่ครบ/ยังไม่ verified → ให้ไปกรอก/รอตรวจที่หน้าโปรไฟล์ (ไม่ใช่ติดต่อร้าน — แอดมินแก้แทนไม่ได้)
  it("AC-388 + AC-428: ข้อมูลผู้รับเงินไม่พร้อม → notice กรอกให้ครบและรอตรวจ + ลิงก์ affiliate-withdraw-payee-link ไปหน้าโปรไฟล์ ไม่มีปุ่ม", () => {
    render(quote({ payout_ready: false, destination_hint: null }))
    expect(byTestId("affiliate-withdraw-button")).toBeNull()
    expect(byTestId("affiliate-withdraw-notice")?.dataset.reason).toBe("payout_info")
    expect(text("affiliate-withdraw-notice")).toContain("กรุณากรอกข้อมูลผู้รับเงินให้ครบและรอแอดมินตรวจก่อนถอน")
    expect(byTestId("affiliate-withdraw-payee-link")?.getAttribute("href")).toBe("/th/affiliate/profile")
    expect(byTestId("affiliate-withdraw-payee-link")?.hasAttribute("data-localized-link")).toBe(true)
    expect(text("affiliate-withdraw-payee-link")).toMatch(THAI)
  })

  it("AC-428: notice เหตุอื่น (คำขอค้าง) ไม่มีลิงก์หน้าโปรไฟล์", () => {
    render(quote({ open_payout_id: "affpay_1" }))
    expect(byTestId("affiliate-withdraw-payee-link")).toBeNull()
  })

  it("AC-387: มีคำขอค้าง → notice คำขอค้าง ไม่มีปุ่ม", () => {
    render(quote({ open_payout_id: "affpay_1" }))
    expect(byTestId("affiliate-withdraw-button")).toBeNull()
    expect(byTestId("affiliate-withdraw-notice")?.dataset.reason).toBe("in_progress")
    expect(text("affiliate-withdraw-notice")).toMatch(THAI)
  })
})

describe("เพดานยอดสุทธิ (กฎ 26, AC-397)", () => {
  it("AC-397: net_amount 2000000.01 > maximum_net 2000000 → notice above_maximum ไม่มีปุ่ม", () => {
    render(quote({ amount: "2000000.01", fee: "0", net_amount: "2000000.01" }))
    expect(withdrawNoticeReason(quote({ net_amount: "2000000.01" }))).toBe("above_maximum")
    expect(byTestId("affiliate-withdraw-button")).toBeNull()
    expect(byTestId("affiliate-withdraw-notice")?.dataset.reason).toBe("above_maximum")
    // XP-N14 กฎ 37f: ข้อความบอกเพดานจาก maximum_net ของ API
    expect(text("affiliate-withdraw-notice")).toBe(
      `ยอดสุทธิเกินเพดานการโอนต่อครั้งของบัญชีนี้ (สูงสุด ${formatMoney("2000000", "thb")}) กรุณาติดต่อร้าน`
    )
    expect(byTestId("affiliate-withdraw-net")).toBeNull()
  })

  it.each([["2000000"], ["2000000.00"], ["1999999.99"]])("AC-397: net_amount %s ≤ เพดาน → ปุ่มแสดง", (net) => {
    render(quote({ amount: "2000015", net_amount: net }))
    expect(withdrawNoticeReason(quote({ net_amount: net }))).toBeNull()
    expect(byTestId("affiliate-withdraw-button")).not.toBeNull()
    expect(byTestId("affiliate-withdraw-notice")).toBeNull()
  })

  it.each([
    ["คำขอค้าง", { open_payout_id: "affpay_1" }, "in_progress"],
    ["ไม่มีข้อมูลบัญชี", { payout_ready: false, destination_hint: null }, "payout_info"],
    ["ต่ำกว่าขั้นต่ำ (maximum_net 100)", { amount: "400", net_amount: "385", maximum_net: "100" }, "below_minimum"],
  ])("ลำดับเหตุ: %s มาก่อนเกินเพดาน", (_n, over, reason) => {
    expect(withdrawNoticeReason(quote({ net_amount: "3000000", ...(over as Partial<PortalWithdrawable>) }))).toBe(reason)
  })

  it("net_amount null (ต่ำกว่าขั้นต่ำจาก API) → below_minimum ไม่เทียบเพดาน", () => {
    expect(withdrawNoticeReason(quote({ amount: "10", net_amount: null }))).toBe("below_minimum")
  })
})

// XP-N14 (AC-413, กฎ 37f, 26, 31, 33): notice above_maximum บอกเพดานตามชนิดปลายทางจาก maximum_net ของ API (ไม่ hard-code)
describe("เพดานตามชนิดปลายทาง (AC-413)", () => {
  it("maximum_net 700000 + net 700000.01 → notice above_maximum มีเพดาน ฿700,000 เป็นไทย และไม่ใช่ข้อความ error จาก POST", () => {
    render(quote({ amount: "700015.01", maximum_net: "700000", net_amount: "700000.01" }))
    expect(byTestId("affiliate-withdraw-button")).toBeNull()
    const notice = byTestId("affiliate-withdraw-notice")
    expect(notice?.dataset.reason).toBe("above_maximum")
    expect(notice?.textContent).toContain(formatMoney("700000", "thb"))
    expect(notice?.textContent).toMatch(THAI)
    expect(notice?.textContent?.trim()).not.toBe(WITHDRAW_ERROR_MESSAGES.above_maximum)
  })

  it("maximum_net 700000 + net 700000 → ปุ่มแสดง", () => {
    render(quote({ amount: "700015", maximum_net: "700000", net_amount: "700000" }))
    expect(byTestId("affiliate-withdraw-button")).not.toBeNull()
    expect(byTestId("affiliate-withdraw-notice")).toBeNull()
  })

  it("maximum_net 2000000 + net 2000000.01 → ข้อความมีเพดาน ฿2,000,000", () => {
    render(quote({ amount: "2000015.01", maximum_net: "2000000", net_amount: "2000000.01" }))
    expect(text("affiliate-withdraw-notice")).toContain(formatMoney("2000000", "thb"))
  })

  it("dialog (กฎ 31): notice ข้อความเดียวกับการ์ด; คู่ error above_maximum + notice above_maximum ไม่แสดง error (AC-407 (2))", async () => {
    const over = { amount: "700015.01", maximum_net: "700000", net_amount: "700000.01" }
    render(quote(over))
    const cardText = text("affiliate-withdraw-notice")
    act(() => root.unmount())
    root = createRoot(container)

    requestAffiliateWithdrawal.mockResolvedValue({ state: "error", reason: "above_maximum" })
    render(quote({ maximum_net: "700000" }))
    click("affiliate-withdraw-button")
    await act(async () => byTestId("affiliate-withdraw-submit")!.click())
    render(quote(over))
    const notice = byTestId("affiliate-withdraw-confirm-notice")
    expect(notice?.dataset.reason).toBe("above_maximum")
    expect(notice?.textContent?.trim()).toBe(cardText)
    expect(notice?.textContent).toContain(formatMoney("700000", "thb"))
    expect(byTestId("affiliate-withdraw-error")).toBeNull()
  })
})

describe("decimalLessThan (กฎ 4 — เทียบขั้นต่ำแบบตรงตัว ไม่ผ่าน float)", () => {
  it.each([
    ["499.99", "500", true],
    ["500", "500", false],
    ["500.00", "500", false],
    ["500.01", "500", false],
    ["1000", "500", false],
    ["0", "500", true],
    ["0099", "500", true],
  ])("%s < %s = %s", (a, b, expected) => {
    expect(decimalLessThan(a, b)).toBe(expected)
  })
})

describe("dialog ยืนยัน (กฎ 5, 6)", () => {
  it("AC-387: แสดงสามยอด + ปลายทาง mask → ยืนยัน (คลิกซ้ำ) เรียก action ครั้งเดียวด้วยค่าที่แสดง แล้ว refresh", async () => {
    let resolve!: (v: unknown) => void
    requestAffiliateWithdrawal.mockReturnValue(new Promise((r) => (resolve = r)))
    render(quote())
    click("affiliate-withdraw-button")
    const dialog = byTestId("affiliate-withdraw-confirm")!
    expect(dialog.querySelector('[data-testid="affiliate-withdraw-confirm-amount"]')?.textContent).toBe("฿530")
    expect(dialog.querySelector('[data-testid="affiliate-withdraw-confirm-fee"]')?.textContent).toBe("฿15")
    expect(dialog.querySelector('[data-testid="affiliate-withdraw-confirm-net"]')?.textContent).toBe("฿515")
    expect(text("affiliate-withdraw-destination")).toBe(`กสิกรไทย ••••${NBSP}7890`)

    click("affiliate-withdraw-submit")
    click("affiliate-withdraw-submit")
    expect(requestAffiliateWithdrawal).toHaveBeenCalledTimes(1)
    expect(requestAffiliateWithdrawal).toHaveBeenCalledWith({ expected_amount: "530", expected_fee: "15", expected_wht_amount: "0" })
    expect((byTestId("affiliate-withdraw-submit") as HTMLButtonElement).disabled).toBe(true)

    await act(async () => resolve({ state: "success" }))
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(byTestId("affiliate-withdraw-confirm")).toBeNull()
  })

  it("AC-388: 409 ยอดเปลี่ยน → ข้อความไทยใน dialog + refresh ข้อมูล; ยอดใหม่จาก props แสดงใน dialog", async () => {
    requestAffiliateWithdrawal.mockResolvedValue({ state: "error", reason: "amount_changed" })
    render(quote())
    click("affiliate-withdraw-button")
    await act(async () => byTestId("affiliate-withdraw-submit")!.click())
    expect(text("affiliate-withdraw-error")).toBe(WITHDRAW_ERROR_MESSAGES.amount_changed)
    expect(refresh).toHaveBeenCalledTimes(1)

    render(quote({ amount: "630", net_amount: "615" }))
    expect(byTestId("affiliate-withdraw-confirm")?.querySelector('[data-testid="affiliate-withdraw-confirm-amount"]')?.textContent).toBe("฿630")
    expect(text("affiliate-withdraw-error")).toBe(WITHDRAW_ERROR_MESSAGES.amount_changed)
  })

  // XP-N9 กฎ 31 (qa #872 N1): dialog เปิดค้างแล้วข้อมูลถูก refresh จนถอนไม่ได้ → ปุ่มยืนยัน disabled + notice ใน dialog
  it.each([
    ["below_minimum", { amount: "490", net_amount: "475" }],
    ["in_progress", { open_payout_id: "affpay_1" }],
    ["above_maximum", { amount: "2000016.01", net_amount: "2000000.01" }],
    // AC-407 (1): เหตุ "payout_info" สองแบบ
    ["payout_info", { payout_ready: false, destination_hint: null }],
    ["payout_info", { payout_ready: false }],
  ])("AC-402/AC-407: dialog เปิดค้าง → refresh ได้ %s → submit disabled + notice ใน dialog ไม่มียอดสุทธิ", async (reason, over) => {
    render(quote())
    click("affiliate-withdraw-button")
    expect(byTestId("affiliate-withdraw-confirm-notice")).toBeNull()

    const next = quote(over as Partial<PortalWithdrawable>)
    expect(withdrawNoticeReason(next)).toBe(reason)
    render(next)
    const dialog = byTestId("affiliate-withdraw-confirm")!
    expect(dialog).not.toBeNull()
    const notice = dialog.querySelector('[data-testid="affiliate-withdraw-confirm-notice"]') as HTMLElement | null
    expect(notice?.dataset.reason).toBe(reason)
    expect(notice?.textContent?.trim()).toBe(withdrawNoticeMessage(withdrawNoticeReason(next)!, next))
    expect(notice?.textContent).toMatch(THAI)
    expect(dialog.querySelector('[data-testid="affiliate-withdraw-confirm-amount"]')).not.toBeNull()
    expect(dialog.querySelector('[data-testid="affiliate-withdraw-confirm-fee"]')).toBeNull()
    expect(dialog.querySelector('[data-testid="affiliate-withdraw-confirm-net"]')).toBeNull()
    // AC-407 (1), กฎ 33(b)(c): notice เป็นกล่อง destructive มี icon และไม่แสดงปลายทาง
    expect(dialog.querySelector('[data-testid="affiliate-withdraw-destination"]')).toBeNull()
    expect(notice?.className).toContain("text-destructive")
    expect(notice?.querySelector("svg")).not.toBeNull()

    const submit = byTestId("affiliate-withdraw-submit") as HTMLButtonElement
    expect(submit.disabled).toBe(true)
    await act(async () => submit.dispatchEvent(new MouseEvent("click", { bubbles: true })))
    expect(requestAffiliateWithdrawal).not.toHaveBeenCalled()

    click("affiliate-withdraw-cancel")
    expect(byTestId("affiliate-withdraw-confirm")).toBeNull()
  })

  // XP-N10 กฎ 33(a) (qa #877 N1): error ที่ความหมายซ้ำกับ notice ปัจจุบันไม่แสดงซ้อน — ข้อความเดียวต่อเหตุ
  it.each([
    ["in_progress", "in_progress", { open_payout_id: "affpay_1" }],
    ["below_minimum", "below_minimum", { amount: "490", net_amount: "475" }],
    ["above_maximum", "above_maximum", { amount: "2000016.01", net_amount: "2000000.01" }],
    ["payout_info_required", "payout_info", { payout_ready: false, destination_hint: null }],
  ])("AC-407 (2): error %s → refresh ได้ notice %s → ไม่มี affiliate-withdraw-error", async (reason, noticeReason, over) => {
    requestAffiliateWithdrawal.mockResolvedValue({ state: "error", reason })
    render(quote())
    click("affiliate-withdraw-button")
    await act(async () => byTestId("affiliate-withdraw-submit")!.click())
    expect(text("affiliate-withdraw-error")).toBe(WITHDRAW_ERROR_MESSAGES[reason as keyof typeof WITHDRAW_ERROR_MESSAGES])

    render(quote(over as Partial<PortalWithdrawable>))
    expect(byTestId("affiliate-withdraw-confirm-notice")?.dataset.reason).toBe(noticeReason)
    expect(byTestId("affiliate-withdraw-error")).toBeNull()
  })

  it("AC-407 (3): error amount_changed → refresh ได้ above_maximum → แสดงทั้ง error และ notice (คนละความหมาย)", async () => {
    requestAffiliateWithdrawal.mockResolvedValue({ state: "error", reason: "amount_changed" })
    render(quote())
    click("affiliate-withdraw-button")
    await act(async () => byTestId("affiliate-withdraw-submit")!.click())

    render(quote({ amount: "2000016.01", net_amount: "2000000.01" }))
    expect(text("affiliate-withdraw-error")).toBe(WITHDRAW_ERROR_MESSAGES.amount_changed)
    expect(byTestId("affiliate-withdraw-confirm-notice")?.dataset.reason).toBe("above_maximum")
  })

  it("AC-407 (4)/กฎ 34: dialog ปกติแสดงปลายทาง — destinationText คั่น •••• กับ 4 ตัวท้ายด้วย NBSP", () => {
    expect(destinationText({ label: "กสิกรไทย", account_last4: "7890" })).toBe(`กสิกรไทย ••••${NBSP}7890`)
    // XP-N18 (spec 12 กฎ 41d): label = ชื่อธนาคารเท่านั้น (ไม่มีปลายทาง PromptPay)
    expect(destinationText({ label: "ไทยพาณิชย์", account_last4: "5678" })).toBe(`ไทยพาณิชย์ ••••${NBSP}5678`)
    expect(destinationText({ label: "กสิกรไทย", account_last4: "7890" })).not.toMatch(/•••• \d/)
    render(quote())
    click("affiliate-withdraw-button")
    expect(text("affiliate-withdraw-destination")).toBe(`กสิกรไทย ••••${NBSP}7890`)
  })

  it("AC-410 (XP-N12, กฎ 35): error amount_changed ไม่ชวนให้ยืนยัน — refresh แล้วอาจถอนไม่ได้และปุ่มถูกปิด (กฎ 31)", () => {
    expect(WITHDRAW_ERROR_MESSAGES.amount_changed).toMatch(/ยอดที่ถอนได้เปลี่ยนไปแล้ว/)
    expect(WITHDRAW_ERROR_MESSAGES.amount_changed).not.toMatch(/ยืนยัน/)
  })

  it("AC-415 (XP-N15, กฎ 38): amount_changed มี U+2060 ระหว่าง \"ตรวจ\" กับ \"สอบ\" (ไม่ตัดบรรทัดกลางคำ) และข้อความที่อ่านได้ตามกฎ 35", () => {
    expect(WITHDRAW_ERROR_MESSAGES.amount_changed).toMatch(/ตรวจ\u2060สอบ/)
    expect(WITHDRAW_ERROR_MESSAGES.amount_changed.replace(/\u2060/g, "")).toBe("ยอดที่ถอนได้เปลี่ยนไปแล้ว กรุณาตรวจสอบยอดใหม่")
    // ข้อความอื่นที่ตัดกลางคำได้ที่ความกว้าง dialog 375 (probe XP-N15: "ภาย / หลัง") — วิธีเดียวกัน
    expect(WITHDRAW_ERROR_MESSAGES.unavailable).toMatch(/ภาย\u2060หลัง/)
  })

  it("ข้อความ error ทุกรหัสเป็นภาษาไทย", () => {
    for (const message of Object.values(WITHDRAW_ERROR_MESSAGES)) expect(message).toMatch(THAI)
  })
})

describe("สถานะ payout ในแถว (กฎ 14)", () => {
  const row = (over: Partial<PortalPayout>): PortalPayout => ({
    id: "affpay_1",
    amount: 530,
    currency: "thb",
    period_from: "2026-12-01T00:00:00Z",
    period_to: "2026-12-19T00:00:00Z",
    status: "requested",
    paid_at: null,
    method: "xendit",
    fee: 15,
    net_amount: 515,
    wht_amount: 0,
    failure_code: null,
    requested_at: "2026-12-19T00:00:00Z",
    ...over,
  })

  it("ป้ายไทยครบทุกสถานะ", () => {
    expect(payoutStatusLabel(row({ status: "requested" }))).toBe("รอแอดมินอนุมัติ")
    expect(payoutStatusLabel(row({ status: "processing" }))).toBe("กำลังโอน")
    expect(payoutStatusLabel(row({ status: "paid" }))).toBe("โอนแล้ว")
    expect(payoutStatusLabel(row({ status: "failed" }))).toBe("โอนไม่สำเร็จ")
    expect(payoutStatusLabel(row({ status: "rejected" }))).toBe("ถูกปฏิเสธ")
    expect(payoutStatusLabel(row({ status: "reversed" }))).toBe("ถูกตีกลับ")
    // manual (spec 05 เดิม)
    expect(payoutStatusLabel(row({ method: "manual", status: "draft" }))).toBe("รอจ่าย")
    expect(payoutStatusLabel(row({ method: "manual", status: "paid" }))).toBe("จ่ายแล้ว")
  })

  it("เหตุของ failed จาก failure_code", () => {
    // XP-N38 (spec 12 กฎ 38(c), AC-520 (1)): WJ ผูก "ถูก+ต้อง" และ "ติดต่อ+ร้าน" ไม่ให้ตัดกลางคำที่ < 640px; ช่องว่างระหว่างวลียังตัดได้
    for (const failure_code of ["INVALID_DESTINATION", "ACCOUNT_NAME_MISMATCH"]) {
      const message = payoutFailureMessage(row({ status: "failed", failure_code }))
      expect(message).toMatch(/ถูก\u2060ต้อง/)
      expect(message).toMatch(/ติดต่อ\u2060ร้าน/)
      expect(message).not.toMatch(/\u2060 | \u2060/)
    }
    // AC-520 (3): ข้อความที่อ่านได้เทียบหลังตัด U+2060 — เท่าเดิมทุกตัวอักษร
    const readable = (failure_code: string) => payoutFailureMessage(row({ status: "failed", failure_code }))?.replace(/\u2060/g, "")
    expect(readable("INVALID_DESTINATION")).toBe("ข้อมูลบัญชีไม่ถูกต้อง กรุณาติดต่อร้าน")
    expect(readable("ACCOUNT_NAME_MISMATCH")).toBe("ข้อมูลบัญชีไม่ถูกต้อง กรุณาติดต่อร้าน")
    expect(readable("REJECTED_BY_CHANNEL")).toBe("โอนไม่สำเร็จ ยอดกลับมาให้ถอนใหม่ได้")
    // XP-N39 (spec 12 กฎ 38(d), AC-530): ข้อความนี้ไม่มี U+2060 โดยตั้งใจ — เทียบค่าดิบ (ไม่ผ่าน readable) ให้ WJ ที่หลุดเข้ามาทำ test ล้ม
    const rejected = payoutFailureMessage(row({ status: "failed", failure_code: "REJECTED_BY_CHANNEL" }))
    expect(rejected).toBe("โอนไม่สำเร็จ ยอดกลับมาให้ถอนใหม่ได้")
    expect(rejected).not.toMatch(/\u2060/)
    expect(payoutFailureMessage(row({ status: "paid" }))).toBeNull()
  })
})

// XP-N20 (spec 12 กฎ 43f, AC-440): แถว "ภาษีหัก ณ ที่จ่าย <rate>%" ระหว่างยอดถอนกับค่าธรรมเนียม — ค่าจาก API ตรงตัว (ไม่คำนวณใน storefront)
describe("ภาษีหัก ณ ที่จ่าย (กฎ 43f)", () => {
  const taxed = () => quote({ amount: "1000", wht_rate: "3", wht_amount: "30", net_amount: "955" })
  const order = (root: HTMLElement) =>
    Array.from(root.querySelectorAll("[data-testid]"))
      .map((el) => el.getAttribute("data-testid")!)
      .filter((id) => /-(amount|wht|fee|net)$/.test(id) && !id.endsWith("-wht-amount"))

  it("การ์ด: แถวภาษีมี 3% และ ฿30 อยู่ระหว่างยอดถอนกับค่าธรรมเนียม; ยอดสุทธิจาก API", () => {
    render(taxed())
    const row = byTestId("affiliate-withdraw-wht")!
    expect(row.textContent).toContain("ภาษีหัก ณ ที่จ่าย 3%")
    expect(row.textContent).toContain("฿30")
    expect(order(byTestId("affiliate-withdraw-card")!)).toEqual([
      "affiliate-withdraw-amount",
      "affiliate-withdraw-wht",
      "affiliate-withdraw-fee",
      "affiliate-withdraw-net",
    ])
    expect(text("affiliate-withdraw-net")).toBe("฿955")
  })

  it("dialog: แถวภาษีเดียวกัน → ยืนยันส่ง expected_wht_amount ที่แสดง", () => {
    requestAffiliateWithdrawal.mockReturnValue(new Promise(() => undefined))
    render(taxed())
    click("affiliate-withdraw-button")
    const dialog = byTestId("affiliate-withdraw-confirm")!
    const row = dialog.querySelector('[data-testid="affiliate-withdraw-confirm-wht"]')!
    expect(row.textContent).toContain("3%")
    expect(row.textContent).toContain("฿30")
    expect(order(dialog)).toEqual([
      "affiliate-withdraw-confirm-amount",
      "affiliate-withdraw-confirm-wht",
      "affiliate-withdraw-confirm-fee",
      "affiliate-withdraw-confirm-net",
    ])
    click("affiliate-withdraw-submit")
    expect(requestAffiliateWithdrawal).toHaveBeenCalledWith({ expected_amount: "1000", expected_fee: "15", expected_wht_amount: "30" })
  })

  it("อัตรา 0 → แถวภาษี 0% ฿0 (ยังแสดง)", () => {
    render(quote())
    expect(byTestId("affiliate-withdraw-wht")?.textContent).toContain("0%")
  })

  it("มี notice → แสดงเฉพาะยอดถอนได้ ไม่มีแถวภาษี", () => {
    render(quote({ amount: "499.99", wht_rate: "3", wht_amount: "14.99", net_amount: "470" }))
    expect(byTestId("affiliate-withdraw-notice")).not.toBeNull()
    expect(byTestId("affiliate-withdraw-wht")).toBeNull()
  })
})

// XP-N20 (owner 2026-12-21, กฎ 43c/43f): ยอดถึงขั้นต่ำแต่ภาษี + ค่าธรรมเนียม ≥ ยอด → API คืน net_amount null → ถอนไม่ได้
// ไม่แสดงยอดติดลบ, ไม่มีปุ่มถอน และมีเหตุผลไทย (testid แยก `affiliate-withdraw-no-net` + data-reason "no_net")
describe("ไม่เหลือยอดให้โอน (net_amount null, amount ≥ ขั้นต่ำ)", () => {
  const noNet = () => quote({ amount: "500", fee: "400", wht_rate: "35", wht_amount: "175", net_amount: null })
  const NO_NET_MESSAGE = "หลังหักภาษี ณ ที่จ่ายและค่าธรรมเนียมแล้วไม่เหลือยอดให้โอน"

  it("reason no_net (ไม่ใช่ below_minimum); ยอด < ขั้นต่ำ + net null ยังเป็น below_minimum", () => {
    expect(withdrawNoticeReason(noNet())).toBe("no_net")
    expect(withdrawNoticeReason(quote({ amount: "10", net_amount: null }))).toBe("below_minimum")
    // ลำดับเดิม: คำขอค้าง/ข้อมูลรับเงินมาก่อน
    expect(withdrawNoticeReason({ ...noNet(), open_payout_id: "affpay_1" })).toBe("in_progress")
  })

  it("การ์ด: notice ไทย testid แยก, ไม่มีปุ่ม, แสดงเฉพาะยอดถอนได้ (ไม่มีภาษี/ค่าธรรมเนียม/ยอดติดลบ)", () => {
    render(noNet())
    expect(byTestId("affiliate-withdraw-notice")?.dataset.reason).toBe("no_net")
    expect(text("affiliate-withdraw-no-net")).toBe(NO_NET_MESSAGE)
    expect(byTestId("affiliate-withdraw-button")).toBeNull()
    expect(text("affiliate-withdraw-amount")).toBe("฿500")
    for (const id of ["affiliate-withdraw-wht", "affiliate-withdraw-fee", "affiliate-withdraw-net"]) expect(byTestId(id)).toBeNull()
    expect(byTestId("affiliate-withdraw-card")?.textContent).not.toMatch(/-฿|฿-|–/)
    expect(byTestId("affiliate-withdraw-payee-link")).toBeNull()
  })

  it("dialog เปิดค้างแล้ว refresh ได้ net null → notice no_net ใน dialog + ปุ่มยืนยันปิด; error below_minimum จาก POST ไม่ซ้อน", async () => {
    requestAffiliateWithdrawal.mockResolvedValue({ state: "error", reason: "below_minimum" })
    render(quote())
    click("affiliate-withdraw-button")
    await act(async () => click("affiliate-withdraw-submit"))
    render(noNet())
    expect(byTestId("affiliate-withdraw-confirm-notice")?.dataset.reason).toBe("no_net")
    expect(text("affiliate-withdraw-confirm-no-net")).toBe(NO_NET_MESSAGE)
    expect((byTestId("affiliate-withdraw-submit") as HTMLButtonElement).disabled).toBe(true)
    expect(byTestId("affiliate-withdraw-error")).toBeNull()
    expect(errorDuplicatesNotice("below_minimum", "no_net")).toBe(true)
  })
})
