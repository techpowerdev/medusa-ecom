import { beforeEach, describe, expect, it, vi } from "vitest"

import { MedusaApiError } from "@lib/util/medusa-api-error"

// LINE-7 (spec 11 กฎ 10, 11, 12c, 15, 18): server action ของส่วน LINE ในโปรไฟล์ — สถานะ, เชื่อม (id_token + friend_flag ด้วย session เดิม)
// และยกเลิก; error → code ที่รู้จัก (LINE_ALREADY_LINKED, LINE_ID_TOKEN_INVALID, LINE_LINK_BUSY, LINE_UNLINK_LAST_METHOD) หรือ failed
const medusaFetch = vi.fn()
const clientFetch = vi.fn()
const getAuthHeaders = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => clientFetch(...a) } } }))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/data/cookies", () => ({ getAuthHeaders: (...a: unknown[]) => getAuthHeaders(...a) }))

const coded = (code: string) => new MedusaApiError({ status: 400, type: "invalid_data", code, message: "x" })

const load = () => import("@lib/data/line-link")

beforeEach(() => {
  for (const fn of [medusaFetch, clientFetch, getAuthHeaders]) fn.mockReset()
  getAuthHeaders.mockResolvedValue({ authorization: "Bearer tok" })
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
