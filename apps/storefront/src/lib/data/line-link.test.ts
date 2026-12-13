import { beforeEach, describe, expect, it, vi } from "vitest"

import { MedusaApiError } from "@lib/util/medusa-api-error"

// LINE-7 (spec 11 กฎ 10, 11, 12c, 15, 18): server action ของส่วน LINE ในโปรไฟล์ — สถานะ, เชื่อม (id_token + friend_flag ด้วย session เดิม)
// และยกเลิก; error → code ที่รู้จัก (LINE_ALREADY_LINKED, LINE_ID_TOKEN_INVALID, LINE_LINK_BUSY, LINE_UNLINK_LAST_METHOD) หรือ failed
const medusaFetch = vi.fn()
const clientFetch = vi.fn()
const getAuthHeaders = vi.fn()
const getAffiliateAuthHeaders = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => clientFetch(...a) } } }))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: (...a: unknown[]) => getAuthHeaders(...a),
  getAffiliateAuthHeaders: (...a: unknown[]) => getAffiliateAuthHeaders(...a),
}))

const coded = (code: string) => new MedusaApiError({ status: 400, type: "invalid_data", code, message: "x" })

const load = () => import("@lib/data/line-link")

beforeEach(() => {
  for (const fn of [medusaFetch, clientFetch, getAuthHeaders, getAffiliateAuthHeaders]) fn.mockReset()
  getAuthHeaders.mockResolvedValue({ authorization: "Bearer tok" })
  getAffiliateAuthHeaders.mockResolvedValue({ authorization: "Bearer aff" })
  vi.spyOn(console, "warn").mockImplementation(() => {})
})

describe("getLineLinkStatus", () => {
  it("GET /store/customers/me/line ด้วย session แบบไม่ cache → { linked, passwordLogin }", async () => {
    clientFetch.mockResolvedValue({ linked: true, password_login: false })
    const { getLineLinkStatus } = await load()
    await expect(getLineLinkStatus()).resolves.toEqual({ linked: true, passwordLogin: false })
    expect(clientFetch).toHaveBeenCalledWith(
      "/store/customers/me/line",
      expect.objectContaining({ method: "GET", headers: { authorization: "Bearer tok" }, cache: "no-store" })
    )
  })

  it("ไม่มี session → null ไม่เรียก backend; backend ล้ม → null", async () => {
    const { getLineLinkStatus } = await load()
    getAuthHeaders.mockResolvedValueOnce({})
    await expect(getLineLinkStatus()).resolves.toBeNull()
    expect(clientFetch).not.toHaveBeenCalled()
    clientFetch.mockRejectedValue(new Error("down"))
    await expect(getLineLinkStatus()).resolves.toBeNull()
  })
})

