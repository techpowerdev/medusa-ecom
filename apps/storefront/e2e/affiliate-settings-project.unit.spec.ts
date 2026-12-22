import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"
import config from "../playwright.config"

// XP-N36 (spec 12 AC-477 (1)): spec e2e ที่เขียนค่าตั้ง global `affiliate_setting` ต้องรันใน project `chromium-affiliate-settings`
// (`workers: 1`) ไม่ขนานกันเองเมื่อรันในเครื่องหลาย worker และ `chromium` ต้องไม่ match ไฟล์ชุดนี้ (ไม่รันซ้ำ)
// รายชื่อมาจาก grep เนื้อหาไฟล์ ไม่ใช่เขียนมือ — spec ใหม่ที่เขียน setting แล้วไม่อยู่ใน project → test นี้ล้ม
// (ส่วน (2) ci.yml รันทั้งสอง project ตรวจใน apps/backend/src/__tests__/ci-workflow.unit.spec.ts ที่ตรวจ ci.yml อยู่แล้ว)
const E2E = __dirname
const WRITES_SETTING = /setWithdrawalSettings\(|affiliate_setting|\/admin\/affiliate\/settings/
const PROJECT = "chromium-affiliate-settings"

type Pattern = string | RegExp | (string | RegExp)[] | undefined

function writerSpecs(): string[] {
  return fs
    .readdirSync(E2E)
    .filter((f) => f.endsWith(".spec.ts") && !f.endsWith(".unit.spec.ts"))
    .filter((f) => WRITES_SETTING.test(fs.readFileSync(path.join(E2E, f), "utf8")))
    .sort()
}

/** Playwright เทียบ RegExp กับ path เต็มของไฟล์ — รองรับเฉพาะ RegExp (string glob ไม่ได้ใช้ใน config นี้) */
function matches(pattern: Pattern, file: string): boolean {
  if (pattern === undefined) return false
  const list = Array.isArray(pattern) ? pattern : [pattern]
  return list.some((p) => {
    if (!(p instanceof RegExp)) throw new Error(`รองรับเฉพาะ RegExp ใน testMatch/testIgnore: ${String(p)}`)
    p.lastIndex = 0
    return p.test(path.join(E2E, file))
  })
}

function project(name: string) {
  const p = (config.projects ?? []).find((x) => x.name === name)
  if (!p) throw new Error(`ไม่พบ project ${name} ใน playwright.config.ts`)
  return p
}

test.describe("XP-N36 project chromium-affiliate-settings", () => {
  test("grep พบ spec ที่เขียนค่าตั้ง affiliate_setting ≥ 10 ไฟล์", () => {
    expect(writerSpecs().length).toBeGreaterThanOrEqual(10)
  })

  test("project ใหม่ตั้ง workers = 1 และใช้ use ชุดเดียวกับ chromium", () => {
    const p = project(PROJECT)
    expect(p.workers).toBe(1)
    expect(p.use).toBe(project("chromium").use)
  })

  test("testMatch ของ project ใหม่ครอบไฟล์ชุดเดียวกับผล grep พอดี", () => {
    const p = project(PROJECT)
    const all = fs.readdirSync(E2E).filter((f) => f.endsWith(".spec.ts")).sort()
    const matched = all.filter((f) => matches(p.testMatch as Pattern, f) && !matches(p.testIgnore as Pattern, f))
    expect(matched).toEqual(writerSpecs())
  })

  test("project chromium ไม่ match ไฟล์ชุดนี้ (testIgnore) แต่ยัง match spec อื่น", () => {
    const p = project("chromium")
    for (const f of writerSpecs()) expect({ f, ignored: matches(p.testIgnore as Pattern, f) }).toEqual({ f, ignored: true })
    const writers = new Set(writerSpecs())
    const others = fs.readdirSync(E2E).filter((f) => f.endsWith(".spec.ts") && !f.endsWith(".unit.spec.ts") && !writers.has(f))
    expect(others.length).toBeGreaterThan(0)
    expect(others.filter((f) => matches(p.testIgnore as Pattern, f))).toEqual([])
  })
})
