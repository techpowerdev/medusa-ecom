import { beforeEach, describe, expect, it, vi } from "vitest"

// LINE-8a (qa #819 D1, spec 11 กฎ 13a/13c): token สมัครค้าง (`_line_pending` / `_line_affiliate_pending`) ต้องหายทุกครั้งที่ตั้งหรือล้าง session
// ของ actor นั้น — ไม่งั้นบนเครื่องใช้ร่วม คนถัดไปเปิดหน้า complete แล้วสมัครบน identity LINE ของคนก่อนได้
const set = vi.fn()
const del = vi.fn()
vi.mock("server-only", () => ({}))
vi.mock("next/headers", () => ({ cookies: async () => ({ set, delete: del, get: () => undefined }) }))

const expired = (name: string) =>
  set.mock.calls.some(([n, v, o]) => n === name && v === "" && (o as { maxAge?: number })?.maxAge === -1) ||
  del.mock.calls.some(([n]) => n === name)

beforeEach(() => {
  set.mockReset()
  del.mockReset()
})

describe("ร้าน: setAuthToken / removeAuthToken ล้าง `_line_pending`", () => {
  it("ตั้ง session ใหม่ (login อีเมล/LINE/สมัคร) → ลบ pending", async () => {
    const { setAuthToken } = await import("@lib/data/cookies")
    await setAuthToken("tok")
    expect(expired("_line_pending")).toBe(true)
    expect(expired("_line_affiliate_pending")).toBe(false)
  })

  it("ออกจากระบบ/ล้าง session (signout, กฎ 13a, session หมดอายุ) → ลบ pending", async () => {
    const { removeAuthToken } = await import("@lib/data/cookies")
    await removeAuthToken()
    expect(expired("_line_pending")).toBe(true)
  })
})

// LINE-N3 (owner Q-R60-C1, spec 11 กฎ 13c): อายุ cookie pending 600 วิ (10 นาที) ทั้งสอง actor — ลดช่องเสี่ยงหน้าสมัครค้างบนเครื่องใช้ร่วม
describe("setLinePendingToken: maxAge 600 วิ", () => {
  it.each([
    ["customer", "_line_pending"],
    ["affiliate", "_line_affiliate_pending"],
  ] as const)("%s → %s httpOnly maxAge 600", async (actor, name) => {
    const { setLinePendingToken } = await import("@lib/data/cookies")
    await setLinePendingToken("tok", actor)
    expect(set).toHaveBeenCalledTimes(1)
    expect(set).toHaveBeenCalledWith(name, "tok", expect.objectContaining({ maxAge: 600, httpOnly: true, sameSite: "lax" }))
  })
})
