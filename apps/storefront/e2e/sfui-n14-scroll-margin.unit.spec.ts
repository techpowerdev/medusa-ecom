import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

import { SRC, STOREFRONT, readSource } from "./support/sfui-source"

// SFUI-N14 (spec 09 กฎ 128, AC-549 (3) ส่วน static): ระยะ scroll-margin ของช่องที่ focus (กฎ 111) และ notice หน้า login (CORE-118)
// มาจาก custom property ตัวเดียวใน globals.css — `src/**` (ทุกไฟล์ รวม comment/test/css) มีค่าระยะเฉพาะบรรทัดที่ประกาศ property
// และไม่มี class แบบตัวเลขของ Tailwind ที่ใช้ค่าเดิม

const GLOBALS = "src/styles/globals.css"
const PROPERTY = "--focus-scroll-margin"
// ประกอบจากชิ้นส่วน — ไฟล์นี้ไม่อยู่ใต้ src/ แต่เลี่ยงไม่ให้ grep หาค่าเดิมเจอไฟล์ guard เอง
const VALUE = ["7", "rem"].join("")
const OLD_CLASS = ["scroll", "mt", "28"].join("-")

/** ทุกไฟล์ใต้ `src/` (path สัมพัทธ์กับ apps/storefront ใช้ `/`) */
function allFiles(dir: string = SRC): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return allFiles(full)
    return [path.relative(STOREFRONT, full).split(path.sep).join("/")]
  })
}

/** บรรทัดที่มีคำ (`ไฟล์:บรรทัด: ข้อความ`) */
function hits(word: string): string[] {
  return allFiles()
    .sort()
    .flatMap((file) =>
      readSource(file)
        .split("\n")
        .flatMap((line, i) => (line.includes(word) ? [`${file}:${i + 1}: ${line.trim()}`] : []))
    )
}

test("AC-549 (3): src/** มีค่าระยะเฉพาะบรรทัดที่ประกาศ custom property ใน globals.css", () => {
  const found = hits(VALUE)
  expect(found).toHaveLength(1)
  expect(found[0]).toMatch(new RegExp(`^${GLOBALS}:\\d+: ${PROPERTY}: ${VALUE};$`))
})

test("AC-549 (3): src/** ไม่มี class scroll-margin แบบตัวเลขเดิม และทั้งสองที่อ้าง custom property เดียวกัน", () => {
  expect(hits(OLD_CLASS)).toEqual([])
  const css = readSource(GLOBALS)
  expect(css).toContain(`scroll-margin-top: var(${PROPERTY});`)
  expect(readSource("src/modules/account/templates/login-template.tsx")).toContain(`scroll-mt-(${PROPERTY})`)
})
