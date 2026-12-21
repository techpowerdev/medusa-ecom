import fs from "node:fs"
import path from "node:path"
import { beforeEach, describe, expect, it, vi } from "vitest"

// KYC-6c2 (spec 13 กฎ 19, AC-428 ข้อ guard): portal ใช้ได้เมื่อ `payee_complete` (ทุกช่องรวมเอกสารสองใบ + ข้อตกลง) — ไม่ครบ → หน้าโปรไฟล์
// + notice `affiliate-payee-required`; ยกเว้น profile, terms, login, register, line/*
// guard เรียกในแต่ละหน้า (ไม่ใช่ใน layout): layout ของ App Router ไม่ render ใหม่ตอนเปลี่ยนหน้าแบบ client (เช่นกดแถบนำทางจากหน้าโปรไฟล์)
const clientFetch = vi.fn()
const redirectTo = vi.fn()
vi.mock("server-only", () => ({}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: vi.fn() }))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => clientFetch(...a) } } }))
vi.mock("next/cache", () => ({ refresh: vi.fn() }))
vi.mock("next/headers", () => ({
  cookies: async () => ({ set: vi.fn(), get: () => undefined, delete: vi.fn() }),
  headers: async () => ({ get: () => null }),
}))
const session = vi.hoisted(() => ({ headers: {} as Record<string, string> }))
vi.mock("@lib/data/cookies", () => ({
  getAffiliateAuthHeaders: async () => session.headers,
  getLinePendingToken: async () => null,
  removeLinePendingToken: async () => {},
  setLinePendingToken: async () => {},
}))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    redirectTo(url)
    throw Object.assign(new Error("NEXT_REDIRECT"), { url })
  },
}))

const AFFILIATE = { id: "aff_1", email: "a@example.com", name: "แอน ใจดี", code: "ann", status: "active", has_payout_info: false }

beforeEach(() => {
  clientFetch.mockReset()
  redirectTo.mockReset()
  session.headers = { authorization: "Bearer aff_session" }
})

describe("requirePortalAffiliate (กฎ 19)", () => {
  it("payee_complete = true → คืน affiliate ไม่ redirect", async () => {
    clientFetch.mockResolvedValue({ affiliate: { ...AFFILIATE, payee_complete: true } })
    const { requirePortalAffiliate } = await import("@lib/data/affiliate-portal")
    await expect(requirePortalAffiliate("th")).resolves.toMatchObject({ id: "aff_1", payee_complete: true })
    expect(redirectTo).not.toHaveBeenCalled()
  })

  it("payee_complete = false (ไม่มี profile / ขาดเอกสาร) → หน้าโปรไฟล์ + payee=required", async () => {
    clientFetch.mockResolvedValue({ affiliate: { ...AFFILIATE, payee_complete: false } })
    const { requirePortalAffiliate } = await import("@lib/data/affiliate-portal")
    await expect(requirePortalAffiliate("th")).rejects.toThrow("NEXT_REDIRECT")
    expect(redirectTo).toHaveBeenCalledWith("/th/affiliate/profile?payee=required")
  })

  it("ไม่มี session → หน้า login (พฤติกรรมเดิมของแต่ละหน้า)", async () => {
    session.headers = {}
    const { requirePortalAffiliate } = await import("@lib/data/affiliate-portal")
    await expect(requirePortalAffiliate("th")).rejects.toThrow("NEXT_REDIRECT")
    expect(redirectTo).toHaveBeenCalledWith("/th/affiliate/login")
    expect(clientFetch).not.toHaveBeenCalled()
  })

  it("countryCode ไม่ใช่รหัสประเทศ 2 ตัว (export ของไฟล์ use server เรียกจาก client ได้) → path ไม่มีประเทศ (กัน open redirect)", async () => {
    clientFetch.mockResolvedValue({ affiliate: { ...AFFILIATE, payee_complete: false } })
    const { requirePortalAffiliate } = await import("@lib/data/affiliate-portal")
    await expect(requirePortalAffiliate("/evil.example")).rejects.toThrow("NEXT_REDIRECT")
    expect(redirectTo).toHaveBeenCalledWith("/affiliate/profile?payee=required")
  })
})

const PORTAL_DIR = path.join(__dirname, "app/[countryCode]/(main)/affiliate")
const pages = (dir: string, prefix = ""): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? pages(path.join(dir, e.name), `${prefix}${e.name}/`) : e.name === "page.tsx" ? [`${prefix}page.tsx`] : []
  )
const read = (rel: string) => fs.readFileSync(path.join(PORTAL_DIR, rel), "utf8")

const GUARDED = ["page.tsx", "programs/page.tsx", "earnings/page.tsx", "payouts/page.tsx"]
const EXCLUDED = [
  "profile/page.tsx",
  "terms/page.tsx",
  "login/page.tsx",
  "register/page.tsx",
  "line/complete/page.tsx",
  "line/[[...path]]/page.tsx",
]

describe("static: ทุกหน้าใต้ /affiliate/* ผ่าน guard ยกเว้นหน้าที่กฎ 19 ระบุ", () => {
  it("ทุก page.tsx อยู่ในรายการ guard หรือข้อยกเว้น (หน้าใหม่ต้องเลือกฝั่ง)", () => {
    expect(pages(PORTAL_DIR).sort()).toEqual([...GUARDED, ...EXCLUDED].sort())
  })

  it.each(GUARDED)("%s เรียก requirePortalAffiliate(countryCode) และไม่เรียก getAffiliate ตรง", (rel) => {
    const src = read(rel)
    expect(src).toMatch(/await requirePortalAffiliate\(countryCode\)/)
    expect(src).not.toMatch(/\bgetAffiliate\(\)/)
  })

  it.each(EXCLUDED)("%s ไม่ผ่าน guard", (rel) => {
    expect(read(rel)).not.toContain("requirePortalAffiliate")
  })

  it("หน้าโปรไฟล์แสดง notice affiliate-payee-required เมื่อ ?payee=required", () => {
    const src = read("profile/page.tsx")
    expect(src).toMatch(/query\.payee === "required"/)
    expect(src).toContain('data-testid="affiliate-payee-required"')
  })
})
