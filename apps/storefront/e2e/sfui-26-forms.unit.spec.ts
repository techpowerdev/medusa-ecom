import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"
import ts from "typescript"

import manifest from "./support/shadcn-ui.json"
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
  // LINE-6b (spec 11 กฎ 16): ฟอร์มสมัครด้วย LINE (ขั้นอีเมล + ขั้นรหัส)
  "src/modules/line/components/line-complete-form/index.tsx",
  // LINE-8a (spec 11 กฎ 16): ขั้นชื่อ + รหัสแนะนำของการสมัคร affiliate ด้วย LINE
  "src/modules/affiliate/components/line-register-form/index.tsx",
  // KYC-6a (spec 13 UI): ชุดช่องผู้รับเงิน (ลูกของฟอร์มสมัคร/โปรไฟล์ — useFormContext) ที่ KYC-6b ใส่ในหน้า
  "src/modules/affiliate/components/payee-fields/payee-address-fields.tsx",
  "src/modules/affiliate/components/payee-fields/payee-bank-fields.tsx",
  // KYC-6b (spec 13 UI, AC-422): ฟอร์มสมัคร affiliate ย้ายจาก auth-forms มาหน้า /affiliate/register + ช่องเอกสาร (useFormContext)
  "src/modules/affiliate/components/register-form/index.tsx",
  "src/modules/affiliate/components/payee-fields/payee-document-fields.tsx",
  // KYC-6b1 (spec 13 UI, AC-444): ส่วนผู้รับเงินร่วมของหน้าสมัคร + สมัครด้วย LINE (useFormContext)
  "src/modules/affiliate/components/payee-fields/payee-register-sections.tsx",
  // KYC-6c1 (spec 13 UI "หน้าโปรไฟล์", AC-428): ฟอร์มแก้ข้อมูลผู้รับเงิน (useActionForm + FormProvider) + ฟอร์มอัปเอกสารละไฟล์ (progressive)
  "src/modules/affiliate/components/payee-form/index.tsx",
  "src/modules/affiliate/components/payee-documents/index.tsx",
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

// SFUI-26m (spec 09 กฎ 108b–c, 108e, AC-280; ADR-043 ภาคผนวก ก): ลด JS ของ zod ฝั่ง client
// task จบที่ขั้น 2: ขั้น 1 (`import * as z from "zod"`) วัดแล้วยังเกินเกณฑ์ AC-281 ที่ R1, R6, R7, R8 (ตัวเลขใน evidence SFUI-26m-tests.txt)
// → schema ทุกตัวใช้ `zod/mini` (`import * as z from "zod/mini"` หรือ named import จาก "zod/mini") และไม่มี specifier "zod" เลย (รวม import type)
// (AC-280 (3): FORM_IMPORT ของ AC-260 นับ `zod` และ `zod/…` ทุกแบบอยู่แล้ว — ตัวอย่าง `zod/mini` ใน test ด้านบน)
const ZOD_SPECIFIER = "zod/mini"
const ZOD_STAGE = 2 as 1 | 2

const isZod = (specifier: string) => /^zod(\/|$)/.test(specifier)
const FORBIDDEN_ZOD = /^zod\/(v4(\/classic)?|locales|v4\/locales(\/.*)?)$/

/** การ import zod ที่ผิดกฎ 108 ในไฟล์ (ข้อความ + บรรทัด) */
function zodImportViolations(file: string, source: string): string[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const found: string[] = []
  const at = (n: ts.Node, why: string) =>
    found.push(`${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1} ${why}`)
  walk(sf, (n) => {
    if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier) && isZod(n.moduleSpecifier.text)) {
      const spec = n.moduleSpecifier.text
      const clause = n.importClause
      const bindings = clause?.namedBindings
      if (FORBIDDEN_ZOD.test(spec)) at(n, `ห้าม specifier ${spec}`)
      if (ZOD_STAGE === 2 && spec === "zod") at(n, `ขั้น 2 ห้าม specifier "zod" (รวม import type)`)
      if (bindings && ts.isNamedImports(bindings) && bindings.elements.some((e) => (e.propertyName ?? e.name).text === "locales"))
        at(n, "ห้าม import locales ของ zod")
      if (clause?.isTypeOnly) return
      if (clause?.name) at(n, `ห้าม default import จาก ${spec}`)
      if (bindings && ts.isNamedImports(bindings)) {
        const values = bindings.elements.filter((e) => !e.isTypeOnly)
        const allowedNamed = ZOD_STAGE === 2 && spec === "zod/mini"
        if (values.some((e) => (e.propertyName ?? e.name).text === "z")) at(n, `ห้าม import { z } จาก ${spec}`)
        else if (values.length > 0 && !allowedNamed) at(n, `value import แบบ named จาก ${spec} — ใช้ import * as z from "${ZOD_SPECIFIER}"`)
      }
      if (bindings && ts.isNamespaceImport(bindings) && spec !== ZOD_SPECIFIER)
        at(n, `namespace import ต้องมาจาก "${ZOD_SPECIFIER}" ไม่ใช่ ${spec}`)
      if (!clause) at(n, `ห้าม side-effect import ${spec}`)
    } else if (ts.isExportDeclaration(n) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier) && isZod(n.moduleSpecifier.text)) {
      if (!n.isTypeOnly) at(n, `ห้าม re-export จาก ${n.moduleSpecifier.text}`)
    } else if (ts.isCallExpression(n)) {
      const [arg] = n.arguments
      const callee = n.expression
      if ((callee.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(callee) && callee.text === "require")) && arg && ts.isStringLiteral(arg) && isZod(arg.text))
        at(n, `ห้าม import()/require ของ ${arg.text}`)
      if (ts.isPropertyAccessExpression(callee) && callee.name.text === "config" && callee.expression.getText(sf) === "z")
        at(n, "ห้าม z.config( (กฎ 108e)")
    } else if (ts.isPropertyAccessExpression(n) && n.name.text === "locales" && n.expression.getText(sf) === "z") {
      at(n, "ห้ามใช้ z.locales (กฎ 108e)")
    }
  })
  return found
}

