import fs from "node:fs"
import path from "node:path"

import { expect, test } from "@playwright/test"
import ts from "typescript"

// SFUI-N5 (spec 09 กฎ 119, AC-501 (2)): e2e ห้ามรอ `networkidle` แบบที่หมดเวลาแล้ว throw บนหน้าที่โหลด Stripe.js
// (checkout, `account/orders/:id/pay` — `loadStripe` ของ PaymentWrapper ยิง request ไป Stripe เองจน networkidle อาจไม่มา: CORE-N8 #1003)
// call ที่นับ = `waitForLoadState("networkidle")` ที่ไม่มี option `timeout` หรือมี `timeout` แต่ไม่ต่อด้วย `.catch(...)`
// ไฟล์ที่ยังมี call ที่นับต้องอยู่ใน allow-list ข้างล่าง (หน้าที่ไม่มี Stripe) — เพิ่มไฟล์ใหม่ = แก้ allow-list พร้อมเหตุผล

const E2E = __dirname

/** ไฟล์ที่ยังรอ networkidle แบบที่นับ — ทุกไฟล์อยู่บนหน้าที่ไม่ import `PaymentWrapper` (ตรวจบน e5e553b9, spec 09 r67 "สาเหตุ"; `kyc-6b` เพิ่มใน sync feature #1019) */
const ALLOWED = [
  "admin-detail-loader.spec.ts", // admin — ไม่ใช่ storefront
  "core-14g-action-stale-jwt.spec.ts", // /cart
  "core-23c-account-forms.spec.ts", // หน้า account
  "core-91-cart-dropdown-known.spec.ts", // หน้าร้าน (nav cart dropdown)
  "fs-44-flash-campaign-card.spec.ts", // หน้าร้าน/แคมเปญ flash
  "group-buy-admin-detail.spec.ts", // admin — ไม่ใช่ storefront
  "group-buy-join.spec.ts", // หน้ากลุ่ม (ไม่ใช่ `account/orders/:id/pay`)
  "kyc-6b-affiliate-register.spec.ts", // /th + affiliate login (ไม่มี Stripe) — ต้องรอ script ทุกตัวโหลดครบก่อนตรวจ (feature/xendit-payout)
  "sfui-16-select.spec.ts", // /cart
  "thai-ui-shell.spec.ts", // หน้าร้าน (shell)
  "ui-preset-font.spec.ts", // หน้าร้าน (font)
]

/** `e2e/**\/*.spec.ts` (path สัมพัทธ์กับ e2e ใช้ `/`) */
function specFiles(dir: string = E2E): string[] {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) return entry.name === "node_modules" ? [] : specFiles(full)
      return entry.name.endsWith(".spec.ts") ? [path.relative(E2E, full).split(path.sep).join("/")] : []
    })
    .sort()
}

const hasTimeout = (call: ts.CallExpression) => {
  const options = call.arguments[1]
  return (
    options !== undefined &&
    ts.isObjectLiteralExpression(options) &&
    options.properties.some((p) => p.name !== undefined && ts.isIdentifier(p.name) && p.name.text === "timeout")
  )
}

/** call ต่อด้วย `.catch(...)` ทันที (`x.waitForLoadState(...).catch(...)`) */
const isCaught = (call: ts.CallExpression) => {
  const access = call.parent
  return (
    ts.isPropertyAccessExpression(access) &&
    access.expression === call &&
    access.name.text === "catch" &&
    ts.isCallExpression(access.parent) &&
    access.parent.expression === access
  )
}

/** บรรทัด (เริ่ม 1) ของ `waitForLoadState("networkidle")` ที่นับตามกฎ 119 — parse ด้วย TypeScript จึงไม่นับ comment/สตริง */
export function countedNetworkIdle(file: string, source: string): number[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const lines: number[] = []
  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === "waitForLoadState" &&
      node.arguments[0] !== undefined &&
      ts.isStringLiteralLike(node.arguments[0]) &&
      node.arguments[0].text === "networkidle" &&
      !(hasTimeout(node) && isCaught(node))
    ) {
      lines.push(sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1)
    }
    node.forEachChild(visit)
  }
  visit(sf)
  return lines
}

test("AC-501 (2) self-check: timeout + .catch ไม่นับ; ไม่มี timeout นับ; timeout อย่างเดียวนับ; .catch อย่างเดียวนับ; comment/สตริงไม่นับ", () => {
  const check = (source: string) => countedNetworkIdle("fixture.spec.ts", source).length
  expect(check(`await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => undefined)`)).toBe(0)
  expect(check(`await page.waitForLoadState("networkidle")`)).toBe(1)
  expect(check(`await page.waitForLoadState('networkidle')`)).toBe(1)
  expect(check(`await page.waitForLoadState("networkidle", { timeout: 5_000 })`)).toBe(1)
  expect(check(`await page.waitForLoadState("networkidle").catch(() => undefined)`)).toBe(1)
  expect(check(`await page.waitForLoadState("load")`)).toBe(0)
  expect(check(`// await page.waitForLoadState("networkidle")\nconst s = 'waitForLoadState("networkidle")'`)).toBe(0)
})

test("AC-501 (2): ไฟล์ e2e ที่รอ networkidle แบบที่นับตามกฎ 119 = allow-list (ไม่มี sfui-mobile-390)", () => {
  const files = specFiles()
  expect(files, "อ่านไฟล์ e2e ได้").toContain("sfui-mobile-390.spec.ts")
  const counted = files.filter(
    (file) => countedNetworkIdle(file, fs.readFileSync(path.join(E2E, file), "utf8")).length > 0
  )
  expect(counted).toEqual([...ALLOWED].sort())
  expect(ALLOWED).not.toContain("sfui-mobile-390.spec.ts")
})
