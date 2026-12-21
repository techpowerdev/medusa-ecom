import { expect, test } from "@playwright/test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

// OPS-N2 (spec 07 กฎข้อ 33, AC-446 — owner 2026-12-21): CI ส่ง secret E2E_PROMPTPAY_REFUND_EMAIL ให้ shard เฉพาะเมื่อ
// tools/ci/classify-changes.sh ตัดสิน refund_email=true → ไฟล์ทุกตัวที่ pay-19 import (ตรงหรือทางอ้อม) ต้องได้ true
// ไม่งั้น PR ที่แก้ helper ของ pay-19 จะข้าม pay-19 โดยไม่รู้ตัว (test นี้ล้มเมื่อ pay-19 import helper ใหม่ที่ script ยังไม่รู้จัก)
const E2E = __dirname
const REPO = path.resolve(E2E, "../../..")
const CLASSIFY = path.join(REPO, "tools/ci/classify-changes.sh")
const PAY19 = path.join(E2E, "pay-19-promptpay-refunded-reload.spec.ts")

/** import แบบ relative ของไฟล์ (`from "./x"`, `import "./x"`, `export … from "./x"`) → path เต็มของไฟล์ .ts */
function localImports(file: string): string[] {
  const source = fs.readFileSync(file, "utf8")
  const specs = [...source.matchAll(/(?:from|import)\s+["'](\.{1,2}\/[^"']+)["']/g)].map((m) => m[1])
  return specs.map((spec) => {
    const base = path.resolve(path.dirname(file), spec)
    const found = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find((p) => fs.existsSync(p) && fs.statSync(p).isFile())
    if (!found) throw new Error(`resolve ${spec} จาก ${path.relative(REPO, file)} ไม่ได้`)
    return found
  })
}

/** pay-19 + ทุกไฟล์ที่ import ทางอ้อม (path จาก root ของ repo) */
function importClosure(entry: string): string[] {
  const seen = new Set<string>()
  const queue = [entry]
  while (queue.length) {
    const file = queue.pop()!
    if (seen.has(file)) continue
    seen.add(file)
    queue.push(...localImports(file))
  }
  return [...seen].map((f) => path.relative(REPO, f)).sort()
}

/** output refund_email ของ classify-changes.sh สำหรับรายชื่อไฟล์ */
function refundEmail(files: string[]): string {
  const r = spawnSync("bash", [CLASSIFY], { input: `${files.join("\n")}\n`, encoding: "utf8" })
  if (r.status !== 0) throw new Error(`classify-changes.sh exit ${r.status}`)
  return /^refund_email=(\w+)$/m.exec(r.stdout)?.[1] ?? "(ไม่มี output refund_email)"
}

test.describe("AC-446 pay-19 + helper ที่ import ได้ refund_email=true", () => {
  test("closure ของ import มี pay-19 และ helper หลัก (กันการไล่ import พัง)", () => {
    const closure = importClosure(PAY19)
    expect(closure).toEqual(
      expect.arrayContaining([
        "apps/storefront/e2e/pay-19-promptpay-refunded-reload.spec.ts",
        "apps/storefront/e2e/support/promptpay-race.ts",
        "apps/storefront/e2e/support/stripe.ts",
        "apps/storefront/e2e/support/medusa.ts",
      ]),
    )
  })

  test("ทุกไฟล์ใน closure → classify-changes.sh ได้ refund_email=true ทีละไฟล์", () => {
    const misses = importClosure(PAY19).filter((file) => refundEmail([file]) !== "true")
    expect(misses).toEqual([])
  })

  test("control: e2e คืนเงินอื่นที่ใช้อีเมลสุ่ม (payments-refund) ไม่ได้ refund_email", () => {
    expect(refundEmail(["apps/storefront/e2e/payments-refund.spec.ts"])).toBe("false")
  })
})