test.describe(`AC-280 (SFUI-26m, กฎ 108): import ของ zod ใน src/** (จบขั้น ${ZOD_STAGE}, specifier "${ZOD_SPECIFIER}")`, () => {
  test("(1)(2) ทุก value import ของ zod เป็น namespace จาก specifier ที่กำหนด; ไม่มี z.config/locales", () => {
    const zodFiles = sourceFiles().filter((file) => /["']zod(\/[^"']*)?["']/.test(readSource(file)))
    expect(zodFiles.length, "พบไฟล์ที่ import zod").toBeGreaterThan(0)
    expect(sourceFiles().flatMap((file) => zodImportViolations(file, readSource(file)))).toEqual([])
  })

  test("(4) ตัวตรวจจับ import ที่ผิด (fixture)", () => {
    const check = (source: string) => zodImportViolations("fixture.ts", source)
    expect(check(`import { z } from "zod"`).length).toBeGreaterThan(0)
    expect(check(`import { z } from "zod/mini"`).length).toBeGreaterThan(0)
    expect(check(`import * as z from "${ZOD_SPECIFIER}"`)).toEqual([])
    expect(check(`import z from "zod"`).length).toBeGreaterThan(0)
    expect(check(`import { string } from "zod"`).length).toBeGreaterThan(0)
    expect(check(`import * as z from "zod/v4/classic"`).length).toBeGreaterThan(0)
    expect(check(`import * as z from "zod/v4"`).length).toBeGreaterThan(0)
    expect(check(`import { en } from "zod/v4/locales/en"`).length).toBeGreaterThan(0)
    expect(check(`import { locales } from "${ZOD_SPECIFIER}"`).length).toBeGreaterThan(0)
    expect(check(`import * as z from "${ZOD_SPECIFIER}"\nz.config(z.locales.en())`)).toHaveLength(2)
    expect(check(`const z = await import("zod")`).length).toBeGreaterThan(0)
    expect(check(`import type { ZodError } from "${ZOD_SPECIFIER}"`)).toEqual([])
    if (ZOD_STAGE === 2) {
      expect(check(`import { object, string } from "zod/mini"`)).toEqual([])
      expect(check(`import type { z } from "zod"`).length).toBeGreaterThan(0)
      expect(check(`import * as z from "zod"`).length).toBeGreaterThan(0)
    }
  })
})

// SFUI-26 (spec 09 รอบ 57): static ของชั้นฟอร์ม react-hook-form + spinner ของ shadcn (parse ด้วย TypeScript จึงไม่นับ comment)

function parse(file: string) {
  return ts.createSourceFile(file, readSource(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
}

function walk(node: ts.Node, visit: (node: ts.Node) => void) {
  visit(node)
  node.forEachChild((child) => walk(child, visit))
}

/** ไฟล์ใน `src/**` ที่ไม่ใช่ test และไม่ใช่ผลของ shadcn CLI (`src/components/ui/`) */
const ownSources = () => sourceFiles().filter((file) => !file.startsWith("src/components/ui/"))

const LEGACY_SPINNER = /(^|\/)common\/icons\/spinner$/

/** module ที่ไฟล์ import (รวม `import()` แบบ dynamic) */
function importsOf(sf: ts.SourceFile): string[] {
  const found: string[] = []
  walk(sf, (n) => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) {
      if (n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) found.push(n.moduleSpecifier.text)
    } else if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [arg] = n.arguments
      if (arg && ts.isStringLiteral(arg)) found.push(arg.text)
    }
  })
  return found
}

