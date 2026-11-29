import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

// AF-28 (spec 05 กฎ 52b–d, AC-61 ส่วน static): กันลืมตั้ง NEXT_PUBLIC_BASE_URL ใน prod — ตรวจที่ source (ไม่ต้องใช้ server)
const STOREFRONT = path.resolve(__dirname, "..")
const REPO = path.resolve(STOREFRONT, "..", "..")
const read = (file: string) => fs.readFileSync(file, "utf8")

/** เนื้อหาของหัวข้อ `## <title>` จนถึงหัวข้อ `## ` ถัดไป */
const section = (doc: string, title: string) => {
  const start = doc.indexOf(`\n## ${title}\n`)
  if (start < 0) return null
  const rest = doc.slice(start + 1)
  const next = rest.indexOf("\n## ", 1)
  return next < 0 ? rest : rest.slice(0, next)
}

test("Dockerfile: ตรวจ NEXT_PUBLIC_BASE_URL (ว่าง/ไม่ขึ้นต้น http(s)://) ก่อนบรรทัด build และตัวอย่าง docker build ส่ง arg นี้", () => {
  const lines = read(path.join(STOREFRONT, "Dockerfile")).split("\n")
  const build = lines.findIndex((l) => /^RUN pnpm --filter @dtc\/storefront build/.test(l))
  const check = lines.findIndex((l) => /^RUN\b/.test(l) && l.includes("NEXT_PUBLIC_BASE_URL"))
  expect(build, "บรรทัด build").toBeGreaterThan(0)
  expect(check, "RUN ที่ตรวจ NEXT_PUBLIC_BASE_URL").toBeGreaterThan(0)
  expect(check).toBeLessThan(build)
  const checkBlock = lines.slice(check, build).join("\n")
  expect(checkBlock).toContain("http://")
  expect(checkBlock).toContain("https://")
  expect(checkBlock).toMatch(/exit 1/)
  const example = lines.slice(0, 5).find((l) => l.includes("docker build")) ?? ""
  expect(example).toMatch(/--build-arg NEXT_PUBLIC_BASE_URL=https:\/\//)
})

test("docker-compose.prod.yml: build arg NEXT_PUBLIC_BASE_URL = ${NEXT_PUBLIC_BASE_URL:-} ไม่มี localhost", () => {
  const values = read(path.join(REPO, "docker-compose.prod.yml"))
    .split("\n")
    .filter((l) => /^\s*NEXT_PUBLIC_BASE_URL:/.test(l))
  expect(values.length).toBeGreaterThan(0)
  for (const line of values) {
    expect(line).not.toContain("localhost")
    expect(line.trim()).toBe("NEXT_PUBLIC_BASE_URL: ${NEXT_PUBLIC_BASE_URL:-}")
  }
})

test('production.md: หัวข้อ "Storefront build args" มี NEXT_PUBLIC_BASE_URL และ Go-live ข้อ 17 ทดสอบ /th/affiliate/profile', () => {
  const doc = read(path.join(REPO, "docs/ops/production.md"))
  const args = section(doc, "Storefront build args")
  expect(args, 'หัวข้อ "Storefront build args"').not.toBeNull()
  for (const name of ["NEXT_PUBLIC_BASE_URL", "NEXT_PUBLIC_DEFAULT_REGION", "NEXT_PUBLIC_MEDUSA_BACKEND_URL"]) {
    expect(args).toContain(name)
  }
  const goLive = section(doc, "Go-live checklist") ?? ""
  const item17 = goLive.split(/\n(?=\d+\. )/).find((item) => item.startsWith("17. ")) ?? ""
  expect(item17).toContain("NEXT_PUBLIC_BASE_URL")
  expect(item17).toContain("/th/affiliate/profile")
})

test("env.ts: fallback ของ getBaseURL ขึ้นต้น http:// และหน้า Profile ไม่ใช้ getBaseURL", () => {
  const env = read(path.join(STOREFRONT, "src/lib/util/env.ts"))
  expect(env).toMatch(/\|\|\s*"http:\/\/localhost:8000"/)
  const profile = read(path.join(STOREFRONT, "src/app/[countryCode]/(main)/affiliate/profile/page.tsx"))
  expect(profile).not.toContain("getBaseURL")
})
