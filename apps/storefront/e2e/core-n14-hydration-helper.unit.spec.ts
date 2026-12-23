import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

// CORE-N14 (spec 01 กฎข้อ 194, AC-544 (1)): ตัวรอ hydrate ของ e2e มีที่เดียวคือ `support/hydration.ts`
// — ไฟล์ `e2e/**/*.ts` อื่นต้องไม่มีชื่อ property ของ fiber ของ React (ไม่ยกเว้นไฟล์นี้: ประกอบคำจากชิ้นส่วนทั้งใน pattern และ fixture — กฎ 194c)
const E2E = __dirname
const FIBER = "__react" + "Fiber"
const HELPER = "support/hydration.ts"
const USERS = [
  "core-n4-sign-in-again-link.spec.ts",
  "core-n12-type-before-hydrate.spec.ts",
  "sfui-n9-search-pending.spec.ts",
  "line-6c-liff-state.spec.ts",
]

const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(full) : [full]
  })

const read = (file: string) => fs.readFileSync(file, "utf8")
const mentionsFiber = (source: string) => source.includes(FIBER)
const rel = (file: string) => path.relative(E2E, file).split(path.sep).join("/")

test("AC-544 (1): ไฟล์ e2e/**/*.ts ที่มีชื่อ fiber ของ React มีแค่ support/hydration.ts", () => {
  const files = walk(E2E).filter((file) => file.endsWith(".ts"))
  expect(files.map(rel), "walk เห็นไฟล์นี้เอง").toContain(rel(__filename))
  expect(files.filter((file) => mentionsFiber(read(file))).map(rel)).toEqual([HELPER])
})

test("AC-544 (1) self-check: จับคำเต็มที่ประกอบตอน runtime และไม่จับ source ที่ไม่มีคำนี้", () => {
  const caught = `Object.keys(el).some((key) => key.startsWith("${"__react"}${"Fiber"}"))`
  expect(mentionsFiber(caught), "fixture ที่มีคำเต็มถูกจับ").toBe(true)
  expect(mentionsFiber(`await expectHydrated(page.getByTestId("email-input"))`), "fixture ที่ไม่มีคำนี้ไม่ถูกจับ").toBe(false)
  expect(read(__filename).includes(FIBER), "source ของ guard เองไม่มีคำเต็ม").toBe(false)
})

test("AC-544 (1): ทั้ง 4 ไฟล์ import ตัวรอ hydrate จาก ./support/hydration", () => {
  for (const file of USERS) {
    expect(read(path.join(E2E, file)), file).toMatch(/from\s+["']\.\/support\/hydration["']/)
  }
})
