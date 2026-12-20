import fs from "node:fs"
import path from "node:path"

import { expect, test } from "@playwright/test"
import ts from "typescript"

import { STOREFRONT, readSource, sourceFiles } from "./support/sfui-source"

// SFUI-13 (spec 09 รอบ 48 กฎ 26, 28, 37; AC-35, AC-37 (3) static): guard ไม่ให้ช่องกรอกใหม่หลุดจาก `field` ของ shadcn
// SFUI-26k (spec 09 รอบ 57 กฎ 99, 104, 106; AC-271 แทน AC-35): ไม่มี common/components/{input,checkbox} แล้ว — ช่องของฟอร์มกฎ 94 ประกอบ
// Controller → Field → control ของ shadcn ที่ผู้เรียก
// - ทุก <input>/<select>/<textarea> ของ JSX ใน src/modules, src/app (ไม่ใช่ hidden) ตรงคู่ "ไฟล์ + element" ของ allow-list (กฎ 26)
//   — element ละหนึ่งตัวพอดี ไฟล์ใน allow-list ที่มี element อื่น = ล้ม
// - `@/components/ui/input` import ได้เฉพาะใน src/components/**, search-form และไฟล์ฟอร์มกฎ 94 (path ตรงตัว)
// - AC-271: (a) component/helper เดิมถูกลบและไม่มีผู้ import (b) ฟอร์มกฎ 94 ใช้ useActionForm (หรือ useForm ตรง — กฎ 107a) + Controller
//   (c) control ทุกตัวในไฟล์ฟอร์มกฎ 94 อยู่ใน render ของ Controller หรือ hidden (d) ไม่มี component ที่ export ซึ่ง render Field และรับ label
// - SFUI-17 (รอบ 49 กฎ 39, 40c, 48; AC-47): ไม่มี <select> ใน JSX, ไม่มี native-select/cart-item-select, ALLOW_LIST ไม่มี select,
//   ทุก <SelectTrigger> ในไฟล์ของตาราง inventory select มี id = htmlFor ของ FieldLabel หรือ aria-label, e2e เรียก .selectOption() เฉพาะใน fillCard
// - container ของช่องในไฟล์ inventory ไม่มี breakpoint ของ starter และ grid-cols-2/[…] ต้องมี md: (ยกเว้นระดับฟอร์มตามค่าคงที่)
// parse ด้วย TypeScript (ไม่นับ comment)

type Tag = ts.JsxOpeningElement | ts.JsxSelfClosingElement

const parse = (file: string) => ts.createSourceFile(file, readSource(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

function walk(node: ts.Node, visit: (node: ts.Node) => void) {
  visit(node)
  node.forEachChild((child) => walk(child, visit))
}

const tagsOf = (sf: ts.SourceFile) => {
  const found: Tag[] = []
  walk(sf, (n) => {
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) found.push(n)
  })
  return found
}

/** ค่าของ attribute: สตริง → ข้อความ, template → ข้อความใน backtick ตามที่เขียน, expression อื่น → `{…}` ตามที่เขียน, ไม่มีค่า → "" */
function attrs(tag: Tag, sf: ts.SourceFile): Record<string, string> {
  const out: Record<string, string> = {}
  for (const a of tag.attributes.properties) {
    if (!ts.isJsxAttribute(a)) continue
    const name = a.name.getText(sf)
    const init = a.initializer
    if (!init) out[name] = ""
    else if (ts.isStringLiteral(init)) out[name] = init.text
    else if (ts.isJsxExpression(init) && init.expression) {
      const e = init.expression
      out[name] = ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e) ? e.text : ts.isTemplateExpression(e) ? e.getText(sf).slice(1, -1) : `{${e.getText(sf)}}`
    }
  }
  return out
}