/** ชื่อท้องถิ่นของ `LoaderCircle` (และชื่อเดิม `Loader2`) ที่ import จาก `lucide-react` */
function lucideSpinnerNames(sf: ts.SourceFile): string[] {
  const names: string[] = []
  for (const decl of sf.statements.filter(ts.isImportDeclaration)) {
    const bindings = decl.importClause?.namedBindings
    if ((decl.moduleSpecifier as ts.StringLiteral).text !== "lucide-react" || !bindings || !ts.isNamedImports(bindings)) continue
    for (const el of bindings.elements) {
      const imported = (el.propertyName ?? el.name).text
      if (/^(LoaderCircle|Loader2|Loader2Icon|LoaderCircleIcon)$/.test(imported)) names.push(el.name.text)
    }
  }
  return names
}

const jsxElements = (sf: ts.SourceFile) => {
  const found: (ts.JsxOpeningElement | ts.JsxSelfClosingElement)[] = []
  walk(sf, (n) => {
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) found.push(n)
  })
  return found
}

const location = (file: string, node: ts.Node) =>
  `${file}:${node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line + 1}`

/** ข้อความ literal ทุกตัวใต้ node */
function literals(node: ts.Node): string[] {
  const found: string[] = []
  walk(node, (n) => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      found.push(n.text)
    }
  })
  return found
}

/** element ที่มี class `animate-spin` (literal ใน className) */
const spins = (el: ts.JsxOpeningElement | ts.JsxSelfClosingElement) =>
  el.attributes.properties.some(
    (a) =>
      ts.isJsxAttribute(a) &&
      a.name.getText() === "className" &&
      !!a.initializer &&
      literals(a.initializer).some((text) => /(^|\s)animate-spin(\s|$)/.test(text))
  )

/** ไฟล์ import icon spinner เดิม (`common/icons/spinner` ถูกลบใน SFUI-26 — ห้ามกลับมา) */
const importsLegacySpinner = (sf: ts.SourceFile) => importsOf(sf).some((m) => LEGACY_SPINNER.test(m))

test.describe("AC-270 (SFUI-26j, กฎ 105): icon กำลังโหลด = Spinner ของ shadcn", () => {
  test("src/components/ui/spinner.tsx เป็นผลของ CLI ที่อยู่ใน shadcn-ui.json (AC-19)", () => {
    expect(Object.keys(manifest.files)).toContain("spinner.tsx")
  })

  test("ไม่มี LoaderCircle คู่กับ animate-spin และไม่มี element ที่หมุนด้วย animate-spin เองนอก ui/", () => {
    const offenders: string[] = []
    for (const file of ownSources()) {
      const sf = parse(file)
      const lucide = new Set(lucideSpinnerNames(sf))
      for (const el of jsxElements(sf)) {
        if (spins(el)) offenders.push(`${location(file, el)} <${el.tagName.getText()} className="… animate-spin">`)
        else if (lucide.has(el.tagName.getText())) offenders.push(`${location(file, el)} <${el.tagName.getText()}> (ใช้ Spinner)`)
      }
    }
    expect(offenders, "ใช้ Spinner ของ @/components/ui/spinner").toEqual([])
  })

  test("ไม่มีไฟล์ import common/icons/spinner", () => {
    expect(ownSources().filter((file) => importsLegacySpinner(parse(file)))).toEqual([])
  })

  test('ไม่มีข้อความ "Loading" ใน JSX นอก ui/ (aria-label ของ Spinner ตั้งเป็นไทย)', () => {
    const offenders: string[] = []
    for (const file of ownSources()) {
      const sf = parse(file)
      walk(sf, (n) => {
        const inJsx = ts.isJsxText(n) || ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && isInsideJsx(n))
        if (inJsx && /\bLoading\b/.test(n.getText(sf))) offenders.push(location(file, n))
      })
    }
    expect(offenders).toEqual([])
  })

  test("ทุก <Spinner> นอก ui/ ส่ง aria-label ไทย กำลังโหลด (ค่าเริ่มต้นของ CLI คือ Loading)", () => {
    const offenders: string[] = []
    let count = 0
    for (const file of ownSources()) {
      const sf = parse(file)
      const local = sf.statements
        .filter(ts.isImportDeclaration)
        .filter((d) => /(^|\/)components\/ui\/spinner$/.test((d.moduleSpecifier as ts.StringLiteral).text))
        .flatMap((d) => {
          const b = d.importClause?.namedBindings
          return b && ts.isNamedImports(b) ? b.elements.filter((e) => (e.propertyName ?? e.name).text === "Spinner").map((e) => e.name.text) : []
        })
      for (const el of jsxElements(sf)) {
        if (!local.includes(el.tagName.getText())) continue
        count++
        const label = el.attributes.properties.find(
          (a): a is ts.JsxAttribute => ts.isJsxAttribute(a) && a.name.getText() === "aria-label"
        )
        const value = label?.initializer && ts.isStringLiteral(label.initializer) ? label.initializer.text : null
        if (value !== "กำลังโหลด") offenders.push(location(file, el))
      }
    }
    expect(count, "มีผู้ใช้ Spinner").toBeGreaterThan(0)
    expect(offenders).toEqual([])
  })
})

