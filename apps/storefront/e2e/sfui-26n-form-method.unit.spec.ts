import { expect, test } from "@playwright/test"
import ts from "typescript"

import { readSource, sourceFiles } from "./support/sfui-source"

// SFUI-26n (spec 09 กฎ 109a–b, 109d, AC-285): <form> ที่ไม่มี action/method ถูก submit ก่อน hydrate หรือเมื่อปิด JS
// → browser ส่ง GET ไป URL ปัจจุบัน ค่าทุกช่อง (อีเมล รหัสผ่าน ที่อยู่) ไปอยู่ใน query string (qa #743)
// ทุก JSX element `form` ใน src/**/*.tsx (ไม่ใช่ test, ไม่ใช่ src/components/ui/**) ต้องเข้าข้อใดข้อหนึ่ง:
// (i) spread `formProps` / `<x>.formProps` (useActionForm ใส่ method post หรือ action ให้)
// (ii) `method="post"` (ไม่สนตัวพิมพ์)
// (iii) `action={<identifier>}` ที่เป็นฟังก์ชันแน่นอน: (α) import จาก `@lib/data/*` (server action)
//       หรือ (β) สมาชิกตัวที่ 2 ของ `const [..., x] = useActionState(...)` ในไฟล์เดียวกัน — React ตั้ง POST เอง
// (iv) ฟอร์มค้นหา GET ใน allow-list ของกฎ 109d ที่มี role="search"
// parse ด้วย TypeScript (ไม่ใช่ regex ของ tag) จึงไม่นับ comment/สตริง

/** กฎ 109d: ฟอร์ม GET ที่ตั้งใจ (ค่าเดียวคือคำค้น) — ฟอร์ม GET ใหม่ต้องแก้ allow-list ใน spec ก่อน */
const GET_ALLOW_LIST = new Set([
  "src/modules/layout/components/search/index.tsx",
  "src/modules/search/components/search-form/index.tsx",
])

type JsxTag = ts.JsxOpeningElement | ts.JsxSelfClosingElement

type FormCheck = { forms: number; failures: number[] }

const stringValue = (init: ts.JsxAttributeValue | undefined): string | undefined => {
  if (!init) return undefined
  if (ts.isStringLiteral(init)) return init.text
  if (
    ts.isJsxExpression(init) &&
    init.expression &&
    (ts.isStringLiteral(init.expression) || ts.isNoSubstitutionTemplateLiteral(init.expression))
  )
    return init.expression.text
  return undefined
}

function checkForms(file: string, source: string): FormCheck {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

  // (α) binding ที่ import จาก @lib/data/*
  const serverActions = new Set<string>()
  sf.statements.forEach((statement) => {
    if (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text.startsWith("@lib/data/")
    ) {
      const clause = statement.importClause
      if (clause?.name) serverActions.add(clause.name.text)
      const bindings = clause?.namedBindings
      if (bindings && ts.isNamedImports(bindings))
        bindings.elements.forEach((el) => serverActions.add(el.name.text))
    }
  })

  // (β) สมาชิกตัวที่ 2 ของ array destructuring จาก useActionState(
  const actionStateFns = new Set<string>()
  const collect = (node: ts.Node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isArrayBindingPattern(node.name) &&
      node.initializer &&
      ts.isCallExpression(node.initializer) &&
      node.initializer.expression.getText(sf) === "useActionState"
    ) {
      const second = node.name.elements[1]
      if (second && ts.isBindingElement(second) && ts.isIdentifier(second.name))
        actionStateFns.add(second.name.text)
    }
    node.forEachChild(collect)
  }
  collect(sf)

  const passes = (node: JsxTag) => {
    const attrs = node.attributes.properties
    const attr = (name: string) =>
      attrs.find((a): a is ts.JsxAttribute => ts.isJsxAttribute(a) && a.name.getText(sf) === name)

    // (i)
    const spreadsFormProps = attrs.some((a) => {
      if (!ts.isJsxSpreadAttribute(a)) return false
      const e = a.expression
      return (ts.isIdentifier(e) && e.text === "formProps") || (ts.isPropertyAccessExpression(e) && e.name.text === "formProps")
    })
    if (spreadsFormProps) return true

    // (ii)
    const method = attr("method")
    if (method && stringValue(method.initializer)?.toLowerCase() === "post") return true

    // (iii)
    const action = attr("action")
    const init = action?.initializer
    if (init && ts.isJsxExpression(init) && init.expression && ts.isIdentifier(init.expression)) {
      const name = init.expression.text
      if (serverActions.has(name) || actionStateFns.has(name)) return true
    }

    // (iv)
    const role = attr("role")
    if (GET_ALLOW_LIST.has(file) && role && stringValue(role.initializer) === "search") return true

    return false
  }

  let forms = 0
  const failures: number[] = []
  const visit = (node: ts.Node) => {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && node.tagName.getText(sf) === "form") {
      forms++
      if (!passes(node)) failures.push(sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1)
    }
    node.forEachChild(visit)
  }
  visit(sf)
  return { forms, failures }
}