const line = (sf: ts.SourceFile, node: ts.Node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1


type Allowed = { file: string; tag: "input" | "select"; match: Record<string, string>; why: string }

/** allow-list ของกฎ 26 (ไฟล์ + element) — `<input type="hidden">` ยกเว้นทุกไฟล์ใน src/modules, src/app */
const ALLOW_LIST: Allowed[] = ([
  { file: "layout/components/search/index.tsx", tag: "input", match: { type: "search", "data-testid": "search-input" }, why: "ช่องค้นหาใน drawer" },
  // testid `option-button` อยู่บน <label> ไม่ใช่ <input> (sr-only)
  { file: "products/components/product-actions/option-select.tsx", tag: "input", match: { type: "radio" }, why: "ตัวเลือกสินค้า" },
  // SFUI-26l (spec 09 กฎ 106–107): แถว group-join.tsx (group-selection-quantity) ลบแล้ว — ช่องนี้เป็น <Input> ใน Controller
] as Allowed[]).map((a) => ({ ...a, file: `src/modules/${a.file}` }))

/** ไฟล์ของตาราง inventory (spec 09 รอบ 48) — profile-password ไม่ render ในหน้า profile จึงตรวจได้แค่ static */
const INVENTORY = [
  "account/components/login/index.tsx",
  "account/components/register/index.tsx",
  "account/components/profile-name/index.tsx",
  "account/components/profile-phone/index.tsx",
  "account/components/profile-password/index.tsx",
  "account/components/profile-billing-address/index.tsx",
  "account/components/address-card/add-address.tsx",
  "account/components/address-card/edit-address-modal.tsx",
  "checkout/components/shipping-address/index.tsx",
  "checkout/components/billing_address/index.tsx",
  "checkout/components/addresses/index.tsx",
  "checkout/components/discount-code/index.tsx",
  "returns/components/return-request-form/index.tsx",
  "group-buy/components/group-page/group-join.tsx",
  "affiliate/components/auth-forms/index.tsx",
  // LINE-6b (spec 11 กฎ 16 — แถวในตารางกฎ 94)
  "line/components/line-complete-form/index.tsx",
  // LINE-8a (spec 11 กฎ 16)
  "affiliate/components/line-register-form/index.tsx",
  // KYC-6b (spec 13 UI, AC-422; review #911): ฟอร์มสมัคร affiliate (หน้า /affiliate/register) + ชุดช่องผู้รับเงิน (ลูก — useFormContext)
  "affiliate/components/register-form/index.tsx",
  "affiliate/components/payee-fields/payee-address-fields.tsx",
  "affiliate/components/payee-fields/payee-bank-fields.tsx",
  "affiliate/components/payee-fields/payee-document-fields.tsx",
  // KYC-6b1 (spec 13 UI): ส่วนผู้รับเงินทั้งชุดที่หน้าสมัครและสมัครด้วย LINE ใช้ร่วม (ลูก — useFormContext)
  "affiliate/components/payee-fields/payee-register-sections.tsx",
].map((f) => `src/modules/${f}`)

/**
 * container ระดับฟอร์ม/แถวสินค้าที่ยกเว้นกฎ 37 (ตาราง 37b "ไม่มีคู่") — "ไฟล์ + class" ต้องตรงกับที่พบพอดี
 * (class ที่ยกเว้นแต่ไม่มีแล้วก็ล้ม — ให้ลบออกจากรายการนี้)
 */
const FORM_LEVEL_EXCEPTIONS: Record<string, string[]> = {
  // (KYC-6b: หน้า login ของ affiliate เหลือฟอร์มเดียว — ไม่มี small:grid-cols-2 ระดับฟอร์มแล้ว)
  // แถวสินค้าของคืนสินค้า (ชื่อสินค้า | จำนวน | เหตุผล) — layout ของแถวสินค้า ไม่ใช่คู่ช่อง
  "src/modules/returns/components/return-request-form/index.tsx": ["small:flex-row", "small:items-center"],
}

const STARTER_BREAKPOINTS = new Set(["2xsmall", "xsmall", "small", "medium", "large", "xlarge", "2xlarge"])

/** variant ของ class (`:` ภายใน `[...]` ไม่นับ) */
function splitClass(token: string) {
  const parts: string[] = []
  let depth = 0
  let current = ""
  for (const c of token) {
    if (c === "[") depth++
    else if (c === "]") depth--
    if (c === ":" && depth === 0) {
      parts.push(current)
      current = ""
    } else current += c
  }
  return { variants: parts, utility: current.replace(/^!/, "") }
}

/** class ที่ผิดกฎ 37 ในไฟล์: variant breakpoint ของ starter หรือ grid-cols-2/grid-cols-[…] ที่ไม่มี md: */
function layoutViolations(file: string): string[] {
  const sf = parse(file)
  const found = new Set<string>()
  walk(sf, (n) => {
    if (!(ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n))) return
    for (const token of n.text.split(/\s+/).filter(Boolean)) {
      const { variants, utility } = splitClass(token)
      if (variants.some((v) => STARTER_BREAKPOINTS.has(v))) found.add(token)
      else if (/^grid-cols-(?:2|\[.*\])$/.test(utility) && !variants.includes("md")) found.add(token)
    }
  })
  return Array.from(found).sort()
}

/** path ที่ import ชี้ (alias `@modules/`, `@/`, relative) สัมพัทธ์กับ apps/storefront ไม่มีนามสกุล */
function resolveImport(from: string, spec: string): string | null {
  if (spec.startsWith("@modules/")) return `src/modules/${spec.slice("@modules/".length)}`
  if (spec.startsWith("@lib/")) return `src/lib/${spec.slice("@lib/".length)}`
  if (spec.startsWith("@/")) return `src/${spec.slice(2)}`
  if (spec.startsWith(".")) return path.posix.normalize(path.posix.join(path.posix.dirname(from), spec))
  return null
}

const asModule = (resolved: string) => resolved.replace(/\.(tsx?)$/, "").replace(/\/index$/, "")

function importsOf(file: string) {
  const sf = parse(file)
  return sf.statements.filter(ts.isImportDeclaration).map((d) => ({
    module: resolveImport(file, (d.moduleSpecifier as ts.StringLiteral).text),
    defaultName: d.importClause?.name?.text ?? null,
  }))
}

const UI_INPUT = "src/components/ui/input"

/** SFUI-19c (กฎ 65d): ไฟล์เดียวนอก src/components/** (และนอกไฟล์ฟอร์มกฎ 94) ที่ import ui/input ได้ — element `<Input>` ตามนี้เท่านั้น */
const UI_INPUT_EXTRA = { file: "src/modules/search/components/search-form/index.tsx", match: { type: "search", "data-testid": "search-query-input" } }

/**
 * SFUI-26a (spec 09 กฎ 99, AC-262; session หลัก 2026-12-02): ไฟล์ที่ import ui/input ได้เพิ่ม — test ของ useActionForm และไฟล์ฟอร์มในตารางกฎ 94
 * (ประกอบ Controller + Field + Input ตามคู่มือ shadcn ที่ผู้เรียก) ระบุ path ตรงตัว; SFUI-26k ปิด guard ฉบับสุดท้าย (AC-271 — ไม่มี common/components/input แล้ว)
 */
