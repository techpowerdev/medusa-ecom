// @vitest-environment jsdom
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { MedusaApiError } from "@lib/util/medusa-api-error"

// XP-9 (spec 12 กฎ 5, 6; ADR-028): data function ของการถอน — GET ผ่าน sdk, POST ผ่าน medusaFetch เพื่อได้ `code` ของ error
const fetchMock = vi.fn()
const medusaFetch = vi.fn()
let jwt: string | undefined = "tok"
vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => fetchMock(...a) } } }))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === "_affiliate_jwt" && jwt ? { value: jwt } : undefined) }),
}))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`)
  },
}))

const apiError = (status: number, code: string | null, type = "invalid_data") =>
  new MedusaApiError({ status, type, code, message: "x" })

beforeEach(() => {
  fetchMock.mockReset()
  medusaFetch.mockReset()
  jwt = "tok"
})

describe("getAffiliateWithdrawable", () => {
  it("GET /affiliate/me/withdrawable ด้วย session ของ portal (no-store)", async () => {
    const body = { enabled: true, amount: "530" }
    fetchMock.mockResolvedValue(body)
    const { getAffiliateWithdrawable } = await import("@lib/data/affiliate-portal")
    await expect(getAffiliateWithdrawable()).resolves.toBe(body)
    expect(fetchMock).toHaveBeenCalledWith("/affiliate/me/withdrawable", {
      headers: { authorization: "Bearer tok" },
      query: undefined,
      cache: "no-store",
    })
  })

  it("403 ตามสถานะ affiliate → null (ไม่แสดงการ์ด)", async () => {
    fetchMock.mockRejectedValue(Object.assign(new Error("HTTP 403"), { status: 403 }))
    const { getAffiliateWithdrawable } = await import("@lib/data/affiliate-portal")
    await expect(getAffiliateWithdrawable()).resolves.toBeNull()
  })
})

describe("requestAffiliateWithdrawal (กฎ 5)", () => {
  // XP-N20 (spec 12 กฎ 43d): ส่ง expected_wht_amount ที่แสดงด้วย (backend บังคับ)
  it("POST /affiliate/me/withdrawals ด้วย expected_amount/expected_fee/expected_wht_amount ตรงตัว (string) → success", async () => {
    medusaFetch.mockResolvedValue({ payout: { id: "affpay_1" } })
    const { requestAffiliateWithdrawal } = await import("@lib/data/affiliate-portal")
    await expect(requestAffiliateWithdrawal({ expected_amount: "530.10", expected_fee: "15", expected_wht_amount: "15.90" })).resolves.toEqual({
      state: "success",
    })
    expect(medusaFetch).toHaveBeenCalledWith(
      "/affiliate/me/withdrawals",
      { expected_amount: "530.10", expected_fee: "15", expected_wht_amount: "15.90" },
      { authorization: "Bearer tok" }
    )
  })

  it.each([
    [409, "AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED", "amount_changed"],
    [409, "AFFILIATE_WITHDRAWAL_IN_PROGRESS", "in_progress"],
    [400, "AFFILIATE_WITHDRAWAL_BELOW_MINIMUM", "below_minimum"],
    [400, "AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM", "above_maximum"],
    [400, "AFFILIATE_PAYOUT_INFO_REQUIRED", "payout_info_required"],
    [400, "AFFILIATE_WITHDRAWAL_UNAVAILABLE", "unavailable"],
    [403, null, "not_active"],
    [500, null, "failed"],
    [400, "SOMETHING_ELSE", "failed"],
  ])("%s %s → reason %s", async (status, code, reason) => {
    medusaFetch.mockRejectedValue(apiError(status, code))
    const { requestAffiliateWithdrawal } = await import("@lib/data/affiliate-portal")
    await expect(requestAffiliateWithdrawal({ expected_amount: "530", expected_fee: "15", expected_wht_amount: "0" })).resolves.toEqual({
      state: "error",
      reason,
    })
  })

  it("network error → failed; ไม่มี session → failed ไม่เรียก API", async () => {
    medusaFetch.mockRejectedValue(new TypeError("fetch failed"))
    const { requestAffiliateWithdrawal } = await import("@lib/data/affiliate-portal")
    await expect(requestAffiliateWithdrawal({ expected_amount: "530", expected_fee: "15", expected_wht_amount: "0" })).resolves.toEqual({
      state: "error",
      reason: "failed",
    })
    jwt = undefined
    medusaFetch.mockReset()
    await expect(requestAffiliateWithdrawal({ expected_amount: "530", expected_fee: "15", expected_wht_amount: "0" })).resolves.toEqual({
      state: "error",
      reason: "failed",
    })
    expect(medusaFetch).not.toHaveBeenCalled()
  })

  it("ค่าที่ไม่ใช่ string ทศนิยม → failed ไม่เรียก API", async () => {
    const { requestAffiliateWithdrawal } = await import("@lib/data/affiliate-portal")
    await expect(
      requestAffiliateWithdrawal({ expected_amount: 530 as unknown as string, expected_fee: "15", expected_wht_amount: "0" })
    ).resolves.toEqual({ state: "error", reason: "failed" })
    for (const expected_wht_amount of [15.9 as unknown as string, "abc", undefined as unknown as string]) {
      await expect(
        requestAffiliateWithdrawal({ expected_amount: "530", expected_fee: "15", expected_wht_amount })
      ).resolves.toEqual({ state: "error", reason: "failed" })
    }
    expect(medusaFetch).not.toHaveBeenCalled()
  })
})

describe("หน้า Payouts (review #857 nit)", () => {
  const ann = { id: "aff_1", email: "ann@x.th", name: "Ann", code: "ANN", status: "active", has_payout_info: true, payee_complete: true }
  const payout = {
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
    failure_code: null,
    requested_at: "2026-12-19T00:00:00Z",
  }

  it("/affiliate/me/withdrawable ล่ม (5xx) → ซ่อนการ์ดอย่างเดียว ประวัติ payout ยังแสดง (ไม่ใช่ affiliate-portal-error)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined)
    fetchMock.mockImplementation(async (url: string) => {
      if (url === "/affiliate/me") return { affiliate: ann }
      if (url === "/affiliate/me/payouts") return { payouts: [payout], count: 1, limit: 50, offset: 0 }
      if (url === "/affiliate/me/withdrawable") throw Object.assign(new Error("HTTP 502"), { status: 502 })
      throw new Error(`unexpected ${url}`)
    })
    const { default: Page } = await import("./app/[countryCode]/(main)/affiliate/payouts/page")
    const html = renderToStaticMarkup(
      createElement("div", null, await Page({ params: Promise.resolve({ countryCode: "th" }), searchParams: Promise.resolve({}) }))
    )
    expect(html).toContain("affiliate-payout-row")
    expect(html).toContain("รอแอดมินอนุมัติ")
    expect(html).not.toContain("affiliate-portal-error")
    expect(html).not.toContain("affiliate-withdraw-card")
  })

  // XP-N20 (spec 12 กฎ 43f — review #943): แถว payout แสดงภาษีหัก ณ ที่จ่ายเมื่อมี snapshot — ยอด − ภาษี − ค่าธรรมเนียม = เข้าบัญชี (ค่าจาก API)
  describe("ภาษีในแถว payout (กฎ 43f)", () => {
    const renderRows = async (payouts: Record<string, unknown>[]) => {
      vi.spyOn(console, "error").mockImplementation(() => undefined)
      fetchMock.mockImplementation(async (url: string) => {
        if (url === "/affiliate/me") return { affiliate: ann }
        if (url === "/affiliate/me/payouts") return { payouts, count: payouts.length, limit: 50, offset: 0 }
        if (url === "/affiliate/me/withdrawable") throw Object.assign(new Error("HTTP 502"), { status: 502 })
        throw new Error(`unexpected ${url}`)
      })
      const { default: Page } = await import("./app/[countryCode]/(main)/affiliate/payouts/page")
      const container = document.createElement("div")
      container.innerHTML = renderToStaticMarkup(
        createElement("div", null, await Page({ params: Promise.resolve({ countryCode: "th" }), searchParams: Promise.resolve({}) }))
      )
      return Array.from(container.querySelectorAll('[data-testid="affiliate-payout-row"]'))
    }
    const value = (row: Element, id: string) => row.querySelector(`[data-testid="${id}"]`)?.textContent ?? null
    const baht = (n: number) => `฿${n.toLocaleString("en-US")}`

    it("xendit ฿1,000 ภาษี ฿30 ค่าธรรมเนียม ฿15 → แถวมีภาษี/ค่าธรรมเนียม/เข้าบัญชี ที่บวกลบตรง (1000 − 30 − 15 = 955)", async () => {
      const [amount, wht, fee] = [1000, 30, 15]
      const [row] = await renderRows([{ ...payout, amount, wht_amount: wht, fee, net_amount: amount - wht - fee }])
      expect(value(row, "affiliate-payout-wht")).toBe(baht(wht))
      expect(value(row, "affiliate-payout-fee")).toBe(baht(fee))
      expect(value(row, "affiliate-payout-net")).toBe(baht(amount - wht - fee))
      // XP-N30 (qa #964 D1): ป้ายมี U+2060 (WORD JOINER) ภายในคำประสม — เทียบหลังตัดทิ้ง
      expect(row.textContent?.replaceAll("\u2060", "")).toContain("ภาษีหัก ณ ที่จ่าย")
    })

    it("manual ฿1,000 ภาษี ฿30 → แถวมีภาษี + เข้าบัญชี ฿970 ไม่มีค่าธรรมเนียม", async () => {
      const [amount, wht] = [1000, 30]
      const [row] = await renderRows([
        { ...payout, method: "manual", status: "paid", paid_at: "2026-12-20T00:00:00Z", amount, wht_amount: wht, fee: null, net_amount: amount - wht },
      ])
      expect(value(row, "affiliate-payout-wht")).toBe(baht(wht))
      expect(value(row, "affiliate-payout-net")).toBe(baht(amount - wht))
      expect(row.querySelector('[data-testid="affiliate-payout-fee"]')).toBeNull()
    })

    it("แถวก่อน XP-N19 (wht_amount null): xendit คง fee/net เดิมไม่มีภาษี; manual ไม่มีบรรทัดย่อย", async () => {
      const [xendit, manual] = await renderRows([
        { ...payout, wht_amount: null },
        { ...payout, id: "affpay_2", method: "manual", status: "paid", fee: null, net_amount: null, wht_amount: null },
      ])
      expect(xendit.querySelector('[data-testid="affiliate-payout-wht"]')).toBeNull()
      expect(value(xendit, "affiliate-payout-net")).toBe("฿515")
      for (const id of ["affiliate-payout-wht", "affiliate-payout-fee", "affiliate-payout-net"]) {
        expect(manual.querySelector(`[data-testid="${id}"]`)).toBeNull()
      }
    })
  })
})
