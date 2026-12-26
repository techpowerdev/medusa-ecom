import { existsSync, readdirSync, readFileSync } from "fs"
import { createRequire } from "module"
import path from "path"

// PAY-6b: spec 06 AC-16 (ADR-015 D) — runbook "เงินถูกตัดแต่ไม่มี order" และ env OPS_ALERT_EMAIL
const repoRoot = path.resolve(__dirname, "../../../..")
const RUNBOOK_TITLE = "เงินถูกตัดแต่ไม่มี order (ADR-015)"

/** เนื้อหาของหัวข้อ `## <title>` จนถึงหัวข้อระดับ 2 ถัดไป */
function section(markdown: string, title: string): string | null {
  const lines = markdown.split(/\r?\n/)
  const start = lines.findIndex((line) => line.trim() === `## ${title}`)
  if (start < 0) {
    return null
  }
  const end = lines.findIndex((line, i) => i > start && /^## /.test(line))
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n")
}

const GB_TITLE = "### group buy: เงินเข้าแต่ไม่มี order"
// กฎข้อ 25 (c): ขั้นแรกของหัวข้อ group buy — ตรวจว่ายังเป็นเงินค้างจริงก่อน refund
const GB_CHECK_STEP = /ตรวจว่า order\s+ยังเป็น draft และ membership ยังไม่ `paid`/

/** GB-10 กฎข้อ 25 (f): เนื้อหาหัวข้อย่อย `### <prefix>…` จนถึงหัวข้อ `###`/`##` ถัดไป (ไม่ใช่ถึงท้ายไฟล์) */
function subsection(markdown: string, prefix: string): string {
  const lines = markdown.split(/\r?\n/)
  const start = lines.findIndex((line) => line.startsWith(prefix))
  if (start < 0) {
    return ""
  }
  const end = lines.findIndex((line, i) => i > start && /^#{2,3} /.test(line))
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n")
}

describe("AC-16 runbook ใน docs/ops/production.md", () => {
  const doc = readFileSync(path.join(repoRoot, "docs/ops/production.md"), "utf8")
  const body = section(doc, RUNBOOK_TITLE)

  it(`มีหัวข้อ "${RUNBOOK_TITLE}"`, () => {
    expect(body).not.toBeNull()
  })

  it("อ้าง alert และ code ของ guard", () => {
    expect(body).toContain("PAYMENT_WEBHOOK_SESSION_NOT_FOUND")
    expect(body).toContain("PAYMENT_ALREADY_COMPLETED")
    expect(body).toContain("OPS_ALERT_EMAIL")
  })

  it("ระบุขั้นตอน: ค้น PI ใน Stripe dashboard, ยืนยันไม่มี order, refund เต็มจำนวน, แจ้งลูกค้า, บันทึก incident", () => {
    for (const step of ["Stripe dashboard", "ไม่มี order", "refund เต็มจำนวน", "แจ้งลูกค้า", "incident"]) {
      expect(body).toContain(step)
    }
  })

  it("มีกรณีไม่มี alert: ให้ลูกค้าเปิดหน้า checkout อีกครั้ง (storefront เรียก complete ตาม AC-12b)", () => {
    expect(body).toMatch(/### .*ไม่มี alert/)
    expect(body).toContain("checkout")
    expect(body).toContain("AC-12b")
  })

  it("กรณีไม่มี alert ที่ refund ใน Stripe: ปิดทางที่ cart จะถูก complete ทีหลัง (review #97)", () => {
    const noAlert = body!.slice(body!.search(/### .*ไม่มี alert/), body!.search(/### .*fail closed/))
    // ลูกค้าทิ้ง cart เดิม (logout ลบ cookie) ไม่ให้กดชำระแล้ว complete ด้วย payment ที่ refund แล้ว
    expect(noAlert).toContain("logout")
    // webhook ที่ Stripe retry ภายหลังอาจ complete cart → เฝ้า Orders จนพ้นช่วง retry
    expect(noAlert).toContain("retry")
    expect(noAlert).toContain("ห้าม fulfill")
    // cancelOrderWorkflow refund ผ่าน provider ซ้ำกับ PI ที่ refund แล้ว
    expect(noAlert).toContain("ห้าม cancel")
    expect(noAlert).toContain("cancelOrderWorkflow")
  })

  it("กรณีมี alert: ตรวจ Refunds ของ PI ก่อน และถ้าพบ payment ใน Medusa ให้ใช้ script ห้ามใช้ dashboard (review #97 r3)", () => {
    const alert = body!.slice(body!.search(/### มี alert/), body!.search(/### .*ไม่มี alert/))
    // PI ยังแสดง succeeded แม้ refund ครบแล้ว → ต้องดู Refunds ของ PI ก่อน
    expect(alert).toContain("Refunds ของ PI")
    // compensation ของ completeCartWorkflow อาจทิ้ง payment captured ไว้ (refund ล้มเงียบ) แล้วสร้าง session ใหม่
    expect(alert).toContain("payments ไม่ว่าง")
    expect(alert).toContain("ข้อ 3–4")
    expect(alert).toContain("ห้ามใช้ Stripe dashboard")
  })

  it("AC-16b กรณีไม่มี alert: ตรวจก่อน refund แล้ว refund ผ่าน script refund-orphan-payment ไม่ใช่ Stripe dashboard (ADR-015 ภาคผนวก 2)", () => {
    const noAlert = body!.slice(body!.search(/### .*ไม่มี alert/), body!.search(/### .*fail closed/))
    expect(noAlert).toMatch(/### .*payment captured แต่ collection ไม่ผูก order/)
    expect(noAlert).toContain("ตรวจก่อน refund")
    expect(noAlert).toContain("refund-orphan-payment")
    // note ของ refund ที่ compensatePaymentIfNeededStep สร้าง
    expect(noAlert).toContain("Refunded due to cart completion failure")
    // completeCartWorkflow refund เองเมื่อ complete ล้มหลัง capture → ต้องดู refunds ก่อน
    expect(noAlert).toContain("compensatePaymentIfNeededStep")
    expect(noAlert).toContain("GET /admin/payments/")
    expect(noAlert).toContain("medusa exec ./src/scripts/refund-orphan-payment.ts")
    expect(noAlert).toContain("ห้าม refund ใน Stripe dashboard")
    expect(noAlert).not.toContain("refund เต็มจำนวนใน Stripe dashboard")
    expect(body).not.toContain("ไม่มีโค้ดใดสร้าง order หรือ refund อัตโนมัติ")
  })

  it("มีหัวข้อย่อยกรณี guard fail closed ถาวร (retrieve PI ไม่ได้)", () => {
    expect(body).toMatch(/### .*fail closed/)
  })

  it("ไม่แนะนำแก้ DB ด้วย SQL ตรง", () => {
    expect(body).not.toMatch(/\b(DELETE FROM|UPDATE\s+\w+\s+SET|INSERT INTO)\b/i)
  })

  // GB-5 (review #185): เงินเข้าแต่ไม่มี order ของ group buy — alert เดียวกันทาง OPS_ALERT_EMAIL
  it("กรณี group buy: alert GROUP_BUY_PAID_WITHOUT_ORDER ทั้งสองสาเหตุ และขั้นตอนที่ admin ทำได้", () => {
    const gb = subsection(body!, GB_TITLE)
    expect(gb).toContain("GROUP_BUY_PAID_WITHOUT_ORDER")
    for (const step of ["convert_failed", "membership_cancelled", "convert-to-order", "refund", "แจ้งลูกค้า", "incident"]) {
      expect(gb).toContain(step)
    }
  })

  // GB-9 กฎข้อ 25 (c) (AC-43): ขั้นแรกตรวจว่ายังเป็นเงินค้างจริง (draft + ไม่ paid) ก่อนขั้น refund และเปิด draft ด้วย URL ตรง
  it("กรณี group buy: ขั้นตรวจ draft/membership มาก่อนขั้น refund และมี URL /app/orders/", () => {
    const gb = subsection(body!, GB_TITLE)
    const check = gb.search(GB_CHECK_STEP)
    expect(check).toBeGreaterThan(-1)
    expect(gb).toContain("ห้าม refund")
    expect(check).toBeLessThan(gb.indexOf("refund"))
    expect(gb).toContain("/app/orders/<order_id>")
  })

  // GB-21 กฎข้อ 44 (AC-63 e): membership_cancelled คืนเงินอัตโนมัติ — alert บอกผล refunded/refund_failed และให้ตรวจ refunds ก่อนปิด/คืนซ้ำ
  it("กรณี group buy: อธิบายผล refunded/refund_failed ของการคืนเงินอัตโนมัติ และให้ตรวจ GET /admin/payments", () => {
    const gb = subsection(body!, GB_TITLE)
    for (const word of ["refunded", "refund_failed", "GET /admin/payments", "Refunded: group buy membership cancelled"]) {
      expect(gb).toContain(word)
    }
  })

  // GB-21 (review แผนรอบ 40): POST /admin/payments/:id/refund บน draft order ที่ยกเลิกอาจคืนเงินที่ provider สำเร็จแล้วแต่ route ตอบ error
  it("กรณี group buy: refund ผ่าน admin ตอบ error → ตรวจยอดคืนใน payment/Stripe ก่อนคืนซ้ำ", () => {
    const gb = subsection(body!, GB_TITLE)
    expect(gb).toContain("throwIfOrderIsCancelled")
    expect(gb).toMatch(/ตอบ error[^\n]*ห้ามกดคืนซ้ำ/)
    expect(gb).toContain("Refunds ของ PI")
  })

  // GB-10 กฎข้อ 25 (f) (AC-44 รอบ 13): ขอบเนื้อหาจบก่อนหัวข้อ ### ถัดไป — ขั้นตรวจที่อยู่ในหัวข้อถัดไปไม่นับ
  it("หัวข้อ group buy ตัดถึงหัวข้อถัดไป: ขั้นตรวจที่อยู่นอกหัวข้อไม่นับ (fixture) และหัวข้อจริงไม่มีหัวข้ออื่นปน", () => {
    const fixture = [
      `${GB_TITLE} (alert \`GROUP_BUY_PAID_WITHOUT_ORDER\`)`,
      "1. refund ผ่าน admin",
      "### หัวข้อถัดไป",
      "1. ตรวจว่า order ยังเป็น draft และ membership ยังไม่ `paid`",
    ].join("\n")
    expect(subsection(fixture, GB_TITLE)).toContain("refund ผ่าน admin")
    expect(subsection(fixture, GB_TITLE).search(GB_CHECK_STEP)).toEqual(-1)
    // positive control: ขั้นตรวจอยู่ในหัวข้อเอง → พบ
    expect(subsection(fixture.replace("### หัวข้อถัดไป\n", ""), GB_TITLE).search(GB_CHECK_STEP)).toBeGreaterThan(-1)
    expect(subsection(body!, GB_TITLE)).not.toMatch(/^#{2,3} /m)
  })
})

describe("AC-16 apps/backend/.env.example", () => {
  it("มีบรรทัด OPS_ALERT_EMAIL=", () => {
    const lines = readFileSync(path.join(repoRoot, "apps/backend/.env.example"), "utf8").split(/\r?\n/)
    expect(lines.filter((line) => /^OPS_ALERT_EMAIL=/.test(line))).toEqual(["OPS_ALERT_EMAIL="])
  })
})

// OPS-3: spec 07 AC-18 (ADR-012 ภาคผนวก) — alert จาก log เมื่อ BullMQ worker ของ event bus ตายตอนบูต
describe("AC-18 หัวข้อ Alerts ใน docs/ops/production.md", () => {
  const doc = readFileSync(path.join(repoRoot, "docs/ops/production.md"), "utf8")
  const body = section(doc, "Alerts")

  it('มีหัวข้อ "Alerts"', () => {
    expect(body).not.toBeNull()
  })

  it("มีกฎที่ match สตริง `Error running event bus worker` กรองด้วย level error และ worker_mode worker", () => {
    expect(body).toContain("Error running event bus worker")
    expect(body).toContain('level == "error"')
    expect(body).toContain('worker_mode == "worker"')
  })

  it("ระบุขั้นตอนตอบสนอง: restart worker", () => {
    expect(body).toContain("restart worker")
  })
})

// OPS-30: spec 07 AC-45b — access log ของ Medusa ออกที่ระดับ `http` และ admin prod ต้องอยู่หลัง HTTPS (Deliverables ข้อ 11)
describe("AC-45b access log และ HTTPS ใน docs/ops/production.md", () => {
  const doc = readFileSync(path.join(repoRoot, "docs/ops/production.md"), "utf8")
  const alerts = section(doc, "Alerts") ?? ""
  const goLive = section(doc, "Go-live checklist") ?? ""

  it("หัวข้อ Alerts: access log ต้องใช้ LOG_LEVEL=http (ค่าเริ่มต้นของ compose) และเตือนว่า info ไม่มี access log", () => {
    expect(alerts).toContain("`LOG_LEVEL=http`")
    expect(alerts).toMatch(/ค่าเริ่มต้นของ `docker-compose\.prod\.yml`/)
    expect(alerts).toMatch(/`LOG_LEVEL=info`[^\n]*ไม่มี access log/)
    expect(alerts).toMatch(/`\/health`/)
  })

  it("หัวข้อ Go-live checklist: admin/API ผ่าน HTTPS หรือ proxy ที่ส่ง X-Forwarded-Proto: https และ http://localhost ตรงไป :9000 login ไม่ได้", () => {
    expect(goLive).toMatch(/HTTPS/)
    expect(goLive).toContain("X-Forwarded-Proto: https")
    expect(goLive).toMatch(/`http:\/\/localhost:9000`[^\n]*login admin ไม่ได้/)
  })
})

// OPS-32: spec 07 AC-47 (b) — log ของ Medusa ที่ดูเหมือนคืนเงินล้มทั้งที่คืนสำเร็จ (complete ล้มหลัง capture)
describe("AC-47 runbook log ที่ดูเหมือนคืนเงินล้มแต่สำเร็จ", () => {
  const doc = readFileSync(path.join(repoRoot, "docs/ops/production.md"), "utf8")
  const body = section(doc, "log ที่ดูเหมือนคืนเงินล้มแต่สำเร็จ (OPS-32)")

  it('มีหัวข้อ "log ที่ดูเหมือนคืนเงินล้มแต่สำเร็จ (OPS-32)"', () => {
    expect(body).not.toBeNull()
  })

  it("ระบุ warn ของเรา และสองข้อความของ Medusa", () => {
    expect(body).toContain("CART_COMPLETION_FAILED_AFTER_PAYMENT")
    expect(body).toContain("Error was thrown trying to refund payment")
    expect(body).toContain("[object Object]")
    expect(body).toContain("recreate a payment session")
    expect(body).toContain("Invalid string")
  })

  it("วิธีตรวจ: refunds ของ GET /admin/payments/:id และ PI ใน Stripe dashboard; ห้าม refund ซ้ำด้วยมือ", () => {
    for (const word of ["GET /admin/payments/", "refunds", "Refunded due to cart completion failure", "Stripe dashboard", "ห้าม refund ซ้ำด้วยมือ"]) {
      expect(body).toContain(word)
    }
  })
})

// OPS-35: spec 07 AC-50 (กฎข้อ 17c/d รอบ 42) — access log ไม่ผ่าน redact และ reset layout หน้า order หลัง go-live
describe("AC-50 runbook redact และหลัง go-live", () => {
  const doc = readFileSync(path.join(repoRoot, "docs/ops/production.md"), "utf8")
  const goLive = section(doc, "Go-live checklist") ?? ""
  const redact = goLive.split(/\r?\n(?=\d+\. )/).find((item) => item.startsWith("13. ")) ?? ""
  const afterGoLive = section(doc, "หลัง go-live")

  it("Go-live ข้อ 13 (redact): access log ของ Medusa ไม่ผ่าน redact, มี path/query และ q ของหน้าค้นหา, log shipper ใช้นโยบาย PII เดียวกัน", () => {
    expect(redact).toContain("access log")
    expect(redact).toMatch(/access log[^\n]*\*\*ไม่ผ่าน\*\* redact/)
    expect(redact).toContain("stdout")
    expect(redact).toContain("`q`")
    expect(redact).toContain("log shipper")
    expect(redact).toContain("นโยบาย PII")
  })

  it('มีหัวข้อ "หลัง go-live" ที่บอกวิธี reset layout หน้า order (widget order-refund-blocked)', () => {
    expect(afterGoLive).not.toBeNull()
    expect(afterGoLive).toContain("Customize layout")
    expect(afterGoLive).toContain("order-refund-blocked")
    expect(afterGoLive).toContain("PAY-10")
    expect(afterGoLive).toMatch(/reset/i)
  })
})

// PAY-20: spec 06 AC-33f (กฎข้อ 22f, ADR-029) — runbook คืนเงินล้ม/ค้าง
describe("AC-33f runbook คืนเงินล้ม/ค้าง (ADR-029)", () => {
  const doc = readFileSync(path.join(repoRoot, "docs/ops/production.md"), "utf8")
  const body = section(doc, "คืนเงินล้ม/ค้าง (ADR-029)")

  it('มีหัวข้อ "คืนเงินล้ม/ค้าง (ADR-029)"', () => {
    expect(body).not.toBeNull()
  })

  it("อ้าง code ของ alert, script refund-orphan-payment และให้ตรวจ Stripe Dashboard ก่อนคืนซ้ำ", () => {
    for (const word of ["REFUND_FAILED", "REFUND_STUCK", "refund-orphan-payment", "ตรวจ refund ของ PI ใน Stripe Dashboard ก่อน"]) {
      expect(body).toContain(word)
    }
  })

  it("ระบุทางของ order (Refund ใน admin), ยอดคงเหลือ, log ของ Medusa และข้อจำกัดของการเดายอด (review #549)", () => {
    for (const word of [
      "GET /admin/payments/",
      "Refund ใน admin",
      "incident",
      "order transaction",
      "partial refund",
    ]) {
      expect(body).toContain(word)
    }
  })

  // OPS-44 (spec 07 กฎข้อ 26b, เช็กลิสต์ bump ข้อ 19): ข้อความ log ของ `refundPaymentsStep` ที่ runbook อ้าง = ของ core-flows ที่ติดตั้ง
  // (2.22.1 "…trying to cancel payment…" → 2.22.7 "…trying to refund payment…")
  it("อ้างข้อความ log ของ refundPaymentsStep ตรงกับ @medusajs/core-flows ที่ติดตั้ง และไม่เหลือข้อความของเวอร์ชันเก่า", () => {
    const coreFlows = createRequire(require.resolve("@medusajs/medusa/package.json")).resolve("@medusajs/core-flows")
    const step = readFileSync(path.join(path.dirname(coreFlows), "payment/steps/refund-payments.js"), "utf8")
    const message = step.match(/logger\.error\(`(Error was thrown trying to [a-z ]+?) - /)?.[1]
    expect(message).toBe("Error was thrown trying to refund payment")
    expect(body).toContain(message)
    expect(body).not.toContain("Error was thrown trying to cancel payment")
  })

  // OPS-44 (spec 07 กฎข้อ 26c, Medusa 2.22.7 #17748): refund ที่ provider ปฏิเสธไม่เพิ่ม order transaction แล้ว
  it("ไม่บอกว่า Medusa เพิ่ม order transaction แม้ refund ล้ม (แก้แล้วใน 2.22.7 #17748)", () => {
    expect(body).not.toContain("**แม้ refund ล้ม**")
    expect(body).toContain("#17748")
  })
})

// PAY-23: spec 06 AC-36 (กฎข้อ 26c, Q-P23 = ก) — job เรียงใหม่ก่อน runbook ต้องไม่บอกว่าตรวจแถวเก่าก่อน
describe("AC-36 runbook REFUND_SCAN_TRUNCATED เรียงใหม่ก่อน (ADR-029)", () => {
  const body = section(readFileSync(path.join(repoRoot, "docs/ops/production.md"), "utf8"), "คืนเงินล้ม/ค้าง (ADR-029)") ?? ""

  it("ระบุว่า job ตรวจ 200 แถวที่ใหม่ที่สุด และแถวเก่าที่หลุดต้องตรวจด้วยมือ", () => {
    expect(body).toContain("REFUND_SCAN_TRUNCATED")
    expect(body).toContain("200 แถวที่ใหม่ที่สุด")
    expect(body).not.toContain("เก่าที่สุด")
    expect(body).not.toContain("แถวที่ใหม่กว่าจะไม่ถูกตรวจ")
  })
})

// PAY-21: spec 06 AC-34d (กฎข้อ 23e, ADR-029 ข) — event refund ของ Stripe, runbook STRIPE_REFUND_FAILED, go-live checklist
describe("AC-34d Stripe refund webhook (ADR-029 ข)", () => {
  const doc = readFileSync(path.join(repoRoot, "docs/ops/production.md"), "utf8")
  const ci = readFileSync(path.join(repoRoot, ".github/workflows/ci.yml"), "utf8")
  const webhooks = section(doc, "Stripe webhooks") ?? ""
  const runbook = section(doc, "คืนเงินล้ม/ค้าง (ADR-029)") ?? ""
  const checklist = section(doc, "Go-live checklist") ?? ""
  const ciEvents = (ci.match(/^\s*events=(.*)$/m)?.[1] ?? "").split(",").map((e) => e.trim())

  it.each(["refund.updated", "refund.failed"])("%s อยู่ในหัวข้อ Stripe webhooks และ events= ของ ci.yml", (event) => {
    expect(webhooks).toMatch(new RegExp(`^- \`${event.replace(".", "\\.")}\``, "m"))
    expect(ciEvents).toContain(event)
  })

  it("หัวข้อ Stripe webhooks บอกว่า Medusa คืน not_supported และ subscriber stripe-refund-webhook จัดการ", () => {
    expect(webhooks).toContain("stripe-refund-webhook")
    expect(webhooks).toContain("not_supported")
  })

  it("runbook มี STRIPE_REFUND_FAILED และ checklist ให้ทดสอบด้วยบัตร 4000 0000 0000 5126", () => {
    expect(runbook).toContain("STRIPE_REFUND_FAILED")
    expect(checklist).toContain("4000 0000 0000 5126")
    expect(checklist).toContain("refund.failed")
    expect(checklist).toContain("OPS_ALERT_EMAIL")
  })

  it("source ของ subscriber ไม่ import stripe (อ่าน body ที่ provider ตรวจ signature แล้ว)", () => {
    const source = readFileSync(path.resolve(__dirname, "../subscribers/stripe-refund-webhook.ts"), "utf8")
    expect(source).not.toMatch(/from\s+["']stripe["']|require\(\s*["']stripe["']\s*\)/)
  })
})

// OPS-46: spec 07 AC-66 (กฎข้อ 29, 27c — ADR-039 ข้อ 5) runbook อัปเกรด/ย้อนกลับ Medusa ข้าม BullMQ major + `rediss://`
describe("OPS-46 runbook อัปเกรด/ย้อนกลับ Medusa (AC-66)", () => {
  const doc = readFileSync(path.join(repoRoot, "docs/ops/production.md"), "utf8")
  const body = section(doc, "อัปเกรด/ย้อนกลับ Medusa")
  const redis = section(doc, "Redis modules") ?? ""

  it('มีหัวข้อ "อัปเกรด/ย้อนกลับ Medusa"', () => {
    expect(body).not.toBeNull()
  })

  it.each(["snapshot", "BullMQ", "ทุก instance พร้อมกัน", "ห้าม downgrade", "FLUSHALL", "login ใหม่", "rediss://"])(
    "หัวข้อมีคำว่า %s",
    (word) => {
      expect(body ?? "").toContain(word)
    }
  )

  it("ย้อนกลับขั้น BullMQ ทำตามลำดับ หยุดทุก instance → restore snapshot → ล้าง Redis → deploy image เดิม", () => {
    // รายการย่อย "- ย้อนกลับ" ของขั้น BullMQ major จนถึงรายการถัดไปที่ระดับเดียวกัน
    const text = (body ?? "").split(/^- ย้อนกลับ$/m)[1]?.split(/^- /m)[0] ?? ""
    const steps = ["ทุก instance พร้อมกัน", "restore snapshot", "FLUSHALL", "deploy image เดิม"].map((s) => text.indexOf(s))
    expect(steps.every((i) => i >= 0)).toBe(true)
    expect([...steps].sort((a, b) => a - b)).toEqual(steps)
  })

  it("อ้างหัวข้อ backup เดิมใน database.md และบอกว่า jobId ที่มี : ถูกเก็บเป็น |", () => {
    expect(body ?? "").toContain("Backup และ restore ของ Postgres")
    expect(body ?? "").toMatch(/`:`[^\n]*`\|`/)
  })

  it("หัวข้อ Redis modules บอกให้ Redis ที่ใช้ TLS ใช้ rediss:// ใน REDIS_URL (กฎข้อ 27c)", () => {
    expect(redis).toMatch(/TLS[^\n]*`rediss:\/\/`[^\n]*`REDIS_URL`/)
  })

  // review #684: ขาไปไม่ล้าง Redis แต่ต้องตรวจว่า scheduler ถูกย้ายครบหลังบูต
  const forward = (body ?? "").split(/^- ขาไป$/m)[1]?.split(/^- /m)[0] ?? ""
  const jobsDir = path.resolve(__dirname, "../jobs")
  const jobNames = readdirSync(jobsDir)
    .filter((f) => f.endsWith(".ts"))
    .map((f) => readFileSync(path.join(jobsDir, f), "utf8").match(/^\s*name:\s*"([^"]+)"/m)?.[1])
    .filter((n): n is string => Boolean(n))

  it("ขาไป: หยุดทุก instance (รวม storefront) → snapshot → deploy", () => {
    const steps = ["ทุก instance พร้อมกัน", "snapshot", "up -d --wait server worker"].map((s) => forward.indexOf(s))
    expect(steps.every((i) => i >= 0)).toBe(true)
    expect([...steps].sort((a, b) => a - b)).toEqual(steps)
    expect(forward).toContain("--profile storefront stop storefront server worker")
  })

  it("ขาไป: ตรวจ scheduler ใน Redis หลังบูตครบทุก scheduled job ของเรา และถ้าไม่ผ่านให้ FLUSHALL", () => {
    expect(jobNames.length).toBeGreaterThanOrEqual(4)
    expect(forward).toContain("ZRANGE bull:medusa-workflows-jobs:repeat 0 -1")
    for (const name of jobNames) {
      expect(forward).toContain(`schedule_job-${name}`)
    }
    expect(forward).toContain("HGET bull:medusa-workflows-jobs:repeat:schedule_job-group-buy-deadline ic")
    expect(forward).toContain("ZRANGE bull:workflows-cleaner:repeat 0 -1")
    expect(forward).toContain("clear-expired-executions")
    expect(forward).toContain("ZRANGE bull:medusa-workflows:repeat 0 -1")
    expect(forward).toContain("Legacy repeatable job metadata")
    expect(forward).toContain("upsertJobScheduler")
    expect(forward).toContain("FLUSHALL")
  })

  // OPS-44 (spec 07 กฎข้อ 26a0, review #685): 2.22.7 (#17514) ปฏิเสธ max_quantity null ของ each/once — ตรวจ promotion เดิมก่อน deploy
  it("ก่อน deploy 2.22.7+: มี SQL หา promotion each/once ที่ max_quantity null (ไม่นับแถวที่ลบ) และวิธีแก้", () => {
    const text = body ?? ""
    expect(text).toContain("#17514")
    const sql = text.match(/```sql\n([\s\S]*?)```/)?.[1] ?? ""
    expect(sql).toContain("promotion_application_method")
    expect(sql).toMatch(/allocation IN \('each', 'once'\)/)
    expect(sql).toContain("max_quantity IS NULL")
    expect(sql).toContain("p.deleted_at IS NULL")
    expect(sql).toContain("m.deleted_at IS NULL")
    // review #685: แยกกรณีตาม allocation — SQL แสดง allocation; each = 1 เท่าเดิม (เฉพาะ each); once เดิมไม่ลดเลย → owner ตัดสิน
    expect(sql).toMatch(/SELECT[^\n]*m\.allocation/)
    const each = text.split("\n").find((line) => line.includes("SET max_quantity = 1")) ?? ""
    expect(each).toContain("allocation = 'each'")
    const once = text.split("\n").filter((line) => line.includes("`once`") && line.includes("null"))
    expect(once.join("\n")).toContain("ไม่ลดเลย")
    expect(text).toMatch(/`once`[^\n]*owner/)
    expect(once.join("\n")).not.toContain("เท่าพฤติกรรมเดิม")
    expect(text).not.toContain("Medusa คิด `null` เป็น 1 ชิ้น) แต่")
  })

  it('หัวข้อ "ตรวจสอบ" ระบุว่า ops-runbook.unit.spec.ts ครอบคลุม "อัปเกรด/ย้อนกลับ Medusa"', () => {
    const verify = section(doc, "ตรวจสอบ") ?? ""
    expect(verify).toMatch(/ops-runbook\.unit\.spec\.ts[^\n]*อัปเกรด\/ย้อนกลับ Medusa/)
  })
})

// OPS-47 (ภาคผนวก ADR-009, owner 2026-12-01): runbook ระบุ migration ของ rule exclusivity + SQL ตรวจ + ผลต่อการย้อนกลับ
describe("OPS-47 runbook migration rule exclusivity", () => {
  const body = section(readFileSync(path.join(repoRoot, "docs/ops/production.md"), "utf8"), "อัปเกรด/ย้อนกลับ Medusa") ?? ""

  it.each([
    "exclusivity-rule-eq-false",
    "db:migrate",
    "script_migrations",
    "exclusivity.code_applied",
    'eq "false"',
    "ย้อนกลับไป image ก่อน OPS-47",
  ])("หัวข้อมี %s", (word) => {
    expect(body).toContain(word)
  })

  it("migration script ที่ runbook อ้างมีอยู่จริง", () => {
    expect(existsSync(path.join(repoRoot, "apps/backend/src/migration-scripts/exclusivity-rule-eq-false.ts"))).toBe(true)
  })
})

// CORE-N48 (spec 01 กฎข้อ 227e, AC-722 — review #1138): เหตุผลที่สินค้าที่ถอดจาก sales channel ยังค้นเจอ = search index ไม่ sync
// (`linkProductsToSalesChannelWorkflow` ไม่ส่ง event — TODO ใน `src/search/product.ts`) ไม่ใช่ middleware ของ /store/products
describe("CORE-N48 runbook ซ่อนสินค้าจากหน้าร้าน (CORE-N40)", () => {
  const body = section(readFileSync(path.join(repoRoot, "docs/ops/production.md"), "utf8"), "ซ่อนสินค้าจากหน้าร้าน (CORE-N40)") ?? ""

  it("ระบุสาเหตุของผลค้นหาแยกจากรายการสินค้า: index ไม่ sync เพราะ linkProductsToSalesChannelWorkflow ไม่ส่ง event", () => {
    expect(body).toContain("linkProductsToSalesChannelWorkflow")
    expect(body).toContain("src/search/product.ts")
    expect(body).not.toMatch(/ยังโผล่ในรายการ\/ค้นหา/)
  })

  it("มีขั้นตรวจว่าสินค้าหายจากผลค้นหาหลังตั้ง draft ด้วย POST /store/search", () => {
    expect(body).toMatch(/POST[^\n]*\/store\/search/)
    expect(body).toContain('"entity":"product"')
  })

  it("TODO ที่ runbook อ้างยังอยู่ใน src/search/product.ts (ถ้าแก้แล้วให้ปรับ runbook)", () => {
    const source = readFileSync(path.join(repoRoot, "apps/backend/src/search/product.ts"), "utf8")
    expect(source).toContain("TODO: linkProductsToSalesChannelWorkflow emits nothing.")
  })
})
