import { expect, test } from "@playwright/test"
import ts from "typescript"

import manifest from "./support/shadcn-ui.json"
import { readSource, sourceFiles } from "./support/sfui-source"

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

/**
 * ไฟล์ของ SFUI-26d/26f (spinner ของไฟล์นี้ย้ายใน task นั้น — ตาราง Tasks รอบ 57) ยัง import `common/icons/spinner` ได้จนกว่า task นั้น merge
 * แถวที่ไม่ import แล้วต้องลบออก (test ข้างล่างตรวจว่าแถวที่เหลือยังใช้จริง) — เมื่อว่างให้ลบ `common/icons/spinner.tsx`
 */
const LEGACY_SPINNER_PENDING = [
  "src/modules/account/components/address-card/edit-address-modal.tsx", // SFUI-26d
  "src/modules/checkout/components/addresses/index.tsx", // SFUI-26f
]

test.describe("AC-270 (SFUI-26j, กฎ 105): icon กำลังโหลด = Spinner ของ shadcn", () => {
  test("src/components/ui/spinner.tsx เป็นผลของ CLI ที่อยู่ใน shadcn-ui.json (AC-19)", () => {
    expect(Object.keys(manifest.files)).toContain("spinner.tsx")
  })

  test("ไม่มี LoaderCircle คู่กับ animate-spin และไม่มี element ที่หมุนด้วย animate-spin เองนอก ui/", () => {
    const offenders: string[] = []
    // ตัว icon เดิมเองยังอยู่จนกว่าผู้ใช้ใน LEGACY_SPINNER_PENDING หมด (ลบไฟล์พร้อมแถวสุดท้าย)
    const legacyIcon = (file: string) => LEGACY_SPINNER_PENDING.length > 0 && file === "src/modules/common/icons/spinner.tsx"
    for (const file of ownSources().filter((f) => !legacyIcon(f))) {
      const sf = parse(file)
      const lucide = new Set(lucideSpinnerNames(sf))
      for (const el of jsxElements(sf)) {
        if (spins(el)) offenders.push(`${location(file, el)} <${el.tagName.getText()} className="… animate-spin">`)
        else if (lucide.has(el.tagName.getText())) offenders.push(`${location(file, el)} <${el.tagName.getText()}> (ใช้ Spinner)`)
      }
    }
    expect(offenders, "ใช้ Spinner ของ @/components/ui/spinner").toEqual([])
  })

  test("ไม่มีไฟล์ import common/icons/spinner (ยกเว้นไฟล์ของ 26d/26f ที่ยังไม่ย้าย)", () => {
    const importers = ownSources().filter((file) => importsOf(parse(file)).some((m) => LEGACY_SPINNER.test(m)))
    expect(importers.filter((file) => !LEGACY_SPINNER_PENDING.includes(file))).toEqual([])
    expect(importers, "แถวใน LEGACY_SPINNER_PENDING ที่ไม่ import แล้วต้องลบออก").toEqual(LEGACY_SPINNER_PENDING)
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

/** literal อยู่ใน JSX (เป็นค่า attribute หรือ expression ลูกของ element) */
function isInsideJsx(node: ts.Node): boolean {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isJsxAttribute(p) || ts.isJsxExpression(p)) return true
    if (ts.isFunctionLike(p) || ts.isSourceFile(p)) return false
  }
  return false
}
