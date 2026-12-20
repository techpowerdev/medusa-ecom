import { readFileSync } from "fs"
import path from "path"
import { XENDIT_PAYOUT_LOCK_TTL_S } from "../approve-affiliate-withdrawal"
import { XENDIT_HTTP_TIMEOUT_MAX_MS } from "../../../modules/xendit-payout/service"

// XP-N8 (docs/spec/12-affiliate-xendit-payout.md กฎ 28, AC-399): acquireLockStep ของ Medusa 2.23.1 ตั้ง expire = ttl ครั้งเดียว ไม่ต่ออายุ
// → workflow ที่เรียก Xendit ใต้ lock ต้องใช้ ttl ที่ครอบ รอ lock ตัวที่สอง + create + GET + เผื่อ DB/ops alert
const LOCK_WAIT_MS = 5_000
const MARGIN_MS = 30_000

const source = (file: string) => readFileSync(path.join(__dirname, "..", file), "utf8")
const acquireCalls = (code: string) => code.match(/acquireLockStep\(\{[^}]*\}\)/g) ?? []

describe("AC-399 ttl ของ lock ใน workflow ที่เรียก Xendit (กฎ 28)", () => {
  it("XENDIT_PAYOUT_LOCK_TTL_S ครอบ รอ lock 5 วิ + HTTP สองครั้งที่เพดาน + เผื่อ 30 วิ", () => {
    expect(XENDIT_HTTP_TIMEOUT_MAX_MS).toBe(15_000)
    expect(XENDIT_PAYOUT_LOCK_TTL_S * 1000).toBeGreaterThanOrEqual(LOCK_WAIT_MS + 2 * XENDIT_HTTP_TIMEOUT_MAX_MS + MARGIN_MS)
  })

  it.each([
    ["approve-affiliate-withdrawal.ts", 2],
    ["resend-xendit-payout.ts", 4],
    ["apply-xendit-payout-status.ts", 2],
  ])("%s: acquireLockStep ทั้ง %i ที่ใช้ ttl: XENDIT_PAYOUT_LOCK_TTL_S และไม่มี ttl ตัวเลข", (file, count) => {
    const code = source(file)
    const calls = acquireCalls(code)
    expect(calls).toHaveLength(count)
    for (const call of calls) {
      expect(call).toContain("ttl: XENDIT_PAYOUT_LOCK_TTL_S")
    }
    expect(code).not.toMatch(/ttl:\s*\d/)
  })

  // KYC-7b1 (spec 13 Non-functional): verify/reject ของแอดมินถือ lock affiliate-payout:<id> ตัวเดียวกับคำขอถอน — ttl 30
  it.each([["affiliate-withdrawal.ts"], ["affiliate-payout.ts"], ["payee-verification.ts"]])("%s (ไม่เรียก Xendit) คง ttl: 30", (file) => {
    const calls = acquireCalls(source(file))
    expect(calls.length).toBeGreaterThan(0)
    for (const call of calls) {
      expect(call).toContain("ttl: 30")
    }
  })

  it("payee-verification.ts: verify/reject ใช้ key ของ withdrawalLockKey (affiliate-payout:<id>) ตัวเดียวกับคำขอถอน/แก้ profile", () => {
    const code = source("payee-verification.ts")
    expect(code).toMatch(/withdrawalLockKey\(input\.affiliate_id\)/)
    expect(acquireCalls(code)).toHaveLength(1)
  })
})