// SFUI-N1 (spec 09 กฎ 115b, 115d — AC-487, AC-489): spinner หยุดหมุนเมื่อผู้ใช้ตั้ง reduce motion; autoComplete ของที่อยู่ใช้ token ของ HTML
const REDUCE_MOTION = /(^|\s)motion-reduce:animate-none(\s|$)/

/** ชื่อท้องถิ่นของ `Spinner` ที่ import จาก `@/components/ui/spinner` */
const spinnerNames = (sf: ts.SourceFile) =>
  sf.statements
    .filter(ts.isImportDeclaration)
    .filter((d) => /(^|\/)components\/ui\/spinner$/.test((d.moduleSpecifier as ts.StringLiteral).text))
    .flatMap((d) => {
      const b = d.importClause?.namedBindings
      return b && ts.isNamedImports(b) ? b.elements.filter((e) => (e.propertyName ?? e.name).text === "Spinner").map((e) => e.name.text) : []
    })

/** `<Spinner` ที่ไม่มี class `motion-reduce:animate-none` (literal ใน className) */
function spinnersWithoutReduceMotion(file: string, sf: ts.SourceFile): string[] {
  const names = spinnerNames(sf)
  return jsxElements(sf)
    .filter((el) => names.includes(el.tagName.getText()))
    .filter(
      (el) =>
        !el.attributes.properties.some(
          (a) => ts.isJsxAttribute(a) && a.name.getText() === "className" && !!a.initializer && literals(a.initializer).some((t) => REDUCE_MOTION.test(t))
        )
    )
    .map((el) => location(file, el))
}

test.describe("AC-487 (SFUI-N1, กฎ 115b): ทุก <Spinner> นอก ui/ มี motion-reduce:animate-none", () => {
  test("self-check: fixture ที่ไม่มี class ถูกจับ ที่มี class ผ่าน", () => {
    const fixture = (cls: string) =>
      ts.createSourceFile(
        "fixture.tsx",
        `import { Spinner } from "@/components/ui/spinner"\nexport const A = () => <Spinner aria-label="กำลังโหลด"${cls} />`,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      )
    expect(spinnersWithoutReduceMotion("fixture.tsx", fixture(""))).toEqual(["fixture.tsx:2"])
    expect(spinnersWithoutReduceMotion("fixture.tsx", fixture(' className="size-3"'))).toEqual(["fixture.tsx:2"])
    expect(spinnersWithoutReduceMotion("fixture.tsx", fixture(' className="size-3 motion-reduce:animate-none"'))).toEqual([])
  })

  test("src/**/*.tsx (ไม่ใช่ ui/ และ test)", () => {
    let count = 0
    const offenders: string[] = []
    for (const file of ownSources().filter((f) => f.endsWith(".tsx"))) {
      const sf = parse(file)
      const names = spinnerNames(sf)
      count += jsxElements(sf).filter((el) => names.includes(el.tagName.getText())).length
      offenders.push(...spinnersWithoutReduceMotion(file, sf))
    }
    expect(count, "มีผู้ใช้ Spinner").toBeGreaterThan(0)
    expect(offenders, "เติม className motion-reduce:animate-none").toEqual([])
  })
})

/** element ปุ่ม: `<button>` หรือ component ชื่อลงท้าย `Button` (เช่น `Button`, `ShadcnButton`) */
const BUTTON_TAG = /(^button$|Button$)/

/**
 * qa #984 D2 (กฎ 115b): `<Spinner` ที่อยู่ใต้ปุ่มใน JSX (ปุ่มมีชื่อจากข้อความหรือ aria-label) ต้อง `aria-hidden="true"`
 * — spinner ที่สร้างเป็นตัวแปรแล้วใส่ในปุ่ม (เช่น `icon` ของ DeleteButton) static นี้มองไม่เห็น ตรวจด้วย unit ของ component นั้น
 */
