import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { FRIENDSHIP_TIMEOUT_MS, type LiffClient, readFriendFlag } from "./liff-client"

// LINE-6c (spec 11 กฎ 15, AC-355): สถานะเพื่อน OA ก่อนแลก id_token — ล้ม/ค้างเกิน 3 วิ/ไม่ใช่ boolean → ไม่ส่ง (ล็อกอินต่อตามปกติ)
const liffWith = (getFriendship: () => unknown) => ({ getFriendship }) as unknown as LiffClient

describe("readFriendFlag", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it("timeout = 3 วินาที", () => {
    expect(FRIENDSHIP_TIMEOUT_MS).toBe(3000)
  })

  it.each([true, false])("getFriendship คืน { friendFlag: %s } → ค่านั้น", async (flag) => {
    await expect(readFriendFlag(liffWith(async () => ({ friendFlag: flag })))).resolves.toBe(flag)
  })

  it("getFriendship reject → undefined", async () => {
    await expect(readFriendFlag(liffWith(async () => Promise.reject(new Error("no scope"))))).resolves.toBeUndefined()
  })

  it("getFriendship throw แบบ sync → undefined", async () => {
    await expect(
      readFriendFlag(
        liffWith(() => {
          throw new Error("boom")
        })
      )
    ).resolves.toBeUndefined()
  })

  it.each([[{ friendFlag: "true" }], [{}], [null]])("ผลไม่ใช่ boolean (%j) → undefined", async (value) => {
    await expect(readFriendFlag(liffWith(async () => value))).resolves.toBeUndefined()
  })

  it("ค้างเกิน 3 วิ → undefined เมื่อครบ timeout", async () => {
    const result = readFriendFlag(liffWith(() => new Promise(() => {})))
    await vi.advanceTimersByTimeAsync(FRIENDSHIP_TIMEOUT_MS)
    await expect(result).resolves.toBeUndefined()
  })
})
