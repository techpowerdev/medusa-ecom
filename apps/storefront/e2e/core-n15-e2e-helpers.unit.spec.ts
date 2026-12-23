import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

// CORE-N15 (spec 01 กฎข้อ 195, AC-550 (1)): helper ของ e2e ที่ซ้ำ — `cartAddress` import ตรง (ไม่ cast ผ่าน unknown)
// และ `createPromotion` มีที่เดียวคือ `support/promotion.ts` (ประกอบ pattern จากชิ้นส่วนแบบกฎ 194c — ไม่จับไฟล์นี้เอง)
const E2E = __dirname
const NAME = "create" + "Promotion"
const DECLARES = new RegExp(`\\b(?:function|const)\\s+${NAME}\\b`)
const CAST = "as " + "unknown"
const USERS = [
  "core-14g-action-stale-jwt.spec.ts",
  "core-40-discount-action-race.spec.ts",
  "pay-28-cart-edit-paid-guard.spec.ts",
]

const read = (file: string) => fs.readFileSync(path.join(E2E, file), "utf8")
const declaresPromotion = (source: string) => DECLARES.test(source)

test("AC-550 (1): core-n13-cart-address.unit.spec.ts ไม่ cast ผ่าน unknown", () => {
  expect(read("core-n13-cart-address.unit.spec.ts")).not.toContain(CAST)
})

test("AC-550 (1): ไม่มีไฟล์ e2e/*.spec.ts ที่ประกาศ createPromotion เอง", () => {
  const files = fs.readdirSync(E2E).filter((file) => file.endsWith(".spec.ts"))
  expect(files, "เห็นไฟล์นี้เอง").toContain(path.basename(__filename))
  expect(files.filter((file) => declaresPromotion(read(file)))).toEqual([])
})

test("AC-550 (1) self-check: มีประกาศ → ถูกจับ; มีแค่ import/เรียก → ไม่ถูกจับ", () => {
  expect(declaresPromotion(`async function ${NAME}(request: APIRequestContext) {`), "function").toBe(true)
  expect(declaresPromotion(`const ${NAME} = async () => {}`), "const").toBe(true)
  expect(declaresPromotion(`import { ${NAME} } from "./support/promotion"`), "import").toBe(false)
  expect(declaresPromotion(`const promo = await ${NAME}(request, admin, "PAY28")`), "เรียก").toBe(false)
  expect(declaresPromotion(read(path.basename(__filename))), "source ของ guard เอง").toBe(false)
})

// CORE-N17 (spec 01 กฎข้อ 197, AC-561): ครอบ `e2e/support/*.ts` ด้วย — ประกาศได้ที่ `support/promotion.ts` ที่เดียว
const SUPPORT = path.join(E2E, "support")

test("AC-561: ไฟล์ e2e/support/*.ts ที่ประกาศ createPromotion = [promotion.ts] เท่านั้น", () => {
  const files = fs.readdirSync(SUPPORT).filter((file) => file.endsWith(".ts"))
  expect(files, "เห็น support/promotion.ts").toContain("promotion.ts")
  expect(files.filter((file) => declaresPromotion(fs.readFileSync(path.join(SUPPORT, file), "utf8")))).toEqual([
    "promotion.ts",
  ])
})

test("AC-561 self-check: ประกาศแบบ export ใน support ถูกจับ", () => {
  expect(declaresPromotion(`export async function ${NAME}(request: APIRequestContext) {`), "export function").toBe(true)
  expect(declaresPromotion(`export const ${NAME} = async () => {}`), "export const").toBe(true)
})

test("AC-550 (1): ทั้ง 3 ไฟล์ import createPromotion จาก ./support/promotion", () => {
  for (const file of USERS) {
    expect(read(file), file).toMatch(new RegExp(`import\\s*\\{[^}]*\\b${NAME}\\b[^}]*\\}\\s*from\\s+["']\\./support/promotion["']`))
  }
})