test("AC-285: ทุก <form> ใน src/** ส่ง POST / ใช้ formProps / action เป็นฟังก์ชัน / ฟอร์มค้นหาใน allow-list", () => {
  const files = sourceFiles().filter((file) => file.endsWith(".tsx") && !file.startsWith("src/components/ui/"))
  let total = 0
  const found: string[] = []
  for (const file of files) {
    const { forms, failures } = checkForms(file, readSource(file))
    total += forms
    found.push(...failures.map((line) => `${file}:${line}`))
  }
  expect(total, "จำนวน <form> ที่ตรวจ").toBeGreaterThanOrEqual(15)
  expect(found).toEqual([])
})

test("AC-285: useActionForm ตั้ง method post ให้ฟอร์มที่ไม่ progressive (กฎ 109a)", () => {
  expect(readSource("src/lib/hooks/use-action-form.ts")).toContain('method: "post"')
})

// fixture: guard ต้องจับรูปที่ผิดและปล่อยรูปที่ถูก (กันตรวจไม่เจออะไร)
const FIXTURE_FILE = "src/modules/x/index.tsx"
const verdict = (source: string, file = FIXTURE_FILE) => {
  const { forms, failures } = checkForms(file, source)
  expect(forms, "fixture ต้องมี <form> 1 ตัว").toBe(1)
  return failures.length === 0 ? "pass" : "fail"
}

test("AC-285 fixture: รูปที่ต้องล้ม", () => {
  expect(verdict(`const A = () => <form noValidate onSubmit={f}><input /></form>`)).toBe("fail")
  expect(verdict("const A = () => <form action={`/x`}><input /></form>")).toBe("fail")
  expect(verdict(`const A = () => <form action="/x" />`)).toBe("fail")
  expect(verdict("const u = `/x`\nconst A = () => <form action={u}><input /></form>")).toBe("fail")
  expect(verdict(`const A = () => <form action={u}><input /></form>`)).toBe("fail")
  expect(verdict(`const A = () => <form action={makeAction()}><input /></form>`)).toBe("fail")
  expect(verdict(`const A = () => <form method="get" onSubmit={f}><input /></form>`)).toBe("fail")
  expect(verdict(`const A = () => <form {...props}><input /></form>`)).toBe("fail")
  // role="search" นอก allow-list ไม่ผ่าน; allow-list ที่ไม่มี role="search" ก็ไม่ผ่าน
  expect(verdict("const A = () => <form role=\"search\" action={`/x`} />")).toBe("fail")
  expect(verdict("const A = () => <form action={`/x`} />", "src/modules/search/components/search-form/index.tsx")).toBe("fail")
})

test("AC-285 fixture: รูปที่ต้องผ่าน", () => {
  expect(verdict(`const A = () => <form {...login.formProps} className="x"><input /></form>`)).toBe("pass")
  expect(verdict(`const A = () => <form {...formProps}><input /></form>`)).toBe("pass")
  expect(verdict("const A = () => <form method=\"post\" action={`/x`}><input /></form>")).toBe("pass")
  expect(verdict(`const A = () => <form method="POST" onSubmit={f} />`)).toBe("pass")
  expect(
    verdict(`import { serverAction } from "@lib/data/x"\nconst A = () => <form action={serverAction}><input /></form>`)
  ).toBe("pass")
  expect(
    verdict(
      `const A = () => {\n  const [s, formAction] = useActionState(a, null)\n  return <form action={formAction}><input /></form>\n}`
    )
  ).toBe("pass")
  expect(
    verdict("const A = () => <form role=\"search\" action={`/x`} />", "src/modules/layout/components/search/index.tsx")
  ).toBe("pass")
})
