import { expect, test } from "@playwright/test"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

// OPS-43 (spec 07 กฎข้อ 24a–c, 24g, AC-58; ADR-037 ข้อ 3–4): CI retry test ที่ล้ม 1 ครั้ง (ในเครื่อง 0), trace เฉพาะ test ที่ล้ม,
// JSON report (CI) อยู่นอก test-results/ และ playwright-report/ ให้ job รวมสรุป flaky; spec ที่ retry ไม่ปลอดภัยตั้ง retries 0 เอง
const STOREFRONT = path.resolve(__dirname, "..")
const E2E = __dirname
const REPO = path.resolve(STOREFRONT, "../..")
const SELF = path.basename(__filename)
// spec ที่ retry แล้วเกิด side effect นอก DB ของ shard ซ้ำ (spec 07 กฎข้อ 24a) — ต้องตั้ง retries: 0 ระดับไฟล์
const NO_RETRY_SPECS = ["pay-19-promptpay-refunded-reload.spec.ts"]
// SEC-2a (spec 07 กฎข้อ 30g, ADR-040): spec นี้ตั้ง trace "on" ให้มี trace ให้สแกน secret แม้ test ผ่าน — ข้อยกเว้นเดียวของ ADR-037
const TRACE_ON_SPECS = ["sec-2-admin-auth.spec.ts"]

type Loaded = {
  retries: number
  use: { trace?: unknown; screenshot?: unknown }
  reporter: [string, { outputFile?: string }?][]
}

/** โหลด playwright.config.ts ใหม่ใน process แยก (isCI อ่าน env ตอนโหลด module) */
function loadConfig(ci: boolean): Loaded {
  const env: NodeJS.ProcessEnv = { ...process.env }
  delete env.CI
  if (ci) env.CI = "1"
  const out = execFileSync(
    process.execPath,
    [
      "--no-warnings",
      "--input-type=module",
      "-e",
      "const c = (await import('./playwright.config.ts')).default; console.log(JSON.stringify(c))",
    ],
    { cwd: STOREFRONT, env, encoding: "utf8" }
  )
  return JSON.parse(out) as Loaded
}

function filesUnder(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name)
    return d.isDirectory() ? filesUnder(p) : /\.(ts|tsx|js|mjs)$/.test(d.name) ? [p] : []
  })
}

test.describe("OPS-43 playwright.config.ts", () => {
  test("CI: retries 1; ในเครื่อง (ไม่ตั้ง CI): retries 0", () => {
    expect(loadConfig(true).retries).toBe(1)
    expect(loadConfig(false).retries).toBe(0)
  })

  test("trace retain-on-failure และ screenshot on (CORE-5) ทั้ง CI และในเครื่อง", () => {
    for (const ci of [true, false]) {
      const { use } = loadConfig(ci)
      expect({ ci, trace: use.trace, screenshot: use.screenshot }).toEqual({ ci, trace: "retain-on-failure", screenshot: "on" })
    }
  })

  test("CI มี reporter json ที่ outputFile อยู่นอก test-results/ และ playwright-report/; ในเครื่องไม่มี", () => {
    const json = loadConfig(true).reporter.filter(([name]) => name === "json")
    expect(json).toHaveLength(1)
    const out = json[0][1]?.outputFile ?? ""
    expect(out).not.toBe("")
    const rel = path.relative(STOREFRONT, path.resolve(STOREFRONT, out))
    expect(rel.startsWith("..")).toBe(false)
    for (const dir of ["test-results", "playwright-report"]) {
      expect(rel === dir || rel.startsWith(`${dir}${path.sep}`)).toBe(false)
    }
    expect(loadConfig(false).reporter.filter(([name]) => name === "json")).toEqual([])
  })

  test("ไม่มีไฟล์ใน e2e/ ที่ตั้ง retries > 1 หรือ trace: \"on\" (รวม comment — ยกเว้น SEC-2a)", () => {
    const offenders: string[] = []
    for (const file of filesUnder(E2E)) {
      if (path.basename(file) === SELF) continue
      const text = fs.readFileSync(file, "utf8")
      const rel = path.relative(E2E, file)
      for (const m of text.matchAll(/retries\s*:\s*(\d+)/g)) if (Number(m[1]) > 1) offenders.push(`${rel}: ${m[0]}`)
      if (/trace\s*:\s*["'`]on["'`]/.test(text) && !TRACE_ON_SPECS.includes(rel)) offenders.push(`${rel}: trace on`)
    }
    expect(offenders).toEqual([])
  })

  test("spec ที่ retry ไม่ปลอดภัยตั้ง test.describe.configure({ retries: 0 }) ระดับไฟล์", () => {
    for (const name of NO_RETRY_SPECS) {
      const text = fs.readFileSync(path.join(E2E, name), "utf8")
      expect({ name, fileLevel: /^test\.describe\.configure\(\{ retries: 0 \}\)/m.test(text) }).toEqual({ name, fileLevel: true })
    }
  })

  test("docs/evidence/README.md: ไม่มี \"ทุก test เก็บ trace\" และอธิบาย retain-on-failure", () => {
    const readme = fs.readFileSync(path.join(REPO, "docs/evidence/README.md"), "utf8")
    expect(readme).not.toContain("ทุก test เก็บ trace")
    expect(readme).toContain("retain-on-failure")
  })
})