function spinnersInButtonNotHidden(file: string, sf: ts.SourceFile): string[] {
  const names = spinnerNames(sf)
  const insideButton = (node: ts.Node) => {
    for (let p = node.parent; p; p = p.parent) {
      if (ts.isJsxElement(p) && BUTTON_TAG.test(p.openingElement.tagName.getText())) return true
    }
    return false
  }
  return jsxElements(sf)
    .filter((el) => names.includes(el.tagName.getText()) && insideButton(el))
    .filter(
      (el) =>
        !el.attributes.properties.some(
          (a) => ts.isJsxAttribute(a) && a.name.getText() === "aria-hidden" && !!a.initializer && literals(a.initializer).includes("true")
        )
    )
    .map((el) => location(file, el))
}

test.describe("AC-487 (b) (SFUI-N1, กฎ 115b): <Spinner> ในปุ่ม aria-hidden", () => {
  const fixture = (attrs: string) =>
    ts.createSourceFile(
      "fixture.tsx",
      `import { Spinner } from "@/components/ui/spinner"\nexport const A = () => (\n<Button>\n{x ? <Spinner aria-label="กำลังโหลด"${attrs} /> : null}\nลบ\n</Button>\n)\nexport const B = () => <p><Spinner aria-label="กำลังโหลด" />กำลังโหลด</p>`,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    )

  test("self-check: spinner ในปุ่มที่ไม่มี aria-hidden ถูกจับ, มี aria-hidden ผ่าน, spinner นอกปุ่มไม่ถูกจับ", () => {
    expect(spinnersInButtonNotHidden("fixture.tsx", fixture(""))).toEqual(["fixture.tsx:4"])
    expect(spinnersInButtonNotHidden("fixture.tsx", fixture(' aria-hidden="true"'))).toEqual([])
  })

  test("src/**/*.tsx (ไม่ใช่ ui/ และ test)", () => {
    const offenders: string[] = []
    for (const file of ownSources().filter((f) => f.endsWith(".tsx"))) offenders.push(...spinnersInButtonNotHidden(file, parse(file)))
    expect(offenders, 'เติม aria-hidden="true"').toEqual([])
  })
})

// SFUI-N4 (spec 09 กฎ 118c, AC-500 (2)): `<Spinner` ใต้ปุ่มใน JSX ต้องอยู่ใต้ wrapper `Button` ของ `@/components/button` ที่มี `busy` หรือ `isLoading`
// (wrapper เป็นที่เดียวที่ใส่ aria-busy) — spinner ที่เป็นตัวแปร (เช่น `icon` ของ DeleteButton) static นี้มองไม่เห็น ตรวจด้วย unit AC-500 (1)
const WRAPPER_BUTTON = "src/components/button.tsx"

/** ชื่อท้องถิ่นของ `Button` ที่ import จาก `@/components/button` */
const wrapperButtonNames = (sf: ts.SourceFile) =>
  sf.statements
    .filter(ts.isImportDeclaration)
    .filter((d) => (d.moduleSpecifier as ts.StringLiteral).text === "@/components/button")
    .flatMap((d) => {
      const b = d.importClause?.namedBindings
      return b && ts.isNamedImports(b) ? b.elements.filter((e) => (e.propertyName ?? e.name).text === "Button").map((e) => e.name.text) : []
    })

function spinnersInButtonNotBusy(file: string, sf: ts.SourceFile): string[] {
  const names = spinnerNames(sf)
  const wrappers = wrapperButtonNames(sf)
  /** ปุ่มที่ใกล้ที่สุดเหนือ spinner ใน JSX (null = ไม่อยู่ใต้ปุ่ม) */
  const nearestButton = (node: ts.Node) => {
    for (let p = node.parent; p; p = p.parent) {
      if (ts.isJsxElement(p) && BUTTON_TAG.test(p.openingElement.tagName.getText())) return p.openingElement
    }
    return null
  }
  const busy = (el: ts.JsxOpeningElement) =>
    wrappers.includes(el.tagName.getText()) &&
    el.attributes.properties.some((a) => ts.isJsxAttribute(a) && ["busy", "isLoading"].includes(a.name.getText()))
  return jsxElements(sf)
    .filter((el) => names.includes(el.tagName.getText()))
    .filter((el) => {
      const button = nearestButton(el)
      return button !== null && !busy(button)
    })
    .map((el) => location(file, el))
}

