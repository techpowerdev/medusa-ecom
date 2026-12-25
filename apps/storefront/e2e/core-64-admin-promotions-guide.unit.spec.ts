import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

import { REPO_ROOT } from "./support/paths"
import { THAI } from "./support/thai-text"

// CORE-64 (spec 01 กฎข้อ 122b, AC-163(c)): คู่มือ admin สำหรับ promotion แบบ fixed — ไฟล์ unit แยกของ CORE-64
// (ไม่ต่อใน core-46-e2e-hygiene.unit.spec.ts เพื่อเลี่ยง conflict กับงานที่รันขนาน)
const GUIDE = path.join(REPO_ROOT, "docs", "guides", "admin-promotions.md")

// ชื่อปุ่ม/ป้ายของ dashboard 2.22.1 ที่คู่มือต้องอ้างตามจริง (คงอังกฤษ)
const DASHBOARD_LABELS = ["Does promotion include taxes?", "Tax Inclusive", "Amount off products", "Amount off order"]

test("AC-163(c): docs/guides/admin-promotions.md มีอยู่ เป็นภาษาไทย และอ้างป้ายของ dashboard ครบ", () => {
  expect(fs.existsSync(GUIDE), GUIDE).toBe(true)
  const guide = fs.readFileSync(GUIDE, "utf8")
  expect(guide).toMatch(THAI)
  for (const label of DASHBOARD_LABELS) {
    expect(guide, `คู่มือต้องมี "${label}"`).toContain(label)
  }
})

// CORE-N18 (spec 01 กฎข้อ 198d, AC-567): backend ตั้ง Tax inclusive ให้อัตโนมัติ — คู่มือไม่สั่งให้เปิดสวิตช์เองแล้ว
test("AC-567: คู่มือบอกว่ายอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT และระบบตั้ง Tax inclusive ให้อัตโนมัติ", () => {
  const guide = fs.readFileSync(GUIDE, "utf8")
  expect(guide).toContain(
    "ยอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT — ระบบตั้ง Tax inclusive ให้อัตโนมัติ สวิตช์ที่ปิดจะถูกเปิดเมื่อบันทึก"
  )
  expect(guide).not.toContain("ต้องเปิดเองทุกครั้ง")
  expect(guide).not.toContain("**เปิดสวิตช์")
})

// CORE-N25 (spec 01 กฎข้อ 205b, AC-582): หัวข้อส่วนลดค่าส่ง — fixed ถูกปฏิเสธ ให้ใช้ percentage (100% = ส่งฟรี)
test("AC-582: คู่มือมีหัวข้อส่วนลดค่าส่งที่ให้ใช้แบบเปอร์เซ็นต์ และอ้างเวอร์ชัน dashboard ที่ pin", () => {
  const guide = fs.readFileSync(GUIDE, "utf8")
  expect(guide).toContain("## ส่วนลดค่าส่ง: ใช้แบบเปอร์เซ็นต์เท่านั้น")
  expect(guide).toContain("100% = ส่งฟรี")
  expect(guide).toContain("promotion-fixed-shipping-report")
  expect(guide).toContain("`@medusajs/dashboard` 2.23.1")
  expect(guide).not.toContain("2.22.1")
})
