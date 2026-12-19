// XP-10 (docs/spec/12-affiliate-xendit-payout.md AC-389; กฎ 15, 16, 20, 21, 22; ADR-050): เอกสาร ops ของ Xendit payout
// ใน docs/ops/production.md — ค่าที่เอกสารอ้าง (ชื่อ env, label ของ admin, เหตุของ alert, เพดานส่งซ้ำ) อ่านจากโค้ดจริงเพื่อไม่ให้เอกสารเพี้ยนจากโค้ด
import { readFileSync } from "fs"
import path from "path"
import type { MedusaContainer } from "@medusajs/framework/types"
import { goLiveFailures } from "../scripts/check-go-live"
import { decideResend, XENDIT_RESEND_WINDOW_MS } from "../workflows/affiliate/resend-xendit-payout"
import { XENDIT_PAYOUT_STUCK_MS } from "../jobs/xendit-payout-reconcile"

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

  it("อนุมัติ: ข้อมูลรับเงิน (account type + bank) แล้ว Approve & transfer / Reject", () => {
    for (const word of [
      i18n.affiliates.actions.payoutInfo,
      i18n.payoutInfo.fields.account_type,
      i18n.payoutInfo.fields.bank_code,
      ...Object.values(i18n.payoutInfo.accountTypes as Record<string, string>),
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

  it("ถอด XENDIT_SECRET_KEY แล้ว job return ทันที (ไม่มีการตาม) และ 409 ตอนส่งซ้ำ = ส่งซ้ำทุกรอบจนเพดาน", () => {
    const removeKey = xendit.split(/\r?\n/).find((l) => l.includes("ถอด `XENDIT_SECRET_KEY`")) ?? ""
    expect(removeKey).toContain("`xendit-payout-reconcile`")
    expect(removeKey).toContain("return ทันที")
    const conflict = lines.find((l) => l.includes("409") && l.includes("ทุกรอบ")) ?? ""
    expect(conflict).toContain("เพดาน")
    expect(conflict).toContain("duplicate_risk:conflict_409")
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