const UI_INPUT_FORM_FILES = [
  "src/lib/hooks/use-action-form.test.tsx",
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
  // LINE-6b (spec 11 กฎ 16)
  "src/modules/line/components/line-complete-form/index.tsx",
  // LINE-8a (spec 11 กฎ 16)
  "src/modules/affiliate/components/line-register-form/index.tsx",
  // KYC-6a (spec 13 UI): ชุดช่องผู้รับเงิน — Controller + Field + Input ตามคู่มือ shadcn (KYC-6b ใส่ในฟอร์มสมัคร/โปรไฟล์)
  "src/modules/affiliate/components/payee-fields/payee-address-fields.tsx",
  "src/modules/affiliate/components/payee-fields/payee-bank-fields.tsx",
  // KYC-6b (spec 13 UI): ฟอร์มสมัคร affiliate + ช่องเอกสาร (`<Input type="file">` ใน Controller)
  "src/modules/affiliate/components/register-form/index.tsx",
  "src/modules/affiliate/components/payee-fields/payee-document-fields.tsx",
  // KYC-6b1 (spec 13 UI): ส่วนผู้รับเงินร่วมของหน้าสมัคร + สมัครด้วย LINE (Controller + Field + Input)
  "src/modules/affiliate/components/payee-fields/payee-register-sections.tsx",
  // KYC-6c1 (spec 13 UI "หน้าโปรไฟล์"): ฟอร์มอัปเอกสารละไฟล์ (`<Input type="file" name="file">` ใน Controller — progressive)
  "src/modules/affiliate/components/payee-documents/index.tsx",
]

test("AC-271 (กฎ 26): <input>/<select>/<textarea> ของ JSX (ไม่ใช่ hidden) ตรงคู่ ไฟล์ + element ของ allow-list (element ละหนึ่งตัวพอดี)", () => {
  const files = sourceFiles().filter((f) => /^src\/(modules|app)\/.*\.tsx$/.test(f))
  const outside: string[] = []
  const hits = new Map<Allowed, string[]>(ALLOW_LIST.map((a) => [a, []]))
  for (const file of files) {
    const sf = parse(file)
    for (const tag of tagsOf(sf)) {
      const name = tag.tagName.getText(sf)
      if (!["input", "select", "textarea"].includes(name)) continue
      const a = attrs(tag, sf)
      if (name === "input" && a.type === "hidden") continue
      const where = `${file}:${line(sf, tag)} <${name} ${JSON.stringify(a)}>`
      const allowed = ALLOW_LIST.find(
        (entry) => entry.file === file && entry.tag === name && Object.entries(entry.match).every(([k, v]) => a[k] === v)
      )
      if (allowed) hits.get(allowed)!.push(where)
      else outside.push(where)
    }
  }
  expect(outside, "ช่องกรอก native นอก allow-list ของกฎ 26").toEqual([])
  for (const [entry, found] of hits) {
    expect(found, `${entry.file} <${entry.tag} ${JSON.stringify(entry.match)}> (${entry.why}) — ต้องพบหนึ่งตัวพอดี`).toHaveLength(1)
  }
})

test("AC-271 (กฎ 28, 99): @/components/ui/input import ได้เฉพาะใน src/components/**, search-form และไฟล์ฟอร์มกฎ 94 (path ตรงตัว)", () => {
  const all = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const full = path.join(dir, e.name)
      return e.isDirectory() ? all(full) : /\.tsx?$/.test(e.name) ? [path.relative(STOREFRONT, full).split(path.sep).join("/")] : []
    })
  // รวมไฟล์ test ด้วย — test ที่ render ui/input ตรงก็ข้าม component ร่วมเช่นกัน
  const offenders = all(path.join(STOREFRONT, "src")).filter(
    (file) =>
      importsOf(file).some((i) => i.module && asModule(i.module) === UI_INPUT) &&
      !file.startsWith("src/components/") &&
      file !== UI_INPUT_EXTRA.file &&
      !UI_INPUT_FORM_FILES.includes(file)
  )
  expect(offenders).toEqual([])
})

test("AC-271 (กฎ 65d): search-form import ui/input และมี <Input type=\"search\"> search-query-input ตัวเดียว", () => {
  const { file, match } = UI_INPUT_EXTRA
  const local = parse(file)
    .statements.filter(ts.isImportDeclaration)
    .filter((d) => asModule(resolveImport(file, (d.moduleSpecifier as ts.StringLiteral).text) ?? "") === UI_INPUT)
    .flatMap((d) => {
      const named = d.importClause?.namedBindings
      return named && ts.isNamedImports(named) ? named.elements.map((e) => e.name.text) : []
    })
  expect(local, `${file} import { Input } จาก @/components/ui/input`).toEqual(["Input"])
  const sf = parse(file)
  const inputs = tagsOf(sf)
    .filter((t) => t.tagName.getText(sf) === "Input")
    .map((t) => attrs(t, sf))
  expect(inputs.map((a) => Object.fromEntries(Object.keys(match).map((k) => [k, a[k]])))).toEqual([match])
})

// ---- SFUI-26k (spec 09 รอบ 57 กฎ 99, 104, 106; AC-271 แทน AC-35 กฎ 28–30): ปิดงานฟอร์ม react-hook-form ----

/** AC-271 (a): component/helper ของฟอร์มเดิม (รอบ 48 / CORE-4h / AF-22) ที่ลบแล้ว — path ไม่มีนามสกุล */
const REMOVED_FORM_MODULES = [
  "src/modules/common/components/input",
  "src/modules/common/components/checkbox",
  "src/lib/util/submit-without-reset",
  "src/lib/hooks/use-submit-once",
]

/** string literal ที่เป็น module specifier (import/export, import(), vi.mock(), require()) */
function moduleSpecifiers(file: string): string[] {
  const sf = parse(file)
  const found: string[] = []
  walk(sf, (n) => {
    if (!ts.isStringLiteral(n) || !n.parent) return
    const p = n.parent
    if ((ts.isImportDeclaration(p) || ts.isExportDeclaration(p)) && p.moduleSpecifier === n) found.push(n.text)
    else if (ts.isCallExpression(p) && p.arguments[0] === n) {
      const callee = p.expression.getText(sf)
      if (p.expression.kind === ts.SyntaxKind.ImportKeyword || ["vi.mock", "vi.doMock", "require", "vi.importActual"].includes(callee)) found.push(n.text)
    }
  })
  return found
}