test.describe("AC-500 (2) (SFUI-N4, กฎ 118c): <Spinner> ในปุ่มอยู่ใต้ wrapper Button ที่มี busy/isLoading", () => {
  const fixture = (importFrom: string, attrs: string) =>
    ts.createSourceFile(
      "fixture.tsx",
      `import { Spinner } from "@/components/ui/spinner"\nimport { Button } from "${importFrom}"\nexport const A = () => (\n<Button${attrs}>\n{x ? <Spinner aria-label="กำลังโหลด" aria-hidden="true" /> : null}\nลบ\n</Button>\n)\nexport const B = () => <p><Spinner aria-label="กำลังโหลด" />กำลังโหลด</p>`,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    )

  test("self-check: ไม่มี busy ถูกจับ, import จาก ui/button ถูกจับ, มี busy/isLoading ผ่าน, spinner นอกปุ่มไม่ถูกจับ", () => {
    expect(spinnersInButtonNotBusy("fixture.tsx", fixture("@/components/button", ""))).toEqual(["fixture.tsx:5"])
    expect(spinnersInButtonNotBusy("fixture.tsx", fixture("@/components/ui/button", " busy={x}"))).toEqual(["fixture.tsx:5"])
    expect(spinnersInButtonNotBusy("fixture.tsx", fixture("@/components/button", " busy={x}"))).toEqual([])
    expect(spinnersInButtonNotBusy("fixture.tsx", fixture("@/components/button", " isLoading={x}"))).toEqual([])
  })

  test("src/**/*.tsx (ไม่ใช่ ui/, test และตัว wrapper)", () => {
    const offenders: string[] = []
    for (const file of ownSources().filter((f) => f.endsWith(".tsx") && f !== WRAPPER_BUTTON)) offenders.push(...spinnersInButtonNotBusy(file, parse(file)))
    expect(offenders, "ใช้ Button ของ @/components/button + busy").toEqual([])
  })
})

test.describe("AC-489 (SFUI-N1, กฎ 115d): autoComplete ของที่อยู่", () => {
  test('ไม่มี "locality" (ไม่ใช่ token ของ HTML autocomplete — city ใช้ address-level2) ใน src/**/*.tsx', () => {
    const offenders: string[] = []
    for (const file of ownSources().filter((f) => f.endsWith(".tsx"))) {
      const sf = parse(file)
      walk(sf, (n) => {
        if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && n.text === "locality") offenders.push(location(file, n))
      })
    }
    expect(offenders).toEqual([])
  })
})

/** literal อยู่ใน JSX (เป็นค่า attribute หรือ expression ลูกของ element) */
function isInsideJsx(node: ts.Node): boolean {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isJsxAttribute(p) || ts.isJsxExpression(p)) return true
    if (ts.isFunctionLike(p) || ts.isSourceFile(p)) return false
  }
  return false
}

// ---- SFUI-26l (spec 09 กฎ 107, AC-279 (2)): ชุดช่องเข้าร่วมกลุ่ม = <form> + useForm + Controller ----

const GROUP_JOIN = "src/modules/group-buy/components/group-page/group-join.tsx"
/** control ของ JSX (กฎ 99/AC-271 (c)) + `OptionSelect` (ตัวเลือก variant เป็นค่าใน RHF — กฎ 107a) */
const CONTROL_TAGS = new Set([
  "input",
  "select",
  "textarea",
  "Input",
  "InputGroupInput",
  "PasswordInput",
  "SelectTrigger",
  "Checkbox",
  "OptionSelect",
])

/** element อยู่ใน prop `render` ของ `<Controller>` */
function insideControllerRender(node: ts.Node): boolean {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isJsxAttribute(p) && p.name.getText() === "render") {
      const owner = p.parent.parent
      if ((ts.isJsxSelfClosingElement(owner) || ts.isJsxOpeningElement(owner)) && owner.tagName.getText() === "Controller") return true
    }
  }
  return false
}

/** ชื่อที่ import จาก module */
const namedImports = (sf: ts.SourceFile, module: string) =>
  sf.statements
    .filter(ts.isImportDeclaration)
    .filter((d) => (d.moduleSpecifier as ts.StringLiteral).text === module)
    .flatMap((d) => {
      const b = d.importClause?.namedBindings
      return b && ts.isNamedImports(b) ? b.elements.map((e) => (e.propertyName ?? e.name).text) : []
    })

