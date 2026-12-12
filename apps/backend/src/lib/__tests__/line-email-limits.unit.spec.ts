import { lineEmailRequestLimited } from "../line-email-limits"

// LINE-3b (spec 11 กฎ 7b): เพดานการขอ OTP ต่อ identity และต่ออีเมลข้าม identity
const NOW = Date.parse("2026-12-13T12:00:00.000Z")
const HOUR = 60 * 60 * 1000
const ago = (ms: number) => new Date(NOW - ms)
const row = (entity_id: string, requestedAgoMs: number, meta: Record<string, unknown> = {}) => ({
  entity_id,
  requested_at: ago(requestedAgoMs),
  provider_metadata: { request_count: 1, window_started_at: ago(requestedAgoMs).toISOString(), ...meta },
})
const check = (overrides: Partial<Parameters<typeof lineEmailRequestLimited>[0]>) =>
  lineEmailRequestLimited({ email: "a@example.com", ownRows: [], otherIdentities: 0, now: NOW, ...overrides })

describe("lineEmailRequestLimited", () => {
  it("ยังไม่เคยขอ → ไม่ติดเพดาน", () => {
    expect(check({})).toBe(false)
  })

  it("อีเมลเดิมภายใน 120 วิ → ติด; เก่ากว่า 120 วิ → ไม่ติด", () => {
    expect(check({ ownRows: [row("a@example.com", 119_000)] })).toBe(true)
    expect(check({ ownRows: [row("a@example.com", 121_000)] })).toBe(false)
  })

  it("request_count ครบ 5 ในกรอบ 24 ชม. → ติด; กรอบเก่ากว่า 24 ชม. → ไม่ติด", () => {
    const inWindow = { request_count: 5, window_started_at: ago(23 * HOUR).toISOString() }
    expect(check({ ownRows: [row("a@example.com", 200_000, inWindow)] })).toBe(true)
    expect(check({ ownRows: [row("a@example.com", 200_000, { ...inWindow, request_count: 4 })] })).toBe(false)
    const stale = { request_count: 5, window_started_at: ago(25 * HOUR).toISOString() }
    expect(check({ ownRows: [row("a@example.com", 200_000, stale)] })).toBe(false)
  })

  it("อีเมลต่างกันเกิน 3 ภายใน 24 ชม. → ติด; อีเมลเดิมใน 3 ตัวนั้นยังขอได้; แถวเก่ากว่า 24 ชม. ไม่นับ", () => {
    const three = [row("x@example.com", HOUR), row("y@example.com", HOUR), row("z@example.com", HOUR)]
    expect(check({ ownRows: three })).toBe(true)
    expect(check({ ownRows: three, email: "x@example.com" })).toBe(false)
    expect(check({ ownRows: [three[0], three[1], row("z@example.com", 25 * HOUR)] })).toBe(false)
    expect(check({ ownRows: three.slice(0, 2) })).toBe(false)
  })

  it("identity อื่นขออีเมลเดียวกันใน 24 ชม. ไม่เกิน 2 → ผ่าน; 3 → ติด (รวมผู้เรียก ≤ 3)", () => {
    expect(check({ otherIdentities: 2 })).toBe(false)
    expect(check({ otherIdentities: 3 })).toBe(true)
  })
})