describe("linkLineAccount (กฎ 12c, 15)", () => {
  it("POST /store/customers/me/line ด้วย session เดิม + friend_flag เมื่อเป็น boolean → line=linked", async () => {
    medusaFetch.mockResolvedValue({ linked: true })
    const { linkLineAccount } = await load()
    await expect(linkLineAccount({ idToken: "mock.t", countryCode: "th", friendFlag: true })).resolves.toEqual({
      redirectTo: "/th/account/profile?line=linked",
    })
    // ไม่ส่ง authHeaders = medusaFetch ใช้ cookie session (getAuthHeaders)
    expect(medusaFetch).toHaveBeenCalledWith("/store/customers/me/line", { id_token: "mock.t", friend_flag: true })
  })

  it("friend_flag ไม่ใช่ boolean → ไม่ส่ง", async () => {
    medusaFetch.mockResolvedValue({ linked: true })
    const { linkLineAccount } = await load()
    await linkLineAccount({ idToken: "mock.t", countryCode: "th", friendFlag: "yes" as unknown as boolean })
    expect(medusaFetch).toHaveBeenCalledWith("/store/customers/me/line", { id_token: "mock.t" })
  })

  it.each(["LINE_ALREADY_LINKED", "LINE_ID_TOKEN_INVALID", "LINE_LINK_BUSY"])("%s → line_error=<code>", async (code) => {
    medusaFetch.mockRejectedValue(coded(code))
    const { linkLineAccount } = await load()
    await expect(linkLineAccount({ idToken: "mock.t", countryCode: "th" })).resolves.toEqual({
      redirectTo: `/th/account/profile?line_error=${code}`,
    })
  })

  it("code อื่น/401/network → line_error=failed; id_token ว่างหรือยาวเกิน → failed ไม่เรียก backend", async () => {
    const { linkLineAccount } = await load()
    medusaFetch.mockRejectedValueOnce(coded("LINE_EMAIL_INVALID"))
    await expect(linkLineAccount({ idToken: "t", countryCode: "th" })).resolves.toEqual({ redirectTo: "/th/account/profile?line_error=failed" })
    medusaFetch.mockRejectedValueOnce(new MedusaApiError({ status: 401, type: "unauthorized", message: "Unauthorized" }))
    await expect(linkLineAccount({ idToken: "t", countryCode: "th" })).resolves.toEqual({ redirectTo: "/th/account/profile?line_error=failed" })
    medusaFetch.mockRejectedValueOnce(new TypeError("fetch failed"))
    await expect(linkLineAccount({ idToken: "t", countryCode: "th" })).resolves.toEqual({ redirectTo: "/th/account/profile?line_error=failed" })
    medusaFetch.mockClear()
    await expect(linkLineAccount({ idToken: "", countryCode: "th" })).resolves.toEqual({ redirectTo: "/th/account/profile?line_error=failed" })
    await expect(linkLineAccount({ idToken: "x".repeat(4097), countryCode: "th" })).resolves.toEqual({
      redirectTo: "/th/account/profile?line_error=failed",
    })
    expect(medusaFetch).not.toHaveBeenCalled()
  })

  it("log ไม่มี id_token (กฎ 6)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    medusaFetch.mockRejectedValue(coded("LINE_ID_TOKEN_INVALID"))
    const { linkLineAccount } = await load()
    await linkLineAccount({ idToken: "mock.secret-token", countryCode: "th" })
    expect(JSON.stringify(warn.mock.calls)).not.toContain("secret-token")
  })
})

describe("unlinkLineAccount (กฎ 11)", () => {
  it("DELETE /store/customers/me/line → success", async () => {
    medusaFetch.mockResolvedValue({ linked: false })
    const { unlinkLineAccount } = await load()
    await expect(unlinkLineAccount()).resolves.toEqual({ state: "success" })
    expect(medusaFetch).toHaveBeenCalledWith("/store/customers/me/line", undefined, undefined, { method: "DELETE" })
  })

  it.each(["LINE_UNLINK_LAST_METHOD", "LINE_LINK_BUSY"])("%s → error reason = code", async (code) => {
    medusaFetch.mockRejectedValue(coded(code))
    const { unlinkLineAccount } = await load()
    await expect(unlinkLineAccount()).resolves.toEqual({ state: "error", reason: code })
  })

  it("ล้มแบบอื่น → failed", async () => {
    medusaFetch.mockRejectedValue(new Error("down"))
    const { unlinkLineAccount } = await load()
    await expect(unlinkLineAccount()).resolves.toEqual({ state: "error", reason: "failed" })
  })
})

