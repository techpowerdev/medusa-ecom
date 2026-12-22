import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

import { UnroutePage, unrouteAfterTest } from "./support/fixtures"

// OPS-N3 (spec 07 กฎข้อ 34a–34b, AC-480): fixture `page` ถอด route ทุกตัวตอนจบ test แบบ best-effort
// — route ที่ handler เรียก `route.fetch()` ค้างหลัง page ปิดทำให้เกิด "Response has been disposed" นอก test
// ใช้ page ปลอม (ไม่มี browser — โปรเจกต์ `unit` รันใน job lint-typecheck)

const E2E = __dirname

const fakePage = (overrides: Partial<UnroutePage> = {}) => {
  const calls: unknown[] = []
  const page: UnroutePage = {
    isClosed: () => false,
    unrouteAll: async (options) => {
      calls.push(options)
    },
    ...overrides,
  }
  return { page, calls }
}

test("(1) page เปิดอยู่ → unrouteAll ถูกเรียก 1 ครั้งด้วย { behavior: \"ignoreErrors\" }", async () => {
  const { page, calls } = fakePage()
  await unrouteAfterTest(page)
  expect(calls).toEqual([{ behavior: "ignoreErrors" }])
})

test("(2) unrouteAll reject → ฟังก์ชัน resolve (ไม่ทำให้ test ล้ม)", async () => {
  let called = 0
  const { page } = fakePage({
    unrouteAll: async () => {
      called++
      throw new Error("Target page, context or browser has been closed")
    },
  })
  await expect(unrouteAfterTest(page)).resolves.toBeUndefined()
  expect(called).toBe(1)
})

test("(3) page ปิดแล้ว → ไม่เรียก unrouteAll", async () => {
  const { page, calls } = fakePage({ isClosed: () => true })
  await unrouteAfterTest(page)
  expect(calls).toEqual([])
})

test("(4) fixture page ใน fixtures.ts เรียก unrouteAfterTest หลัง use(page) (ชื่อ provide)", () => {
  const source = fs.readFileSync(path.join(E2E, "support", "fixtures.ts"), "utf8")
  const fixture = source.match(/\n {2}page: async \(\{ page \}, provide\) => \{([\s\S]*?)\n {2}\},/)
  expect(fixture, "ไม่พบ fixture page ใน base.extend").not.toBeNull()
  const body = fixture![1]
  const useAt = body.indexOf("await provide(page)")
  const unrouteAt = body.indexOf("await unrouteAfterTest(page)")
  expect(useAt).toBeGreaterThanOrEqual(0)
  expect(unrouteAt).toBeGreaterThan(useAt)
})

/** กฎ 34b: helper ที่ลงทะเบียน route ที่ handler เรียก route.fetch() */
const ROUTE_HELPERS = ["promptpay-race", "search-mock", "server-action"]

/** โมดูลที่ import ในไฟล์ — เฉพาะ statement ที่ขึ้นต้นบรรทัดด้วย `import` (รวม import หลายบรรทัด) ไม่นับ string ที่มีชื่อ helper */
const importStatements = (source: string) =>
  Array.from(source.matchAll(/^import\s[^;]*?\sfrom\s+["']([^"']+)["']/gm), (m) => ({ from: m[1], text: m[0] }))

const usesRouteHelper = (source: string) =>
  importStatements(source).some(({ from }) => ROUTE_HELPERS.some((helper) => from === `./support/${helper}`))

const importsFixtureTest = (source: string) =>
  importStatements(source).some(({ from, text }) => from === "./support/fixtures" && /[{,]\s*test\s*[,}]/.test(text))

const fixtureOffenders = (files: { file: string; source: string }[]) =>
  files.filter(({ source }) => usesRouteHelper(source) && !importsFixtureTest(source)).map(({ file }) => file)

test("(5) ทุก e2e/*.spec.ts ที่ import helper ลงทะเบียน route ใช้ test จาก ./support/fixtures", () => {
  const files = fs
    .readdirSync(E2E)
    .filter((file) => file.endsWith(".spec.ts"))
    .map((file) => ({ file, source: fs.readFileSync(path.join(E2E, file), "utf8") }))
  // มีไฟล์ที่ใช้ helper จริง (guard ไม่ได้ผ่านเพราะไม่เจออะไรเลย)
  expect(files.filter(({ source }) => usesRouteHelper(source)).length).toBeGreaterThan(0)
  expect(fixtureOffenders(files)).toEqual([])
})

test("(5) self-check: test จาก @playwright/test → ถูกจับ; ชื่อ helper นอกบรรทัด import → ไม่ถูกจับ", () => {
  const caught = [
    'import { expect, test } from "@playwright/test"\nimport { mockSearch } from "./support/search-mock"\n',
    'import { test } from "@playwright/test"\nimport {\n  a,\n  b,\n} from "./support/server-action"\n',
    'import { BACKEND_URL, expect } from "./support/fixtures"\nimport { test } from "@playwright/test"\nimport { x } from "./support/promptpay-race"\n',
  ]
  for (const source of caught) expect(fixtureOffenders([{ file: "x.spec.ts", source }]), source).toEqual(["x.spec.ts"])

  const ignored = [
    'import { expect, test } from "@playwright/test"\nconst files = ["./support/promptpay-race", "support/server-action.ts"]\n',
    'import { expect, test } from "@playwright/test"\nconst s = \'  import { x } from "./support/search-mock"\'\n',
    'import { expect, test } from "./support/fixtures"\nimport {\n  a,\n} from "./support/server-action"\n',
  ]
  for (const source of ignored) expect(fixtureOffenders([{ file: "x.spec.ts", source }]), source).toEqual([])
})
