import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

// LINE-6c (spec 11 AC-343 ส่วน static, กฎ 12a, 12h): SDK ของ LINE โหลดเฉพาะหน้า LINE + stub LIFF ไม่หลุดไป image production
// ตรวจที่ source (ไม่ต้องใช้ server) — ส่วน runtime (`window.__LIFF_LOADED__`) อยู่ใน line-6c-liff-state.spec.ts
const STOREFRONT = path.resolve(__dirname, "..")
const SRC = path.join(STOREFRONT, "src")
const REPO = path.resolve(STOREFRONT, "..", "..")
const read = (file: string) => fs.readFileSync(file, "utf8")
const rel = (file: string) => path.relative(REPO, file)

const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(full) : [full]
  })

const sources = () => walk(SRC).filter((file) => /\.(ts|tsx|js|jsx|mjs)$/.test(file) && !/\.test\.tsx?$/.test(file))

const LIFF_CLIENT = path.join(SRC, "lib", "line", "liff-client.ts")
const STUB_ENV = "NEXT_PUBLIC_LIFF_STUB"

/** ตัด comment ของ YAML/Dockerfile (`# …` ต้นบรรทัดหรือหลังช่องว่าง) — คำอธิบายที่อ้างชื่อ env ไม่นับว่า "ตั้งค่า" */
const stripComments = (text: string) =>
  text
    .split("\n")
    .map((line) => line.replace(/(^|\s)#.*$/, ""))
    .join("\n")

test("@line/liff ถูก import ที่ lib/line/liff-client.ts ไฟล์เดียว และเป็น import() แบบ dynamic", () => {
  // import แบบมีค่า (static/dynamic/require) ของ @line/liff หรือ @liff/* — `import type` ถูกลบตอน compile จึงไม่นับ
  const VALUE_IMPORT = /(?:^|\n)\s*import\s+(?!type\b)[^;]*?from\s*["'](?:@line\/liff|@liff\/)[^"']*["']|\bimport\s*\(\s*["'](?:@line\/liff|@liff\/)[^"']*["']\s*\)|\brequire\s*\(\s*["'](?:@line\/liff|@liff\/)/
  const importers = sources().filter((file) => VALUE_IMPORT.test(read(file)))
  expect(importers.map(rel)).toEqual([rel(LIFF_CLIENT)])

  const client = read(LIFF_CLIENT)
  expect(client, "liff-client ใช้ import() แบบ dynamic").toMatch(/\bimport\s*\(\s*["']@line\/liff["']\s*\)/)
  expect(client, "liff-client ไม่มี static import ที่มีค่าของ @line/liff").not.toMatch(
    /(?:^|\n)\s*import\s+(?!type\b)[^;]*?from\s*["']@line\/liff["']/
  )
  expect(client, "liff-client ตั้ง window.__LIFF_LOADED__ หลัง import (AC-343 runtime)").toMatch(/__LIFF_LOADED__/)
})

test("liff-client ถูกเรียกเฉพาะจาก client component ของ LINE (หน้า LINE + component รับ liff.state)", () => {
  const IMPORTS_CLIENT = /from\s*["'](?:@lib\/line\/liff-client|\.\.?\/[^"']*liff-client)["']|import\s*\(\s*["']@lib\/line\/liff-client["']\s*\)/
  const callers = sources().filter((file) => file !== LIFF_CLIENT && IMPORTS_CLIENT.test(read(file)))
  expect(callers.length, "มีผู้เรียก liff-client").toBeGreaterThan(0)
  for (const file of callers) {
    const body = read(file)
    // stub ใช้ type จาก liff-client ได้ (type-only); ผู้เรียกอื่นต้องเป็น client component ใต้ modules/**/line*
    if (file === path.join(SRC, "lib", "line", "liff-stub.ts")) {
      expect(body, `${rel(file)} ใช้ liff-client แบบ type เท่านั้น`).toMatch(/import\s+type\s[^;]*liff-client/)
      continue
    }
    expect(rel(file), "ผู้เรียกอยู่ใต้ src/modules/**/line*").toMatch(/apps\/storefront\/src\/modules\/(?:[^/]+\/)*[^/]*line[^/]*\//)
    expect(body.trimStart().startsWith('"use client"'), `${rel(file)} เป็น client component`).toBe(true)
  }
})

test(`Dockerfile ของ storefront และ docker-compose.prod.yml ไม่ตั้ง ${STUB_ENV}`, () => {
  for (const file of [path.join(STOREFRONT, "Dockerfile"), path.join(REPO, "docker-compose.prod.yml")]) {
    expect(fs.existsSync(file), rel(file)).toBe(true)
    expect(stripComments(read(file)), `${rel(file)} ไม่มี ${STUB_ENV}`).not.toContain(STUB_ENV)
  }
})

/** แยกเนื้อหาใต้ `jobs:` เป็นราย job (key ย่อหน้า 2 ช่อง); ส่วนนอก `jobs:` ใช้ชื่อ `(workflow)` */
const jobsOf = (yaml: string): Record<string, string> => {
  const out: Record<string, string> = {}
  let inJobs = false
  let current = "(workflow)"
  for (const line of yaml.split("\n")) {
    if (/^\S/.test(line)) {
      inJobs = /^jobs:\s*$/.test(line)
      current = "(workflow)"
    } else if (inJobs) {
      const job = /^ {2}([A-Za-z0-9_-]+):\s*$/.exec(line)
      if (job) current = job[1]
    }
    out[current] = `${out[current] ?? ""}${line}\n`
  }
  return out
}

test(`.github/workflows/*: ${STUB_ENV} มีได้เฉพาะ job e2e ของ storefront (job ที่ build image release/deploy ไม่มี)`, () => {
  const dir = path.join(REPO, ".github", "workflows")
  const files = fs.readdirSync(dir).filter((f) => /\.ya?ml$/.test(f))
  expect(files.length).toBeGreaterThan(0)
  const offenders: string[] = []
  const allowedHits: string[] = []
  for (const file of files) {
    for (const [job, body] of Object.entries(jobsOf(stripComments(read(path.join(dir, file)))))) {
      if (!body.includes(STUB_ENV)) continue
      const target = `${file}:${job}`
      if (job === "storefront-e2e-shard") {
        // job e2e ต้องไม่ build/push image (docker build/compose build/buildx) — กันวันหนึ่งถูกเพิ่มขั้น publish ใน job เดียวกัน
        expect(body, `${target} ไม่ build image`).not.toMatch(/docker\s+(?:build|buildx|push)|compose[^\n]*\bbuild\b|docker\/build-push-action/)
        allowedHits.push(target)
      } else {
        offenders.push(target)
      }
    }
  }
  expect(offenders, `job ที่ตั้ง ${STUB_ENV} นอก e2e`).toEqual([])
  // ยืนยันว่าตัวตรวจอ่าน ci.yml ได้จริง (ถ้า job e2e เปลี่ยนชื่อ ต้องแก้ test นี้ด้วย)
  expect(allowedHits).toEqual(["ci.yml:storefront-e2e-shard"])
})
