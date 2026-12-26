import fs from "node:fs"
import path from "node:path"
import { expect, test } from "@playwright/test"

import manifest from "./support/shadcn-ui.json"
import { STOREFRONT, readSource } from "./support/sfui-source"

// SFUI-15 (spec 09 กฎ 40a, 48, 51, AC-42; ADR-033 D1/D7): select ของ storefront = `select`/`field`/`label` ของ shadcn จาก CLI
// ประกอบตามตัวอย่าง docs ตรงที่ใช้ — ไม่มี component กลางใหม่; ผล `pnpm dlx shadcn@4.23.1 add <name> --dry-run --diff` ("No changes.") แนบใน PR
// (test นี้ offline — ความตรงกับ registry ตรวจด้วย hash ของ AC-19 ใน `sfui-7-ui-pristine.unit.spec.ts`)

/** ไฟล์ที่ไม่ใช่ test ใน `src/components/**` และ `src/modules/common/components/**` ณ develop `6257d781` (ก่อนรอบ 49) — ลบได้ เพิ่มได้เฉพาะข้อยกเว้นที่ระบุเหตุผลท้ายรายการ */
const KNOWN_COMPONENT_FILES = [
  "src/components/button.tsx",
  "src/components/sheet.tsx",
  "src/components/slider.tsx",
  ...Object.keys(manifest.files).map((name) => `src/components/ui/${name}`),
  ...[
    "cart-totals",
    "checkbox",
    "copy-button",
    "countdown",
    "delete-button",
    "divider",
    "filter-radio-group",
    "input",
    "interactive-link",
    "line-item-options",
    "line-item-price",
    "line-item-unit-price",
    "localized-client-link",
    "native-select",
    "option-dot",
    "share-link-button",
  ].map((name) => `src/modules/common/components/${name}/index.tsx`),
  // ข้อยกเว้นที่เพิ่มหลัง 6257d781 (ระบุทีละไฟล์พร้อมเหตุผล — guard ยังกัน component กลางของ select ตามเดิม):
  // CORE-103 (spec 01 กฎข้อ 165a): ลิงก์ไปหน้าบัญชีที่พก return_to — ไม่ใช่ select; ใช้จริง 3 ที่ (nav, เมนูข้าง, ปุ่มเข้าสู่ระบบในตะกร้า)
  "src/modules/common/components/account-link/index.tsx",
  // CORE-107 (spec 01 กฎข้อ 168c): อีเมลที่มีจุดตัดบรรทัด (<wbr>) — ไม่ใช่ select; ใช้จริง 3 ที่ (สรุปที่อยู่ checkout, ShippingDetails, OrderDetails)
  "src/modules/common/components/email-text/index.tsx",
  // SFUI-26a (spec 09 กฎ 104; ADR-043 D2 ก): ป้าย * และช่องรหัสผ่าน (input-group) ที่ shadcn ไม่มี — ไม่ใช่ select; ผู้ใช้คือฟอร์มในตารางกฎ 94
  "src/modules/common/components/required-mark/index.tsx",
  "src/modules/common/components/password-input/index.tsx",
  // CORE-N27 (spec 01 กฎ 207a): แถวรูปสินค้า 64px ของการ์ด order — ผู้ใช้ 2 ที่ (order-card + แถวซื้อกลุ่ม GB-N11) ไม่ใช่ select
  "src/modules/common/components/order-items-preview/index.tsx",
  // GB-N25 (spec 04 กฎ 79a; ADR-055): wrapper ของ carousel (shadcn/Embla) ที่ spec กำหนดให้อยู่ใน src/components/ — ไม่ใช่ select
  "src/components/carousel.tsx",
  // GB-N32 (spec 04 กฎ 88): wrapper ของ Progress (shadcn) — ส่ง aria-valuenow ที่ของ CLI ไม่ส่ง + สีพื้นเดิม; ผู้ใช้ 2 ที่ (/g/ + แถวหน้ารายการกลุ่ม) ไม่ใช่ select
  "src/components/progress.tsx",
]

function filesUnder(dir: string): string[] {
  return fs.readdirSync(path.join(STOREFRONT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`
    return entry.isDirectory() ? filesUnder(rel) : [rel]
  })
}

test.describe("SFUI-15 select ของ shadcn (AC-42)", () => {
  test("select, field, label อยู่ใน ui/ และ manifest ของ CLI (กฎ 40a)", () => {
    for (const name of ["select.tsx", "field.tsx", "label.tsx"]) {
      expect(Object.keys(manifest.files), name).toContain(name)
      expect(fs.existsSync(path.join(STOREFRONT, "src/components/ui", name)), name).toBe(true)
    }
  })

  test("ไม่มีไฟล์ใหม่ใน src/components/** และ src/modules/common/components/** นอกจาก test (ไม่มี component กลางของ select)", () => {
    const added = [...filesUnder("src/components"), ...filesUnder("src/modules/common/components")]
      .filter((file) => !/\.test\.tsx?$/.test(file))
      .filter((file) => !KNOWN_COMPONENT_FILES.includes(file))
    expect(added).toEqual([])
  })

  test("e2e/support/select.ts หาด้วย testid เท่านั้น และมี chooseOption/expectSelected/selectOptions (กฎ 48)", () => {
    const source = readSource("e2e/support/select.ts")
    for (const banned of ["getByRole", "getByText", "selectOption("]) {
      expect(source.includes(banned), banned).toBe(false)
    }
    for (const name of ["chooseOption", "expectSelected", "selectOptions"]) {
      expect(source).toMatch(new RegExp(`export async function ${name}\\(`))
    }
  })
})