test("AC-271 (a): ไม่มี common/components/{input,checkbox}, submit-without-reset, use-submit-once และไม่มีไฟล์ใน src/** import path เหล่านี้", () => {
  for (const mod of REMOVED_FORM_MODULES) {
    for (const candidate of [mod, `${mod}.ts`, `${mod}.tsx`]) {
      expect(fs.existsSync(path.join(STOREFRONT, candidate)), candidate).toBe(false)
    }
  }
  const offenders = allFiles("src").flatMap((file) =>
    moduleSpecifiers(file)
      .map((spec) => resolveImport(file, spec))
      .filter((resolved): resolved is string => !!resolved && REMOVED_FORM_MODULES.includes(asModule(resolved)))
      .map((resolved) => `${file} → ${resolved}`)
  )
  expect(offenders).toEqual([])
})

/**
 * AC-271 (b): ฟอร์มของตารางกฎ 94 (แถวละฟอร์ม — 26f = `addresses` ถือ useActionForm + FormProvider ส่วน `shipping-address`/`billing_address`
 * รับ form ผ่าน useFormContext) — hook ของฟอร์ม: useActionForm ยกเว้น profile-password และ group-join ที่ใช้ useForm ตรง (กฎ 107a)
 */
type Form94 = { files: string[]; hook: "useActionForm" | "useForm" }
const FORMS_94: Form94[] = ([
  { files: ["account/components/login/index.tsx"], hook: "useActionForm" },
  { files: ["account/components/register/index.tsx"], hook: "useActionForm" },
  { files: ["account/components/profile-name/index.tsx"], hook: "useActionForm" },
  { files: ["account/components/profile-phone/index.tsx"], hook: "useActionForm" },
  { files: ["account/components/profile-password/index.tsx"], hook: "useForm" },
  { files: ["account/components/profile-billing-address/index.tsx"], hook: "useActionForm" },
  { files: ["account/components/address-card/add-address.tsx"], hook: "useActionForm" },
  { files: ["account/components/address-card/edit-address-modal.tsx"], hook: "useActionForm" },
  {
    files: ["checkout/components/addresses/index.tsx", "checkout/components/shipping-address/index.tsx", "checkout/components/billing_address/index.tsx"],
    hook: "useActionForm",
  },
  { files: ["checkout/components/discount-code/index.tsx"], hook: "useActionForm" },
  { files: ["returns/components/return-request-form/index.tsx"], hook: "useActionForm" },
  { files: ["affiliate/components/auth-forms/index.tsx"], hook: "useActionForm" },
  { files: ["group-buy/components/group-page/group-join.tsx"], hook: "useForm" },
  // LINE-6b (spec 11 กฎ 16): สองฟอร์มในไฟล์เดียว (ขั้นอีเมล/ขั้นรหัส) — useActionForm ทั้งคู่
  { files: ["line/components/line-complete-form/index.tsx"], hook: "useActionForm" },
  // LINE-8a (spec 11 กฎ 16): ชื่อ + รหัสแนะนำของการสมัคร affiliate ด้วย LINE
  { files: ["affiliate/components/line-register-form/index.tsx"], hook: "useActionForm" },
  // KYC-6b (spec 13 UI): ฟอร์มสมัคร affiliate — register-form ถือ useActionForm + FormProvider, ชุดช่องผู้รับเงินรับผ่าน useFormContext
  {
    files: [
      "affiliate/components/register-form/index.tsx",
      "affiliate/components/payee-fields/payee-address-fields.tsx",
      "affiliate/components/payee-fields/payee-bank-fields.tsx",
      "affiliate/components/payee-fields/payee-document-fields.tsx",
      // KYC-6b1: ส่วนผู้รับเงินร่วม (หน้าสมัคร + line-register-form)
      "affiliate/components/payee-fields/payee-register-sections.tsx",
    ],
    hook: "useActionForm",
  },
] as Form94[]).map((form) => ({ ...form, files: form.files.map((f) => `src/modules/${f}`) }))

/** ชื่อที่ import (ชื่อต้นทาง) จาก module ที่ resolve แล้ว (`react-hook-form` = ชื่อ package) */
function namedImportsFrom(file: string, target: string): string[] {
  const sf = parse(file)
  return sf.statements
    .filter(ts.isImportDeclaration)
    .filter((d) => {
      const spec = (d.moduleSpecifier as ts.StringLiteral).text
      return spec === target || asModule(resolveImport(file, spec) ?? "") === target
    })
    .flatMap((d) => {
      const b = d.importClause?.namedBindings
      return b && ts.isNamedImports(b) ? b.elements.map((e) => (e.propertyName ?? e.name).text) : []
    })
}

const HOOK_MODULE = { useActionForm: "src/lib/hooks/use-action-form", useForm: "react-hook-form" } as const

/** control ที่ต้องอยู่ใน render ของ Controller (AC-271 (c)) */
const CONTROL_TAGS = new Set(["input", "select", "textarea", "Input", "InputGroupInput", "PasswordInput", "SelectTrigger", "Checkbox"])

function insideControllerRender(node: ts.Node): boolean {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isJsxAttribute(p) && p.name.getText() === "render") {
      const owner = p.parent.parent
      if ((ts.isJsxSelfClosingElement(owner) || ts.isJsxOpeningElement(owner)) && owner.tagName.getText() === "Controller") return true
    }
  }
  return false
}

