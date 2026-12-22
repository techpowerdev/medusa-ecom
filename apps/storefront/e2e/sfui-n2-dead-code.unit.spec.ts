import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

import { SRC, STOREFRONT, readSource } from "./support/sfui-source"

// SFUI-N2 (spec 09 กฎ 116, AC-490): ลบโค้ดค้างจาก starter ที่ไม่มีผู้ใช้ — icon eye/eye-off/ideal/bancontact,
// entry ของ provider ideal/bancontact ใน `paymentInfoMap` (+ import + comment CORE-4d ที่อ้างแบรนด์) และ `--animate-*`/`@keyframes`
// ห้าตัวใน globals.css; ของที่ยังมีผู้ใช้ (paypal, keyframe ของ shadcn/`tw-animate-css`) ต้องคงอยู่ — guard นี้กันโค้ดเหล่านี้กลับมา

const ICONS = path.join(SRC, "modules/common/icons")
const DEAD_ICONS = ["eye", "eye-off", "ideal", "bancontact"]
const CONSTANTS = "src/lib/constants.tsx"
const GLOBALS = "src/styles/globals.css"
// คำที่ตรวจแบบไม่สนตัวพิมพ์ (comment CORE-4d เดิมเขียน "iDeal, Bancontact", icon เขียน "iDEAL")
const DEAD_BRAND = /ideal|bancontact/i
const DEAD_KEYFRAMES = ["ring", "fade-in-right", "fade-in-top", "fade-out-top", "slide-in"]

/** ทุกการอ้างชื่อ keyframe (`@keyframes <ชื่อ>` หรือ `--animate-<ชื่อ>`) — ชื่อต้องจบตรงตัว (`slide-in` ไม่นับ `slide-in-from-*`) */
function keyframeHits(css: string): string[] {
  return DEAD_KEYFRAMES.flatMap((name) => {
    const pattern = new RegExp(`(?:@keyframes\\s+|--animate-)${name}(?![\\w-])`, "g")
    return css.match(pattern) ?? []
  })
}

test("AC-490: ตัวจับ keyframe จับทั้งห้าชื่อ และไม่นับ utility/keyframe ของ shadcn (control)", () => {
  const dead = DEAD_KEYFRAMES.flatMap((name) => [`@keyframes ${name} {`, `--animate-${name}: ${name} 1s;`])
  expect(keyframeHits(dead.join("\n"))).toHaveLength(DEAD_KEYFRAMES.length * 2)
  const alive = [
    "--ring: var(--color-brand-400);",
    "--color-ring: var(--ring);",
    "@keyframes enter {",
    "--animate-spin: spin 1s linear infinite;",
    "data-[state=open]:slide-in-from-right",
    "--animate-ring-pulse: x;",
  ].join("\n")
  expect(keyframeHits(alive)).toEqual([])
  expect(DEAD_BRAND.test("// ยกเว้นชื่อแบรนด์ (iDeal, Bancontact, PayPal)")).toBe(true)
  expect(DEAD_BRAND.test('"pp_stripe-IDEAL_stripe"')).toBe(true)
  expect(DEAD_BRAND.test("PayPal พร้อมเพย์ บัตรเครดิต/เดบิต")).toBe(false)
})

test("AC-490: ไม่มีไฟล์ icon eye/eye-off/ideal/bancontact ใน modules/common/icons", () => {
  expect(fs.existsSync(path.join(ICONS, "paypal.tsx")), "paypal ยังมีผู้ใช้ — ต้องคงอยู่").toBe(true)
  const remaining = DEAD_ICONS.filter((name) => fs.existsSync(path.join(ICONS, `${name}.tsx`)))
  expect(remaining).toEqual([])
})

test("AC-490: lib/constants.tsx ไม่มี ideal/bancontact (ไม่สนตัวพิมพ์ รวม import และ comment) แต่ยังมี PayPal", () => {
  const source = readSource(CONSTANTS)
  expect(source).toContain("pp_paypal_paypal")
  const hits = source
    .split("\n")
    .flatMap((line, i) => (DEAD_BRAND.test(line) ? [`${CONSTANTS}:${i + 1} ${line.trim()}`] : []))
  expect(hits).toEqual([])
})

test("AC-490: globals.css ไม่มี --animate-*/@keyframes ห้าตัวของ starter แต่ยัง import tw-animate-css", () => {
  const css = readSource(GLOBALS)
  expect(css).toContain('@import "tw-animate-css";')
  expect(keyframeHits(css)).toEqual([])
})

// SFUI-N3 (spec 09 กฎ 117, AC-497): ขยาย guard ของ AC-490 จาก lib/constants.tsx เป็นทุกไฟล์ .ts/.tsx ใต้ src/ (รวมไฟล์ test)
// ใช้ขอบคำ `\b` — "ideally" ไม่นับ
const DEAD_BRAND_WORD = /\b(ideal|bancontact)\b/i

/** ทุกไฟล์ `.ts`/`.tsx` ใต้ `dir` รวมไฟล์ test (path สัมพัทธ์กับ apps/storefront ใช้ `/`) */
function allTsFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return allTsFiles(full)
    return /\.tsx?$/.test(entry.name) ? [path.relative(STOREFRONT, full).split(path.sep).join("/")] : []
  })
}

test("AC-497: ตัวจับคำ ideal/bancontact จับ comment แบรนด์ แต่ไม่จับคำที่ขึ้นต้นเหมือนกัน (self-check)", () => {
  expect(DEAD_BRAND_WORD.test("// (iDEAL, Bancontact)")).toBe(true)
  expect(DEAD_BRAND_WORD.test('const BRANDS = ["PayPal", "iDeal"]')).toBe(true)
  expect(DEAD_BRAND_WORD.test("ideally")).toBe(false)
  expect(DEAD_BRAND_WORD.test("PayPal พร้อมเพย์ บัตรเครดิต/เดบิต")).toBe(false)
})

test("AC-497: ไม่มีคำ ideal/bancontact (ไม่สนตัวพิมพ์) ในไฟล์ .ts/.tsx ใดใต้ src/", () => {
  const files = allTsFiles(SRC)
  expect(files).toContain("src/user-messages-thai.test.ts")
  expect(files).toContain("src/lib/data/cookies.ts")
  const hits = files.flatMap((file) =>
    readSource(file)
      .split("\n")
      .flatMap((line, i) => (DEAD_BRAND_WORD.test(line) ? [`${file}:${i + 1} ${line.trim()}`] : []))
  )
  expect(hits).toEqual([])
})
