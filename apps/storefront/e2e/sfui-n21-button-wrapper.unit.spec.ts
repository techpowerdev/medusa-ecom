import ts from "typescript"
import { expect, test } from "@playwright/test"

import { readSource, sourceFiles } from "./support/sfui-source"

// SFUI-N21 (spec 09 กฎ 135b, AC-731): ปุ่มของหน้าร้านใช้ wrapper `@/components/button` (กฎ 134 — transition ไม่รวม layout, isLoading/busy)
// ไม่ import `Button` จาก `@/components/ui/button` ตรง — ยกเว้นใน `src/components/**` (wrapper เองและ primitive ของ shadcn CLI)
// `buttonVariants` (class ของลิงก์ที่หน้าตาเป็นปุ่ม) ยัง import จาก ui ได้ (wrapper ไม่ export — ไม่ใช่ <button>)
// parse ด้วย TypeScript (ไม่นับ comment, ไม่ขึ้นกับการตัดบรรทัด/alias)

/** ชื่อที่ import จาก `@/components/ui/button` ในไฟล์ (ชื่อต้นทาง — `Button as X` นับเป็น `Button`) */
export function uiButtonImports(file: string, source: string): string[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, false, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  return sf.statements.flatMap((stmt) => {
    if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier)) return []
    if (stmt.moduleSpecifier.text !== "@/components/ui/button") return []
    const bindings = stmt.importClause?.namedBindings
    if (!bindings || !ts.isNamedImports(bindings)) return []
    return bindings.elements.map((el) => (el.propertyName ?? el.name).text)
  })
}

test("SFUI-N21: นอก src/components/** ไม่ import Button จาก @/components/ui/button (ใช้ @/components/button)", () => {
  const offenders = sourceFiles()
    .filter((file) => !file.startsWith("src/components/"))
    .filter((file) => uiButtonImports(file, readSource(file)).includes("Button"))
  expect(offenders).toEqual([])
})

test("SFUI-N21 self-check: จับ Button (รวม alias/หลายบรรทัด), ไม่จับ buttonVariants/comment/wrapper", () => {
  const caught = [
    `import { Button } from "@/components/ui/button"`,
    `import {\n  buttonVariants,\n  Button as UiButton,\n} from "@/components/ui/button"`,
  ]
  const passed = [
    `import { buttonVariants } from "@/components/ui/button"`,
    `// import { Button } from "@/components/ui/button"`,
    `import { Button } from "@/components/button"`,
  ]
  expect(caught.map((s) => uiButtonImports("x.tsx", s).includes("Button"))).toEqual([true, true])
  expect(passed.map((s) => uiButtonImports("x.tsx", s).includes("Button"))).toEqual([false, false, false])
})