/** control ใน sf ที่ไม่อยู่ใน render ของ Controller และไม่ใช่ type="hidden" */
function controlsOutsideController(sf: ts.SourceFile): Tag[] {
  return tagsOf(sf).filter(
    (tag) => CONTROL_TAGS.has(tag.tagName.getText(sf)) && attrs(tag, sf).type !== "hidden" && !insideControllerRender(tag)
  )
}

test("AC-271 (b): ทุกฟอร์มในตารางกฎ 94 ใช้ useActionForm (useForm ตรงเฉพาะ profile-password, group-join) และไฟล์ที่มีช่อง (ไม่ใช่ hidden) import Controller", () => {
  expect(FORMS_94.flatMap((form) => form.files).sort(), "FORMS_94 ครอบคลุมไฟล์ inventory พอดี").toEqual([...INVENTORY].sort())
  for (const { files, hook } of FORMS_94) {
    const [owner, ...children] = files
    expect(namedImportsFrom(owner, HOOK_MODULE[hook]), `${owner} import ${hook}`).toContain(hook)
    const other = hook === "useActionForm" ? "useForm" : "useActionForm"
    for (const file of files) {
      expect(namedImportsFrom(file, HOOK_MODULE[other]), `${file} ไม่ใช้ ${other}`).not.toContain(other)
      const sf = parse(file)
      if (tagsOf(sf).some((tag) => CONTROL_TAGS.has(tag.tagName.getText(sf)) && attrs(tag, sf).type !== "hidden")) {
        expect(namedImportsFrom(file, "react-hook-form"), `${file} import Controller`).toContain("Controller")
      }
    }
    // ฟอร์มหลายไฟล์: ไฟล์ลูกรับ form ผ่าน useFormContext จาก FormProvider ของไฟล์ที่ถือ hook (ไม่สร้าง form เอง)
    if (children.length > 0) expect(namedImportsFrom(owner, "react-hook-form"), `${owner} import FormProvider`).toContain("FormProvider")
    for (const child of children) {
      expect(namedImportsFrom(child, "react-hook-form"), `${child} import useFormContext`).toContain("useFormContext")
      expect(namedImportsFrom(child, HOOK_MODULE[hook]), `${child} ไม่สร้าง form เอง`).not.toContain(hook)
    }
  }
})

test("AC-271 (c): ทุก control (<input/select/textarea>, Input, InputGroupInput, PasswordInput, SelectTrigger, Checkbox) ในไฟล์ฟอร์มกฎ 94 อยู่ใน render ของ Controller หรือ type=\"hidden\"", () => {
  const outside: string[] = []
  let inside = 0
  for (const file of INVENTORY) {
    const sf = parse(file)
    const loose = controlsOutsideController(sf)
    inside += tagsOf(sf).filter((tag) => CONTROL_TAGS.has(tag.tagName.getText(sf)) && insideControllerRender(tag)).length
    outside.push(...loose.map((tag) => `${file}:${line(sf, tag)} <${tag.tagName.getText(sf)} ${JSON.stringify(attrs(tag, sf))}>`))
  }
  expect(outside).toEqual([])
  expect(inside, "พบ control ใน Controller (กันผ่านแบบว่างเปล่า)").toBeGreaterThan(20)
})

test("AC-271 (c) self-check: ตัวตรวจจับ control นอก Controller และยอม hidden / control ใน render", () => {
  const sf = ts.createSourceFile(
    "s.tsx",
    [
      "const a = <form>",
      '  <Controller name="x" render={({ field }) => <Field><Input {...field} /></Field>} />',
      '  <input type="hidden" name="h" />',
      '  <Input name="loose" />',
      '  <Checkbox name="c" />',
      '  <Controller name="p" render={({ field }) => <PasswordInput {...field} />} />',
      '  <Other render={() => <SelectTrigger />} />',
      "</form>",
    ].join("\n"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  )
  expect(controlsOutsideController(sf).map((tag) => tag.tagName.getText(sf))).toEqual(["Input", "Checkbox", "SelectTrigger"])
})

/** ชื่อ property ของ type (type literal หรือ interface/type alias ในไฟล์เดียวกัน) */
function typeMembers(sf: ts.SourceFile, type: ts.TypeNode | undefined): string[] {
  if (!type) return []
  if (ts.isTypeLiteralNode(type)) return type.members.map((m) => m.name?.getText(sf) ?? "")
  if (ts.isIntersectionTypeNode(type)) return type.types.flatMap((t) => typeMembers(sf, t))
  if (ts.isTypeReferenceNode(type)) {
    const name = type.typeName.getText(sf)
    const found: string[] = []
    for (const st of sf.statements) {
      if (ts.isInterfaceDeclaration(st) && st.name.text === name) found.push(...st.members.map((m) => m.name?.getText(sf) ?? ""))
      if (ts.isTypeAliasDeclaration(st) && st.name.text === name) found.push(...typeMembers(sf, st.type))
    }
    // React.FC<Props> / FC<Props>
    if (type.typeArguments) found.push(...type.typeArguments.flatMap((t) => typeMembers(sf, t)))
    return found
  }
  return []
}

/** component ที่ export จากไฟล์ (ชื่อ → function) */
function exportedComponents(sf: ts.SourceFile): { name: string; fn: ts.SignatureDeclaration; declaredType?: ts.TypeNode }[] {
  const exported = new Set<string>()
  const hasExport = (node: ts.Node) =>
    ts.canHaveModifiers(node) && (ts.getModifiers(node) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
  for (const st of sf.statements) {
    if (ts.isExportAssignment(st) && ts.isIdentifier(st.expression)) exported.add(st.expression.text)
    if (ts.isExportDeclaration(st) && !st.moduleSpecifier && st.exportClause && ts.isNamedExports(st.exportClause)) {
      for (const el of st.exportClause.elements) exported.add((el.propertyName ?? el.name).text)
    }
  }
  const unwrap = (e: ts.Expression): ts.SignatureDeclaration | null => {
    while (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isSatisfiesExpression(e)) e = e.expression
    if (ts.isArrowFunction(e) || ts.isFunctionExpression(e)) return e
    // forwardRef(...) / memo(...) / React.forwardRef(...)
    if (ts.isCallExpression(e) && e.arguments[0]) return unwrap(e.arguments[0])
    return null
  }
  const out: { name: string; fn: ts.SignatureDeclaration; declaredType?: ts.TypeNode }[] = []
  for (const st of sf.statements) {
    if (ts.isFunctionDeclaration(st) && (hasExport(st) || (st.name && exported.has(st.name.text)))) {
      out.push({ name: st.name?.text ?? "default", fn: st })
    }
    if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        const name = d.name.getText(sf)
        if (!(hasExport(st) || exported.has(name)) || !d.initializer) continue
        const fn = unwrap(d.initializer)
        if (fn) out.push({ name, fn, declaredType: d.type })
      }
    }
  }
  return out
}

