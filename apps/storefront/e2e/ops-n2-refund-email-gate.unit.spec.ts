import { expect, test } from "@playwright/test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

// OPS-N2 (spec 07 กฎข้อ 33, AC-446 — owner 2026-12-21): CI ส่ง secret E2E_PROMPTPAY_REFUND_EMAIL ให้ shard เฉพาะเมื่อ
// tools/ci/classify-changes.sh ตัดสิน refund_email=true → ทุกไฟล์ใน import closure ของ pay-19 และของโค้ดแอปที่ pay-19 ทดสอบ
// (จุดเข้าตามกฎข้อ 33e) ต้องได้ true — ไม่งั้น PR ที่แก้ไฟล์เหล่านั้นจะข้าม pay-19 โดยไม่รู้ตัว
// test นี้ล้มเมื่อ closure มีไฟล์ใหม่ที่ script ยังไม่นับ (review #934)
const E2E = __dirname
const REPO = path.resolve(E2E, "../../..")
const CLASSIFY = path.join(REPO, "tools/ci/classify-changes.sh")
const SF_SRC = path.join(REPO, "apps/storefront/src")
const BE_SRC = path.join(REPO, "apps/backend/src")

/** alias ของ storefront (apps/storefront/tsconfig.json — baseUrl ./src) */
const SF_ALIASES: [string, string][] = [
  ["@lib/", "lib/"],
  ["@modules/", "modules/"],
  ["@pages/", "pages/"],
  ["@/", ""],
]

const isSource = (f: string) => /\.(ts|tsx)$/.test(f) && !/\.(test|spec)\.tsx?$/.test(f) && !f.includes(`${path.sep}__tests__${path.sep}`)

/** ไฟล์ source ทุกตัวใต้ dir (ไม่รวม test) */
function sourcesUnder(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) return sourcesUnder(full)
    return isSource(full) ? [full] : []
  })
}

/** resolve import ของไฟล์ในแอป (relative + alias ของ storefront); package ภายนอกคืน null */
function resolveImport(from: string, spec: string): string | null {
  let base: string | null = null
  if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec)
  else if (from.startsWith(SF_SRC + path.sep)) {
    const alias = SF_ALIASES.find(([prefix]) => spec.startsWith(prefix))
    if (alias) base = path.join(SF_SRC, alias[1] + spec.slice(alias[0].length))
  }
  if (base === null) return null
  const stem = base.replace(/\.js$/, "")
  const found = [base, `${stem}.ts`, `${stem}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")].find(
    (p) => fs.existsSync(p) && fs.statSync(p).isFile(),
  )
  if (!found) throw new Error(`resolve ${spec} จาก ${path.relative(REPO, from)} ไม่ได้`)
  return found
}

/** import ทุกแบบ (`from "x"`, `import "x"`, `import("x")`) */
function imports(file: string): string[] {
  const source = fs.readFileSync(file, "utf8")
  const specs = [...source.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1])
  return specs.map((spec) => resolveImport(file, spec)).filter((p): p is string => p !== null)
}

/** จุดเข้า + ทุกไฟล์ที่ import ทางอ้อม (path จาก root ของ repo) */
function importClosure(entries: string[]): string[] {
  const seen = new Set<string>()
  const queue = [...entries]
  while (queue.length) {
    const file = queue.pop()!
    if (seen.has(file)) continue
    seen.add(file)
    queue.push(...imports(file))
  }
  return [...seen].map((f) => path.relative(REPO, f)).sort()
}

/** กฎข้อ 33e: จุดเข้าที่ pay-19 ทดสอบ */
const ENTRIES = {
  e2e: [path.join(E2E, "pay-19-promptpay-refunded-reload.spec.ts")],
  backend: [
    // completion ของ cart + ทางคืนเงิน (FLASH_LIMIT_EXCEEDED หลังจ่าย → Medusa คืนเงิน)
    "workflows/hooks/complete-cart-validate.ts",
    "workflows/hooks/paid-completion-failure.ts",
    "workflows/hooks/flash-sale-allocation.ts",
    "workflows/hooks/flash-sale-reservation.ts",
    "workflows/payment/reset-cart-payment-collection.ts",
    // guard ของ payment collection / cart ที่ pay-19 ชน (PAYMENT_ALREADY_COMPLETED, refunded reset)
    "api/store/payment-collections/refunded-collection-reset.ts",
    "api/store/payment-collections/stripe-session-guard.ts",
    "api/store/carts/paid-session-guard.ts",
    // webhook refund ของ Stripe
    "subscribers/stripe-refund-webhook.ts",
  ]
    .map((f) => path.join(BE_SRC, f))
    // แคมเปญ flash ของ test (admin API ของเรา)
    .concat(sourcesUnder(path.join(BE_SRC, "api/admin/flash-sales"))),
  storefront: [
    ...sourcesUnder(path.join(SF_SRC, "modules/checkout")),
    ...sourcesUnder(path.join(SF_SRC, "app/[countryCode]/(checkout)")),
    path.join(SF_SRC, "lib/data/cart.ts"),
    path.join(SF_SRC, "lib/data/payment.ts"),
  ],
}

/** output refund_email ของ classify-changes.sh สำหรับรายชื่อไฟล์ */
function refundEmail(files: string[]): string {
  const r = spawnSync("bash", [CLASSIFY], { input: `${files.join("\n")}\n`, encoding: "utf8" })
  if (r.status !== 0) throw new Error(`classify-changes.sh exit ${r.status}`)
  return /^refund_email=(\w+)$/m.exec(r.stdout)?.[1] ?? "(ไม่มี output refund_email)"
}

/** ไฟล์ใน closure ที่ได้ refund_email ≠ true (ทีละไฟล์) */
const misses = (closure: string[]) => closure.filter((file) => refundEmail([file]) !== "true")

test.describe("AC-446 import closure ของ pay-19 และโค้ดที่ pay-19 ทดสอบได้ refund_email=true", () => {
  test("resolver ไล่ import ได้จริง (relative + alias @lib/@modules) — closure มีไฟล์ที่รู้ว่าต้องอยู่", () => {
    expect(importClosure(ENTRIES.e2e)).toEqual(
      expect.arrayContaining(["apps/storefront/e2e/support/promptpay-race.ts", "apps/storefront/e2e/support/stripe.ts"]),
    )
    expect(importClosure(ENTRIES.backend)).toEqual(
      expect.arrayContaining(["apps/backend/src/modules/flash_sale/service.ts", "apps/backend/src/modules/flash_sale/utils/allowance.ts"]),
    )
    expect(importClosure(ENTRIES.storefront)).toEqual(
      expect.arrayContaining(["apps/storefront/src/lib/util/place-order-outcome.ts", "apps/storefront/src/lib/data/cart-inventory.ts"]),
    )
  })

  for (const side of ["e2e", "backend", "storefront"] as const) {
    test(`${side}: ทุกไฟล์ใน closure → classify-changes.sh ได้ refund_email=true ทีละไฟล์`, () => {
      expect(misses(importClosure(ENTRIES[side]))).toEqual([])
    })
  }

  test("control: e2e คืนเงินอื่นที่ใช้อีเมลสุ่ม (payments-refund) และ backend นอกทางจ่าย (group_buy service) ได้ false", () => {
    expect(refundEmail(["apps/storefront/e2e/payments-refund.spec.ts"])).toBe("false")
    expect(refundEmail(["apps/backend/src/modules/group_buy/service.ts"])).toBe("false")
  })
})