test.describe("AC-279 (2) (SFUI-26l, กฎ 107): group-join.tsx", () => {
  test("มี <form> และ import Controller, useForm จาก react-hook-form + zodResolver; ไม่ใช้ useActionForm", () => {
    const sf = parse(GROUP_JOIN)
    expect(jsxElements(sf).map((el) => el.tagName.getText())).toContain("form")
    expect(namedImports(sf, "react-hook-form")).toEqual(expect.arrayContaining(["Controller", "useForm"]))
    expect(namedImports(sf, "@hookform/resolvers/zod")).toEqual(["zodResolver"])
    expect(importsOf(sf).some((m) => /use-action-form$/.test(m))).toBe(false)
  })

  test("ทุก control ในไฟล์อยู่ใน render ของ Controller", () => {
    const sf = parse(GROUP_JOIN)
    const controls = jsxElements(sf).filter((el) => CONTROL_TAGS.has(el.tagName.getText()))
    expect(controls.map((el) => el.tagName.getText()).sort()).toEqual(["Input", "OptionSelect", "SelectTrigger", "SelectTrigger", "SelectTrigger"])
    expect(controls.filter((el) => !insideControllerRender(el)).map((el) => location(GROUP_JOIN, el))).toEqual([])
  })

  test("ตัวตรวจ Controller render จับ control นอก Controller (ตัวอย่าง)", () => {
    const sample = ts.createSourceFile(
      "s.tsx",
      'const a = <><Controller name="x" render={({ field }) => <Input {...field} />} /><Input name="y" /></>',
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    )
    const inputs = jsxElements(sample).filter((el) => el.tagName.getText() === "Input")
    expect(inputs.map(insideControllerRender)).toEqual([true, false])
  })

  test("ยัง sync cookie aff ด้วย syncAffiliateBefore ก่อน joinGroupBuy (spec 05 กฎ 31)", () => {
    const sf = parse(GROUP_JOIN)
    let wrapped = false
    walk(sf, (n) => {
      if (ts.isCallExpression(n) && n.expression.getText() === "syncAffiliateBefore") {
        const step = n.arguments[1]
        if (step && /joinGroupBuy\(/.test(step.getText())) wrapped = true
      }
    })
    expect(wrapped).toBe(true)
    const direct: string[] = []
    walk(sf, (n) => {
      if (ts.isCallExpression(n) && n.expression.getText() === "joinGroupBuy") {
        let p: ts.Node | undefined = n.parent
        let inSync = false
        for (; p; p = p.parent) if (ts.isCallExpression(p) && p.expression.getText() === "syncAffiliateBefore") inSync = true
        if (!inSync) direct.push(location(GROUP_JOIN, n))
      }
    })
    expect(direct, "joinGroupBuy นอก syncAffiliateBefore").toEqual([])
  })
})

// SFUI-26k (งานที่ session หลักมอบ 2026-12-02 จาก review #751 N1; spec 09 AC-269 แถว 26k): อักขระ zero-width/BOM ในไฟล์ test ต้องเขียนเป็น escape
// (`"\u200B"` ฯลฯ) — อักขระดิบมองไม่เห็นใน diff/review และ editor/tool บางตัวลบหรือแปลงทิ้งเงียบๆ ทำให้ test ไม่ได้ตรวจกรณีที่ตั้งใจ
// ไฟล์นี้เขียนชุดอักขระด้วย escape เท่านั้น (guard ตรวจไฟล์นี้เองด้วยเพราะอยู่ใต้ e2e/)
test.describe("SFUI-26k: ไม่มีอักขระ zero-width/BOM ดิบในไฟล์ test", () => {
  const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF]/

  /** ไฟล์ใต้ dir (path สัมพัทธ์กับ apps/storefront) ที่ชื่อตรง pattern */
  const filesUnder = (dir: string, name: RegExp): string[] =>
    fs.readdirSync(path.join(STOREFRONT, dir), { withFileTypes: true }).flatMap((e) => {
      const rel = `${dir}/${e.name}`
      return e.isDirectory() ? filesUnder(rel, name) : name.test(e.name) ? [rel] : []
    })

  /** ตำแหน่ง `file:line:col U+XXXX` ของอักขระดิบทุกตัว */
  const rawInvisible = (file: string, text: string): string[] =>
    text.split("\n").flatMap((lineText, i) =>
      Array.from(lineText.matchAll(new RegExp(INVISIBLE.source, "g"))).map(
        (m) => `${file}:${i + 1}:${(m.index ?? 0) + 1} U+${m[0].codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`
      )
    )

  test("src/**/*.test.{ts,tsx} และ e2e/**/*.ts ไม่มี U+200B–U+200D, U+2060, U+FEFF ดิบ", () => {
    const files = [...filesUnder("src", /\.test\.tsx?$/), ...filesUnder("e2e", /\.ts$/)]
    expect(files, "อ่านไฟล์นี้เองด้วย").toContain("e2e/sfui-26-forms.unit.spec.ts")
    expect(files.filter((f) => f.startsWith("src/")).length, "พบไฟล์ test ใต้ src (กันผ่านแบบว่างเปล่า)").toBeGreaterThan(50)
    expect(files.flatMap((file) => rawInvisible(file, readSource(file)))).toEqual([])
  })

  test("self-check: ตัวตรวจจับทุกอักขระในชุด (สร้างด้วย fromCodePoint) และไม่จับ escape ที่เขียนเป็นข้อความ", () => {
    const raw = [0x200b, 0x200c, 0x200d, 0x2060, 0xfeff].map((cp) => `const s = "a${String.fromCodePoint(cp)}b"`).join("\n")
    expect(rawInvisible("x.ts", raw)).toEqual([
      "x.ts:1:13 U+200B",
      "x.ts:2:13 U+200C",
      "x.ts:3:13 U+200D",
      "x.ts:4:13 U+2060",
      "x.ts:5:13 U+FEFF",
    ])
    expect(rawInvisible("x.ts", 'const s = "\\u200B\\u2060\\uFEFF"')).toEqual([])
    // นอกชุด (U+00A0, U+200E) ไม่นับ
    expect(rawInvisible("x.ts", `"${String.fromCodePoint(0xa0)}${String.fromCodePoint(0x200e)}"`)).toEqual([])
  })
})