/** component รับ prop `label` (destructure, type ของ props, หรืออ่าน `<props>.label`) */
function takesLabel(sf: ts.SourceFile, fn: ts.SignatureDeclaration, declaredType?: ts.TypeNode): boolean {
  const param = fn.parameters[0]
  if (!param) return false
  if (ts.isObjectBindingPattern(param.name)) {
    if (param.name.elements.some((el) => (el.propertyName ?? el.name).getText(sf) === "label")) return true
  }
  if (typeMembers(sf, param.type).includes("label") || typeMembers(sf, declaredType).includes("label")) return true
  if (ts.isIdentifier(param.name)) {
    const props = param.name.text
    let read = false
    walk(fn, (n) => {
      if (ts.isPropertyAccessExpression(n) && n.expression.getText(sf) === props && n.name.text === "label") read = true
    })
    return read
  }
  return false
}

const rendersField = (sf: ts.SourceFile, fn: ts.Node) => {
  let found = false
  walk(fn, (n) => {
    if ((ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) && n.tagName.getText(sf) === "Field") found = true
  })
  return found
}

function fieldWrappers(sf: ts.SourceFile): string[] {
  return exportedComponents(sf)
    .filter(({ fn, declaredType }) => rendersField(sf, fn) && takesLabel(sf, fn, declaredType))
    .map(({ name }) => name)
}

test("AC-271 (d): ไม่มีไฟล์ใน src/modules/** ที่ export component ซึ่ง render Field และรับ prop label (กฎ 104c)", () => {
  const offenders = allFiles("src/modules")
    .filter((f) => f.endsWith(".tsx") && !/\.test\.tsx$/.test(f))
    .flatMap((file) => fieldWrappers(parse(file)).map((name) => `${file} ${name}`))
  expect(offenders).toEqual([])
})

