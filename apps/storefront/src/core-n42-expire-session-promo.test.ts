import { beforeEach, describe, expect, it, vi } from "vitest"

import { expireSession } from "@lib/data/session"
import { PENDING_PROMO_COOKIE } from "@lib/util/public-promotion"

// CORE-N42 (spec 01 กฎข้อ 226, AC-718): `expireSession` (JWT หมด — กฎ 216e) ลบ cookie โค้ดที่รอใช้จริง — ใช้ `@lib/data/cookies` และ `session` ของจริง
// mock แค่ขอบ (next/headers, next/cache, SDK) ด้วย cookie store ปลอมที่จำ `set` ครั้งสุดท้ายต่อชื่อ (แบบ `pay-37-expire-session-cart.test.ts`)
// เดิม `core-102-session-expired.test.ts` mock `removePendingPromoCookie` เป็น vi.fn() จึงไม่ล้มเมื่อลบบรรทัดนั้นออกจาก `expireSession`
type CookieSet = { value: string; maxAge?: number; path?: string }

const jar = vi.hoisted(() => ({
  request: new Map<string, string>(),
  lastSet: new Map<string, CookieSet>(),
}))

vi.mock("server-only", () => ({}))
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const set = jar.lastSet.get(name)
      if (set) return set.maxAge !== undefined && set.maxAge <= 0 ? undefined : { name, value: set.value }
      const value = jar.request.get(name)
      return value === undefined ? undefined : { name, value }
    },
    has: (name: string) => jar.request.has(name),
    set: (name: string, value: string, options: { maxAge?: number; path?: string } = {}) => {
      jar.lastSet.set(name, { value, maxAge: options.maxAge, path: options.path })
    },
  }),
  headers: async () => new Headers(),
}))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: vi.fn() } } }))

beforeEach(() => {
  jar.request = new Map([
    ["_medusa_jwt", "stale"],
    ["_medusa_cache_id", "c1"],
    [PENDING_PROMO_COOKIE, "SAVE10"],
  ])
  jar.lastSet = new Map()
})

describe("CORE-N42 expireSession ลบ cookie โค้ดที่รอใช้ (กฎ 226, กฎ 216e)", () => {
  it("มี cookie โค้ดที่รอใช้ + JWT → หลัง expireSession ลบทั้งคู่ (maxAge ≤ 0, path /) และอ่านค่าไม่ได้อีก", async () => {
    await expireSession()
    const promo = jar.lastSet.get(PENDING_PROMO_COOKIE)
    expect(promo, "ตั้ง cookie โค้ดที่รอใช้ใน response").toBeDefined()
    expect(promo!.maxAge).toBeLessThanOrEqual(0)
    expect(promo!.path).toBe("/")
    expect(jar.lastSet.get("_medusa_jwt")?.maxAge).toBeLessThanOrEqual(0)

    const { getPendingPromoCookie } = await import("@lib/data/cookies")
    expect(await getPendingPromoCookie()).toBeUndefined()
  })
})