// LINE-8b (spec 11 กฎ 10, 11, 12c, 18): portal ใช้ action ชุดเดียวกันด้วย actor `affiliate` — route `/affiliate/me/line` ด้วย `_affiliate_jwt`
// (ไม่ใช้ `_medusa_jwt` ของร้าน และไม่ออก/สลับ session)
describe("actor = affiliate", () => {
  it("สถานะ: GET /affiliate/me/line ด้วย token ของ portal; ไม่มี session portal → null ไม่เรียก backend", async () => {
    clientFetch.mockResolvedValue({ linked: false, password_login: true })
    const { getLineLinkStatus } = await load()
    await expect(getLineLinkStatus("affiliate")).resolves.toEqual({ linked: false, passwordLogin: true })
    expect(clientFetch).toHaveBeenCalledWith(
      "/affiliate/me/line",
      expect.objectContaining({ method: "GET", headers: { authorization: "Bearer aff" }, cache: "no-store" })
    )
    expect(getAuthHeaders).not.toHaveBeenCalled()
    clientFetch.mockClear()
    getAffiliateAuthHeaders.mockResolvedValueOnce({})
    await expect(getLineLinkStatus("affiliate")).resolves.toBeNull()
    expect(clientFetch).not.toHaveBeenCalled()
  })

  it("เชื่อม: POST /affiliate/me/line ด้วย token ของ portal + friend_flag → Profile ของ portal line=linked", async () => {
    medusaFetch.mockResolvedValue({ linked: true })
    const { linkLineAccount } = await load()
    await expect(
      linkLineAccount({ idToken: "mock.t", countryCode: "th", friendFlag: false, actor: "affiliate" })
    ).resolves.toEqual({ redirectTo: "/th/affiliate/profile?line=linked" })
    expect(medusaFetch).toHaveBeenCalledWith(
      "/affiliate/me/line",
      { id_token: "mock.t", friend_flag: false },
      { authorization: "Bearer aff" }
    )
  })

  it.each(["LINE_ALREADY_LINKED", "LINE_ID_TOKEN_INVALID", "LINE_LINK_BUSY"])("เชื่อมล้ม %s → Profile ของ portal line_error=<code>", async (code) => {
    medusaFetch.mockRejectedValue(coded(code))
    const { linkLineAccount } = await load()
    await expect(linkLineAccount({ idToken: "mock.t", countryCode: "th", actor: "affiliate" })).resolves.toEqual({
      redirectTo: `/th/affiliate/profile?line_error=${code}`,
    })
  })

  it("ไม่มี session portal → failed ไม่เรียก backend (ไม่ตกไปใช้ session ของร้าน)", async () => {
    getAffiliateAuthHeaders.mockResolvedValue({})
    const { linkLineAccount, unlinkLineAccount } = await load()
    await expect(linkLineAccount({ idToken: "mock.t", countryCode: "th", actor: "affiliate" })).resolves.toEqual({
      redirectTo: "/th/affiliate/profile?line_error=failed",
    })
    await expect(unlinkLineAccount("affiliate")).resolves.toEqual({ state: "error", reason: "failed" })
    expect(medusaFetch).not.toHaveBeenCalled()
  })

  it("ยกเลิก: DELETE /affiliate/me/line ด้วย token ของ portal; LINE_UNLINK_LAST_METHOD → reason", async () => {
    medusaFetch.mockResolvedValueOnce({ linked: false })
    const { unlinkLineAccount } = await load()
    await expect(unlinkLineAccount("affiliate")).resolves.toEqual({ state: "success" })
    expect(medusaFetch).toHaveBeenCalledWith("/affiliate/me/line", undefined, { authorization: "Bearer aff" }, { method: "DELETE" })
    medusaFetch.mockRejectedValueOnce(coded("LINE_UNLINK_LAST_METHOD"))
    await expect(unlinkLineAccount("affiliate")).resolves.toEqual({ state: "error", reason: "LINE_UNLINK_LAST_METHOD" })
  })

  it("actor ที่ไม่รู้จัก (ค่าจาก client) → ไม่เรียก backend", async () => {
    const { getLineLinkStatus, linkLineAccount, unlinkLineAccount } = await load()
    const bad = "user" as unknown as "customer"
    await expect(getLineLinkStatus(bad)).resolves.toBeNull()
    await expect(linkLineAccount({ idToken: "mock.t", countryCode: "th", actor: bad })).resolves.toEqual({
      redirectTo: "/th/account/profile?line_error=failed",
    })
    await expect(unlinkLineAccount(bad)).resolves.toEqual({ state: "error", reason: "failed" })
    expect(clientFetch).not.toHaveBeenCalled()
    expect(medusaFetch).not.toHaveBeenCalled()
  })
})
