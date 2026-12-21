// XP-10 (docs/spec/12-affiliate-xendit-payout.md AC-389; กฎ 15, 16, 20, 21, 22; ADR-050): เอกสาร ops ของ Xendit payout
// ใน docs/ops/production.md — ค่าที่เอกสารอ้าง (ชื่อ env, label ของ admin, เหตุของ alert, เพดานส่งซ้ำ) อ่านจากโค้ดจริงเพื่อไม่ให้เอกสารเพี้ยนจากโค้ด
import { readdirSync, readFileSync } from "fs"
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

  // XP-N18 (spec 12 กฎ 41d): บัญชีธนาคารอย่างเดียว เอกสารไม่พูดถึง PromptPay ในขั้นนี้
  // spec 13 AC-433 (KYC-10a, กฎ 22): แอดมินไม่มีเมนูแก้ข้อมูลรับเงินแล้ว — ก่อนอนุมัติตรวจ "Payee profile" แล้ว Verify (ไม่ใช่แก้ Payout info)
  it("อนุมัติ: ข้อมูลผู้รับเงิน (Payee profile → Verify) แล้ว Approve & transfer / Reject", () => {
    expect(approve).not.toMatch(/Account type|PromptPay|พร้อมเพย์/)
    expect(approve).not.toMatch(/Payout info|Bank \(for Xendit transfers\)/)
    for (const word of [
      i18n.affiliates.actions.payee,
      i18n.payee.actions.verify,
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
    // KYC-8 (spec 13 AC-426) ต่อข้อ 20+ หลังข้อนี้ — ข้อ 19 ยังเป็น Xendit ต่อจาก LINE
    expect(items.find((i) => i.startsWith("18. "))).toContain("LINE Login")
  })

  it("go-live ข้อ 19 ตรวจค่าธรรมเนียมจริงของ Xendit จากรายการ ฿500 เทียบสัญญา (owner 2026-12-21 — v3 ไม่มี field ค่าธรรมเนียม, Q-XP-1)", () => {
    const item = items.find((i) => i.startsWith("19. Xendit payout")) ?? ""
    for (const word of ["ค่าธรรมเนียมของ Xendit", "ใบแจ้งยอด", "สัญญา", "Q-XP-1"]) {
      expect(item).toContain(word)
    }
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

// KYC-8 (docs/spec/13-affiliate-payee-profile.md AC-426; กฎ 16, 17, 23c; ADR-052 D1/D2, ADR-053): เอกสาร ops ของ R2 สอง bucket,
// reverse proxy/Cloudflare และ runbook bump @geothai/core — ชื่อ env/identifier อ่านจากโค้ดจริง
describe("AC-426 ไฟล์ (S3) และ CDN: R2 สอง bucket (กฎ 17)", () => {
  const files = section(doc, "ไฟล์ (S3) และ CDN")
  const infra = read("apps/backend/src/lib/infra-modules.ts")
  const envNames = [...new Set([...infra.matchAll(/env\.((?:KYC_)?S3_[A-Z_]+)/g)].map((m) => m[1]))]
  const lines = files.split(/\r?\n/)

  it("ชื่อ env ทุกตัวที่ infra-modules.ts อ่าน (S3_* + KYC_S3_*) อยู่ในหัวข้อและ .env.example", () => {
    expect(envNames).toEqual(
      expect.arrayContaining(["S3_BUCKET", "S3_FILE_URL", "S3_ENDPOINT", "S3_REGION", "KYC_S3_BUCKET", "KYC_S3_ACCESS_KEY_ID", "KYC_S3_SECRET_ACCESS_KEY"])
    )
    for (const name of envNames) {
      expect(has(files, `\`${name}\``)).toBe(yes(`\`${name}\``))
      expect(`${name}: ${new RegExp(`^#?\\s*${name}=`, "m").test(read("apps/backend/.env.example"))}`).toBe(`${name}: true`)
    }
  })

  it("provider r2-file (identifier จากโค้ด) ไม่ใช้ file-s3", () => {
    const identifier = read("apps/backend/src/modules/r2-file/service.ts").match(/static identifier = "([^"]+)"/)?.[1] ?? ""
    expect(identifier).toBe("r2-file")
    expect(files).toContain(`\`${identifier}\``)
    expect(files).not.toContain("@medusajs/medusa/file-s3")
    for (const line of lines.filter((l) => l.includes("file-s3"))) {
      expect(line).toContain("ไม่ใช้")
    }
  })

  it("bucket private: ห้ามเปิด r2.dev, custom domain และ public access", () => {
    const rule = lines.find((l) => l.includes("`KYC_S3_BUCKET`") && l.includes("ห้าม")) ?? ""
    for (const word of ["r2.dev", "custom domain", "public access"]) {
      expect(has(rule, word)).toBe(yes(word))
    }
  })

  it("CORS ของ bucket private: origin ของ admin (https, ไม่ใช่ *), method PUT อย่างเดียว, header content-type — สำหรับ import CSV ผ่าน presigned", () => {
    const block = files.match(/```json\n([\s\S]*?)```/)?.[1] ?? "[]"
    const rules = JSON.parse(block) as Array<Record<string, string[]>>
    expect(rules).toHaveLength(1)
    expect(rules[0].AllowedMethods).toEqual(["PUT"])
    expect(rules[0].AllowedOrigins.length).toBeGreaterThan(0)
    for (const origin of rules[0].AllowedOrigins) {
      expect(origin).toMatch(/^https:\/\/[^*]+$/)
    }
    expect(rules[0].AllowedHeaders.map((h) => h.toLowerCase())).toContain("content-type")
    for (const word of ["import CSV", "presigned", "CORS"]) {
      expect(has(files, word)).toBe(yes(word))
    }
  })

  it("token ของ R2: จำกัดเฉพาะ bucket, เลือก token เดียวสองสิทธิ์หรือแยก", () => {
    for (const word of ["Object Read & Write", "เฉพาะ bucket", "token เดียว", "แยก"]) {
      expect(has(files, word)).toBe(yes(word))
    }
  })

  it("dev: ลิงก์ export CSV ของ file-local ได้ 404 — เปิดไฟล์จาก private-uploads/; prod image USER node ต้องตั้ง S3", () => {
    const dev = lines.find((l) => l.includes("`apps/backend/private-uploads/`")) ?? ""
    expect(dev).toContain("404")
    const image = lines.find((l) => l.includes("`USER node`")) ?? ""
    expect(image).toContain("`check:go-live`")
  })

  it("ไม่มีค่าที่ดูเหมือน account id/key จริง (hex ≥ 32 ตัว)", () => {
    expect(files).not.toMatch(/[0-9a-f]{32,}/i)
  })
})

describe("AC-426 reverse proxy และ Cloudflare (ADR-052 D2, กฎ 15, 16)", () => {
  const proxy = section(doc, "Reverse proxy และ Cloudflare (spec 13)")
  const lines = proxy.split(/\r?\n/)

  it("เพดาน body ที่ reverse proxy: backend 1 MB ยกเว้น route อัปโหลดเอกสาร 14 MB; storefront 1 MB ยกเว้นหน้าสมัคร/โปรไฟล์ 11 MB", () => {
    const backend = lines.find((l) => l.includes("`/affiliate/me/payee/documents/*`")) ?? ""
    expect(backend).toContain("14 MB")
    expect(backend).toContain("1 MB")
    // ADR-052 ภาคผนวก (review #910): POST /admin/uploads path ตรงตัว 10 MB; presigned-urls ยัง 1 MB
    const adminUploads = lines.find((l) => l.includes("`POST /admin/uploads` **path ตรงตัว**")) ?? ""
    expect(adminUploads).toContain("10 MB")
    expect(proxy).toMatch(/`\/admin\/uploads\/presigned-urls`[^\n]*1 MB/)
    const nginx = proxy.match(/```nginx\n([\s\S]*?)```/)?.[1] ?? ""
    for (const directive of [
      "client_max_body_size 1m;",
      "location /affiliate/me/payee/documents/ { client_max_body_size 14m;",
      "location = /admin/uploads { client_max_body_size 10m;",
    ]) {
      expect(has(nginx, directive)).toBe(yes(directive))
    }
    expect(nginx).not.toMatch(/location \/admin\/uploads/)
    const adr = read("docs/decisions/ADR-052-affiliate-kyc-documents-storage.md")
    const appendix = adr.slice(adr.indexOf("## ภาคผนวก (2026-12-20, KYC-8 review #910)"))
    expect(adr).toContain("## ภาคผนวก (2026-12-20, KYC-8 review #910)")
    for (const word of ["`POST /admin/uploads`", "10 MB", "`/admin/uploads/presigned-urls`", "authorize"]) {
      expect(has(appendix, word)).toBe(yes(word))
    }
    const storefront = lines.find((l) => l.includes("`/<countryCode>/affiliate/register`")) ?? ""
    for (const word of ["`/<countryCode>/affiliate/profile`", "11 MB", "1 MB"]) {
      expect(has(storefront, word)).toBe(yes(word))
    }
  })

  it("ห้าม CDN/reverse proxy ทับ Cache-Control ของ /_next/static/* (immutable)", () => {
    const rule = lines.find((l) => l.includes("`/_next/static/*`") && l.includes("ห้าม")) ?? ""
    for (const word of ["`Cache-Control`", "immutable", "Respect Existing Headers"]) {
      expect(has(rule, word)).toBe(yes(word))
    }
  })

  it("storefront หลัง Cloudflare แบบ Proxied + origin รับเฉพาะ Cloudflare (Tunnel หรือ allowlist IP) ไม่งั้นปลอม CF-Connecting-IP ได้", () => {
    const rule = lines.find((l) => l.includes("`CF-Connecting-IP`") && l.includes("Proxied")) ?? ""
    expect(rule).not.toBe("")
    for (const word of ["Cloudflare Tunnel", "allowlist", "ปลอม"]) {
      expect(has(proxy, word)).toBe(yes(word))
    }
  })
})

describe("AC-426 Go-live checklist ของ KYC (กฎ 16, 17)", () => {
  const items = section(doc, "Go-live checklist").split(/\r?\n(?=\d+\. )/)

  it("ข้อ bucket private เปิดจาก URL สาธารณะไม่ได้ + check:go-live (S3_BUCKET)", () => {
    const item = items.find((i) => i.includes("`KYC_S3_BUCKET`")) ?? ""
    for (const word of ["r2.dev", "`S3_FILE_URL`", "`check:go-live`", "CORS"]) {
      expect(has(item, word)).toBe(yes(word))
    }
  })

  it("ข้อเพดาน body ของ reverse proxy และ cache ของ /_next/static", () => {
    const item = items.find((i) => i.includes("`/affiliate/me/payee/documents/*`")) ?? ""
    expect(item).toContain("`/_next/static/*`")
    expect(item).toMatch(/`POST \/admin\/uploads` ไม่ถูกตัดที่ proxy \(ไม่มี auth → ได้ 401/)
    expect(item).toMatch(/`\/admin\/uploads\/presigned-urls` → 413/)
  })

  it("ข้อยิงตรงที่ origin ของ storefront ไม่ได้ (CF-Connecting-IP)", () => {
    const item = items.find((i) => i.includes("`CF-Connecting-IP`")) ?? ""
    expect(item).toContain("ยิงตรงที่ origin")
  })
})

describe("AC-426 runbook bump @geothai/core (กฎ 23)", () => {
  const bump = section(doc, "bump `@geothai/core` (spec 13 กฎ 23)")
  const notice = read("NOTICE")
  const pinned = JSON.parse(read("apps/backend/package.json")).dependencies["@geothai/core"] as string

  it("pin เวอร์ชันเดียวกันสอง app ใน PR เดียว + compare-dataset.py (KYC-11) + NOTICE", () => {
    for (const word of ["`apps/backend/package.json`", "`apps/storefront/package.json`", "PR เดียว", "compare-dataset.py", "KYC-11", "`NOTICE`", "dataVersion"]) {
      expect(has(bump, word)).toBe(yes(word))
    }
  })

  it("SQL หา profile ที่ address_manual = false แบบไม่ดึง PII (รายงาน affiliate id เท่านั้น) + isValidThaiAddress", () => {
    const blocks = [...bump.matchAll(/```sql\n([\s\S]*?)```/g)].map((m) => m[1])
    expect(blocks.length).toBeGreaterThan(0)
    const sql = blocks.join("\n")
    expect(sql).toContain("FROM affiliate_payee_profile")
    expect(sql).toContain("address_manual = false")
    expect(sql).toContain("deleted_at IS NULL")
    for (const pii of ["tax_id", "bank_account_number", "address_line", "first_name", "phone", "contact_email"]) {
      expect(`${pii}: ${sql.includes(pii)}`).toBe(`${pii}: false`)
    }
    expect(bump).toContain("`isValidThaiAddress`")
    expect(bump).toContain("affiliate id")
  })

  it("NOTICE ระบุเวอร์ชันที่ pin และ dataVersion ของ @geothai/core ที่ติดตั้งอยู่", async () => {
    const { dataVersion } = await import("@geothai/core")
    expect(dataVersion).toMatch(/^\d{4}\.\d+\.\d+$/)
    expect(notice).toContain(`@geothai/core ${pinned} — dataVersion ${dataVersion}`)
  })
})

describe("AC-426 webhook ของ Xendit ต้องเป็นโดเมนจริง", () => {
  it("หัวข้อ Xendit dashboard: test mode ปฏิเสธ trycloudflare/ngrok — ใช้ named tunnel", () => {
    const dashboard = section(doc, "Xendit dashboard")
    const line = dashboard.split(/\r?\n/).find((l) => l.includes("trycloudflare")) ?? ""
    for (const word of ["ngrok", "named tunnel", "test mode"]) {
      expect(has(line, word)).toBe(yes(word))
    }
  })
})

// KYC-N3 (docs/spec/13-affiliate-payee-profile.md AC-447; review #928; ADR-052 ภาคผนวก 2026-12-21): server action ของ Next POST ไปที่ URL ของหน้า
// → reverse proxy หน้า storefront ต้องยกเว้นเพดาน 1 MB ให้ "หน้าที่อัปเอกสาร" แบบ path ตรงตัว — รายการหน้าอ่านจากโค้ด storefront (import closure ของ page.tsx)
describe("AC-447 เพดาน body ของ storefront: หน้าที่อัปเอกสารผ่าน server action (KYC-N3)", () => {
  const storefrontSrc = path.join(repoRoot, "apps/storefront/src")
  const appRoot = path.join(storefrontSrc, "app/[countryCode]")
  const UPLOAD_ACTION = "uploadAffiliatePayeeDocument"
  const aliases: [string, string][] = [
    ["@lib/", "lib/"],
    ["@modules/", "modules/"],
    ["@pages/", "pages/"],
    ["@/", ""],
  ]

  const sourceFiles = (readdirSync(storefrontSrc, { recursive: true }) as string[])
    .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.(test|spec)\.tsx?$/.test(f))
    .map((f) => path.join(storefrontSrc, f))

  function resolveImport(from: string, spec: string): string | null {
    const alias = aliases.find(([prefix]) => spec.startsWith(prefix))
    const base = alias
      ? path.join(storefrontSrc, alias[1] + spec.slice(alias[0].length))
      : spec.startsWith(".")
        ? path.resolve(path.dirname(from), spec)
        : null
    if (!base) {
      return null
    }
    for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")]) {
      if (sourceFiles.includes(candidate)) {
        return candidate
      }
    }
    return null
  }

  function closure(entry: string): Set<string> {
    const seen = new Set<string>()
    const queue = [entry]
    while (queue.length) {
      const file = queue.pop()!
      if (seen.has(file)) {
        continue
      }
      seen.add(file)
      const source = readFileSync(file, "utf8")
      for (const m of source.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g)) {
        const next = resolveImport(file, m[1])
        if (next) {
          queue.push(next)
        }
      }
    }
    return seen
  }

  /** `app/[countryCode]/(main)/affiliate/line/complete/page.tsx` → `/affiliate/line/complete` (ตัด route group/parallel slot) */
  const routeOf = (page: string) =>
    "/" +
    path
      .relative(appRoot, path.dirname(page))
      .split(path.sep)
      .filter((s) => s && !/^\(.*\)$/.test(s) && !s.startsWith("@"))
      .join("/")

  const pages = sourceFiles.filter((f) => f.startsWith(appRoot + path.sep) && /[\\/]page\.tsx?$/.test(f))
  const callers = sourceFiles.filter((f) => {
    const source = readFileSync(f, "utf8")
    return source.includes(UPLOAD_ACTION) && !source.includes(`export async function ${UPLOAD_ACTION}`)
  })
  const uploadRoutes = pages
    .filter((page) => callers.some((caller) => closure(page).has(caller)))
    .map(routeOf)
    .sort()
  const otherRoutes = pages.map(routeOf).filter((r) => !uploadRoutes.includes(r))
  /** แทน dynamic segment ด้วยค่าตัวอย่าง — `[handle]` → `x`, `[[...path]]` → `x` */
  const sample = (route: string) => route.replace(/\[\[?\.{0,3}[^\]]+\]\]?/g, "x")

  const proxy = section(doc, "Reverse proxy และ Cloudflare (spec 13)")
  const storefrontNginx =
    [...proxy.matchAll(/```nginx\n([\s\S]*?)```/g)].map((m) => m[1]).find((block) => block.includes("storefront")) ?? ""
  // `~` = สนตัวพิมพ์ (review #936 nit 1: `~*` ทำให้ `/th/affiliate/PROFILE` ได้ข้อยกเว้น) — regex ของ nginx (PCRE) ใช้กับ RegExp ของ JS ได้ตรงตัว
  const exception = storefrontNginx.match(/location ~ (\S+) \{ client_max_body_size (\d+)m;/)
  const exceptionRegex = exception ? new RegExp(exception[1]) : /$^/

  it("อ่านหน้าที่อัปเอกสารจากโค้ดได้ (หน้าสมัคร/สมัครด้วย LINE/โปรไฟล์) — ถ้า 0 = วิธีอ่านโค้ดพัง", () => {
    expect(callers.length).toBeGreaterThan(0)
    expect(uploadRoutes.length).toBeGreaterThanOrEqual(3)
  })

  it("ตัวอย่าง nginx ของ storefront: 1 MB ทุก path + ข้อยกเว้น regex ตรงตัวเฉพาะหน้าที่อัปเอกสาร", () => {
    expect(storefrontNginx).toContain("client_max_body_size 1m;")
    expect(storefrontNginx).not.toContain("location ~*")
    expect(exceptionRegex.test("/th/affiliate/PROFILE")).toBe(false)
    expect(exception).not.toBeNull()
    expect(exception![1].startsWith("^")).toBe(true)
    expect(exception![1].endsWith("$")).toBe(true)
    for (const route of uploadRoutes) {
      for (const url of [`/th${route}`, `/TH${route}`]) {
        expect(`${url}: ${exceptionRegex.test(url)}`).toBe(`${url}: true`)
      }
      // path ตรงตัว: path ย่อย/ไม่มี countryCode ไม่ได้ข้อยกเว้น
      for (const url of [`/th${route}/x`, route, `/th${route}x`, `/th${route.toUpperCase()}`]) {
        expect(`${url}: ${exceptionRegex.test(url)}`).toBe(`${url}: false`)
      }
    }
    // หน้าอื่นทั้งหมดของ storefront (รวมหน้าอื่นของ portal) ยังเพดาน 1 MB
    expect(otherRoutes.length).toBeGreaterThan(0)
    for (const route of otherRoutes) {
      const url = `/th${sample(route)}`.replace(/\/$/, "")
      expect(`${url}: ${exceptionRegex.test(url)}`).toBe(`${url}: false`)
    }
  })

  it("เพดานของข้อยกเว้นเท่ากับ serverActions.bodySizeLimit ของ next.config (และ proxyClientMaxBodySize)", () => {
    const nextConfig = read("apps/storefront/next.config.js")
    const limit = nextConfig.match(/bodySizeLimit:\s*"(\d+)mb"/)?.[1]
    expect(limit).toBeDefined()
    expect(nextConfig).toContain(`proxyClientMaxBodySize: "${limit}mb"`)
    expect(exception?.[2]).toBe(limit)
    const line = proxy.split(/\r?\n/).find((l) => l.includes("`/<countryCode>/affiliate/register`")) ?? ""
    expect(line).toContain(`${limit} MB`)
    expect(line).toContain("1 MB")
    for (const route of uploadRoutes) {
      expect(has(line, `\`/<countryCode>${route}\``)).toBe(yes(`\`/<countryCode>${route}\``))
    }
  })

  it("อธิบายว่า server action POST ไปที่ URL ของหน้า และ body เป็น multipart ไฟล์ดิบ (base64 เฉพาะขาไป backend)", () => {
    for (const word of ["`Next-Action`", "multipart/form-data", "10,485,760", "base64", "`/affiliate/me/payee/documents/<kind>`"]) {
      expect(has(proxy, word)).toBe(yes(word))
    }
  })

  it("go-live ข้อ reverse proxy ยิง 2 MB ไปทุกหน้าที่อัปเอกสารต้องไม่ได้ 413 และหน้าอื่นของ portal ได้ 413", () => {
    const items = section(doc, "Go-live checklist").split(/\r?\n(?=\d+\. )/)
    const item = items.find((i) => i.includes("`/affiliate/me/payee/documents/*`")) ?? ""
    expect(item.startsWith("21. ")).toBe(true)
    for (const route of uploadRoutes) {
      expect(has(item, `/th${route}`)).toBe(yes(`/th${route}`))
    }
    expect(item).toMatch(/2 MB[^\n]*`\/th\/affiliate\/profile`[^\n]*ไม่ได้ 413/)
    expect(item).toMatch(/`\/th\/affiliate\/programs` → 413/)
  })

  it("go-live ข้ออัปเอกสารจริง: ภาพสังเคราะห์เท่านั้น + ขั้นล้าง (Suspend + ลบ object ใน bucket private) — review #936 nit 2", () => {
    const items = section(doc, "Go-live checklist").split(/\r?\n(?=\d+\. )/)
    const item = items.find((i) => i.includes("`/affiliate/me/payee/documents/*`")) ?? ""
    for (const word of ["ภาพทดสอบสังเคราะห์เท่านั้น", "ไม่กด Verify", "Suspend", "`KYC_S3_BUCKET`", "`private/affiliate-kyc-<affiliate_id>-`", "ไม่ให้ไฟล์ค้างใน bucket private"]) {
      expect(has(item, word)).toBe(yes(word))
    }
    // key ที่บอกในเอกสารต้องตรงกับชื่อไฟล์ที่ workflow สร้าง + prefix private ของ provider
    const workflow = read("apps/backend/src/workflows/affiliate/payee-document.ts")
    expect(workflow).toContain("filename: `affiliate-kyc-${input.affiliate_id}-${doc.kind}.${doc.ext}`")
    expect(read("apps/backend/src/modules/r2-file/service.ts")).toContain('const PRIVATE_PREFIX = "private/"')
  })

  it("ADR-052 ภาคผนวก 2026-12-21 (KYC-N3) — ไม่แก้เนื้อเดิม", () => {
    const adr = read("docs/decisions/ADR-052-affiliate-kyc-documents-storage.md")
    const title = "## ภาคผนวก (2026-12-21, KYC-N3 review #928)"
    expect(adr).toContain(title)
    expect(adr.indexOf(title)).toBeGreaterThan(adr.indexOf("## ภาคผนวก (2026-12-20, KYC-8 review #910)"))
    const appendix = adr.slice(adr.indexOf(title))
    for (const word of ["server action", "11 MB", "413", ...uploadRoutes.map((r) => `\`/<countryCode>${r}\``)]) {
      expect(has(appendix, word)).toBe(yes(word))
    }
  })
})

// XP-N19 (spec 12 AC-439, กฎ 43g): go-live checklist มีข้อตั้งอัตราหักภาษี ณ ที่จ่าย — check:go-live ตรวจว่าตั้งแล้ว
describe("AC-439 Go-live checklist อัตราหักภาษี ณ ที่จ่าย (กฎ 43g)", () => {
  const items = section(doc, "Go-live checklist").split(/\r?\n(?=\d+\. )/)

  it("มีข้อตั้งอัตราหักภาษี ณ ที่จ่ายตามที่นักบัญชียืนยัน + ชี้ check:go-live และหน้า admin", () => {
    const item = items.find((i) => i.includes("ตั้งอัตราหักภาษี ณ ที่จ่ายตามที่นักบัญชียืนยัน")) ?? ""
    for (const word of ["`withdrawal_wht_rate`", "`check:go-live`", "นักบัญชี", "0–35"]) {
      expect(item).toContain(word)
    }
  })
})

// KYC-N4 (docs/spec/13-affiliate-payee-profile.md AC-453; follow-up r63): ImageMagick แบบ Q16 ที่ไม่ระบุ depth ได้ PNG 16-bit ~10 MB
// เกินช่วง "2–10 MB" ของ go-live ข้ออัปเอกสารจริง → ทุกคำสั่ง `magick` ต้องมี `-depth 8`
describe("AC-453 คำสั่ง magick สร้างภาพสังเคราะห์ระบุ -depth 8 (KYC-N4)", () => {
  const commands = [...doc.matchAll(/`(magick [^`]*)`/g)].map((m) => m[1])

  it("ทุกคำสั่ง magick ใน production.md มี -depth 8", () => {
    expect(commands.length).toBeGreaterThan(0)
    for (const cmd of commands) {
      expect(`${cmd}: ${/(^|\s)-depth 8(\s|$)/.test(cmd)}`).toBe(`${cmd}: true`)
    }
  })

  it("คำสั่งสร้างภาพสังเคราะห์ของ go-live ข้ออัปเอกสารจริงยังมี +noise Random, 1500x1100 และ kyc-n3-synthetic.png", () => {
    const items = section(doc, "Go-live checklist").split(/\r?\n(?=\d+\. )/)
    const item = items.find((i) => i.includes("`/affiliate/me/payee/documents/*`")) ?? ""
    const cmd = [...item.matchAll(/`(magick [^`]*)`/g)].map((m) => m[1])
    expect(cmd).toHaveLength(1)
    for (const word of ["-size 1500x1100", "+noise Random", "-depth 8", "kyc-n3-synthetic.png"]) {
      expect(has(cmd[0], word)).toBe(yes(word))
    }
  })
})