// SFUI-N15 (spec 09 กฎ 129, AC-551): hygiene ของ guard/comment หลังลบ icon spinner เดิม (SFUI-26) และช่องกรอกเดิม (SFUI-26k)
// คำที่ตรวจประกอบจากชิ้นส่วน (แบบกฎ 194c spec 01) — source ของไฟล์นี้จึงไม่มีคำเต็มและ guard ไม่จับไฟล์ตัวเอง
test.describe("AC-551 (SFUI-N15, กฎ 129): ไม่มีกลไก/คำอ้างถึงของที่ลบไปแล้ว", () => {
  const SELF = "e2e/sfui-26-forms.unit.spec.ts"
  const STALE_INPUT = "common/components/" + "input"
  const STALE_INPUT_ALLOW = ["e2e/sfui-13-form-guard.unit.spec.ts", "e2e/sfui-8-floating-label.unit.spec.ts"]

  const allFilesUnder = (dir: string): string[] =>
    fs.readdirSync(path.join(STOREFRONT, dir), { withFileTypes: true }).flatMap((e) => {
      const rel = `${dir}/${e.name}`
      return e.isDirectory() ? allFilesUnder(rel) : [rel]
    })

  /** ไฟล์ข้อความ (ไม่ใช่รูป) ที่มีคำ `needle` ทั้งใน code และ comment */
  const filesMentioning = (files: { file: string; text: string }[], needle: string) =>
    files.filter(({ text }) => text.includes(needle)).map(({ file }) => file)

  test("source ของไฟล์นี้ไม่มีกลไกรายการรอย้าย spinner เดิมแล้ว", () => {
    const own = readSource(SELF)
    for (const word of ["LEGACY_SPINNER" + "_PENDING", "legacy" + "Icon"]) expect(own.includes(word), word).toBe(false)
  })

  test("self-check: guard import common/icons/spinner ยังจับ fixture ที่ import ด้วย alias และ path สัมพัทธ์", () => {
    const fixture = (source: string) => ts.createSourceFile("x.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
    expect(importsLegacySpinner(fixture('import Spinner from "@modules/common/icons/spinner"'))).toBe(true)
    expect(importsLegacySpinner(fixture('const S = import("../../common/icons/spinner")'))).toBe(true)
    expect(importsLegacySpinner(fixture('import { Spinner } from "@/components/ui/spinner"'))).toBe(false)
  })

  test(`ไฟล์ใต้ src/** และ e2e/** ที่มีคำ ${STALE_INPUT} = allow-list ของ guard ที่อ้างถึงการลบโดยตั้งใจ`, () => {
    const files = [...allFilesUnder("src"), ...allFilesUnder("e2e")]
      .filter((file) => !/\.(png|jpe?g|webp|gif|ico)$/i.test(file))
      .map((file) => ({ file, text: readSource(file) }))
    expect(files.map((f) => f.file), "อ่านไฟล์นี้เองและ globals.css ด้วย").toEqual(
      expect.arrayContaining([SELF, "src/styles/globals.css"])
    )
    expect(filesMentioning(files, STALE_INPUT).sort()).toEqual(STALE_INPUT_ALLOW)
  })

  test("self-check: ตัวตรวจคำจับ fixture ที่มีคำเต็ม (ประกอบตอน runtime) และไม่จับ fixture ที่ไม่มี", () => {
    const hit = { file: "x.css", text: `/* ป้ายของ ${STALE_INPUT} */` }
    const miss = { file: "y.ts", text: "// common/components/button" }
    expect(filesMentioning([hit, miss], STALE_INPUT)).toEqual(["x.css"])
    expect(readSource(SELF).includes(STALE_INPUT), "source ของไฟล์นี้ไม่มีคำเต็ม").toBe(false)
  })
})
