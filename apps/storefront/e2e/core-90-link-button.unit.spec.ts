import { expect, test } from "@playwright/test"
import ts from "typescript"

import { readSource, sourceFiles } from "./support/sfui-source"

// CORE-90 (spec 01 กฎข้อ 146b, AC-187) + CORE-99 (กฎข้อ 155a, AC-196): ไม่มี `<button`/`<Button` อยู่ภายในลิงก์
// (<button> ซ้อนใน <a> = Tab หยุดสองครั้งและ HTML ไม่ถูกต้อง) — ลิงก์ที่หน้าตาเป็นปุ่มใช้ `buttonVariants(...)` บนลิงก์แทน
// CORE-99: ครอบทุกไฟล์ใต้ src/** (ไม่ใช่แค่ src/modules), ทุกระดับความลึก (ไม่ใช่แค่ลูกตรง) และลิงก์ทุกรูป:
// `<a`, `LocalizedClientLink`, `AccountLink` (ห่อ LocalizedClientLink — CORE-103) และ `Link` ที่ import จาก "next/link" (ชื่อใดก็ได้)
// parse ด้วย TypeScript จึงไม่นับ comment/สตริง และจับ JSX ใน `{cond && …}`/ternary ภายในลิงก์ด้วย
// `<Button asChild>` ไม่ render <button> (Slot ส่ง class ให้ลูก — เช่น `<span role="img">` ของ overview, SFUI-19b) จึงไม่นับตัวมันเอง
// แต่ลูกของมันยังถูกตรวจ (`<Button asChild><button/></Button>` ในลิงก์ = จับที่ `<button`)

const LINK_TAGS = new Set(["a", "LocalizedClientLink", "AccountLink"])
const BUTTON_TAGS = new Set(["button", "Button"])

type JsxTag = ts.JsxOpeningElement | ts.JsxSelfClosingElement

/** `asChild` หรือ `asChild={true}` */
const isAsChild = (node: JsxTag) =>
  node.attributes.properties.some(
    (attr) =>
      ts.isJsxAttribute(attr) &&
      attr.name.getText() === "asChild" &&
      (!attr.initializer ||
        (ts.isJsxExpression(attr.initializer) &&
          attr.initializer.expression?.kind === ts.SyntaxKind.TrueKeyword))
  )

/** บรรทัด (เริ่ม 1) ของ `<button`/`<Button` ทุกตัวที่อยู่ภายในลิงก์ */
function buttonsInsideLinks(file: string, source: string): number[] {
  const sf = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  )
  const links = new Set(LINK_TAGS)
  sf.statements.forEach((statement) => {
    if (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text === "next/link"
    ) {
      const name = statement.importClause?.name?.text
      if (name) links.add(name)
    }
  })

  const tag = (node: JsxTag) => node.tagName.getText(sf)
  const lines: number[] = []
  const visit = (node: ts.Node, insideLink: boolean) => {
    let inside = insideLink
    if (ts.isJsxElement(node) && links.has(tag(node.openingElement)))
      inside = true
    if (
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      insideLink &&
      BUTTON_TAGS.has(tag(node)) &&
      !isAsChild(node)
    ) {
      lines.push(sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1)
    }
    node.forEachChild((child) => visit(child, inside))
  }
  visit(sf, false)
  return lines
}

test("AC-187 / AC-196: ไม่มี <button/<Button ภายในลิงก์ใน src/**", () => {
  const files = sourceFiles().filter((file) => file.endsWith(".tsx"))
  expect(files.length).toBeGreaterThan(100)
  const found = files.flatMap((file) =>
    buttonsInsideLinks(file, readSource(file)).map((line) => `${file}:${line}`)
  )
  expect(found).toEqual([])
})

// mutation: รูปที่ต้องจับ (ลิงก์ทุกรูป ทุกระดับความลึก)
for (const code of [
  '<LocalizedClientLink href="/cart">\n  <Button>ไป</Button>\n</LocalizedClientLink>',
  '<LocalizedClientLink href={`/a/${id}`} data-testid="x"><Button variant="secondary">x</Button></LocalizedClientLink>',
  '<LocalizedClientLink\n  href="/"\n  onClick={() => a > b}\n  passHref\n>\n  <Button\n    className="w-full"\n  >x</Button>\n</LocalizedClientLink>',
  '<a href="/"><button type="button">x</button></a>',
  '<a href="/">\n  <div>\n    <span><Button>x</Button></span>\n  </div>\n</a>',
  '<LocalizedClientLink href="/">{ok && <Button>x</Button>}</LocalizedClientLink>',
  "<AccountLink>{ok ? <span>a</span> : <button />}</AccountLink>",
  'import Link from "next/link"\n<Link href="/"><div><Button>x</Button></div></Link>',
  'import NextLink from "next/link"\n<NextLink href="/"><button>x</button></NextLink>',
  '<a href="/"><Button asChild={false}>x</Button></a>',
  '<a href="/"><Button asChild variant="ghost">\n  <button>x</button>\n</Button></a>',
]) {
  test(`AC-196: จับรูปซ้อน ${code.replace(/\s+/g, " ").slice(0, 70)}`, () => {
    const lines = buttonsInsideLinks("x.tsx", code)
    expect(lines).toHaveLength(1)
    // บรรทัดสุดท้ายที่มี `<button`/`<Button` = ตัวที่ต้องถูกจับ (กรณี asChild ตัวในคือ <button>)
    const lines_ = code.split("\n")
    const want =
      lines_.length -
      [...lines_].reverse().findIndex((line) => /<[Bb]utton\b/.test(line))
    expect(lines).toEqual([want])
  })
}

test("AC-196: ไม่จับลิงก์ที่ใช้ className ของปุ่ม, Button ที่อยู่นอกลิงก์, Button asChild ที่ห่อลิงก์ และ comment", () => {
  expect(
    buttonsInsideLinks(
      "x.tsx",
      [
        'const a = <LocalizedClientLink href="/" className={buttonVariants()}>x</LocalizedClientLink>',
        'const b = <LocalizedClientLink href="/"><span>x</span></LocalizedClientLink>',
        "const c = <div><a href='/'>x</a><Button>y</Button></div>",
        'const d = <Button asChild><LocalizedClientLink href="/">x</LocalizedClientLink></Button>',
        'const e = <a href="/">{/* <Button>x</Button> */}x</a>',
        'const g = <a href="/"><Button asChild variant="ghost" size="icon"><span role="img">x</span></Button></a>',
        'const h = <a href="/"><Button asChild={true}><span>x</span></Button></a>',
        "const f = <Link href='/'><Button>x</Button></Link> // Link ไม่ได้มาจาก next/link",
      ].join("\n")
    )
  ).toEqual([])
})