test("AC-271 (d) self-check: ตัวตรวจจับ wrapper ทุกรูปแบบการรับ label และไม่จับ component ที่ไม่รับ label/ไม่ export", () => {
  const sf = ts.createSourceFile(
    "s.tsx",
    [
      "type P = { label: string }",
      "interface Q { label: string }",
      "export function A({ label }: { label: string }) { return <Field><FieldLabel>{label}</FieldLabel></Field> }",
      "export const B = (props: P) => <Field>{props.label}</Field>",
      "const C = forwardRef<HTMLInputElement, Q>((props: Q, ref) => <Field><input ref={ref} /></Field>)",
      "export const D: React.FC<Q> = (p) => <Field />",
      "export function E({ name }: { name: string }) { return <Field>{name}</Field> }",
      "function F({ label }: P) { return <Field>{label}</Field> }",
      "export function G({ label }: P) { return <div>{label}</div> }",
      "export default C",
    ].join("\n"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  )
  expect(fieldWrappers(sf).sort()).toEqual(["A", "B", "C", "D"])
})

test("AC-37 (3): container ของช่องในไฟล์ inventory ไม่มี breakpoint ของ starter และ grid-cols-2/[…] มี md: — ยกเว้นระดับฟอร์มตามค่าคงที่ ไฟล์ + class", () => {
  for (const file of INVENTORY) {
    expect(layoutViolations(file), file).toEqual([...(FORM_LEVEL_EXCEPTIONS[file] ?? [])].sort())
  }
  for (const file of Object.keys(FORM_LEVEL_EXCEPTIONS)) expect(INVENTORY, file).toContain(file)
})

/** ค่าคงที่ `const <name> = [ {...}, ... ] as const` → รายการ object (อ่าน property ตามชื่อ key; ค่าที่ไม่ใช่ string literal = `{…}` ตามที่เขียน) */
function constObjectArray(sf: ts.SourceFile, name: string): Record<string, string>[] | null {
  let found: Record<string, string>[] | null = null
  walk(sf, (n) => {
    if (!ts.isVariableDeclaration(n) || n.name.getText(sf) !== name || !n.initializer) return
    let init: ts.Expression = n.initializer
    while (ts.isAsExpression(init) || ts.isParenthesizedExpression(init) || ts.isSatisfiesExpression(init)) init = init.expression
    if (!ts.isArrayLiteralExpression(init)) return
    found = init.elements.map((el) => {
      const out: Record<string, string> = {}
      if (!ts.isObjectLiteralExpression(el)) return { "<ไม่ใช่ object literal>": el.getText(sf) }
      for (const prop of el.properties) {
        if (!ts.isPropertyAssignment(prop)) {
          out[`<${prop.getText(sf)}>`] = ""
          continue
        }
        const v = prop.initializer
        out[prop.name.getText(sf)] = ts.isStringLiteral(v) || ts.isNoSubstitutionTemplateLiteral(v) ? v.text : `{${v.getText(sf)}}`
      }
      return out
    })
  })
  return found
}

test("AC-37 (b) static: profile-password — รหัสผ่านเดิม–ใหม่คู่กันที่ md:, ยืนยันแถวถัดไป, ทุกช่องมี label/required/type password (ไม่ render ในหน้า profile จึงตรวจ e2e ไม่ได้)", () => {
  // SFUI-26c (spec 09 รอบ 57 กฎ 99, AC-269 — session หลัก 2026-12-02): ช่องประกอบ Controller → Field → FieldLabel ({label} + RequiredMark) → PasswordInput
  // จาก FIELDS.map ใน grid เดียว แทน <Input label=… type="password"> ของ common — ผูก testid/label/id ของ element กับรายการ FIELDS (3 รายการพอดี)
  const file = "src/modules/account/components/profile-password/index.tsx"
  const sf = parse(file)

  // FIELDS: 3 object พอดี อ่านตามชื่อ key — name/testId ตามลำดับเดิม, label ไทยไม่มี *, ไม่มี key อื่น
  const fields = constObjectArray(sf, "FIELDS")
  expect(fields, "const FIELDS = [...] as const").not.toBeNull()
  expect(fields!.map((f) => Object.keys(f).sort())).toEqual([0, 1, 2].map(() => ["label", "name", "testId"]))
  expect(fields!.map((f) => f.name)).toEqual(["old_password", "new_password", "confirm_password"])
  expect(fields!.map((f) => f.testId)).toEqual(["old-password-input", "new-password-input", "confirm-password-input"])
  for (const f of fields!) {
    expect(f.label, f.testId).toMatch(/^[^*]*[฀-๿][^*]*$/)
  }

  // grid เดียว (คู่ที่ md:) ลูกเป็น FIELDS.map(({ name, label, testId }) => <Controller ...>) ตัวเดียว
  const grids = tagsOf(sf).filter((t) => {
    const cls = (attrs(t, sf).className ?? "").split(/\s+/)
    return cls.includes("grid-cols-1") && cls.includes("md:grid-cols-2")
  })
  expect(grids, "container grid-cols-1 md:grid-cols-2 หนึ่งตัว").toHaveLength(1)
  const grid = grids[0].parent as ts.JsxElement
  const children = grid.children.filter((c) => !ts.isJsxText(c) || c.text.trim() !== "")
  expect(children, "grid มีลูกเป็น FIELDS.map(...) ตัวเดียว").toHaveLength(1)
  const map = (children[0] as ts.JsxExpression).expression
  expect(map && ts.isCallExpression(map) && map.expression.getText(sf), "FIELDS.map").toBe("FIELDS.map")
  const inGrid = (name: string) => tagsOf(sf).filter((t) => t.tagName.getText(sf) === name && t.pos >= grid.pos && t.end <= grid.end)
  expect(inGrid("Controller")).toHaveLength(1)
  expect(attrs(inGrid("Controller")[0], sf).name).toBe("{name}")
  expect(inGrid("Input")).toHaveLength(0)

  // FieldLabel: htmlFor = id ของ PasswordInput, ลูกมีแค่ {label} + <RequiredMark /> (ไม่มีข้อความตายตัว)
  const labels = inGrid("FieldLabel")
  expect(labels).toHaveLength(1)
  const label = labels[0] as ts.JsxOpeningElement
  expect(ts.isJsxOpeningElement(label), "FieldLabel มีลูก").toBe(true)
  const labelChildren = (label.parent as ts.JsxElement).children
    .filter((c) => !ts.isJsxText(c) || c.text.trim() !== "")
    .map((c) => c.getText(sf).replace(/\s+/g, " "))
  expect(labelChildren).toEqual(["{label}", "<RequiredMark />"])
  expect(attrs(label, sf)["data-testid"]).toBe("${testId}-label")

  const inputs = inGrid("PasswordInput").map((t) => attrs(t, sf))
  expect(inputs).toHaveLength(1)
  const input = inputs[0]
  expect(input["data-testid"], "PasswordInput data-testid ผูกกับ testId ของ FIELDS").toBe("{testId}")
  expect(input.id, "PasswordInput id").toBeTruthy()
  expect(input.id, "id ของ PasswordInput = htmlFor ของ FieldLabel").toBe(attrs(label, sf).htmlFor)
  expect(input.required, "required").toBe("")
  expect(input.placeholder).toBeUndefined()
  expect(input.type, "PasswordInput กำหนด type=password เอง").toBeUndefined()
})

// ---- SFUI-17 (spec 09 รอบ 49 กฎ 39, 40c, 48; AC-47): ปิดงาน select ----

/** ไฟล์ของตาราง inventory select (spec 09 รอบ 49) ที่ประกอบ SelectTrigger เอง — CountrySelect ใช้แทนในผู้เรียก 4 ฟอร์ม */
const SELECT_INVENTORY = [
  "products/components/product-actions/index.tsx",
  "cart/components/item/index.tsx",
  "returns/components/return-request-form/index.tsx",
  "group-buy/components/group-page/group-join.tsx",
  // SFUI-20b (กฎ 70): profile-billing-address ไม่ประกอบ Select ประเทศแล้ว และ checkout/components/country-select ถูกลบ
].map((f) => `src/modules/${f}`)

const REMOVED_MODULES = [
  "src/modules/common/components/native-select",
  "src/modules/cart/components/cart-item-select",
  "src/modules/checkout/components/country-select", // SFUI-20b (กฎ 70, AC-63 static)
]

/** ทุกไฟล์ .ts/.tsx ใต้ dir (รวม test) path สัมพัทธ์กับ apps/storefront */
function allFiles(dir: string): string[] {
  return fs.readdirSync(path.join(STOREFRONT, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = `${dir}/${e.name}`
    return e.isDirectory() ? allFiles(rel) : /\.tsx?$/.test(e.name) ? [rel] : []
  })
}

test.describe("AC-47 (SFUI-17): ไม่มี select native เหลือ", () => {
  test("ไม่มี <select ใน JSX ของ src/modules/** และ src/app/** (กฎ 39)", () => {
    const found = [...allFiles("src/modules"), ...allFiles("src/app")]
      .filter((f) => f.endsWith(".tsx"))
      .flatMap((file) => {
        const sf = parse(file)
        return tagsOf(sf)
          .filter((tag) => tag.tagName.getText(sf) === "select")
          .map((tag) => `${file}:${line(sf, tag)}`)
      })
    expect(found).toEqual([])
  })

  test("ไม่มีไดเรกทอรีและการ import ของ common/components/native-select, cart/components/cart-item-select", () => {
    for (const dir of REMOVED_MODULES) expect(fs.existsSync(path.join(STOREFRONT, dir)), dir).toBe(false)
    const offenders = allFiles("src").flatMap((file) =>
      importsOf(file)
        .filter((i) => i.module && REMOVED_MODULES.includes(asModule(i.module)))
        .map((i) => `${file} → ${i.module}`)
    )
    expect(offenders).toEqual([])
  })

  test("ALLOW_LIST ไม่มีรายการ select", () => {
    expect(ALLOW_LIST.filter((a) => a.tag === "select")).toEqual([])
  })

  test("ทุก <SelectTrigger ในไฟล์ของตาราง inventory select มี id = htmlFor ของ FieldLabel ในไฟล์เดียวกัน หรือมี aria-label", () => {
    const missing: string[] = []
    for (const file of SELECT_INVENTORY) {
      const sf = parse(file)
      const tags = tagsOf(sf)
      const htmlFors = new Set(tags.filter((t) => t.tagName.getText(sf) === "FieldLabel").map((t) => attrs(t, sf).htmlFor).filter(Boolean))
      const triggers = tags.filter((t) => t.tagName.getText(sf) === "SelectTrigger")
      expect(triggers.length, `${file} มี SelectTrigger`).toBeGreaterThan(0)
      for (const trigger of triggers) {
        const a = attrs(trigger, sf)
        if (!(a.id && htmlFors.has(a.id)) && !a["aria-label"]) missing.push(`${file}:${line(sf, trigger)} id=${a.id}`)
      }
    }
    expect(missing).toEqual([])
  })

  test("e2e เรียก .selectOption() เฉพาะใน fillCard ของ support/stripe.ts (select ใน iframe ของ Stripe — กฎ 48)", () => {
    const outside: string[] = []
    let inFillCard = 0
    for (const file of allFiles("e2e").filter((f) => f.endsWith(".ts"))) {
      const sf = ts.createSourceFile(file, readSource(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
      walk(sf, (n) => {
        if (!(ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === "selectOption")) return
        let owner: ts.Node | undefined = n.parent
        while (owner && !(ts.isFunctionDeclaration(owner) && owner.name?.text === "fillCard")) owner = owner.parent
        if (file === "e2e/support/stripe.ts" && owner) inFillCard++
        else outside.push(`${file}:${line(sf, n)}`)
      })
    }
    expect(outside).toEqual([])
    expect(inFillCard, "fillCard ยังเลือกประเทศ/ข้อมูลใน iframe ของ Stripe ด้วย selectOption").toBeGreaterThan(0)
  })
})

// SFUI-19d (spec 09 กฎ 67b, 68; AC-61 (1)): checkbox ตัวกรองเป็น `ui/checkbox` (ไม่อยู่ใน allow-list) และ AccordionTrigger ใช้ขนาด default
test.describe("AC-61 (SFUI-19d): ตัวกรองของ store", () => {
  const FILTER_FILES = ["store/components/store-refinements/on-sale-toggle.tsx", "store/components/store-refinements/refinement-group.tsx"].map(
    (f) => `src/modules/${f}`
  )

  test("allow-list ไม่มีรายการของ on-sale-toggle/refinement-group และสองไฟล์ render Checkbox ของ @/components/ui/checkbox", () => {
    expect(ALLOW_LIST.filter((a) => FILTER_FILES.includes(a.file))).toEqual([])
    for (const file of FILTER_FILES) {
      expect(importsOf(file).some((i) => i.module === "src/components/ui/checkbox"), `${file} import ui/checkbox`).toBe(true)
      const sf = parse(file)
      expect(tagsOf(sf).filter((t) => t.tagName.getText(sf) === "Checkbox"), file).toHaveLength(1)
    }
  })

  test("AccordionTrigger ของ product-tabs และ option-refinements ไม่มี className ที่เปลี่ยน padding/ความสูง/ตัวอักษร (กฎ 68)", () => {
    const SIZE = /^(?:[a-z0-9-]+:)*(?:p[xytrbl]?-|h-|min-h-|max-h-|leading-|font-|text-(?:xs|sm|base|lg|\d?xl|\[))/
    const found: string[] = []
    let triggers = 0
    for (const file of ["products/components/product-tabs/accordion.tsx", "store/components/store-refinements/option-refinements.tsx"].map((f) => `src/modules/${f}`)) {
      const sf = parse(file)
      for (const tag of tagsOf(sf).filter((t) => t.tagName.getText(sf) === "AccordionTrigger")) {
        triggers++
        const bad = (attrs(tag, sf).className ?? "").split(/\s+/).filter((t) => SIZE.test(t))
        if (bad.length) found.push(`${file}:${line(sf, tag)} ${bad.join(" ")}`)
      }
    }
    expect(triggers).toBe(2)
    expect(found).toEqual([])
  })
})
