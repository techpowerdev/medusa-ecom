// XP-10 (docs/spec/12-affiliate-xendit-payout.md AC-389; กฎ 15, 16, 20, 21, 22; ADR-050): เอกสาร ops ของ Xendit payout
// ใน docs/ops/production.md — ค่าที่เอกสารอ้าง (ชื่อ env, label ของ admin, เหตุของ alert, เพดานส่งซ้ำ) อ่านจากโค้ดจริงเพื่อไม่ให้เอกสารเพี้ยนจากโค้ด
import { readFileSync } from "fs"
import path from "path"
import type { MedusaContainer } from "@medusajs/framework/types"
import { goLiveFailures } from "../scripts/check-go-live"
import { decideResend, XENDIT_RESEND_WINDOW_MS } from "../workflows/affiliate/resend-xendit-payout"
import { XENDIT_PAYOUT_STUCK_MS } from "../jobs/xendit-payout-reconcile"
import { XENDIT_PAYOUT_LOCK_TTL_S } from "../workflows/affiliate/approve-affiliate-withdrawal"
import { XENDIT_HTTP_TIMEOUT_MAX_MS } from "../modules/xendit-payout/service"

const repoRoot = path.resolve(__dirname, "../../../..")
const read = (file: string) => readFileSync(path.join(repoRoot, file), "utf8")

