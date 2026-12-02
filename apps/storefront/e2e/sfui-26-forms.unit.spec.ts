import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

import { readSource, sourceFiles, STOREFRONT } from "./support/sfui-source"

// SFUI-26a (spec 09 กฎ 95, AC-260; ADR-043 D1/D2): ชั้นฟอร์ม storefront = react-hook-form + zod ตามคู่มือ shadcn
// dependency 3 ตัว pin ตรงตัวเท่ากับ admin, ไม่ add `form` ของ shadcn และ import ได้เฉพาะไฟล์ที่กำหนด

const FORM_DEPS = ["react-hook-form", "@hookform/resolvers", "zod"] as const
const EXPECTED: Record<(typeof FORM_DEPS)[number], string> = {
  "react-hook-form": "7.92.0",
  "@hookform/resolvers": "6.0.0",
  zod: "4.6.7",
}

type Pkg = { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
const readPkg = (file: string) => JSON.parse(fs.readFileSync(file, "utf8")) as Pkg
const storefrontPkg = readPkg(path.join(STOREFRONT, "package.json"))
const backendPkg = readPkg(path.join(STOREFRONT, "..", "backend", "package.json"))

// ไฟล์ฟอร์มในตารางกฎ 94 (ผู้ใช้ที่ตามมาใน SFUI-26b..26l)
const FORM_FILES = [
  "src/modules/account/components/login/index.tsx",
  "src/modules/account/components/register/index.tsx",
  "src/modules/account/components/profile-name/index.tsx",
  "src/modules/account/components/profile-phone/index.tsx",
  "src/modules/account/components/profile-password/index.tsx",
  "src/modules/account/components/address-card/add-address.tsx",
  "src/modules/account/components/address-card/edit-address-modal.tsx",
  "src/modules/account/components/profile-billing-address/index.tsx",
  "src/modules/checkout/components/addresses/index.tsx",
  "src/modules/checkout/components/shipping-address/index.tsx",
  "src/modules/checkout/components/billing_address/index.tsx",
  "src/modules/checkout/components/discount-code/index.tsx",
  "src/modules/returns/components/return-request-form/index.tsx",
  "src/modules/affiliate/components/auth-forms/index.tsx",
  "src/modules/group-buy/components/group-page/group-join.tsx",
]

const allowed = (file: string) =>
  file.startsWith("src/lib/forms/") || file === "src/lib/hooks/use-action-form.ts" || FORM_FILES.includes(file)

// import/export ... from, import("..."), require("...") ของ package ฟอร์มหรือ subpath (เช่น zod/mini, @hookform/resolvers/zod)
const FORM_IMPORT = /(?:from\s*|import\s*\(\s*|require\s*\(\s*)["'](?:react-hook-form|zod|@hookform\/resolvers)(?:\/[^"']*)?["']/

test("AC-260: react-hook-form/@hookform/resolvers/zod pin ตรงตัวใน dependencies และเท่ากับ apps/backend", () => {
  for (const name of FORM_DEPS) {
    expect(storefrontPkg.dependencies?.[name], name).toBe(EXPECTED[name])
    expect(storefrontPkg.devDependencies?.[name], name).toBeUndefined()
    expect(backendPkg.dependencies?.[name], `backend ${name}`).toBe(EXPECTED[name])
  }
})

test("AC-260: ไม่มี src/components/ui/form.tsx (ADR-043 D2 ก — Controller + Field)", () => {
  expect(fs.existsSync(path.join(STOREFRONT, "src", "components", "ui", "form.tsx"))).toBe(false)
})

test("AC-260: import react-hook-form/zod/@hookform/resolvers เฉพาะ src/lib/forms/**, use-action-form.ts และไฟล์ฟอร์มกฎ 94", () => {
  for (const file of FORM_FILES) expect(fs.existsSync(path.join(STOREFRONT, file)), file).toBe(true)
  const offenders = sourceFiles().filter((file) => FORM_IMPORT.test(readSource(file)) && !allowed(file))
  expect(offenders).toEqual([])
})

test("AC-260: guard จับ import จริง (ตัวอย่าง)", () => {
  expect(FORM_IMPORT.test(`import { useForm } from "react-hook-form"`)).toBe(true)
  expect(FORM_IMPORT.test(`import * as z from "zod/mini"`)).toBe(true)
  expect(FORM_IMPORT.test(`import { zodResolver } from '@hookform/resolvers/zod'`)).toBe(true)
  expect(FORM_IMPORT.test(`const z = await import("zod")`)).toBe(true)
  expect(FORM_IMPORT.test(`import { x } from "zodiac"`)).toBe(false)
})