/** เนื้อหาใต้หัวข้อ (ระดับ 2–4) จนถึงหัวข้อระดับเดียวกันหรือสูงกว่าถัดไป; ไม่มี → "" */
function section(doc: string, title: string): string {
  const lines = doc.split(/\r?\n/)
  const start = lines.findIndex((line) => /^#{2,4} /.test(line) && line.replace(/^#+ /, "") === title)
  if (start < 0) {
    return ""
  }
  const level = lines[start].match(/^#+/)![0].length
  const end = lines.findIndex((line, i) => i > start && new RegExp(`^#{1,${level}} `).test(line))
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n")
}

/** ค่าจาก union ของ string literal ในไฟล์ source (เช่น `export type X = "a" | "b"`) */
function literalUnion(source: string, pattern: RegExp): string[] {
  const match = source.match(pattern)
  return match ? [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : []
}

/** แถวของตาราง alert ที่ code + key ตรง → cell ทั้งแถว (ไม่มี → []) */
function alertRow(body: string, code: string, key: string): string[] {
  const row = body
    .split(/\r?\n/)
    .map((l) => l.split("|").map((c) => c.trim()))
    .find((cells) => cells[1] === `\`${code}\`` && cells[2] === key)
  return row ?? []
}

const has = (body: string, word: string) => `${word}: ${body.includes(word)}`
const yes = (word: string) => `${word}: true`

const doc = read("docs/ops/production.md")
const xendit = section(doc, "Xendit payout")
const env = section(doc, "Env ของ Xendit")
const fee = section(doc, "ตั้งค่าธรรมเนียมถอน (หน้า admin)")
const approve = section(doc, "อนุมัติ/ปฏิเสธคำขอถอน")
const alerts = section(doc, "ops alert ของ Xendit payout")
const unconfirmed = section(doc, "payout `unconfirmed` — resolve")
const i18n = JSON.parse(read("apps/backend/src/admin/i18n/json/en/ecom-affiliate.json"))

describe("AC-389 หัวข้อ Xendit payout: env, webhook, prod guard", () => {
  it('มีหัวข้อ "Xendit payout" และหัวข้อย่อยครบ', () => {
    for (const body of [xendit, env, fee, approve, alerts, unconfirmed]) {
      expect(body).not.toBe("")
    }
  })

  it.each([["XENDIT_SECRET_KEY"], ["XENDIT_WEBHOOK_TOKEN"], ["XENDIT_API_BASE_URL"], ["XENDIT_HTTP_TIMEOUT_MS"]])(
    "%s อยู่ในหัวข้อ Env ของ Xendit และ apps/backend/.env.example",
    (name) => {
      expect(env).toContain(`\`${name}\``)
      expect(read("apps/backend/.env.example")).toMatch(new RegExp(`^#?\\s*${name}=`, "m"))
    }
  )

  it("XENDIT_API_BASE_URL มีคำเตือนห้ามตั้งบน staging/prod", () => {
    const warning = env.split(/\r?\n/).find((l) => l.includes("`XENDIT_API_BASE_URL`") && l.includes("ห้ามตั้ง")) ?? ""
    expect(warning).toContain("staging")
    expect(warning).toContain("prod")
  })

  it("webhook URL /hooks/xendit/payout, event v3_payout.* และ token x-callback-token", () => {
    expect(xendit).toContain("`${BACKEND_URL}/hooks/xendit/payout`")
    expect(xendit).toContain("`v3_payout.*`")
    expect(xendit).toContain("`x-callback-token`")
    expect(xendit).toContain("`XENDIT_WEBHOOK_TOKEN`")
  })

  it("หัวข้อ Prod guards มี guard ของ Xendit (กฎ 20)", () => {
    const guards = section(doc, "Prod guards (OPS-7, ADR-010)")
    const base = guards.split(/\r?\n/).find((l) => l.includes("`XENDIT_API_BASE_URL`")) ?? ""
    expect(base).toContain("ALLOW_TEST_PROVIDERS=true")
    const token = guards.split(/\r?\n/).find((l) => l.includes("`XENDIT_WEBHOOK_TOKEN`")) ?? ""
    expect(token).toContain("`XENDIT_SECRET_KEY`")
  })

  it("ไม่มีเลขยาวที่อาจเป็นเลขบัญชี/เลขบัตรจริง (กฎ 17)", () => {
    expect(xendit).not.toBe("")
    // ชื่อ migration (`Migration<timestamp>`) ไม่ใช่ข้อมูลบัญชี
    expect(xendit.replace(/Migration\d+/g, "")).not.toMatch(/\d{10,}/)
  })
})

describe("AC-389 ขั้นตั้งค่าธรรมเนียมและอนุมัติในหน้า admin", () => {
  it("ค่าธรรมเนียม: label จริงของ admin, ช่วง [0, 500), ไม่ใช่ env และห้ามแก้ DB ตรง", () => {
    for (const word of [
      i18n.nav.label,
      i18n.tabs.payouts,
      i18n.withdrawalFee.heading,
      i18n.withdrawalFee.edit,
      i18n.withdrawalFee.notSet,
      "`[0, 500)`",
      "`POST /admin/affiliate/settings`",
      "ไม่ใช่ env",
      "`raw_withdrawal_fee`",
    ]) {
      expect(has(fee, word)).toBe(yes(word))
    }
  })

  // XP-N18 (spec 12 กฎ 41d): drawer ไม่มี Account type แล้ว — บัญชีธนาคารอย่างเดียว เอกสารไม่พูดถึง PromptPay ในขั้นนี้
  it("อนุมัติ: ข้อมูลรับเงิน (bank) แล้ว Approve & transfer / Reject", () => {
    expect(approve).not.toMatch(/Account type|PromptPay|พร้อมเพย์/)
    for (const word of [
      i18n.affiliates.actions.payoutInfo,
      i18n.payoutInfo.fields.bank_code,
      i18n.payouts.approve,
      i18n.payouts.reject,
      "`XENDIT_PAYOUT_REJECTED`",
      "`AFFILIATE_NOT_ACTIVE`",
    ]) {
      expect(has(approve, word)).toBe(yes(word))
    }
  })
})

describe("AC-389 ops alert แต่ละเหตุ (กฎ 15) และสิ่งที่แอดมินต้องทำ", () => {
  const workflows = path.join(repoRoot, "apps/backend/src/workflows/affiliate")
  const apply = readFileSync(path.join(workflows, "apply-xendit-payout-status.ts"), "utf8")
  const approveSource = readFileSync(path.join(workflows, "approve-affiliate-withdrawal.ts"), "utf8")
  const reasons = [
    ...literalUnion(apply, /export type XenditAlertReason = ([^\n]+)/),
    ...literalUnion(apply, /reason: XenditAlertReason \| ([^\n]+)/),
  ]
  const subtypes = literalUnion(approveSource, /export type DuplicateRiskSubtype = ([^\n]+)/)

  it("อ่านเหตุจากโค้ดได้ครบ", () => {
    expect(reasons).toEqual(
      expect.arrayContaining(["insufficient_balance", "reversed", "duplicate_risk", "unexpected_status", "mismatch", "unconfirmed", "stuck"])
    )
    expect(subtypes).toEqual(["conflict_409", "second_id", "failed_succeeded"])
  })

  it("ทุกเหตุมี code ของ alert (XENDIT_PAYOUT_<เหตุ>) และ key ในหัวข้อ alert", () => {
    for (const reason of reasons) {
      const code = `\`XENDIT_PAYOUT_${reason.toUpperCase()}\``
      expect(has(alerts, code)).toBe(yes(code))
    }
    for (const subtype of subtypes) {
      expect(has(alerts, `duplicate_risk:${subtype}`)).toBe(yes(`duplicate_risk:${subtype}`))
    }
    expect(alerts).toContain("unexpected_status:<สถานะของเรา>_<สถานะ Xendit>")
  })

  it("ทุก cause ของ unconfirmed ที่ decideResend ให้ได้อยู่ในเอกสาร", () => {
    const causes = [
      decideResend("stop", undefined),
      ...[401, 403, 404].map((status) =>
        decideResend("send", { outcome: "rejected", xendit_payout_id: null, http_status: status })
      ),
      decideResend("send", { outcome: "rejected", xendit_payout_id: null }),
    ].map((d) => (d as { cause: string }).cause)
    expect(causes).toEqual(["window", "http_401", "http_403", "http_404", "invalid_request"])
    for (const cause of causes) {
      expect(has(alerts, `unconfirmed:${cause}`)).toBe(yes(`unconfirmed:${cause}`))
    }
  })

  it("แต่ละแถวของตารางมี key ตรงกับเหตุในโค้ด (key ผิด = แถวหาย)", () => {
    for (const reason of ["insufficient_balance", "reversed", "mismatch", "stuck"]) {
      const row = alertRow(alerts, `XENDIT_PAYOUT_${reason.toUpperCase()}`, `\`${reason}\``)
      expect(`${reason}: ${row.length}`).toBe(`${reason}: 6`)
    }
    for (const subtype of subtypes) {
      expect(alertRow(alerts, "XENDIT_PAYOUT_DUPLICATE_RISK", `\`duplicate_risk:${subtype}\``)).toHaveLength(6)
    }
    expect(
      alertRow(alerts, "XENDIT_PAYOUT_UNEXPECTED_STATUS", "`unexpected_status:<สถานะของเรา>_<สถานะ Xendit>`")
    ).toHaveLength(6)
  })

  it("สิ่งที่แอดมินต้องทำของเหตุที่เสี่ยงจ่ายซ้ำ (second_id, failed_succeeded, mismatch)", () => {
    const action = (code: string, key: string) => alertRow(alerts, code, key)[4] ?? ""
    const secondId = action("XENDIT_PAYOUT_DUPLICATE_RISK", "`duplicate_risk:second_id`")
    expect(secondId).toContain("ถ้าโอนสำเร็จทั้งคู่ = จ่ายซ้ำ")
    expect(secondId).toContain("ติดต่อ affiliate")
    const failedSucceeded = action("XENDIT_PAYOUT_DUPLICATE_RISK", "`duplicate_risk:failed_succeeded`")
    expect(failedSucceeded).toContain("ยัง `requested` → Reject")
    expect(failedSucceeded).toContain("ไม่แก้สถานะใน DB ตรง")
    expect(action("XENDIT_PAYOUT_MISMATCH", "`mismatch`")).toContain("ห้ามผูก id ที่ไม่ตรงด้วยมือ")
  })

  it("conflict_409: ห้าม not_found_at_xendit ไม่ว่ากรณีใด — เจอผูก id, ไม่เจอติดต่อ Xendit support ไม่คืน entry", () => {
    const action = alertRow(alerts, "XENDIT_PAYOUT_DUPLICATE_RISK", "`duplicate_risk:conflict_409`")[4] ?? ""
    for (const word of ["ห้ามใช้ `not_found_at_xendit`", "ไม่ว่ากรณีใด", '{ "xendit_payout_id" }', "Xendit support", "ไม่คืน entry"]) {
      expect(has(action, word)).toBe(yes(word))
    }
  })

  it("reversed: entry คง paid แอดมินจัดการเอง (Q-XP-4); stuck = 48 ชม.", () => {
    const reversed = alerts.split(/\r?\n/).find((l) => l.includes("`XENDIT_PAYOUT_REVERSED`")) ?? ""
    expect(reversed).toContain("Q-XP-4")
    expect(reversed).toContain("คง `paid`")
    expect(reversed).toContain("แอดมินจัดการ")
    expect(XENDIT_PAYOUT_STUCK_MS).toBe(48 * 60 * 60 * 1000)
    const stuck = alerts.split(/\r?\n/).find((l) => l.includes("`XENDIT_PAYOUT_STUCK`")) ?? ""
    expect(stuck).toContain("48 ชม.")
  })
})

describe("AC-389 runbook payout unconfirmed (กฎ 16b, 16c)", () => {
  const lines = unconfirmed.split(/\r?\n/)

  it("เพดานส่งซ้ำในเอกสารตรงกับโค้ด (1 ชม.) และ XP-11 ต้องยืนยันอายุ idempotency key ≥ เพดาน", () => {
    expect(XENDIT_RESEND_WINDOW_MS).toBe(60 * 60 * 1000)
    expect(unconfirmed).toContain("1 ชม.")
    const xp11 = section(doc, "Xendit payout").split(/\r?\n/).find((l) => l.includes("XP-11") && l.includes("idempotency")) ?? ""
    expect(xp11).toContain("`XENDIT_RESEND_WINDOW_MS`")
  })

  it("ค้นใน dashboard ของ Xendit ด้วย reference = payout id ก่อน แล้วจึง POST …/resolve", () => {
    const dashboard = unconfirmed.indexOf("reference_id = payout id")
    const resolve = unconfirmed.indexOf("POST /admin/affiliate/payouts/<payout_id>/resolve")
    expect(dashboard).toBeGreaterThanOrEqual(0)
    expect(resolve).toBeGreaterThan(dashboard)
    expect(unconfirmed).toContain('{ "xendit_payout_id": "<po-…>" }')
    expect(unconfirmed).toContain('{ "not_found_at_xendit": true }')
  })

  it("not_found_at_xendit ใช้ได้เฉพาะหลัง resend_stopped_at ตั้ง (รอ alert unconfirmed ก่อน) — ไม่งั้น AFFILIATE_PAYOUT_NOT_RESOLVABLE", () => {
    const notFound = lines.find((l) => l.includes("not_found_at_xendit") && l.includes("resend_stopped_at")) ?? ""
    expect(notFound).toContain("`XENDIT_PAYOUT_UNCONFIRMED`")
    expect(notFound).toContain("`AFFILIATE_PAYOUT_NOT_RESOLVABLE`")
    expect(unconfirmed).toContain("`NOT_FOUND_AT_XENDIT`")
    expect(unconfirmed).toContain("`XENDIT_PAYOUT_MISMATCH`")
  })

  it("ห้ามส่งคำสั่งโอนใหม่เองใน dashboard และขั้น 1 ค้น dashboard ก่อนเสมอ", () => {
    expect(unconfirmed).toContain("ห้ามส่งคำสั่งโอนใหม่เองใน dashboard")
    const step1 = unconfirmed.split(/\r?\n(?=\d+\. )/).find((i) => i.startsWith("1. ")) ?? ""
    expect(step1).toContain("reference_id = payout id **ก่อนเสมอ**")
  })

  it("payout ที่เคยได้ 409 ห้ามใช้ not_found_at_xendit ไม่ว่ากรณีใด (กฎ 11, 24 — Xendit มีรายการของ key แล้ว) และโค้ดกันด้วย AFFILIATE_PAYOUT_XENDIT_CONFLICT", () => {
    const rule = lines.find((l) => l.includes("conflict_409") && l.includes("ห้ามใช้ `not_found_at_xendit` ไม่ว่ากรณีใด")) ?? ""
    expect(rule).toContain("แม้ได้ `unconfirmed` แล้ว")
    expect(rule).toContain("`xendit_conflict_at`")
    expect(rule).toContain("`AFFILIATE_PAYOUT_XENDIT_CONFLICT`")
    const next = lines.slice(lines.indexOf(rule) + 1, lines.indexOf(rule) + 3).join("\n")
    expect(next).toContain("Xendit support")
    expect(next).toContain("ไม่คืน entry")
    const notFound = lines.find((l) => l.includes('{ "not_found_at_xendit": true }') && l.includes("resend_stopped_at")) ?? ""
    expect(notFound).toContain("ไม่เคยได้ 409 (`duplicate_risk:conflict_409`")
    expect(notFound).toContain("`AFFILIATE_PAYOUT_XENDIT_CONFLICT`")
  })

  it("พฤติกรรมของ Xendit ที่ยังไม่ยืนยันระบุ XP-11 และแยก webhook กับรอบ job สำรอง", () => {
    const retry = xendit.split(/\r?\n/).find((l) => l.includes("6 ครั้งใน 24 ชม.")) ?? ""
    expect(retry).toContain("ยืนยันใน XP-11")
    const paid = approve.split(/\r?\n/).findIndex((l) => l.includes("webhook เปลี่ยนเป็น `paid` เองทันที"))
    expect(paid).toBeGreaterThanOrEqual(0)
    expect(approve.split(/\r?\n/)[paid + 1]).toContain("job สำรอง `xendit-payout-reconcile`")
  })

  it("ถอด XENDIT_SECRET_KEY แล้ว job return ทันที (ไม่มีการตาม) และ 409 = หยุดส่งซ้ำทันที (XP-N5 กฎ 24b — ไม่ใช่ส่งซ้ำทุกรอบจนเพดาน)", () => {
    const removeKey = xendit.split(/\r?\n/).find((l) => l.includes("ถอด `XENDIT_SECRET_KEY`")) ?? ""
    expect(removeKey).toContain("`xendit-payout-reconcile`")
    expect(removeKey).toContain("return ทันที")
    const conflict = lines.find((l) => l.includes("409") && l.includes("หยุดส่งซ้ำทันที")) ?? ""
    for (const word of ["`xendit_conflict_at`", "`resend_stopped_at`", "duplicate_risk:conflict_409", "ทุก `error_code`"]) {
      expect(has(conflict, word)).toBe(yes(word))
    }
  })
})

// XP-N5 (AC-394, กฎ 24h, Q-XP-8 (ก)): runbook อ้างการกันในโค้ด แทนการค้น log; ล้าง xendit_conflict_at ใน DB ได้ทางเดียวตามขั้นที่รัดไว้ (review #868 r2)
describe("AC-394 runbook ของ payout ที่เคยได้ 409 (กฎ 24h)", () => {
  const conflictRow = alertRow(alerts, "XENDIT_PAYOUT_DUPLICATE_RISK", "`duplicate_risk:conflict_409`").join(" | ")
  const runbook = unconfirmed
  const lines = runbook.split(/\r?\n/)
  const clearStep = section(doc, "ล้าง `xendit_conflict_at` (Q-XP-8)")

  it("แถว conflict_409 และ runbook unconfirmed อ้าง AFFILIATE_PAYOUT_XENDIT_CONFLICT, xendit_conflict_at, xendit_payout_conflict_mark_failed", () => {
    for (const word of ["`AFFILIATE_PAYOUT_XENDIT_CONFLICT`", "`xendit_conflict_at`", "ทุก `error_code`", "หยุดส่งคำสั่งซ้ำทันที"]) {
      expect(has(conflictRow, word)).toBe(yes(word))
    }
    for (const word of ["`AFFILIATE_PAYOUT_XENDIT_CONFLICT`", "`xendit_conflict_at`", "`xendit_payout_conflict_mark_failed payout=<payout_id>`"]) {
      expect(has(runbook, word)).toBe(yes(word))
    }
  })

  it("ไม่มีคำสั่งค้น log xendit_payout_create_failed และไม่มี 'ส่งซ้ำทุกรอบ' คู่กับ 409", () => {
    for (const body of [xendit, alerts, runbook]) {
      expect(body).not.toContain("`xendit_payout_create_failed ref=<payout_id>`")
      expect(body).not.toContain("xendit_payout_create_failed ref=")
    }
    for (const line of `${alerts}\n${runbook}`.split(/\r?\n/).filter((l) => l.includes("409"))) {
      expect(line).not.toContain("ส่งซ้ำทุกรอบ")
      expect(line).not.toMatch(/ส่งซ้ำ[^.;]*ทุกรอบ/)
    }
  })

  it("alert conflict_409 มาแต่ xendit_conflict_at ว่าง (บันทึกล้ม) = ถือว่าเคย 409 ห้าม not_found และตรวจว่า payout ถูกปิด failed ไปแล้วหรือยัง", () => {
    const markFailed = lines.find((l) => l.includes("`xendit_payout_conflict_mark_failed payout=<payout_id>`")) ?? ""
    expect(markFailed).toContain("`xendit_conflict_at` ว่าง")
    expect(markFailed).toContain("ถือว่าเคยได้ 409")
    expect(markFailed).toContain("ห้าม `not_found_at_xendit`")
    const idx = lines.indexOf(markFailed)
    const detail = lines.slice(idx, idx + 3).join("\n")
    expect(detail).toContain("`GET /admin/affiliate/payouts/<payout_id>`")
    expect(detail).toContain("`failed`")
    expect(detail).toContain("`NOT_FOUND_AT_XENDIT`")
  })

  it("ขั้นล้าง xendit_conflict_at (Q-XP-8): เฉพาะ Xendit support ยืนยันเป็นลายลักษณ์อักษร + เลขเคสใน ticket ก่อนทำ", () => {
    expect(clearStep).not.toBe("")
    for (const word of ["Q-XP-8", "Xendit support", "ลายลักษณ์อักษร", "เลขเคส", "ticket", "ค่าก่อนแก้", "ค่าหลังแก้", "ทีละแถว"]) {
      expect(has(clearStep, word)).toBe(yes(word))
    }
    // ticket ก่อน SQL
    expect(clearStep.indexOf("เลขเคส")).toBeLessThan(clearStep.indexOf("UPDATE affiliate_payout"))
    // runbook unconfirmed ชี้มาที่ขั้นนี้
    expect(runbook).toContain("ล้าง `xendit_conflict_at` (Q-XP-8)")
  })

  it("SQL รัดตาม review #868 r2: WHERE ครบทุกเงื่อนไข, SET เฉพาะ xendit_conflict_at, ต้องได้ UPDATE 1 (0 = หยุดตรวจใหม่)", () => {
    // XP-N9 กฎ 32 (AC-404): block แรก BEGIN + UPDATE ไม่มี COMMIT → ตรวจ `UPDATE 1` → block ที่สอง `COMMIT;` อย่างเดียว
    const blocks = [...clearStep.matchAll(/```sql\n([\s\S]*?)```/g)]
    expect(blocks.length).toBeGreaterThanOrEqual(2)
    const strip = (sql: string) => sql.replace(/--[^\n]*/g, "").replace(/\s+/g, " ").trim()
    const statement = strip(blocks[0][1])
    expect(statement.startsWith("BEGIN;")).toBe(true)
    expect(statement).not.toContain("COMMIT")
    expect(strip(blocks[1][1])).toBe("COMMIT;")
    const between = clearStep.slice(blocks[0].index! + blocks[0][0].length, blocks[1].index!)
    expect(between).toContain("`UPDATE 1`")
    expect(statement).toContain("UPDATE affiliate_payout SET xendit_conflict_at = NULL WHERE")
    for (const cond of [
      "id = '<payout_id>'",
      "method = 'xendit'",
      "status = 'processing'",
      "xendit_payout_id IS NULL",
      "xendit_conflict_at IS NOT NULL",
      "resend_stopped_at IS NOT NULL",
    ]) {
      expect(has(statement, cond)).toBe(yes(cond))
    }
    // SET มีแค่ column เดียว
    expect(statement).toMatch(/SET xendit_conflict_at = NULL WHERE/)
    expect(clearStep).toContain("`UPDATE 1`")
    expect(clearStep).toMatch(/`UPDATE 0`[^\n]*(ROLLBACK)[^\n]*หยุด/)
  })

  it("ห้ามล้าง resend_stopped_at และห้ามแก้ column อื่น — ไม่มี SQL ใดใน production.md ตั้ง resend_stopped_at หรือ xendit_conflict_at นอกขั้นนี้", () => {
    expect(clearStep).toContain("**ห้ามล้าง `resend_stopped_at`**")
    expect(doc).not.toMatch(/SET[^;]*resend_stopped_at\s*=/i)
    const setsConflict = doc.match(/SET\s+xendit_conflict_at\s*=\s*NULL/gi) ?? []
    expect(setsConflict).toHaveLength(1)
  })

  it("ยืนยันด้วย GET /admin/affiliate/payouts/:id หลังล้างก่อนใช้ not_found", () => {
    const verify = clearStep.indexOf("`GET /admin/affiliate/payouts/<payout_id>`", clearStep.indexOf("UPDATE affiliate_payout"))
    const notFound = clearStep.indexOf('{ "not_found_at_xendit": true }')
    expect(verify).toBeGreaterThan(0)
    expect(notFound).toBeGreaterThan(verify)
  })
})

/** container ปลอมของ goLiveFailures: ไม่มีแถว affiliate_setting, ไม่มี region, datctype ปกติ */
function fakeContainer() {
  const services: Record<string, unknown> = {
    query: { graph: async () => ({ data: [] }) },
    logger: { warn: () => undefined },
    __pg_connection__: { raw: async () => ({ rows: [{ datctype: "en_US.utf8" }] }) },
  }
  return { resolve: (key: string) => services[key] } as unknown as MedusaContainer
}

describe("AC-389 go-live (กฎ 20, 21)", () => {
  const goLive = section(doc, "Go-live checklist")
  const items = goLive.split(/\r?\n(?=\d+\. )/)

  it('go-live ข้อใหม่ "โอนถอนจริง ฿500 1 รายการ + webhook ถึง" ต่อท้ายรายการเดิม', () => {
    const item = items.find((i) => i.includes("โอนถอนจริง")) ?? ""
    expect(item.startsWith("19. Xendit payout")).toBe(true)
    for (const word of ["฿500", "webhook", "check:go-live", "Xendit payout", "XP-11"]) {
      expect(has(item, word)).toBe(yes(word))
    }
    expect(items.indexOf(item)).toBe(items.length - 1)
    expect(items.find((i) => i.startsWith("18. "))).toContain("LINE Login")
  })

  it("check:go-live FAIL เมื่อตั้ง key แต่ยังไม่ตั้งค่าธรรมเนียม — ข้อความชี้หน้า admin", async () => {
    const failures = await goLiveFailures(fakeContainer(), {
      NODE_ENV: "production",
      STRIPE_API_KEY: "sk_live_from_env",
      XENDIT_SECRET_KEY: "xnd_production_from_env",
      XENDIT_WEBHOOK_TOKEN: "token-from-env",
    })
    expect(failures.filter((f) => f.includes("ค่าธรรมเนียมถอน"))).toHaveLength(1)
  })
})

// XP-N3 (spec 12 AC-395, กฎ 22): แก้ค่าธรรมเนียมใน DB ตรง (ไม่ใช่ทางปกติ) ต้องแก้ทั้งสองคอลัมน์ — ระบบอ่าน raw ก่อน
describe("AC-395 runbook แก้ค่าธรรมเนียมใน DB ตรง", () => {
  const dbFix = section(doc, "แก้ค่าธรรมเนียมใน DB ตรง (ไม่ใช่ทางปกติ)")

  it("เป็นหัวข้อย่อยของการตั้งค่าธรรมเนียม และบอกว่าทางปกติคือหน้า admin", () => {
    expect(dbFix).not.toBe("")
    expect(fee).toContain(dbFix.trim())
    expect(has(dbFix, "หน้า admin")).toBe(yes("หน้า admin"))
  })

  it("SQL แก้ทั้ง withdrawal_fee และ raw_withdrawal_fee ใน UPDATE เดียว", () => {
    const sql = dbFix.match(/UPDATE affiliate_setting[^;]*;/)?.[0] ?? ""
    expect(sql).toMatch(/SET withdrawal_fee = /)
    expect(sql).toMatch(/raw_withdrawal_fee = '\{"value":"[^"]+","precision":20\}'::jsonb/)
    expect(sql).toContain("scope = 'global'")
    expect(dbFix).toContain("`withdrawal_fee`")
    expect(dbFix).toContain("`raw_withdrawal_fee`")
  })

  it("ไม่เหลือข้อความ \"ห้ามแก้ DB ตรง\" ที่ขัดกับ runbook", () => {
    expect(fee).not.toContain("ห้ามแก้ DB ตรง")
  })
})

// XP-N8 (spec 12 AC-399, กฎ 28d): ttl ของ lock และเพดาน timeout ในเอกสาร ops ตรงกับโค้ด
describe("AC-399 หัวข้อ Xendit: ttl ของ lock และเพดาน XENDIT_HTTP_TIMEOUT_MS", () => {
  it("ไม่มี ttl 30 วิ; ttl ของ lock = XENDIT_PAYOUT_LOCK_TTL_S พร้อมผลข้างเคียง webhook 503", () => {
    expect(xendit).not.toContain("ttl 30 วิ")
    const line = xendit.split(/\r?\n/).find((l) => l.includes("XENDIT_PAYOUT_LOCK_TTL_S")) ?? ""
    expect(has(line, `${XENDIT_PAYOUT_LOCK_TTL_S} วิ`)).toBe(yes(`${XENDIT_PAYOUT_LOCK_TTL_S} วิ`))
    expect(has(line, "503")).toBe(yes("503"))
  })

  it("บรรทัด XENDIT_HTTP_TIMEOUT_MS บอกเพดาน 15000 (ค่าที่มากกว่าถูกตัด)", () => {
    const line = env.split(/\r?\n/).find((l) => l.includes("`XENDIT_HTTP_TIMEOUT_MS`")) ?? ""
    expect(has(line, String(XENDIT_HTTP_TIMEOUT_MAX_MS))).toBe(yes(String(XENDIT_HTTP_TIMEOUT_MAX_MS)))
    expect(/เพดาน|ไม่เกิน/.test(line)).toBe(true)
  })
})
